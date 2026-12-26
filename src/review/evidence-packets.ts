/**
 * The packets of the verification: what `review --emit` gives for each evidence that a requirement lacks, and the evidence that `review ingest` makes of the answer. A
 * requirement is taken as it is when the answer is read, and only when that is what the packet was of.
 *
 * It writes no requirement, design, code or test, and it does not judge whether a change makes a requirement weaker: it asks for the reason and the basis of every change of
 * an approved one. It signs nothing, so every evidence that it makes is one without a signature.
 */
import { resolve } from 'node:path';
import { z } from 'zod';
import { stringify } from 'yaml';
import { compareStrings } from '../core/model.js';
import { projectPath } from '../core/ssot-names.js';
import type { SsotInventory } from '../core/ssot-inventory.js';
import type { SsotSpecs } from '../core/ssot-specs.js';
import { canonicalJson, sha256 } from '../utils/canonical.js';
import { VERSION } from '../utils/version.js';
import { changesSince, codeLines, describeChanges, premisesSince, type JudgedRequirement } from './conformance-check.js';
import { ssotTraceContext } from './context.js';
import { BasisSchema, evidenceState, REMOVED, type AuditEvidence, type Evidence, type EvidenceState, type ImpactEvidence } from './evidence.js';
import type { ContextResult, ReviewRegistry } from './types.js';

/** The ID of the check of the verification in the packets: the name of their folder */
// @implements EVIDENCE-2
export const VERIFICATION_CHECK = 'verification';

/** A packet of a requirement: one for each kind of evidence. Those of the kind `impact` whose change is the same share one file, and may share one answer (`readImpact`) */
// @implements EVIDENCE-2
export interface VerificationPacket {
  check: { id: typeof VERIFICATION_CHECK };
  kind: Evidence['kind'];
  target: { id: string };
  /** The requirement lacks the evidence */
  due: boolean;
  /** The path of the file in the folder of the packets, and that of the answer without its ending */
  file: string;
  answer: string;
  packet: { text: string; hash: string };
  judged: JudgedRequirement;
}

/** What the packets are made of */
// @implements EVIDENCE-2
interface Context {
  specs: SsotSpecs;
  inventory: SsotInventory | undefined;
  registry: ReviewRegistry;
}

/** The packets of each requirement, in the order of the SSOT: of an audit and of who made it always, of the impact of a change when it is to be judged */
// @implements EVIDENCE-2, CONFORM-4
export function verificationPackets(judged: readonly JudgedRequirement[], context: Context): VerificationPacket[] {
  const impacts = new Map<string, JudgedRequirement[]>();
  for (const each of judged) if (each.conformance.base !== undefined) impacts.set(impactHash(each), [...(impacts.get(impactHash(each)) ?? []), each]);
  return judged.flatMap((each) => {
    const { id, conformance: { lacks } } = each;
    const packet = (kind: Evidence['kind'], due: boolean, file: string, hash: string, text: () => string): VerificationPacket => ({
      check: { id: VERIFICATION_CHECK }, kind, target: { id }, due, file: `${VERIFICATION_CHECK}/${file}.packet.md`, answer: `${VERIFICATION_CHECK}/${id}.${kind}`, judged: each,
      // most runs write a few of the packets only
      packet: { hash, get text() { return text(); } },
    });
    const hash = now(each).value ?? sha256(canonicalJson(REMOVED));
    const authored = packet('authored', lacks.some((lack) => lack === 'authored' || lack === 'change-reason' || lack === 'removal-reason'), `${id}.authored`, hash, () => authoredText(each, hash, context));
    if (each.state === undefined) return [authored];
    const audit = packet('audit', lacks.includes('audit') || lacks.includes('returned'), `${id}.audit`, hash, () => auditText(each, hash, context));
    if (!lacks.includes('impact')) return [authored, audit];
    const change = impactHash(each);
    return [authored, audit, packet('impact', true, sharedName(change), change, () => impactText(impacts.get(change)!, change, context))];
  });
}

// @implements EVIDENCE-2
const now = ({ state }: JudgedRequirement): EvidenceState => (state === undefined ? REMOVED : evidenceState(state));

/**
 * What changed of the premises since the approved state, by the kinds, and of the code by its blocks when they are told: the part of an evidence of the kind `impact` that is the same for each
 * requirement of a packet
 */
