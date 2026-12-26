/**
 * The records of the verification of the requirements (`ssot.verification`): what each requirement, its design, its code and its tests were when the record
 * was made, and what `check` finds when it compares every record with what they are now.
 *
 * The records are made from the packets of `review --emit` (src/review/verification-packets.ts). It reads the items and the inventory of the check and the record files. It signs nothing and checks no signature: until the signatures are checked, a
 * record is one without a signature, whatever it holds, so that none counts as verified. It does not tell who may sign for a role.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { compareStrings } from '../core/model.js';
import { itemFingerprints } from '../core/ssot-fingerprints.js';
import { recordedFragments, type RecordedFragment, type SsotInventory } from '../core/ssot-inventory.js';
import { reachingItems } from '../core/ssot-coverage.js';
import { reporterOf } from '../core/ssot-issues.js';
import { projectPath } from '../core/ssot-names.js';
import type { SsotIssue, SsotSpecs } from '../core/ssot-specs.js';
import { canonicalJson, normalizeLineEndings, sha256 } from '../utils/canonical.js';
import { VERSION } from '../utils/version.js';
import type { SsotSettings } from '../core/ssot-specs.js';
import { checkedSignatures, type CheckedSignature } from './signatures.js';
import { formatRecord, listCheckFiles, recordPath, verificationDigest, VERIFICATION_CHECK, VerificationRecordSchema, type RecordedChange, type SignatureRole, type VerificationRecord, type VerificationUnits } from './record.js';
import { parse as parseYaml } from 'yaml';
import { z } from 'zod';

/** A block of code or a test that is there now: `<file>:<line>`, and the items of the requirement that it names */
// @implements VERIFY-1
export interface TiedBlock {
  place: string;
  items: string[];
}

/** What a requirement is made of now, with the blocks of code and the tests, for the messages */
// @implements VERIFY-1
export interface CurrentUnits {
  units: VerificationUnits;
  /** By the key of the block */
  blocks: ReadonlyMap<string, TiedBlock>;
}

/**
 * The units of each requirement: the promises of the requirement and of each design item and decision that reaches it, by `<ID> <unit>`; each block of code and
 * each test (also a helper of the tests, and a file that is one block) that names one of them, by `<file>#<name> (<IDs>)`; and what the head of its file says of these
 * blocks (the imports whose names they hold, the `#!` line), by file. The IDs are those of the block that lead to the requirement, so that a block that is tied to another item is another unit.
 */
// @implements VERIFY-1
export function verificationUnits(ssot: SsotSpecs, inventory: SsotInventory | undefined): Map<string, CurrentUnits> {
  const instances = new Map(ssot.entries.flatMap(({ data }) => (data as { id: string }[]).map((instance) => [instance.id, instance as Record<string, unknown>] as const)));
  const reaching = reachingItems(ssot);
  const fragments = inventory === undefined ? [] : recordedFragments(inventory);
  // The blocks by the items that they name, so that each requirement asks for its own only
  const naming = new Map<string, number[]>();
  const named = fragments.map((fragment) => new Set([...fragment.implements, ...fragment.verifies].map((id) => ssot.criteria.get(id) ?? id)));
  named.forEach((ids, k) => ids.forEach((id) => void naming.set(id, [...(naming.get(id) ?? []), k])));

  return new Map(ssot.requirements.map(({ id }) => {
    const items = [id, ...(reaching.get(id) ?? [])];
    const commitments = items.flatMap((item) => [...itemFingerprints(ssot.items.get(item)!.contract, instances.get(item)!)].map(([unit, hash]) => [`${item} ${unit}`, hash] as const));
    const own = new Set(items);
    const units: VerificationUnits = { commitments: Object.fromEntries(commitments), code: {}, tests: {}, heads: {} };
    const blocks = new Map<string, TiedBlock>();
    const heads = new Map<string, Set<string>>();
    const times = new Map<string, number>();
    for (const k of [...new Set(items.flatMap((item) => naming.get(item) ?? []))].sort((a, b) => a - b)) {
      const fragment = fragments[k]!;
      const base = `${fragment.path}#${fragment.name}`;
      const tied = [...named[k]!].filter((item) => own.has(item)).sort(compareStrings);
      const ties = `(${tied.join(', ')})`;
      const nth = (times.get(`${base} ${ties}`) ?? 0) + 1;
      times.set(`${base} ${ties}`, nth);
      // the place among the blocks of one name tells them apart: their lines change with every change above them
      const key = `${base}${nth === 1 ? '' : ` [${nth}]`} ${ties}`;
      units[isTest(fragment) ? 'tests' : 'code'][key] = fragment.fingerprint();
      blocks.set(key, { place: `${fragment.path}:${fragment.line}`, items: tied });
      for (const { name, from } of fragment.imports()) heads.set(fragment.path, (heads.get(fragment.path) ?? new Set()).add(canonicalJson([name, from])));
    }
    for (const [path, names] of heads) units.heads[path] = sha256(canonicalJson([...names].sort(compareStrings)));
    return [id, { units, blocks }];
  }));
}

