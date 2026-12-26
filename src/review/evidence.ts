/**
 * The evidence of the verification: what an audit found of a state of a requirement, what a judgment of the impact of a changed premise found, and who made a state, each
 * in one file of its own, `<dir>/<ID of the requirement>/<kind>-<value of the subject>-<hash of the file>.yaml`. A file is written once and never changed: a new
 * result is a new file.
 *
 * It writes and reads the files. Whether a requirement conforms is told by src/review/conformance.ts, each time anew, and who may sign by the check of the signatures.
 * The results of the tests are no files here: they are read with the state in which they were taken (`testedState`).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import { compareStrings } from '../core/model.js';
import { canonicalJson, normalizeLineEndings, sha256 } from '../utils/canonical.js';
import { hashString, sortedRecord } from './record.js';
import { PREMISE_KINDS, stateValue, subjectValue, type PremiseKind, type RequirementState } from './state.js';

/** Unit -> hash */
// @implements EVIDENCE-1
const unitHashes = z.record(z.string(), hashString);
/** The name of an evidence file (`evidenceName`) */
// @implements EVIDENCE-1
const EVIDENCE_NAME = /^(?:audit|impact|authored)-[0-9a-f]{16}-[0-9a-f]{64}\.yaml$/;
// @implements EVIDENCE-1
const evidenceFile = z.string().regex(EVIDENCE_NAME, 'write the name of an evidence file');
// @implements EVIDENCE-1
const text = z.string().trim().min(1);

/** Where a decision is written: as `basis` of a requirement (`basis.schema.yaml`), without the kind `none` */
// @implements EVIDENCE-2
export const BasisSchema = z.object({ kind: z.enum(['decision', 'record', 'standard']), ref: text, note: text }).strict();

// @implements EVIDENCE-2
export type Basis = z.infer<typeof BasisSchema>;

/** What a signature stands for: that its author made what the evidence is of, or that an audit read it */
// @implements EVIDENCE-1
const SignatureRoleSchema = z.enum(['author', 'audit']);

// @implements EVIDENCE-1
export type SignatureRole = z.infer<typeof SignatureRoleSchema>;

/** What one signs as: the kind of the signature and, when the SSOT has roles (`speckeeper.role`), the ID of the one that is held; it tells two roles of one kind */
// @implements EVIDENCE-1
export interface SignedAs {
  role: SignatureRole;
  roleId?: string;
}

/** A signature as a file holds it: over `evidenceText`; the fingerprint of the key, and no name */
// @implements EVIDENCE-1
const WrittenSignatureSchema = z.object({
  role: SignatureRoleSchema,
  roleId: text.optional(),
  key: z.string().regex(/^SHA256:[A-Za-z0-9+/]{43}$/),
  signature: z.string().regex(/^-----BEGIN SSH SIGNATURE-----\n[A-Za-z0-9+/=\n]+\n-----END SSH SIGNATURE-----\n$/),
}).strict();

// @implements EVIDENCE-1
export type WrittenSignature = z.infer<typeof WrittenSignatureSchema>;

/** What the evidence keeps of a state: each of its own parts, and one value for each kind of its premises but the environment, which no audit reads */
// @implements EVIDENCE-1
const EvidenceStateSchema = z.object({
  /** `stateValue(state, 'audit')`; null for a requirement that was removed */
  value: hashString.nullable(),
  reading: z.record(z.string(), z.number().int()),
  promises: unitHashes,
  blocks: unitHashes,
  premises: z.partialRecord(z.enum(PREMISE_KINDS), hashString.nullable()),
}).strict();

// @implements EVIDENCE-1
export type EvidenceState = z.infer<typeof EvidenceStateSchema>;

/** The fields of every evidence. The version, the commit and the time are for the people who read it: nothing is judged by them */
// @implements EVIDENCE-1
const COMMON = { target: z.string(), state: EvidenceStateSchema, commit: z.string().optional(), tool: z.string(), recordedAt: z.string(), note: text.optional(), signature: WrittenSignatureSchema.optional() };

/** What a requirement lacks and an audit accepts */
// @implements EVIDENCE-2
export const AcceptedGapSchema = z.object({ item: text, lacks: z.enum(['implementation', 'test']), language: text.optional(), reason: text, basis: z.array(BasisSchema).min(1) }).strict();

// @implements EVIDENCE-2
export type AcceptedGap = z.infer<typeof AcceptedGapSchema>;

/** An audit of a state. `answers` are the names of the bad results that it settles */
// @implements EVIDENCE-2
const AuditSchema = z.object({ kind: z.literal('audit'), ...COMMON, result: z.enum(['approved', 'returned']), accepted: z.array(AcceptedGapSchema).min(1).optional(), answers: z.array(evidenceFile) }).strict();

// @implements EVIDENCE-2
export type AuditEvidence = z.infer<typeof AuditSchema>;

/** A judgment of what the change of a premise means, from the approved state of the value `from` to the state of the evidence */
// @implements EVIDENCE-2
const ImpactSchema = z.object({
  kind: z.literal('impact'), ...COMMON, from: hashString, result: z.enum(['unaffected', 'reaudit']),
  changes: z.array(z.object({ input: text, from: hashString.nullable(), to: hashString.nullable() }).strict()),
}).strict();

// @implements EVIDENCE-2
export type ImpactEvidence = z.infer<typeof ImpactSchema>;

/** Who made a state, by the signature, and why a promise of the requirement was changed. `from` are the names of the evidence of what it was made of */
// @implements EVIDENCE-2
const AuthoredSchema = z.object({
  kind: z.literal('authored'), ...COMMON, from: z.array(evidenceFile), reason: text.optional(), basis: z.array(BasisSchema).min(1).optional(), requests: z.array(text).min(1).optional(),
}).strict();

