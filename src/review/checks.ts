/**
 * Resolving the declared checks and planning a review: which targets exist,
 * what their packets hash to, and which records are missing or stale.
 *
 * `assessRecord` is the one staleness decision; the review command and the
 * lint gate both read it from the plan built here.
 */
import { resolve } from 'node:path';
import { z } from 'zod';
import { relationsContext, ssotTraceContext } from './context.js';
import { buildPacket, readPrompt, type Packet, type PacketSource } from './packet.js';
import { compareStrings, type ReferenceGraphEdge } from '../core/model.js';
import {
  isRecordFile,
  listCheckFiles,
  readRecord,
  recordPath,
  type JudgeSignature,
  type JudgmentRecord,
} from './record.js';
import type {
  ContextProvider,
  ReviewCheck,
  ReviewConfigInput,
  ReviewGateConfig,
  ReviewModelClass,
  ReviewRegistry,
  ReviewRule,
  ReviewTarget,
} from './types.js';

/** A declared check, ready to build packets */
// @implements REVIEW-1200
export interface ResolvedCheck extends PacketSource {
  check: ReviewCheck;
  /** The model that declares the check, when it is declared on a model */
  modelId?: string;
  modelClass: ReviewModelClass;
  verifyModelClass?: ReviewModelClass;
}

/** The review section with its defaults applied and its checks resolved */
// @implements REVIEW-1200
export interface ReviewSetup {
  config: ReviewConfigInput;
  rootDir: string;
  /** Absolute record directory */
  dir: string;
  gate: Required<ReviewGateConfig>;
  checks: ResolvedCheck[];
}

/** A model as far as review needs it */
// @implements REVIEW-1200
export interface ReviewModel {
  id: string;
  getReviewChecks(): ReviewCheck[];
}

// @implements REVIEW-1200
export class ReviewConfigError extends Error {
  readonly exitCode = 1;
}

/** IDs name directories and files, so they are limited to a safe file-name alphabet */
// @implements REVIEW-1200
const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

/**
 * Resolve the review section and every check declared in it or on a model.
 * Returns null when nothing declares a check and there is no review section. `reserved` are the IDs of the checks that speckeeper declares
 * itself for this project, which no declared check may have, as both would write their records into one folder.
 */
// @implements REVIEW-1200, EVIDENCE-1, EVIDENCE-2
export function resolveReviewSetup(
  config: ReviewConfigInput | undefined,
  models: ReviewModel[],
  rootDir: string,
  reserved: readonly string[] = [],
): ReviewSetup | null {
  const declared: Array<{ check: ReviewCheck; modelId?: string }> = [
    ...(config?.checks ?? []).map(check => ({ check })),
    ...models.flatMap(model => model.getReviewChecks().map(check => ({ check, modelId: model.id }))),
  ];
  if (!config && declared.length === 0) return null;

  if (config?.timeoutSeconds !== undefined && !(Number.isFinite(config.timeoutSeconds) && config.timeoutSeconds > 0)) {
    throw new ReviewConfigError(`review.timeoutSeconds must be a positive number of seconds, got ${String(config.timeoutSeconds)}`);
  }
  if (config?.claudeExecutable !== undefined && config.claudeExecutable.trim() === '') {
    throw new ReviewConfigError('review.claudeExecutable must be a path to a Claude Code executable');
  }

  const providers = new Map<string, ContextProvider>([['relations', relationsContext()], ['ssot-trace', ssotTraceContext()]]);
  const userProviderIds = new Set<string>();
  for (const provider of config?.contextProviders ?? []) {
    if (userProviderIds.has(provider.id)) {
      throw new ReviewConfigError(`review.contextProviders declares "${provider.id}" twice`);
    }
    userProviderIds.add(provider.id);
    providers.set(provider.id, provider);
  }

  const seen = new Set<string>();
  const checks = declared.map(({ check, modelId }): ResolvedCheck => {
    const where = modelId ? `review check "${check.id}" of model ${modelId}` : `review check "${check.id}"`;
    if (!SAFE_ID.test(check.id)) {
      throw new ReviewConfigError(`${where}: the ID must match ${SAFE_ID}`);
    }
    if (reserved.includes(check.id)) throw new ReviewConfigError(`${where}: the ID is that of the packets of ssot.verification; give the check another one`);
    if (seen.has(check.id)) throw new ReviewConfigError(`${where} is declared more than once`);
    seen.add(check.id);
    if (!modelId && !check.select) {
      throw new ReviewConfigError(`${where} is declared in the config and needs select()`);
    }

    let provider: ContextProvider;
    if (check.context === undefined) {
      provider = providers.get('relations')!;
    } else if (typeof check.context === 'string') {
      const found = providers.get(check.context);
      if (!found) throw new ReviewConfigError(`${where}: no context provider "${check.context}"`);
      provider = found;
    } else {
      provider = check.context;
    }

    return {
      check,
      modelId,
      id: check.id,
      description: check.description,
      prompt: readPrompt(check.prompt, rootDir),
      ...(check.verify ? { verifyPrompt: readPrompt(check.verify.prompt, rootDir) } : {}),
      ...(check.rules ? { rules: validateRules(check.rules, where) } : {}),
      output: check.output,
      provider,
      modelClass: check.modelClass ?? 'standard',
      ...(check.verify ? { verifyModelClass: check.verify.modelClass ?? check.modelClass ?? 'standard' } : {}),
    };
  });

  return {
    config: config ?? {},
    rootDir,
    // relative to the root of the project, or an absolute path, which may be outside it
    dir: resolve(rootDir, config?.dir ?? 'review'),
    gate: {
      stale: config?.gate?.stale ?? 'error',
      openFindings: config?.gate?.openFindings ?? 'error',
      blocking: config?.gate?.blocking ?? ['error'],
      judgeChange: config?.gate?.judgeChange ?? 'ignore',
    },
    checks,
  };
}