// @implements VERIFY-1
const isTest = (fragment: RecordedFragment): boolean => fragment.verifies.length > 0;

/** A record of a requirement as it is now, without a signature, with the changes that it was renewed for */
// @implements VERIFY-1, VERIFY-7
export function verificationRecord(target: string, { units }: Pick<CurrentUnits, 'units'>, recordedAt: string, changes: RecordedChange[] = []): VerificationRecord {
  const record: VerificationRecord = { check: VERIFICATION_CHECK, target, tool: VERSION, recordedAt, digest: '', units, ...(changes.length === 0 ? {} : { changes }), signatures: [] };
  return { ...record, digest: verificationDigest(record) };
}

/** One unit that is not what the record says */
// @implements VERIFY-2
export interface VerificationChange {
  change: 'changed' | 'added' | 'removed';
  kind: keyof VerificationUnits;
  unit: string;
  /** `<file>:<line>` of a block or a test that is there now */
  place?: string;
}

/** What changed: the requirement itself, the design items and decisions that reach it, or the code with its tests */
// @implements VERIFY-7
export type ChangedSide = 'requirement' | 'design' | 'code';

/** The sides of the changes of a requirement, each once */
// @implements VERIFY-7
export function changedSides(requirement: string, changes: readonly VerificationChange[]): ChangedSide[] {
  const found = new Set(changes.map(({ kind, unit }): ChangedSide => (kind !== 'commitments' ? 'code' : unit.startsWith(`${requirement} `) ? 'requirement' : 'design')));
  return (['requirement', 'design', 'code'] as const).filter((side) => found.has(side));
}

/**
 * The state of the verification of a requirement, the first that holds: no record; a record that speckeeper did not write as it is; a unit that is
 * not what the record says; no signature of its author that is checked; no signature of an audit by another key than those of its authors, or no passed test, or no basis of the requirement; else verified.
 */
// @implements VERIFY-2
export type VerificationState = 'missing' | 'damaged' | 'stale' | 'unsigned' | 'unverified' | 'verified';

// @implements VERIFY-2
export interface VerificationResult {
  id: string;
  state: VerificationState;
  /** The path of the record file, there or not */
  file: string;
  /** What changed since the record (`stale`), and on which sides */
  changes: VerificationChange[];
  sides: ChangedSide[];
  /** The blocks of code and the tests that are tied to a promise that changed, and so may keep it no more: `<file>:<line> <name>` */
  linked: string[];
  /** Why the record is not one that speckeeper wrote (`damaged`) */
  problem?: string;
}

/** What a requirement needs besides the signatures to be verified: its tests passed, and it has a basis */
// @implements VERIFY-2
export interface VerificationProof {
  testsPassed: boolean;
  basis: boolean;
}

/** Whether a record has a checked signature of its author, and one of an audit: by the key of an author (`own`), or by another one */
// @implements VERIFY-2, VERIFY-9
function signaturesOf({ target }: VerificationRecord, signatures: readonly CheckedSignature[]): { author: boolean; audit: 'none' | 'own' | 'other' } {
  const keysOf = (role: SignatureRole): Set<string> => new Set(signatures.filter((signature) => signature.target === target && signature.role === role).map(({ key }) => key));
  const [authors, audits] = [keysOf('author'), keysOf('audit')];
  return { author: authors.size > 0, audit: audits.size === 0 ? 'none' : [...audits].some((key) => !authors.has(key)) ? 'other' : 'own' };
}