// @implements CONFORM-4, CONFORM-5
function impactChanges(judged: JudgedRequirement): ImpactEvidence['changes'] {
  const [before, after] = [judged.conformance.base!.state, now(judged)];
  const reading = (state: EvidenceState): string => sha256(canonicalJson(state.reading));
  return premisesSince(before, after).flatMap((input) => {
    const kind = input as keyof EvidenceState['premises'];
    if (kind === 'code' && judged.code !== undefined && judged.code.changes.length > 0) return judged.code.changes.map(({ unit, from, to }) => ({ input: unit, from, to })).sort((a, b) => compareStrings(a.input, b.input));
    return [kind in after.premises ? { input, from: before.premises[kind] ?? null, to: after.premises[kind] ?? null } : { input, from: reading(before), to: reading(after) }];
  });
}

// @implements CONFORM-4
const hashOf = (changes: ImpactEvidence['changes']): string => sha256(canonicalJson({ kind: 'impact', changes }));
// @implements CONFORM-4
const impactHash = (judged: JudgedRequirement): string => hashOf(impactChanges(judged));

/** The name of the packet, and of the answer for several, of a change, without the endings */
// @implements EVIDENCE-2
const sharedName = (hash: string): string => `impact-${hash.slice('sha256:'.length, 'sha256:'.length + 16)}`;
/** The requirement that an answer of the kind `impact` is of, by its name; none for one for several, which names them itself */
// @implements EVIDENCE-2
const ownerOf = (name: string): string | undefined => /^(.+)\.impact$/.exec(name)?.[1];
/** Whether the name of an answer is that of one of the kind `impact`, for one requirement or for several */
// @implements EVIDENCE-2
export const isImpactAnswer = (check: string, name: string): boolean => check === VERIFICATION_CHECK && (ownerOf(name) !== undefined || /^impact-[0-9a-f]{16}$/.test(name));

/** The requirement and the items that reach it, each with the blocks of code and the tests that name it; the paths of the other files that are tied to it; and what it rests on */
// @implements EVIDENCE-2
function contextOf({ id, state, sources }: JudgedRequirement, { specs, inventory, registry }: Context): string[] {
  const specIds = [...new Set([id, ...Object.keys(state!.promises).map((unit) => unit.split(' ', 1)[0]!)])];
  const files = (inventory?.itemFiles ?? []).flatMap(({ path, role, items }) => {
    const own = items.filter((item) => specIds.includes(item)).sort(compareStrings);
    return own.length === 0 ? [] : [`- ${path} (${role}; ${own.join(', ')})`];
  });
  return [
    '## Context',
    (ssotTraceContext().build({ id, specIds }, registry) as ContextResult).body.trimEnd(),
    ...(files.length === 0 ? [] : ['', '## Other files', 'These files are tied to the requirement too, or are read by its tests, so read them as well: their text is not in this packet.', ...files.sort(compareStrings)]),
    ...restsOn(sources!.items, specs),
    '',
  ];
}

/** The items that a requirement rests on, as they are written */
// @implements EVIDENCE-2
const restsOn = (items: readonly string[], specs: SsotSpecs): string[] => (items.length === 0 ? [] : ['', '## What it rests on', stringify(items.map((id) => specs.items.get(id)!.fields), { lineWidth: 0 }).trimEnd()]);

// @implements EVIDENCE-2
const answerHead = (hash: string): string[] => [
  '## Answer', 'Write this YAML to the path `result` of index.yaml. It answers for what the packet holds: after another change, write the packets again.', '```yaml', `packetHash: ${hash}`,
];

/** The changes since the approved state that differs least from that of now, as a packet lists them */
// @implements EVIDENCE-2
function changedText(judged: JudgedRequirement): string[] {
  const since = changesSince(judged);
  const approval = judged.evidence.find(({ name }) => name === since?.file)?.evidence;
  const changes = since === undefined ? ['There is no approved state yet.'] : [...describeChanges(since.changes), ...premisesSince(approval!.state, now(judged)).map((kind) => `changed ${kind}`), ...codeLines(judged)].map((change) => `- ${change}`);
  return ['## Changed since the approved state', ...(changes.length === 0 ? ['Nothing.'] : changes), ''];
}