// @implements REVIEW-1213
const ReviewRuleSchema = z.object({
  code: z.string().min(1),
  severity: z.enum(['error', 'warning', 'info']),
  description: z.string().min(1),
}).strict();

/** A check's rules: at least one, each well formed, no code twice */
// @implements REVIEW-1213
function validateRules(rules: ReviewRule[], where: string): ReviewRule[] {
  const parsed = z.array(ReviewRuleSchema).min(1).safeParse(rules);
  if (!parsed.success) throw new ReviewConfigError(`${where}: invalid rules: ${z.prettifyError(parsed.error)}`);
  const seen = new Set<string>();
  for (const rule of parsed.data) {
    if (seen.has(rule.code)) throw new ReviewConfigError(`${where}: rule code "${rule.code}" is declared twice`);
    seen.add(rule.code);
  }
  return parsed.data;
}

/** The targets a check judges, validated against the design */
// @implements REVIEW-1200
function selectTargets(check: ResolvedCheck, registry: ReviewRegistry): ReviewTarget[] {
  const targets = check.check.select
    ? check.check.select(registry)
    : [...(registry.models[check.modelId!]?.keys() ?? [])].map(id => ({ id, specIds: [id] }));

  const seen = new Set<string>();
  for (const target of targets) {
    const where = `review check "${check.id}", target "${target.id}"`;
    if (!SAFE_ID.test(target.id)) throw new ReviewConfigError(`${where}: the ID must match ${SAFE_ID}`);
    if (seen.has(target.id)) throw new ReviewConfigError(`${where} is selected more than once`);
    seen.add(target.id);
    for (const specId of target.specIds) {
      if (!registry.specs.has(specId)) throw new ReviewConfigError(`${where}: no spec has the ID "${specId}"`);
    }
  }
  return targets;
}

// @implements REVIEW-1206, REVIEW-1209
export type TargetState = 'missing' | 'stale' | 'fresh';

/**
 * Whether a record is current for a packet. A record is stale when its
 * packet hash differs, and also when its judge differs under
 * `judgeChange: stale`. This is the only place staleness is decided.
 */
// @implements REVIEW-1206, REVIEW-1209
export function assessRecord(
  record: JudgmentRecord | undefined,
  packetHash: string,
  currentJudge: JudgeSignature | undefined,
  judgeChange: ReviewGateConfig['judgeChange'],
): { state: TargetState; judgeChanged: boolean } {
  if (!record) return { state: 'missing', judgeChanged: false };
  const judgeChanged = judgeChange !== 'ignore' && currentJudge !== undefined && !sameJudge(record.judge, currentJudge);
  if (record.packetHash !== packetHash) return { state: 'stale', judgeChanged };
  return { state: judgeChanged && judgeChange === 'stale' ? 'stale' : 'fresh', judgeChanged };
}

// @implements REVIEW-1206, REVIEW-1209
function sameJudge(a: JudgeSignature, b: JudgeSignature): boolean {
  return a.adapter === b.adapter && a.model === b.model && a.verifyModel === b.verifyModel;
}

// @implements REVIEW-1206, REVIEW-1209
export interface PlannedTarget {
  check: ResolvedCheck;
  target: ReviewTarget;
  packet: Packet;
  recordFile: string;
  record?: JudgmentRecord;
  state: TargetState;
  /** The configured judge (only resolved when judgeChange is not ignore) */
  currentJudge?: JudgeSignature;
  /** The record's judge differs from currentJudge */
  judgeChanged: boolean;
}