/** The state of a requirement from its record, what it is now, and the checked signatures of the record. One who made it cannot audit it, which is told by the keys */
// @implements VERIFY-2
export function assessVerification(record: VerificationRecord, current: CurrentUnits, signatures: readonly CheckedSignature[], proof: () => VerificationProof): Pick<VerificationResult, 'state' | 'changes' | 'sides' | 'linked'> {
  const changes = changedUnits(record.units, current);
  const found = { changes, sides: changedSides(record.target, changes), linked: linkedTo(record.target, changes, current) };
  if (changes.length > 0) return { state: 'stale', ...found };
  const { author, audit } = signaturesOf(record, signatures);
  if (!author) return { state: 'unsigned', ...found };
  if (audit !== 'other') return { state: 'unverified', ...found };
  const { testsPassed, basis } = proof();
  return { state: testsPassed && basis ? 'verified' : 'unverified', ...found };
}

/** The blocks of the items whose promises changed; of the requirement itself, all blocks */
// @implements VERIFY-2
function linkedTo(requirement: string, changes: readonly VerificationChange[], { blocks }: CurrentUnits): string[] {
  const items = new Set(changes.flatMap(({ kind, unit }) => (kind === 'commitments' ? [unit.split(' ', 1)[0]!] : [])));
  return [...blocks].flatMap(([key, block]) => (items.has(requirement) || block.items.some((item) => items.has(item)) ? [`${block.place} ${key.slice(key.indexOf('#') + 1)}`] : []));
}

// @implements VERIFY-2
export function changedUnits(recorded: VerificationUnits, { units, blocks }: CurrentUnits): VerificationChange[] {
  return (['commitments', 'code', 'tests', 'heads'] as const).flatMap((kind) => {
    const [before, after] = [recorded[kind], units[kind]];
    return [...new Set([...Object.keys(before), ...Object.keys(after)])].sort(compareStrings).flatMap((unit): VerificationChange[] => {
      if (before[unit] === after[unit]) return [];
      const change = before[unit] === undefined ? 'added' : after[unit] === undefined ? 'removed' : 'changed';
      const place = blocks.get(unit)?.place;
      return [{ change, kind, unit, ...(place === undefined ? {} : { place }) }];
    });
  });
}

/**
 * The record of a file, or why it is none that speckeeper wrote: it writes a record in one way only, so another order, another layout or a value beside its
 * digest is a change by hand. The digest finds a mistake; who made a record is told by its signatures only.
 */
// @implements VERIFY-3
export function readVerification(path: string): { record: VerificationRecord } | { problem: string } | undefined {
  if (!existsSync(path)) return undefined;
  const text = normalizeLineEndings(readFileSync(path, 'utf-8'));
  let value: unknown;
  try {
    value = parseYaml(text);
  } catch (error) {
    return { problem: `it is no YAML: ${(error as Error).message.split('\n', 1)[0]}` };
  }
  const parsed = VerificationRecordSchema.safeParse(value);
  if (!parsed.success) return { problem: `it is no record of a verification: ${z.prettifyError(parsed.error).split('\n').join(' ')}` };
  const record = parsed.data;
  if (record.digest !== verificationDigest(record)) return { problem: 'its values are not those of its digest' };
  if (formatRecord(record) !== text) return { problem: 'it is not written as speckeeper writes it' };
  return { record };
}

/** How much `check` asks of the records (`verification` of `ssot`): each level asks for what the ones before it do */
// @implements VERIFY-9
export type VerificationLevel = NonNullable<SsotSettings['verification']>;

/** The signatures that a level asks for, as the summary says it */
// @implements VERIFY-9
const ASKED: Readonly<Record<VerificationLevel, string>> = {
  recorded: 'no signature is asked for',
  signed: 'the signature of the author is asked for',
  audited: 'the signatures of the author and of an audit by another key are asked for',
};