// @implements EVIDENCE-2
function auditText(judged: JudgedRequirement, hash: string, context: Context): string {
  const { id, evidence, conformance: { open } } = judged;
  const bad = evidence.filter(({ name }) => open.includes(name)).map(({ name, evidence: each }) => `- ${name}: ${(each as AuditEvidence | ImpactEvidence).result}${each.note === undefined ? '' : `. ${each.note}`}`);
  return [
    '# Verification packet: audit', '', `## Requirement: ${id}`,
    'Read the requirement against the design, the code and the tests that are tied to it. Approve it only when they agree, and return it when they do not. ' +
      'Take a difference for a fault of the code first: a requirement is not rewritten to fit the code.',
    '',
    ...changedText(judged),
    ...(bad.length === 0 ? [] : ['## Bad results without an answer', 'An approval answers them: it says that what they found is settled. Take a name out of `answers` when it is not.', ...bad, '']),
    ...contextOf(judged, context),
    ...answerHead(hash),
    'result:            # approved or returned',
    ...(open.length === 0 ? ['answers: []'] : ['answers:', ...open.map((name) => `  - ${name}`)]),
    '# note:            # what was seen; write it for a returned one',
    '```', '',
  ].join('\n');
}

/** Whether a changed or removed requirement lacks its reason */
// @implements CONFORM-1
const asksForReason = ({ conformance: { lacks } }: JudgedRequirement): boolean => lacks.includes('change-reason') || lacks.includes('removal-reason');

// @implements EVIDENCE-2
function authoredText(judged: JudgedRequirement, hash: string, context: Context): string {
  const { id, state, conformance: { latest, unreasoned } } = judged;
  return [
    '# Verification packet: authored', '', `## Requirement: ${id}`,
    state === undefined ? 'The requirement is not in the SSOT any more, and its evidence is still there.' : 'You made what this packet holds, or changed it. Correct what differs between the requirement, the design, the code and the tests before you answer.',
    ...(unreasoned.length === 0 ? [] : [`These were changed after an approval, without a reason: ${unreasoned.join(', ')}.`]),
    '',
    ...changedText(judged),
    ...(state === undefined ? [] : contextOf(judged, context)),
    ...answerHead(hash),
    ...(latest.length === 0 ? ['from: []           # it is the first'] : ['from:              # what it was made of', ...latest.map((name) => `  - ${name}`)]),
    ...(asksForReason(judged)
      ? [
          `reason:            # why the requirement was ${state === undefined ? 'removed' : 'changed'}`,
          'basis:             # where the decision is written; a path of the code or the tests of this project is none',
          '  - { kind: decision, ref: , note: }   # decision, standard or record',
        ]
      : []),
    '# requests: []     # the numbers of the requests',
    '```', '',
  ].join('\n');
}

// @implements EVIDENCE-2, CONFORM-4
function impactText(judged: readonly JudgedRequirement[], hash: string, { specs }: Context): string {
  const items = [...new Set(judged.flatMap(({ sources }) => sources!.items))].sort(compareStrings);
  return [
    '# Verification packet: impact', '',
    'What these requirements rest on changed since an audit approved them, and they did not change themselves. Tell for each whether the change leaves what was approved as it was (`unaffected`), or asks for a new audit (`reaudit`).',
    '', '## Changed', ...impactChanges(judged[0]!).map(({ input, from, to }) => `- ${input}: ${from ?? 'none'} -> ${to ?? 'none'}`), '',
    ...judged.flatMap((each) => {
      const { id, sources } = each;
      const ways = codeLines(each);
      const { name, description } = specs.items.get(id)!.fields as { name?: string; description?: string };
      return [
        `## Requirement: ${id}`, ...[name, description].filter((text) => text !== undefined), 'Its code and its tests:', ...[...sources!.blocks.values()].map((block) => `- ${block.place} ${block.name}`),
        ...(ways.length === 0 ? [] : ['The way from each changed block to it:', ...ways.map((way) => `- ${way}`)]),
        ...(sources!.items.length === 0 ? [] : [`It rests on: ${sources!.items.join(', ')}`]), ...(sources!.data.length === 0 ? [] : [`Its tests read: ${sources!.data.join(', ')}`]), '',
      ];
    }),
    ...restsOn(items, specs).slice(1), '',
    ...answerHead(hash),
    ...IMPACT_RESULT,
    '```', '',
    ...(judged.length === 1 ? [] : [
      '## One answer for several requirements',
      `When the result and the reason are the same for several of these requirements, one answer is enough for them. Write this YAML to \`${VERIFICATION_CHECK}/${sharedName(hash)}.result.yaml\`, in the folder of index.yaml. ` +
        'It is of the requirements that it names, each by its ID, and of no other: a name that is not in this list fails, and a requirement that is left out stays to be judged.',
      '```yaml', `packetHash: ${hash}`,
      'requirements:      # each one that the answer is of, by its ID. Take out those that need another answer', ...judged.map(({ id }) => `  - ${id}`),
      ...IMPACT_RESULT,
      '```', '',
    ]),
  ].join('\n');
}

