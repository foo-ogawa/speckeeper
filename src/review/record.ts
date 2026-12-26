/**
 * Records: one YAML file per (check, target) under the review directory. A judgment record is what a judge found; the record of a verification
 * (`VERIFICATION_CHECK`) is what a requirement, its code and its tests were. Both are written here, each in one fixed order (`formatRecord`).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { z } from 'zod';
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import { compareStrings } from '../core/model.js';
import { canonicalJson, sha256 } from '../utils/canonical.js';
import { normalizeWhitespace, ReviewFindingSchema, type ReviewFinding } from './output.js';

// @implements REVIEW-1208
const hashString = z.string().regex(/^sha256:[0-9a-f]{64}$/);

/** The adapter and model(s) a record was judged with */
// @implements REVIEW-1208
const JudgeSignatureSchema = z.object({
  adapter: z.string(),
  model: z.string().optional(),
  verifyModel: z.string().optional(),
}).strict();

// @implements REVIEW-1208
export type JudgeSignature = z.infer<typeof JudgeSignatureSchema>;

/** A recorded finding: the judge's finding plus what speckeeper and people add to it */
// @implements REVIEW-1208
const RecordedFindingSchema = ReviewFindingSchema.extend({
  fingerprint: hashString,
  /** Fields the check's output definition adds to a finding */
  extra: z.record(z.string(), z.unknown()).optional(),
  status: z.enum(['open', 'false_positive', 'dismissed']),
  statusNote: z.string().optional(),
  verifier: z.object({
    verdict: z.enum(['confirmed', 'false_positive']),
    rationale: z.string(),
  }).strict().optional(),
}).strict().superRefine((finding, ctx) => {
  if (finding.status === 'dismissed' && !finding.statusNote?.trim()) {
    ctx.addIssue({ code: 'custom', path: ['statusNote'], message: 'a dismissed finding needs a statusNote' });
  }
});

// @implements REVIEW-1208
export type RecordedFinding = z.infer<typeof RecordedFindingSchema>;

// @implements REVIEW-1208
const InputHashesSchema = z.object({
  prompt: hashString,
  verifyPrompt: hashString.optional(),
  rules: hashString.optional(),
  schema: hashString,
  specs: z.record(z.string(), hashString),
  files: z.record(z.string(), hashString),
}).strict();

// @implements REVIEW-1212
const RebaselineSchema = z.object({
  from: hashString,
  to: hashString,
  changedInputs: z.array(z.object({
    input: z.string(),
    from: hashString.nullable(),
    to: hashString.nullable(),
  }).strict()),
  reason: z.string().min(1),
  at: z.string(),
  gitHead: z.string().nullable(),
  gitDirty: z.boolean().nullable(),
}).strict();

// @implements REVIEW-1208
const JudgmentRecordSchema = z.object({
  check: z.string(),
  target: z.string(),
  packetHash: hashString,
  inputs: z.array(z.string()),
  inputHashes: InputHashesSchema,
  judge: JudgeSignatureSchema,
  judgedAt: z.string(),
  usage: z.object({
    inputTokens: z.number(),
    outputTokens: z.number(),
    /** Input read from the prompt cache, not counted in inputTokens */
    cacheReadTokens: z.number().optional(),
    /** Input written to the prompt cache, not counted in inputTokens */
    cacheCreationTokens: z.number().optional(),
  }).strict().optional(),
  /** Fields the check's output definition adds to the output as a whole */
  extra: z.record(z.string(), z.unknown()).optional(),
  findings: z.array(RecordedFindingSchema),
  rebaselined: z.array(RebaselineSchema).optional(),
}).strict();

// @implements REVIEW-1208
export type JudgmentRecord = z.infer<typeof JudgmentRecordSchema>;

/** The ID of the check of the records of the verification: the name of their folder */
// @implements VERIFY-1
export const VERIFICATION_CHECK = 'verification';

/** Unit → hash */
// @implements VERIFY-1
const unitHashes = z.record(z.string(), hashString);

/** What a verification is of: the promises of the items, the blocks of code, the tests, and what the heads of their files say of them (imports, `#!`) */
// @implements VERIFY-1
const VerificationUnitsSchema = z.object({ commitments: unitHashes, code: unitHashes, tests: unitHashes, heads: unitHashes }).strict();

// @implements VERIFY-1
export type VerificationUnits = z.infer<typeof VerificationUnitsSchema>;

/** What a signature stands for: that its author made what the record is of, that an audit read it, or that a change of the requirement is accepted */
// @implements VERIFY-6
const SignatureRoleSchema = z.enum(['author', 'audit', 'change']);