/** What `check` says of the records: the failures, the line of the summary, and the state of each requirement */
// @implements VERIFY-4
export interface VerificationReport {
  issues: SsotIssue[];
  /** The level with the signatures that it asks for, for the head of the summary */
  head: string;
  summary: string;
  level: VerificationLevel;
  /** The records, stale ones too, without a checked signature of their author */
  unsigned: number;
  requirements: VerificationResult[];
  /** The checked signatures of the records, for the check of the roles */
  signatures: readonly CheckedSignature[];
  /** The records whose requirement is not there any more, with whether the reason of its removal is recorded */
  removed: { id: string; file: string; recorded: boolean }[];
  /** The requirements that an audit reads first: changed since the last audit together with their code, without it, and removed */
  readFirst: { withCode: string[]; alone: string[]; removed: string[] };
  unseen: { places: number; files: number };
}

/** The changes, and the linked blocks, that a message lists; their number is given in any case */
// @implements VERIFY-4
const LISTED = 10;
// @implements VERIFY-7
const SIDE_NAMES: Readonly<Record<ChangedSide, string>> = { requirement: 'the requirement', design: 'the design', code: 'the code' };

/** The changes as a message lists them */
// @implements VERIFY-4
export const describeChanges = (changes: readonly VerificationChange[]): string[] =>
  changes.map(({ change, kind, unit, place }) => `${change} ${kind === 'heads' ? 'the head (imports) of ' : ''}${unit}${place === undefined ? '' : ` (${place})`}`);

/** A record of a requirement that was removed for a reason that it holds: nothing is left to compare */
// @implements VERIFY-7
export const isWithdrawn = ({ units, changes }: VerificationRecord): boolean => changes?.at(-1)?.to === null && Object.values(units).every((unit) => Object.keys(unit).length === 0);

/**
 * Compare the record of each requirement with what it is now. A requirement without a record, with one that was changed by hand or that is stale fails, each once, and so
 * does one without a signature that the `level` asks for: at `recorded` none, at `signed` that of the author, at `audited` that of an audit by another key too. A requirement that was itself changed or removed since its record fails for its reason and its basis too. `passed` are the requirements whose tests
 * have results that all passed, and `markedDocuments` is the number of the documents that implement an item by a mark, which no record holds. With `rolesSign`, the check of the roles says which signatures are missing (SIGNER-002), and this one does not say it again.
 */