// @implements EVIDENCE-2
const IMPACT_RESULT: readonly string[] = ['result:            # unaffected or reaudit', '# note:            # why'];

// @implements EVIDENCE-2
const text = z.string().trim().min(1);
/** The answer to a packet, by its kind: what it answers, and what it found or who made it */
// @implements EVIDENCE-2
const ANSWERS = {
  audit: z.object({ packetHash: z.string(), result: z.enum(['approved', 'returned']), answers: z.array(text), note: text.optional() }).strict(),
  impact: z.object({ packetHash: z.string(), result: z.enum(['unaffected', 'reaudit']), note: text.optional() }).strict(),
  authored: z.object({ packetHash: z.string(), from: z.array(text), reason: text.optional(), basis: z.array(BasisSchema).min(1).optional(), requests: z.array(text).optional(), note: text.optional() }).strict(),
} as const;

/** The answer to a packet of the kind `impact` for the requirements that it names */
// @implements EVIDENCE-2
const ANSWER_FOR_SEVERAL = ANSWERS.impact.extend({ requirements: z.array(text).min(1) });

/** An answer of the kind `impact` as one answer for each of its requirements, which `evidenceOf` reads as any other */
// @implements EVIDENCE-2
export interface ImpactAnswer {
  answers: { packet: VerificationPacket; value: object }[];
  /** The number of the requirements that have this judgment already */
  already: number;
  /** The requirements that the packet has and an answer for several does not name */
  left: string[];
}

/**
 * Takes an answer of the kind `impact` apart by its requirements, those that it names or the one of its name, or tells why nothing of it is taken: one is there that the packet does not have. A requirement that has a judgment of the same change already has no
 * packet any more, and is one of it still, so that an answer that is corrected or made longer can be taken again.
 */
// @implements EVIDENCE-2
export function readImpact(name: string, value: unknown, packets: readonly VerificationPacket[]): ImpactAnswer | { problem: string } {
  const owner = ownerOf(name);
  const parsed = owner === undefined ? ANSWER_FOR_SEVERAL.safeParse(value) : ANSWERS.impact.transform((own) => ({ ...own, requirements: [owner] })).safeParse(value);
  if (!parsed.success) return { problem: z.prettifyError(parsed.error) };
  const { requirements, ...answer } = parsed.data;
  const awaiting = new Map(packets.filter(({ kind, packet }) => kind === 'impact' && packet.hash === answer.packetHash).map((packet) => [packet.target.id, packet]));
  const before = new Map(packets.filter(({ kind, target }) => kind === 'audit' && !awaiting.has(target.id)).map(({ target, judged }) => [target.id, judgmentsOf(judged, answer.packetHash)] as const).filter(([, results]) => results.length > 0));
  if (awaiting.size + before.size === 0) return { problem: `answers packet ${answer.packetHash}, which no requirement awaits now` };
  const named = [...new Set(requirements)];
  const other = named.filter((id) => !awaiting.has(id) && !before.has(id));
  if (other.length > 0) return { problem: `${other.join(', ')} is not one of the requirements of this packet (${[...awaiting.keys(), ...before.keys()].sort(compareStrings).join(', ')})` };
  const turned = named.find((id) => before.get(id)?.includes(answer.result) === false);
  if (turned !== undefined) return { problem: `${turned} was judged as ${before.get(turned)!.join(' and ')} before: leave it out, as only an audit changes that (review --emit <dir> --force)` };
  return {
    answers: named.flatMap((id) => { const packet = awaiting.get(id); return packet === undefined ? [] : [{ packet, value: answer }]; }),
    already: named.filter((id) => before.has(id)).length, left: owner === undefined ? [...awaiting.keys()].filter((id) => !named.includes(id)) : [],
  };
}