// @implements VERIFY-6
export type SignatureRole = z.infer<typeof SignatureRoleSchema>;

/** What one signs as: the kind of the signature and, when the SSOT has roles (`speckeeper.role`), the ID of the one that is held; it tells two roles of one kind */
// @implements VERIFY-6
export interface SignedAs {
  role: SignatureRole;
  roleId?: string;
}

/** Where the decision to change a requirement is written: as `basis` of a requirement (`basis.schema.yaml`), without the kind `none` */
// @implements VERIFY-7
const BasisSchema = z.object({ kind: z.enum(['decision', 'record', 'standard']), ref: z.string().trim().min(1), note: z.string().trim().min(1) }).strict();

/**
 * A change that a record was renewed for, in the form of a rebaseline: of the requirement (its promises and those of its design), with where the decision
 * is written, or of the code with its tests, which has its own reason. `to` is null for a requirement that was removed.
 */
// @implements VERIFY-7
const RecordedChangeSchema = RebaselineSchema.extend({ side: z.enum(['requirement', 'code']), to: hashString.nullable(), basis: z.array(BasisSchema).min(1).optional() });

// @implements VERIFY-7
export type RecordedChange = z.infer<typeof RecordedChangeSchema>;

/** The answer to the packet of a requirement: what it answers, and why each side changed that did */
// @implements VERIFY-7, VERIFY-8
export const VerificationAnswerSchema = z.object({
  packetHash: z.string(),
  requirementChange: z.object({ reason: z.string().trim().min(1), basis: z.array(BasisSchema).min(1) }).strict().optional(),
  codeChange: z.object({ reason: z.string().trim().min(1) }).strict().optional(),
}).strict();

// @implements VERIFY-7, VERIFY-8
export type VerificationAnswer = z.infer<typeof VerificationAnswerSchema>;

// @implements VERIFY-1, VERIFY-6
export const VerificationRecordSchema = z.object({
  check: z.literal(VERIFICATION_CHECK),
  target: z.string(),
  /** The version that wrote the record; like the time, it is no reason for a record to be stale */
  tool: z.string(),
  recordedAt: z.string(),
  /** `verificationDigest` */
  digest: hashString,
  units: VerificationUnitsSchema,
  /** The changes of the requirement that the record was renewed for, the oldest first, with those of the code at the same time */
  changes: z.array(RecordedChangeSchema).optional(),
  /** Each over `signedText` of its role; the fingerprint of the key, and no name */
  signatures: z.array(z.object({
    role: SignatureRoleSchema,
    /** `SignedAs`: the role of the SSOT, for a signature that names one */
    roleId: z.string().trim().min(1).optional(),
    key: z.string().regex(/^SHA256:[A-Za-z0-9+/]{43}$/),
    signature: z.string().regex(/^-----BEGIN SSH SIGNATURE-----\n[A-Za-z0-9+/=\n]+\n-----END SSH SIGNATURE-----\n$/),
  }).strict()),
}).strict();

// @implements VERIFY-1
export type VerificationRecord = z.infer<typeof VerificationRecordSchema>;

/** The hash of what a requirement is: what a packet asks to answer for */
// @implements VERIFY-8
export function unitsHash(target: string, units: VerificationUnits): string {
  return sha256(canonicalJson({ check: VERIFICATION_CHECK, target, units }));
}

/** The hash of all that a record says but its signatures: with it, a value that was changed by hand is found */
// @implements VERIFY-3
export function verificationDigest({ digest: _digest, signatures: _signatures, ...said }: VerificationRecord): string {
  return sha256(canonicalJson(said));
}

/**
 * The text that a signature is over: what one signs as, and all of the record but its signatures, so that no field of a record is without them, also one that is
 * added. A signature is then none of another record or role. The text is of the file alone, and not of the commit that is checked out, so a rebase or a merge
 * changes nothing. A change of this form makes every signature a wrong one.
 */
// @implements VERIFY-6
export function signedText({ signatures: _signatures, ...record }: VerificationRecord, { role, roleId }: SignedAs): string {
  return canonicalJson({ role, roleId, record });
}

// @implements REVIEW-1208
export function recordPath(dir: string, checkId: string, targetId: string): string {
  return join(dir, checkId, `${targetId}.yaml`);
}