// @implements VERIFY-4, VERIFY-7, VERIFY-9
export function checkVerification(
  ssot: SsotSpecs,
  inventory: SsotInventory | undefined,
  { rootDir, dir, level, passed, rolesSign, markedDocuments }: { rootDir: string; dir: string; level: VerificationLevel; passed: () => ReadonlySet<string>; rolesSign: boolean; markedDocuments: number },
): VerificationReport {
  const issues: SsotIssue[] = [];
  const error = reporterOf(issues);
  if ((inventory?.scanned.length ?? 0) + (inventory?.wholeFiles.length ?? 0) === 0) error('VERIFY-005', 'No code was read for the records of the verification: write its globs in fragments');
  /** The records that are what speckeeper wrote */
  const history = new Map<string, VerificationRecord>();
  const signatures: CheckedSignature[] = [];
  const requirements = [...verificationUnits(ssot, inventory)].map(([id, current]): VerificationResult => {
    const path = recordPath(dir, VERIFICATION_CHECK, id);
    const file = projectPath(rootDir, path);
    const read = readVerification(path);
    const none = { changes: [], sides: [], linked: [] };
    if (read === undefined) return { id, file, state: 'missing', ...none };
    if ('problem' in read) return { id, file, state: 'damaged', ...none, problem: read.problem };
    if (read.record.target !== id) return { id, file, state: 'damaged', ...none, problem: `it is the record of ${read.record.target}` };
    history.set(id, read.record);
    const own = checkedSignatures(read.record);
    signatures.push(...own);
    const basis = ssot.items.get(id)!.basisKinds.some((kind) => kind !== 'none');
    return { id, file, ...assessVerification(read.record, current, own, () => ({ testsPassed: passed().has(id), basis })) };
  });

  const listed = (texts: readonly string[]): string => [...texts.slice(0, LISTED), ...(texts.length > LISTED ? [`and ${texts.length - LISTED} more`] : [])].join('; ');
  for (const { id, state, file, changes, sides, linked, problem } of requirements) {
    if (state === 'missing') error('VERIFY-001', `The requirement has no record of its verification (${file})`, id);
    if (state === 'damaged') error('VERIFY-003', `The record of the verification was changed by hand: ${problem} (${file})`, id);
    if (state === 'unsigned' && level !== 'recorded' && !rolesSign) error('VERIFY-004', `The record of the verification has no signature that is checked (${file})`, id);
    if (state === 'unverified' && level === 'audited') {
      const { audit } = signaturesOf(history.get(id)!, signatures);
      if (audit === 'none' && !rolesSign) error('VERIFY-006', `The record of the verification has no checked signature of an audit (${file})`, id);
      if (audit === 'own') error('VERIFY-006', `The record of the verification was audited by no other key than one of its authors (${file})`, id);
    }
    if (state !== 'stale') continue;
    error('VERIFY-002', `The requirement awaits review, as ${sides.map((side) => SIDE_NAMES[side]).join(' and ')} changed since the record (${file}): ${listed(describeChanges(changes))}${linked.length === 0 ? '' : `. Linked: ${listed(linked)}`}`, id);
    const own = changes.filter(({ kind, unit }) => kind === 'commitments' && unit.startsWith(`${id} `));
    if (own.length > 0) error('CHANGE-001', `The requirement was changed since its record (${file}), and the reason and the basis of the change are not recorded: ${listed(describeChanges(own))}`, id);
  }
  const there = new Set(requirements.map((requirement) => requirement.id));
  const removed = listCheckFiles(dir, '.yaml').filter(({ check, target }) => check === VERIFICATION_CHECK && !there.has(target)).map(({ target: id, path }) => {
    const file = projectPath(rootDir, path);
    const read = readVerification(path)!;
    if ('problem' in read) error('VERIFY-003', `The record of the verification was changed by hand: ${read.problem} (${file})`, id);
    const recorded = 'record' in read && isWithdrawn(read.record);
    if ('record' in read && !recorded) error('CHANGE-002', `The requirement was removed since its record (${file}), and the reason and the basis of the removal are not recorded`, id);
    return { id, file, recorded };
  });

  const of = (state: VerificationState): number => requirements.filter((requirement) => requirement.state === state).length;
  // Of each requirement, the changes since its record and those that its record was renewed for: no audit has read them yet, as none is recorded
  const changedWith = (code: boolean): string[] => requirements.filter(({ id, sides }) => {
    const changes = history.get(id)?.changes ?? [];
    const own = changes.filter(({ side }) => side === 'requirement').map(({ at }) => changes.some((change) => change.side === 'code' && change.at === at));
    return [...own, ...(sides.includes('requirement') ? [sides.includes('code')] : [])].includes(code);
  }).map(({ id }) => id);
  const readFirst = { withCode: changedWith(true), alone: changedWith(false), removed: removed.map(({ id }) => id) };
  const counted = (ids: string[]): string => `${ids.length}${ids.length === 0 ? '' : ` (${ids.join(', ')})`}`;
  const unseenIn = (inventory?.scanned ?? []).map((source) => source.unseen()).filter((places) => places > 0);
  const unseen = { places: unseenIn.reduce((sum, places) => sum + places, 0), files: unseenIn.length };
  const summary =
    `Verification: requirements ${requirements.length}; verified ${of('verified')}, not verified yet (no audit, no passed test or no basis) ${of('unverified')}, without a signature ${of('unsigned')}, ` +
    `awaiting review ${of('stale')}, changed by hand ${of('damaged')}, without a record ${of('missing')}\n` +
    `  Code that no record tells a change of (outside the blocks, and imports that no name ties to one): ${unseen.places} places in ${unseen.files} files${markedDocuments === 0 ? '' : `; documents that implement an item by a mark: ${markedDocuments}`}\n` +
    `  To be read first by an audit: requirements changed together with their code ${counted(readFirst.withCode)}, changed without it ${counted(readFirst.alone)}, removed ${counted(readFirst.removed)}`;
  const unsigned = [...history.values()].filter((record) => !signaturesOf(record, signatures).author).length;
  const head = `Verification level: ${level} (${ASKED[level]}: ${unsigned} of ${requirements.length} requirements have a record without the signature of its author)`;
  return { issues, head, summary, level, unsigned, requirements, signatures, removed, readFirst, unseen };
}

/** The folder of the records: relative to the root of the project, or an absolute path, which may be outside it */
// @implements VERIFY-5
export const recordDir = (dir: string | undefined, rootDir: string): string => resolve(rootDir, dir ?? 'review');
