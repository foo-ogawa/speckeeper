/**
 * Review: per-target LLM judgments, declared next to the models they judge.
 *
 * A check selects targets, builds one packet per target, and hands it to a
 * judge. The judgment is recorded per (check, target) together with the hash
 * of the packet, so lint can tell from the records alone whether every target
 * has a current judgment and whether any blocking finding is open.
 */
import type { ReferenceGraph, ReferenceGraphEdge } from '../core/model.js';
import type { TracedFragment } from '../core/ssot-inventory.js';
import type { ReviewOutputDefinition } from './output.js';

/** The design a check selects from and a context provider reads */
// @implements REVIEW-1200, REVIEW-1201, REVIEW-1214
export interface ReviewRegistry {
  /** modelId → specId → spec (the shape coverage checkers receive) */
  models: Record<string, Map<string, unknown>>;
  /** Every spec and relation (the graph impact traverses) */
  graph: ReferenceGraph;
  /** specId → spec */
  specs: Map<string, unknown>;
  /**
   * The fragments of the sources that name IDs with `@implements` or `@verifies` (the inventory of `ssot`), for the context `ssot-trace`;
   * absent (as a registry made by hand may leave it) or empty when there are none
   */
  fragments?: TracedFragment[];
}

/** One unit a check judges */
// @implements REVIEW-1200
export interface ReviewTarget {
  /** Target ID; names the record file, so it must be a safe file name */
  id: string;
  /** Specs the target is about */
  specIds: string[];
}

/** A part of a file that a context holds, by a name that is the same while its text changes; the parts of one name are one input */
// @implements REVIEW-1215
export interface ContextPart {
  path: string;
  name: string;
  text: string;
}

/** What a context provider hands to the packet for one target */
// @implements REVIEW-1201
export interface ContextResult {
  /** Context text placed in the packet; the same input must give the same body */
  body: string;
  /** IDs of the specs the body was built from */
  inputs: string[];
  /** Paths (relative to the project root) of other files the body was built from */
  files?: string[];
  /**
   * The parts of files (blocks of code) whose text the body holds. Each is an input of its own in the record, `<path>#<name>` beside the whole
   * files, so that a stale record names the part that changed. The body holds their text, so they are not hashed into the packet again.
   */
  parts?: ContextPart[];
  /**
   * How the provider reached each input spec from the target's specs, as the
   * relations it followed, and the relations of a part (by `<path>#<name>`). Not
   * hashed; it only explains which relation made a changed input part of the
   * context.
   */
  paths?: Record<string, ReferenceGraphEdge[]>;
}

// @implements REVIEW-1201
export interface ContextProvider {
  id: string;
  build(target: ReviewTarget, registry: ReviewRegistry): ContextResult | Promise<ContextResult>;
}

/** Prompt text inline, or read from a file relative to the project root */
// @implements REVIEW-1200
export type ReviewPrompt = string | { file: string };

// @implements REVIEW-1203
export type ReviewModelClass = 'fast' | 'standard' | 'thinking';

/** One point a check reviews: findings carry its code and get its severity */
// @implements REVIEW-1213
export interface ReviewRule {
  /** Finding code; the judge may only use declared codes */
  code: string;
  /** Severity every finding of this rule is recorded with (the judge does not choose it) */
  severity: 'error' | 'warning' | 'info';
  /** What the rule reports */
  description: string;
}

// @implements REVIEW-1200
export interface ReviewCheck {
  /** Check ID; names the record directory */
  id: string;
  /** What the check judges */
  description: string;
  /**
   * The targets to judge. Required for a check declared in the config; a
   * check declared on a model defaults to one target per spec of that model.
   */
  select?: (registry: ReviewRegistry) => ReviewTarget[];
  /** Context provider, or the ID of one (built-in: `relations`, `ssot-trace`). Default `relations` */
  context?: string | ContextProvider;
  /** What the judge is told to review: the text, or a file relative to the project root */
  prompt: ReviewPrompt;
  /**
   * The points the check reviews. When given, the judge reports findings only
   * under these codes and each finding's severity is its rule's. When omitted,
   * the judge chooses the code and the severity.
   */
  rules?: ReviewRule[];
  /** Output shape; the common finding shape when omitted */
  output?: ReviewOutputDefinition;
  /** Default `standard` */
  modelClass?: ReviewModelClass;
  /** Re-check each finding in a separate call */
  verify?: { prompt: ReviewPrompt; modelClass?: ReviewModelClass };
}

// @implements REVIEW-1203
export type ReviewAdapterName = 'claude' | 'openai' | 'gemini' | 'mock';

// @implements REVIEW-1209
export type ReviewGateSeverity = 'error' | 'warning' | 'off';

// @implements REVIEW-1209
export interface ReviewGateConfig {
  /** Severity of REVIEW-001 (missing or stale record). Default `error` */
  stale?: ReviewGateSeverity;
  /** Severity of REVIEW-002 (open blocking finding). Default `error` */
  openFindings?: ReviewGateSeverity;
  /** Finding severities REVIEW-002 counts. Default `['error']` */
  blocking?: Array<'error' | 'warning' | 'info'>;
  /**
   * What a record judged by a different adapter or model means.
   * `ignore` (default): nothing; `warning`: REVIEW-004; `stale`: the record is stale.
   */
  judgeChange?: 'ignore' | 'warning' | 'stale';
}

// @implements REVIEW-1200
export interface ReviewConfigInput {
  /** The checks to judge, in addition to the ones that the models declare */
  checks?: ReviewCheck[];
  /** Context providers checks can name by ID */
  contextProviders?: ContextProvider[];
  /** Record directory: relative to the project root, or an absolute path, which may be outside it. Default `review` */
  dir?: string;
  /** Default `claude` */
  adapter?: ReviewAdapterName;
  /** When false, refuse to judge with an API key (exit 13). Default true */
  allowApiKey?: boolean;
  /** Upper limit of one judge call in seconds, including its one correction. Default 600 */
  timeoutSeconds?: number;
  /**
   * Claude Code executable the claude adapter runs, instead of the one the
   * Claude Agent SDK selects for Node's own architecture. Relative to the project root.
   */
  claudeExecutable?: string;
  /** What `lint` reports for missing, stale and open judgments */
  gate?: ReviewGateConfig;
}