/** A record whose check is no longer declared or whose target is no longer selected */
// @implements REVIEW-1209
export interface OrphanRecord {
  check: string;
  target: string;
  path: string;
}

// @implements REVIEW-1206, REVIEW-1209
export interface ReviewPlan {
  targets: PlannedTarget[];
  orphans: OrphanRecord[];
}

// @implements REVIEW-1206, REVIEW-1209
export async function planReview(
  setup: ReviewSetup,
  registry: ReviewRegistry,
  currentJudge?: (check: ResolvedCheck) => JudgeSignature,
): Promise<ReviewPlan> {
  const targets: PlannedTarget[] = [];
  for (const check of setup.checks) {
    const judge = setup.gate.judgeChange !== 'ignore' && currentJudge ? currentJudge(check) : undefined;
    for (const target of selectTargets(check, registry)) {
      const packet = await buildPacket(check, target, registry, setup.rootDir);
      const recordFile = recordPath(setup.dir, check.id, target.id);
      const record = readRecord(recordFile);
      targets.push({
        check,
        target,
        packet,
        recordFile,
        record,
        currentJudge: judge,
        ...assessRecord(record, packet.hash, judge, setup.gate.judgeChange),
      });
    }
  }

  const planned = new Set(targets.map(t => `${t.check.id}/${t.target.id}`));
  const orphans = listCheckFiles(setup.dir, '.yaml')
    .filter(file => !planned.has(`${file.check}/${file.target}`) && isRecordFile(file.path));
  return { targets, orphans };
}

/** One input whose hash differs between a record and the current packet */
// @implements REVIEW-1206, REVIEW-1208
export interface ChangedInput {
  /** `prompt`, `verifyPrompt`, `schema`, `spec:<id>`, `file:<path>` or, for a part of a file, `file:<path>#<name>` */
  input: string;
  from: string | null;
  to: string | null;
}

/** The inputs that changed since a record was judged, to explain why it is stale */
// @implements REVIEW-1206, REVIEW-1208
export function changedInputs(record: JudgmentRecord, packet: Packet): ChangedInput[] {
  const before = flattenInputHashes(record.inputHashes);
  const after = flattenInputHashes(packet.inputHashes);
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
  return keys
    .filter(key => before[key] !== after[key])
    .map(key => ({ input: key, from: before[key] ?? null, to: after[key] ?? null }));
}

// @implements REVIEW-1206, REVIEW-1208
function flattenInputHashes(hashes: JudgmentRecord['inputHashes']): Record<string, string> {
  const flat: Record<string, string> = { prompt: hashes.prompt, schema: hashes.schema };
  if (hashes.verifyPrompt) flat.verifyPrompt = hashes.verifyPrompt;
  if (hashes.rules) flat.rules = hashes.rules;
  for (const [id, hash] of Object.entries(hashes.specs)) flat[`spec:${id}`] = hash;
  for (const [path, hash] of Object.entries(hashes.files)) flat[`file:${path}`] = hash;
  return flat;
}

/**
 * Why a record is stale for a packet, one entry per reason: the inputs whose
 * hash changed (with the relations that brought a changed spec into the
 * context, when `withPaths`, and always with the relations of a part of a file, which tie a block of code to its requirement), or else what
 * changed besides the inputs.
 */
// @implements REVIEW-1206, REVIEW-1208
export function staleReasons(record: JudgmentRecord, packet: Packet, withPaths = false): string[] {
  if (record.packetHash === packet.hash) return ['the judge changed'];
  const changed = changedInputs(record, packet);
  if (changed.length === 0) return ['the packet changed (its layout, not an input)'];
  return changed.map(c => {
    const verb = c.from === null ? 'added' : c.to === null ? 'removed' : 'changed';
    const [, kind, name] = /^(spec|file):(.*)$/s.exec(c.input) ?? [];
    const path = kind === 'file' || (kind === 'spec' && withPaths) ? packet.paths[name!] : undefined;
    return `${c.input} ${verb}${path && path.length > 0 ? ` (${describePath(path)})` : ''}`;
  });
}

// @implements REVIEW-1206, REVIEW-1208
function describePath(path: ReferenceGraphEdge[]): string {
  return path.map(e => `${e.from} -${e.type}-> ${e.to}`).join(', ');
}

/** Targets in the order a run judges them: missing records first, then stale ones, each by target ID */
// @implements REVIEW-1206
export function runOrder(targets: PlannedTarget[]): PlannedTarget[] {
  const rank = { missing: 0, stale: 1, fresh: 2 } as const;
  return [...targets].sort((a, b) =>
    rank[a.state] - rank[b.state] ||
    compareStrings(a.target.id, b.target.id) ||
    compareStrings(a.check.id, b.check.id));
}