/** Read a record; a malformed record throws, naming the file */
// @implements REVIEW-1208
export function readRecord(path: string): JudgmentRecord | undefined {
  if (!existsSync(path)) return undefined;
  const parsed = JudgmentRecordSchema.safeParse(parseYaml(readFileSync(path, 'utf-8')));
  if (!parsed.success) {
    throw new Error(`Invalid review record ${path}: ${z.prettifyError(parsed.error)}`);
  }
  return parsed.data;
}

/** Whether the file holds a judgment record; anything else under the review directory is the project's own */
// @implements REVIEW-1209
export function isRecordFile(path: string): boolean {
  try {
    return readRecord(path) !== undefined;
  } catch {
    return false;
  }
}

/**
 * Every `<dir>/<check>/<target><suffix>` file, as (check, target, path):
 * records (`.yaml`) under the review directory, results (`.result.yaml`)
 * under an emit directory.
 */
// @implements REVIEW-1209, REVIEW-1210
export function listCheckFiles(dir: string, suffix: string): Array<{ check: string; target: string; path: string }> {
  if (!existsSync(dir)) return [];
  const files: Array<{ check: string; target: string; path: string }> = [];
  for (const check of readdirSync(dir, { withFileTypes: true })) {
    if (!check.isDirectory()) continue;
    for (const file of readdirSync(join(dir, check.name), { withFileTypes: true })) {
      if (!file.isFile() || !file.name.endsWith(suffix)) continue;
      files.push({ check: check.name, target: file.name.slice(0, -suffix.length), path: join(dir, check.name, file.name) });
    }
  }
  return files.sort((a, b) => compareStrings(a.path, b.path));
}

/** Write a record as `formatRecord` gives it */
// @implements REVIEW-1208, VERIFY-1
export function writeRecord(path: string, record: JudgmentRecord | VerificationRecord): void {
  const text = formatRecord(record);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text, 'utf-8');
}

/**
 * The text of a record, with a fixed key order and sorted lists, so that the same
 * record always produces the same file and a change shows as a small diff.
 */
// @implements REVIEW-1208, VERIFY-1
export function formatRecord(record: JudgmentRecord | VerificationRecord): string {
  return stringifyYaml('units' in record ? orderVerification(record) : orderJudgment(record), { lineWidth: 0 });
}

// @implements VERIFY-1
function orderVerification(record: VerificationRecord): Record<string, unknown> {
  const { check, target, tool, recordedAt, digest, units, changes = [], signatures } = VerificationRecordSchema.parse(record);
  return {
    check, target, tool, recordedAt, digest,
    units: { commitments: sortedRecord(units.commitments), code: sortedRecord(units.code), tests: sortedRecord(units.tests), heads: sortedRecord(units.heads) },
    ...(changes.length === 0 ? {} : {
      changes: changes.map(({ side, from, to, changedInputs, reason, basis, at, gitHead, gitDirty }) => ({
        side, from, to, changedInputs: changedInputs.map(({ input, from: before, to: after }) => ({ input, from: before, to: after })), reason,
        ...(basis === undefined ? {} : { basis: basis.map(({ kind, ref, note }) => ({ kind, ref, note })) }), at, gitHead, gitDirty,
      })),
    }),
    signatures: [...signatures].sort((a, b) => compareStrings(a.role, b.role) || compareStrings(a.roleId ?? '', b.roleId ?? '') || compareStrings(a.key, b.key))
      .map(({ role, roleId, key, signature }) => ({ role, ...(roleId === undefined ? {} : { roleId }), key, signature })),
  };
}

// @implements REVIEW-1208
function orderJudgment(record: JudgmentRecord): Record<string, unknown> {
  const valid = JudgmentRecordSchema.parse(record);
  return {
    check: valid.check,
    target: valid.target,
    packetHash: valid.packetHash,
    inputs: [...valid.inputs].sort(compareStrings),
    inputHashes: {
      prompt: valid.inputHashes.prompt,
      ...(valid.inputHashes.verifyPrompt ? { verifyPrompt: valid.inputHashes.verifyPrompt } : {}),
      ...(valid.inputHashes.rules ? { rules: valid.inputHashes.rules } : {}),
      schema: valid.inputHashes.schema,
      specs: sortedRecord(valid.inputHashes.specs),
      files: sortedRecord(valid.inputHashes.files),
    },
    judge: {
      adapter: valid.judge.adapter,
      ...(valid.judge.model !== undefined ? { model: valid.judge.model } : {}),
      ...(valid.judge.verifyModel !== undefined ? { verifyModel: valid.judge.verifyModel } : {}),
    },
    judgedAt: valid.judgedAt,
    ...(valid.usage ? {
      usage: {
        inputTokens: valid.usage.inputTokens,
        outputTokens: valid.usage.outputTokens,
        ...(valid.usage.cacheReadTokens !== undefined ? { cacheReadTokens: valid.usage.cacheReadTokens } : {}),
        ...(valid.usage.cacheCreationTokens !== undefined ? { cacheCreationTokens: valid.usage.cacheCreationTokens } : {}),
      },
    } : {}),
    ...(valid.extra && Object.keys(valid.extra).length > 0 ? { extra: sortedRecord(valid.extra) } : {}),
    findings: [...valid.findings].sort(compareFindings).map(orderFinding),
    ...(valid.rebaselined && valid.rebaselined.length > 0 ? { rebaselined: valid.rebaselined } : {}),
  };
}

