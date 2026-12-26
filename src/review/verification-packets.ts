/**
 * The packets of the verification: what the author of a requirement, its design, its code and its tests is given for one requirement by `review --emit`, and the
 * record that `review ingest` makes of the answer. A requirement is taken as it is when the answer is read, and only when that is what the packet was of.
 *
 * It writes no requirement, design, code or test, and it does not judge whether a change makes a requirement weaker: it asks for the reason and the basis of
 * every change of one, and records them. It signs nothing, so every record that it makes is one without a signature.
 */
import { resolve } from 'node:path';
import { z } from 'zod';
import { compareStrings } from '../core/model.js';
import { projectPath } from '../core/ssot-names.js';
import type { SsotInventory } from '../core/ssot-inventory.js';
import type { SsotSpecs } from '../core/ssot-specs.js';
import { ssotTraceContext } from './context.js';
import {
  listCheckFiles, recordPath, unitsHash, VERIFICATION_CHECK, VerificationAnswerSchema, type RecordedChange, type VerificationRecord,
} from './record.js';
import type { ContextResult, ReviewRegistry } from './types.js';
import {
  changedSides, changedUnits, describeChanges, isWithdrawn, readVerification, verificationRecord, verificationUnits, type ChangedSide, type CurrentUnits, type VerificationChange,
} from './verification.js';

/** A requirement as a target of the check `verification`, or one that was removed and whose record is still there */
// @implements VERIFY-8
export interface VerificationTarget {
  check: { id: typeof VERIFICATION_CHECK };
  target: { id: string };
  recordFile: string;
  /** Its record is to be made: there is none, or the requirement is not what it says */
  due: boolean;
  /** Why its record cannot be renewed: it was changed by hand, so what the requirement was is not known */
  problem?: string;
  packet: { text: string; hash: string };
  /** What it is now; nothing for a removed one */
  current: CurrentUnits;
  removed: boolean;
  record?: VerificationRecord;
  changes: VerificationChange[];
  sides: ChangedSide[];
}

// @implements VERIFY-8
const NOTHING: CurrentUnits = { units: { commitments: {}, code: {}, tests: {}, heads: {} }, blocks: new Map() };

/** The requirements, in the order of the SSOT, and then those that were removed without a recorded reason */
// @implements VERIFY-7, VERIFY-8
export function verificationTargets(ssot: SsotSpecs, inventory: SsotInventory | undefined, registry: ReviewRegistry, dir: string): VerificationTarget[] {
  const units = verificationUnits(ssot, inventory);
  const targetOf = (id: string, current: CurrentUnits, removed: boolean): VerificationTarget => {
    const recordFile = recordPath(dir, VERIFICATION_CHECK, id);
    const read = readVerification(recordFile);
    const record = read !== undefined && 'record' in read ? read.record : undefined;
    const changes = record === undefined ? [] : changedUnits(record.units, current);
    const sides = changedSides(id, changes);
    const hash = unitsHash(id, current.units);
    return {
      check: { id: VERIFICATION_CHECK }, target: { id }, recordFile, current, removed, changes, sides,
      due: read === undefined || changes.length > 0,
      ...(read !== undefined && 'problem' in read ? { problem: read.problem } : {}),
      ...(record === undefined ? {} : { record }),
      packet: { hash, text: packetText(id, hash, removed ? undefined : contextOf(id, current, inventory, registry), record, changes, sides) },
    };
  };
  const removed = listCheckFiles(dir, '.yaml')
    .filter(({ check, target }) => check === VERIFICATION_CHECK && !units.has(target))
    .map(({ target }) => targetOf(target, NOTHING, true))
    .filter(({ record }) => record === undefined || !isWithdrawn(record));
  return [...[...units].map(([id, current]) => targetOf(id, current, false)), ...removed];
}

/** The requirement and the items that reach it, each with the blocks of code and the tests that name it, and the paths of the other files that the record holds */
// @implements VERIFY-8
function contextOf(id: string, { units }: CurrentUnits, inventory: SsotInventory | undefined, registry: ReviewRegistry): string {
  const specIds = [...new Set([id, ...Object.keys(units.commitments).map((unit) => unit.split(' ', 1)[0]!)])];
  const files = (inventory?.itemFiles ?? []).flatMap(({ path, role, items }) => {
    const own = items.filter((item) => specIds.includes(item)).sort(compareStrings);
    return own.length === 0 ? [] : [`- ${path} (${role}; ${own.join(', ')})`];
  });
  return [
    (ssotTraceContext().build({ id, specIds }, registry) as ContextResult).body.trimEnd(),
    ...(files.length === 0 ? [] : ['', '## Other files of the record', 'The record holds these files too, so read them as well: their text is not in this packet, and a change of one asks for a new record.', ...files.sort(compareStrings)]),
  ].join('\n');
}

// @implements VERIFY-8
function packetText(id: string, hash: string, context: string | undefined, record: VerificationRecord | undefined, changes: VerificationChange[], sides: ChangedSide[]): string {
  const removed = context === undefined;
  const ofRequirement = sides.includes('requirement');
  return [
    '# Verification packet',
    '',
    `## Requirement: ${id}`,
    removed
      ? 'The requirement is not in the SSOT any more, and its record is still there.'
      : 'You made what this packet holds, or changed it. Read the requirement against the design, the code and the tests that are tied to it, and correct what differs before you answer. ' +
        'Take a difference for a fault of the code first: a requirement is not rewritten to fit the code.',
    '',
    '## Changed since the record',
    ...(record === undefined ? ['There is no record yet.'] : changes.length === 0 ? ['Nothing.'] : describeChanges(changes).map((change) => `- ${change}`)),
    '',
    ...(removed ? [] : ['## Context', context.trimEnd(), '']),
    '## Answer',
    'Write this YAML to the path `result` of index.yaml. It answers for what the packet holds: after another change, write the packets again.',
    '```yaml',
    `packetHash: ${hash}`,
    ...(ofRequirement
      ? [
          `requirementChange:            # needed: the requirement was ${removed ? 'removed' : 'changed'}`,
          '  reason:                     # why',
          '  basis:                      # where the decision is written; a path of the code or the tests of this project is none',
          '    - { kind: decision, ref: , note: }   # decision, standard or record',
        ]
      : []),
    ...(ofRequirement && sides.includes('code') && !removed ? ['codeChange:                   # needed: the code changed as well', '  reason:                     # why the code changed, apart from the requirement'] : []),
    '```',
    '',
  ].join('\n');
}