// @implements EVIDENCE-2
export type AuthoredEvidence = z.infer<typeof AuthoredSchema>;

// @implements EVIDENCE-2
const EvidenceSchema = z.discriminatedUnion('kind', [AuditSchema, ImpactSchema, AuthoredSchema]);

// @implements EVIDENCE-2
export type Evidence = AuditEvidence | ImpactEvidence | AuthoredEvidence;

// @implements EVIDENCE-1
export type NamedEvidence = { name: string; evidence: Evidence };

/** What the evidence keeps of a state */
// @implements EVIDENCE-1
export function evidenceState(state: RequirementState): EvidenceState {
  const { environment: _environment, ...premises } = state.premises;
  return { value: stateValue(state, 'audit'), reading: state.reading, promises: state.promises, blocks: state.blocks, premises };
}

/** The state of a requirement that is not there any more */
// @implements EVIDENCE-2
export const REMOVED: EvidenceState = { value: null, reading: {}, promises: {}, blocks: {}, premises: {} };

/** The fields of an evidence in the order of its file; a field that an evidence of the kind does not have is left out */
// @implements EVIDENCE-1
const ORDER = ['kind', 'target', 'state', 'from', 'result', 'changes', 'accepted', 'answers', 'reason', 'basis', 'requests', 'note', 'commit', 'tool', 'recordedAt', 'signature'] as const;

/** The text of an evidence file, with one order of its fields, so that the same evidence is the same file */
// @implements EVIDENCE-1
export function formatEvidence(evidence: Evidence): string {
  const valid = EvidenceSchema.parse(evidence) as Evidence & Record<string, unknown>;
  const { value, reading, promises, blocks, premises } = valid.state;
  const kinds = PREMISE_KINDS.filter((kind) => premises[kind] !== undefined).map((kind): [PremiseKind, string | null] => [kind, premises[kind]!]);
  const state = { value, reading: sortedRecord(reading), promises: sortedRecord(promises), blocks: sortedRecord(blocks), premises: Object.fromEntries(kinds) };
  const fields = ORDER.filter((field) => valid[field] !== undefined).map((field) => [field, field === 'state' ? state : valid[field]]);
  return stringifyYaml(Object.fromEntries(fields), { lineWidth: 0, aliasDuplicateObjects: false });
}

/** `<kind>-<the first 16 digits of the value of the subject>-<sha256 of the text>.yaml`: the text alone tells whether it is what was written under the name */
// @implements EVIDENCE-1
export const evidenceName = (evidence: Evidence): string => nameOf(evidence, formatEvidence(evidence));

// @implements EVIDENCE-1
const digits = (hash: string): string => hash.slice('sha256:'.length);
// @implements EVIDENCE-1
const nameOf = ({ kind, state }: Evidence, content: string): string => `${kind}-${digits(subjectValue(state)).slice(0, 16)}-${digits(sha256(content))}.yaml`;

/** Writes `<dir>/<target>/<name>` and returns the name. A file that is there is left as it is: it holds the same */
// @implements EVIDENCE-1
export function writeEvidence(dir: string, evidence: Evidence): string {
  const content = formatEvidence(evidence);
  const name = nameOf(evidence, content);
  const path = join(dir, evidence.target, name);
  mkdirSync(join(dir, evidence.target), { recursive: true });
  if (!existsSync(path)) writeFileSync(path, content, { encoding: 'utf-8', flag: 'wx' });
  return name;
}

/**
 * The text that a signature is over: what one signs as, and all of the evidence but its signature, so that no field is without it, also one that is added. A
 * signature is then none of another evidence or role. The text is of the file alone, and not of the commit that is checked out, so a rebase or a merge changes nothing.
 */
// @implements EVIDENCE-1
export function evidenceText({ signature: _signature, ...evidence }: Evidence, { role, roleId }: SignedAs): string {
  return canonicalJson({ role, roleId, evidence });
}

/** The IDs with evidence: the names of the folders of `dir` */
// @implements EVIDENCE-1
export function evidenceTargets(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => name).sort(compareStrings);
}

/** The evidence of a requirement in the order of the names, and the files that are none that speckeeper wrote there: they count as no evidence */
// @implements EVIDENCE-1
export function readEvidence(dir: string, target: string): { evidence: NamedEvidence[]; problems: { name: string; problem: string }[] } {
  const found: ReturnType<typeof readEvidence> = { evidence: [], problems: [] };
  const folder = join(dir, target);
  if (!existsSync(folder)) return found;
  for (const name of readdirSync(folder).filter((file) => file.endsWith('.yaml')).sort(compareStrings)) {
    const read = parseEvidence(name, normalizeLineEndings(readFileSync(join(folder, name), 'utf-8')));
    if ('problem' in read) found.problems.push({ name, problem: read.problem });
    else if (read.evidence.target !== target) found.problems.push({ name, problem: `it is of ${read.evidence.target}` });
    else found.evidence.push({ name, evidence: read.evidence });
  }
  return found;
}

// @implements EVIDENCE-1
function parseEvidence(name: string, content: string): { evidence: Evidence } | { problem: string } {
  // the hash of the text comes first: with it the text is what was written, and needs no other comparison
  if (!EVIDENCE_NAME.test(name) || !name.endsWith(`-${digits(sha256(content))}.yaml`)) return { problem: 'its content is not that of its name' };
  // a text that was written here has no key twice, and looking for one takes a time that grows with the square of the blocks
  const parsed = EvidenceSchema.safeParse(parseYaml(content, { uniqueKeys: false }));
  if (!parsed.success) return { problem: `it is no evidence: ${z.prettifyError(parsed.error).split('\n').join(' ')}` };
  return nameOf(parsed.data, content) === name ? { evidence: parsed.data } : { problem: 'its kind or its state is not that of its name' };
}