/**
 * The identity of a finding across judgments, made by speckeeper from the
 * structured fields only. The message is left out because its wording changes
 * from one judgment to the next.
 */
// @implements REVIEW-1208
export function findingFingerprint(
  checkId: string,
  targetId: string,
  finding: Pick<ReviewFinding, 'code' | 'subject' | 'location' | 'evidence'>,
): string {
  return sha256(canonicalJson({
    check: checkId,
    target: targetId,
    code: finding.code,
    subject: finding.subject ?? normalizeWhitespace(finding.location?.quote ?? ''),
    evidence: [...(finding.evidence ?? [])].sort(compareStrings),
  }));
}

/**
 * Carry the status a person set on a finding over to a new judgment.
 *
 * Only a fingerprint that occurs exactly once in both the old and the new
 * findings carries over; every other new finding keeps the status the new
 * judgment gave it. A status the old verifier set (false_positive with the
 * verifier's own false_positive verdict) is not a person's decision: the new
 * judgment decides it again. A wrongly carried status would silence a finding
 * that should be reported, so every ambiguity resolves towards reporting.
 */
// @implements REVIEW-1208
export function carryOverStatus(previous: RecordedFinding[], next: RecordedFinding[]): RecordedFinding[] {
  const count = (findings: RecordedFinding[]) => {
    const counts = new Map<string, number>();
    for (const f of findings) counts.set(f.fingerprint, (counts.get(f.fingerprint) ?? 0) + 1);
    return counts;
  };
  const before = count(previous);
  const after = count(next);
  return next.map(finding => {
    if (before.get(finding.fingerprint) !== 1 || after.get(finding.fingerprint) !== 1) return finding;
    const old = previous.find(f => f.fingerprint === finding.fingerprint)!;
    const setByVerifier = old.status === 'false_positive' && old.verifier?.verdict === 'false_positive';
    if (old.status === 'open' || setByVerifier) return finding;
    const carried: RecordedFinding = { ...finding, status: old.status };
    if (old.statusNote !== undefined) carried.statusNote = old.statusNote;
    else delete carried.statusNote;
    return carried;
  });
}

// @implements REVIEW-1208
const SEVERITY_ORDER = { error: 0, warning: 1, info: 2 } as const;

// @implements REVIEW-1208
function compareFindings(a: RecordedFinding, b: RecordedFinding): number {
  return SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] ||
    compareStrings(a.code, b.code) ||
    compareStrings(a.subject ?? '', b.subject ?? '') ||
    compareStrings(a.fingerprint, b.fingerprint) ||
    compareStrings(a.message, b.message);
}

// @implements REVIEW-1208
function orderFinding(f: RecordedFinding): Record<string, unknown> {
  return {
    fingerprint: f.fingerprint,
    code: f.code,
    severity: f.severity,
    message: f.message,
    ...(f.subject !== undefined ? { subject: f.subject } : {}),
    ...(f.location !== undefined ? { location: f.location } : {}),
    ...(f.evidence !== undefined ? { evidence: [...f.evidence].sort(compareStrings) } : {}),
    ...(f.suggestion !== undefined ? { suggestion: f.suggestion } : {}),
    ...(f.extra !== undefined && Object.keys(f.extra).length > 0 ? { extra: sortedRecord(f.extra) } : {}),
    status: f.status,
    ...(f.statusNote !== undefined ? { statusNote: f.statusNote } : {}),
    ...(f.verifier !== undefined ? { verifier: f.verifier } : {}),
  };
}

// @implements REVIEW-1208
function sortedRecord<T>(record: Record<string, T>): Record<string, T> {
  return Object.fromEntries(Object.keys(record).sort(compareStrings).map(key => [key, record[key]]));
}