/** The results of the judgments of a change that a requirement has in its state of now */
// @implements EVIDENCE-2
const judgmentsOf = (judged: JudgedRequirement, hash: string): string[] => {
  const { value } = now(judged);
  return [...new Set(judged.evidence.flatMap(({ evidence }) => (evidence.kind === 'impact' && evidence.state.value === value && hashOf(evidence.changes) === hash ? [evidence.result] : [])))];
};

/** What an evidence is written with */
// @implements EVIDENCE-2
export interface WrittenWith {
  recordedAt: string;
  commit: string | undefined;
  /** The folder that a path of a basis is relative to */
  rootDir: string;
  inventory: SsotInventory | undefined;
}

/**
 * The evidence of an answer, or why it is none. An evidence stays for good, so one that would settle nothing is not made: without the reason and the basis of a changed or
 * removed requirement, with a basis that is only the code or the tests, or with the name of a file that is not there. Nor is one with a reason that nothing asks for: of the texts of
 * a requirement one is allowed to have none, and with a reason for the first text that would be a later one.
 */
// @implements EVIDENCE-2, CONFORM-1, REVIEW-1216
export function evidenceOf({ kind, target, packet, judged }: VerificationPacket, value: unknown, { recordedAt, commit, rootDir, inventory }: WrittenWith): { evidence: Evidence } | { problem: string } {
  const parsed = ANSWERS[kind].safeParse(value);
  if (!parsed.success) return { problem: z.prettifyError(parsed.error) };
  const { packetHash } = parsed.data;
  if (packetHash !== packet.hash) return { problem: `answers packet ${packetHash}, the current packet is ${packet.hash}` };
  const { note } = parsed.data;
  const common = { target: target.id, state: now(judged), tool: VERSION, recordedAt, ...(commit === undefined ? {} : { commit }), ...(note === undefined ? {} : { note }) };
  const names = new Set(judged.evidence.map(({ name }) => name));
  const unfound = (of: readonly string[]): string | undefined => of.find((name) => !names.has(name));

  if (kind === 'impact') return { evidence: { kind, ...common, from: judged.conformance.base!.state.value!, result: (parsed.data as z.infer<typeof ANSWERS.impact>).result, changes: impactChanges(judged) } };
  if (kind === 'audit') {
    const { result, answers } = parsed.data as z.infer<typeof ANSWERS.audit>;
    const gone = unfound(answers);
    return gone === undefined ? { evidence: { kind, ...common, result, answers } } : { problem: `answers names ${gone}, which is no evidence of ${target.id}` };
  }
  const { from, reason, basis, requests } = parsed.data as z.infer<typeof ANSWERS.authored>;
  const gone = unfound(from);
  if (gone !== undefined) return { problem: `from names ${gone}, which is no evidence of ${target.id}` };
  if (!asksForReason(judged)) {
    if (reason !== undefined || basis !== undefined) return { problem: 'no approved text of the requirement was changed without a reason: leave out the reason and the basis' };
  } else if (reason === undefined || basis === undefined) {
    return { problem: `the requirement was ${judged.state === undefined ? 'removed' : `changed after it was approved (${judged.conformance.unreasoned.join(', ')})`}: give the reason and the basis` };
  }
  if (basis?.every(onlyCode(rootDir, inventory)) === true) return { problem: `the basis of the change is only code or tests of the project (${basis.map(({ ref }) => ref).join(', ')}): name where the decision is written` };
  return { evidence: { kind, ...common, from, ...(reason === undefined ? {} : { reason }), ...(basis === undefined ? {} : { basis }), ...(requests === undefined || requests.length === 0 ? {} : { requests }) } };
}

/**
 * Whether a basis names only code of the project: a file that the inventory reads as code, tests, a helper of the tests or a generated file, or a folder of
 * which each tracked file is one. The path is compared after it is resolved, without a line after it. A path among other words, a glob, a list of lines
 * (`src/a.ts:3,5`) and a path with a version (`src/a.ts@abc123`) are not read as one.
 */
// @implements CONFORM-1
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
// @implements CONFORM-1
const pathOf = (ref: string): string =>
  ref.trim().replace(/^file:(?:\/\/(?=\/))?/i, '').replace(/#.*$/, '').replace(/:L?\d+(?:[-:]L?\d+)?$/i, '').replaceAll('\\', '/');