/** What the change of a record is written with */
// @implements VERIFY-7
export interface ChangeContext {
  at: string;
  git: { gitHead: string | null; gitDirty: boolean | null };
  /** The folder that a path of a basis is relative to */
  rootDir: string;
  inventory: SsotInventory | undefined;
}

/**
 * The record of an answer, or why it is none. A change of the requirement needs its reason and a basis that is not only the code or the tests, and a change of
 * the code at the same time its own reason: a new text of the requirement does not settle a change of the code.
 */
// @implements VERIFY-7, VERIFY-8, REVIEW-1216
export function answerRecord(target: VerificationTarget, value: unknown, { at, git, rootDir, inventory }: ChangeContext): { record: VerificationRecord } | { problem: string } {
  const id = target.target.id;
  const parsed = VerificationAnswerSchema.safeParse(value);
  if (!parsed.success) return { problem: z.prettifyError(parsed.error) };
  const { packetHash, requirementChange, codeChange } = parsed.data;
  const { record: before, changes, sides, packet } = target;
  if (target.problem !== undefined) return { problem: `its record was changed by hand (${target.problem}): put the record back as speckeeper wrote it first` };
  if (packetHash !== packet.hash) return { problem: `answers packet ${packetHash}, the current packet is ${packet.hash}` };
  if (before !== undefined && changes.length === 0 && before.signatures.length > 0) return { problem: 'its record is current and signed' };

  const of = (own: boolean): VerificationChange[] => changes.filter(({ kind }) => (kind === 'commitments') === own);
  const requirementChanged = sides.includes('requirement');
  const codeChanged = sides.includes('code') && !target.removed;
  if (requirementChanged && requirementChange === undefined) {
    const own = describeChanges(changes.filter(({ kind, unit }) => kind === 'commitments' && unit.startsWith(`${id} `)));
    return { problem: `the requirement was ${target.removed ? 'removed' : 'changed'} since its record (${own.join('; ')}): requirementChange has to give the reason and the basis` };
  }
  if (!requirementChanged && requirementChange !== undefined) return { problem: 'requirementChange is given, and the requirement is what its record says' };
  if (requirementChange !== undefined && requirementChange.basis.every(onlyCode(rootDir, inventory))) {
    return { problem: `the basis of the change is only code or tests of the project (${requirementChange.basis.map(({ ref }) => ref).join(', ')}): name where the decision is written` };
  }
  if (requirementChanged && codeChanged && codeChange === undefined) return { problem: 'the code changed as well as the requirement: codeChange has to give the reason of the change of the code' };
  if (!codeChanged && codeChange !== undefined) return { problem: 'codeChange is given, and the code is what its record says' };

  const entry = (side: RecordedChange['side'], own: VerificationChange[]) => ({
    side, from: unitsHash(id, before!.units), to: target.removed ? null : packet.hash,
    changedInputs: own.map(({ kind, unit }) => ({ input: `${kind}:${unit}`, from: before!.units[kind][unit] ?? null, to: target.current.units[kind][unit] ?? null })),
  });
  const added: RecordedChange[] = [
    ...(requirementChange === undefined ? [] : [{ ...entry('requirement', target.removed ? changes : of(true)), ...requirementChange, at, ...git }]),
    ...(codeChange === undefined ? [] : [{ ...entry('code', of(false)), ...codeChange, at, ...git }]),
  ];
  return { record: verificationRecord(id, target.current, at, [...(before?.changes ?? []), ...added]) };
}

/**
 * Whether a basis names only code of the project: a file that the inventory reads as code, tests, a helper of the tests or a generated file, or a folder of
 * which each tracked file is one. The path is compared after it is resolved, without a line after it. A path among other words, a glob, a list of lines
 * (`src/a.ts:3,5`) and a path with a version (`src/a.ts@abc123`) are not read as one.
 */
// @implements VERIFY-7
function onlyCode(rootDir: string, inventory: SsotInventory | undefined): (basis: { ref: string }) => boolean {
  const helpers = (inventory?.itemFiles ?? []).filter(({ role }) => role === 'testSupport' || role === 'generated');
  const code = new Set([...(inventory?.scanned ?? []), ...(inventory?.wholeFiles ?? []), ...helpers].map(({ path }) => path));
  return ({ ref }) => {
    const path = projectPath(rootDir, resolve(rootDir, pathOf(ref)));
    const inside = [...(inventory?.tracked ?? [])].filter((file) => file.startsWith(`${path}/`));
    return code.has(path) || (inside.length > 0 && inside.every((file) => code.has(file)));
  };
}

/** The path that a reference names: without the scheme `file:`, an anchor, or the lines after it (`:2`, `:2-4`, `:L2`) */
// @implements VERIFY-7
const pathOf = (ref: string): string =>
  ref.trim().replace(/^file:(?:\/\/(?=\/))?/i, '').replace(/#.*$/, '').replace(/:L?\d+(?:[-:]L?\d+)?$/i, '').replaceAll('\\', '/');
