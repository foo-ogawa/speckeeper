/**
 * What `check` says of the verification of the requirements (`ssot.verification`): each requirement is judged from its state, its evidence and the results of its tests
 * (src/review/conformance.ts), under the policy of the settings and of the level of strictness that it names.
 *
 * It reads the evidence files and writes none. What a requirement lacks is a failure, once for each lack; one that another check says already is not said again.
 */
import { join } from 'node:path';
import { compareStrings } from '../core/model.js';
import type { TestedState } from '../core/result-target.js';
import type { SsotInventory } from '../core/ssot-inventory.js';
import { reporterOf, type SsotIssueCode } from '../core/ssot-issues.js';
import { projectPath } from '../core/ssot-names.js';
import type { SsotIssue, SsotSettings, SsotSpecs, TestedRequirement } from '../core/ssot-specs.js';
import type { CheckReport } from '../generated/types.js';
import { assessConformance, changedPremises, DEFAULT_POLICY, readOtherwise, type Conformance, type Lack, type VerificationLevel, type VerificationPolicy } from './conformance.js';
import { changedCode, describeWay, type ChangedCode } from './changed-code.js';
import { evidenceState, evidenceTargets, readEvidence, REMOVED, type AuditEvidence, type EvidenceState, type NamedEvidence } from './evidence.js';
import { checkedSignatures, type CheckedSignature } from './signatures.js';
import { stateValue, subjectValue, type ProjectStates, type RequirementState, type StateSources } from './state.js';

/** The folder of the evidence in that of the review, which may be outside the project */
// @implements EVIDENCE-1
export const evidenceDir = (reviewDir: string): string => join(reviewDir, 'evidence');

/** What a requirement is judged by: the values of `verification`, with those of the level that it names in their place */
// @implements CONFORM-2
export interface Rule {
  level: VerificationLevel;
  policy: VerificationPolicy;
  /** The level of strictness that it names */
  rigor?: string;
  /** The level that it names is not in the settings: it is judged by `verification` alone, and fails */
  unknown: boolean;
}

/** A requirement with its evidence and what it lacks; one that is not in the SSOT any more and has evidence has no state */
// @implements CONFORM-1
export interface JudgedRequirement {
  id: string;
  state?: RequirementState;
  sources?: StateSources;
  evidence: NamedEvidence[];
  problems: { name: string; problem: string }[];
  signatures: ReadonlyMap<string, CheckedSignature>;
  rule: Rule;
  conformance: Conformance;
  /** With a change of the code that it rests on: which code, when the commit of the approved state tells it (`withChangedCode`) */
  code?: ChangedCode;
}

// @implements CONFORM-2
function ruleOf({ verification, rigor = {} }: SsotSettings, name: string | undefined): Rule {
  const known = name === undefined || Object.hasOwn(rigor, name);
  const own = name === undefined || !known ? undefined : rigor[name]!.verification;
  return {
    level: own?.level ?? verification!.level, policy: { ...DEFAULT_POLICY, ...verification!.policy, ...own?.policy },
    ...(name === undefined ? {} : { rigor: name }), unknown: !known,
  };
}

/** Judges each requirement, and each that is gone and has evidence. `tested` are the results of their tests; without them, no test is asked for (the packets of the review) */
// @implements CONFORM-1
export function judgeRequirements(specs: SsotSpecs, { states, sources }: ProjectStates, settings: SsotSettings, dir: string, tested?: ReadonlyMap<string, TestedRequirement>): JudgedRequirement[] {
  return [...states.keys(), ...evidenceTargets(dir).filter((id) => !states.has(id))].map((id) => {
    const state = states.get(id);
    const { evidence, problems } = readEvidence(dir, id);
    const signatures = checkedSignatures(evidence);
    const rule = ruleOf(settings, specs.items.get(id)?.fields['rigor'] as string | undefined);
    const tests = tested === undefined ? 'passed' : (tested.get(id)?.outcome ?? 'none');
    const assessed = assessConformance({ target: id, state, evidence, signatures, tests, level: rule.level, policy: rule.policy });
    const conformance: Conformance = rule.unknown ? { ...assessed, conforms: false, lacks: [...assessed.lacks, 'rigor'] } : assessed;
    return { id, ...(state === undefined ? {} : { state, sources: sources.get(id)! }), evidence, problems, signatures, rule, conformance };
  });
}

/** The requirements that lack an audit or a judgment, with the code that they rest on and that changed since the approved state (src/review/changed-code.ts) */
// @implements CONFORM-5
export async function withChangedCode(requirements: readonly JudgedRequirement[], at: { rootDir: string; configFile: string | undefined }): Promise<JudgedRequirement[]> {
  const compared = requirements.flatMap((judged) => {
    const { id, state, sources } = judged;
    const approved = approvalOf(judged);
    return state === undefined || approved === undefined || !changedPremises(approved.state, evidenceState(state)).includes('code') ? [] : [{ id, sources: sources!, approved }];
  });
  const found = compared.length === 0 ? new Map<string, ChangedCode>() : await changedCode(compared, at);
  return requirements.map((judged) => ({ ...judged, ...(found.has(judged.id) ? { code: found.get(judged.id)! } : {}) }));
}

/** The approved state that a change of the premises is told from: that of a judgment of the impact, or the nearest one with the same subject; none when nothing is lacking */
// @implements CONFORM-5
function approvalOf(judged: JudgedRequirement): AuditEvidence | undefined {
  const { conformance: { base, lacks }, evidence } = judged;
  if (base !== undefined || !lacks.includes('audit')) return base;
  const since = changesSince(judged);
  return since === undefined || since.sides.length > 0 ? undefined : (evidence.find(({ name }) => name === since.file)!.evidence as AuditEvidence);
}

/** The lines of the changed code below a failure, and in a packet: by which way each block is reached */
// @implements CONFORM-5
export function codeLines({ id, code }: JudgedRequirement): string[] {
  if (code === undefined) return [];
  const { changes, typescript } = code;
  return [
    ...changes.slice(0, LISTED).map((change) => describeWay(change, id)), ...(changes.length > LISTED ? [`and ${changes.length - LISTED} more changed blocks`] : []),
    ...(typescript === undefined ? [] : [`typescript ${typescript.from} -> ${typescript.to}: the callees may be told otherwise`]),
  ];
}

/** One unit of the promises or the blocks that differs from what an evidence says */
// @implements CONFORM-2
export interface UnitChange {
  change: 'changed' | 'added' | 'removed';
  unit: string;
  /** `<file>:<line>` of a block that is there now */
  place?: string;
}

// @implements CONFORM-2
export function changedUnits(before: Record<string, string>, now: Record<string, string>, blocks?: StateSources['blocks']): UnitChange[] {
  return [...new Set([...Object.keys(before), ...Object.keys(now)])].sort(compareStrings).flatMap((unit): UnitChange[] => {
    if (before[unit] === now[unit]) return [];
    const change = before[unit] === undefined ? 'added' : now[unit] === undefined ? 'removed' : 'changed';
    const place = blocks?.get(unit)?.place;
    return [{ change, unit, ...(place === undefined ? {} : { place }) }];
  });
}

/** The changes as a message or a packet lists them */
// @implements CONFORM-2
export const describeChanges = (changes: readonly UnitChange[]): string[] =>
  changes.map(({ change, unit, place }) => `${change} ${unit.replace(/^(.*)#<head>$/, 'the head (imports) of $1')}${place === undefined ? '' : ` (${place})`}`);

/** What changed since an approved state: the requirement itself, its design, the code with its tests, and what they rest on */
// @implements CONFORM-2
export interface ChangesSince {
  file: string;
  sides: ('the requirement' | 'the design' | 'the code')[];
  changes: UnitChange[];
  /** The blocks of the items whose promises changed; of the requirement itself, all blocks: `<file>:<line> <name>` */
  linked: string[];
}

/** The changes since the approved state that differs least from that of now; none without an approval */
// @implements CONFORM-2
export function changesSince({ id, state, sources, evidence }: JudgedRequirement): ChangesSince | undefined {
  const { promises, blocks } = state ?? REMOVED;
  const approved = evidence.filter((each): each is { name: string; evidence: AuditEvidence } => each.evidence.kind === 'audit' && each.evidence.result === 'approved');
  const since = approved.map(({ name, evidence: { state: before } }) => {
    const ofPromises = changedUnits(before.promises, promises);
    return { name, ofPromises, ofBlocks: changedUnits(before.blocks, blocks, sources?.blocks) };
  }).sort((a, b) => a.ofPromises.length + a.ofBlocks.length - b.ofPromises.length - b.ofBlocks.length || compareStrings(a.name, b.name))[0];
  if (since === undefined) return undefined;
  const { name, ofPromises, ofBlocks } = since;
  const items = new Set(ofPromises.map(({ unit }) => unit.split(' ', 1)[0]!));
  const sides = ([['the requirement', items.has(id)], ['the design', [...items].some((item) => item !== id)], ['the code', ofBlocks.length > 0]] as const).filter(([, changed]) => changed).map(([side]) => side);
  const linked = [...(sources?.blocks.values() ?? [])].filter((block) => items.has(id) || block.items.some((item) => items.has(item))).map(({ place, name: block }) => `${place} ${block}`);
  return { file: name, sides, changes: [...ofPromises, ...ofBlocks], linked };
}

/** The parts of the premises that changed since a state, for a message: the kinds, and the way of reading */
// @implements CONFORM-4
export const premisesSince = (before: EvidenceState, now: EvidenceState): string[] => [...changedPremises(before, now), ...(readOtherwise(before, now) ? ['the way of reading'] : [])];

/** What `check` says of the verification: the failures, the lines of the summary, and the judgment of each requirement */
// @implements CONFORM-2
export interface VerificationReport {
  issues: SsotIssue[];
  /** The level with what it asks for, for the head of the summary */
  head: string;
  summary: string;
  /** The lists behind the counts of the summary, for `--verbose` */
  details: string[];
  requirements: JudgedRequirement[];
  json: NonNullable<CheckReport['verification']>;
}

/** The signature that a level asks for, as the summary says it */
// @implements CONFORM-2
const ASKED: Readonly<Record<VerificationLevel, string>> = {
  recorded: 'no signature is asked for',
  signed: 'a checked signature of each audit is asked for',
  audited: 'a checked signature of each audit is asked for, by a key of none who made what it read',
};

/** The changes, and the linked blocks, that a message lists; their number is given in any case */
// @implements CONFORM-2
const LISTED = 10;
// @implements CONFORM-2
const listed = (texts: readonly string[]): string => [...texts.slice(0, LISTED), ...(texts.length > LISTED ? [`and ${texts.length - LISTED} more`] : [])].join('; ');

/** The way to write the evidence that is missing, once at the end of a message */
// @implements CONFORM-2
const EMIT = 'write it with "speckeeper review --emit <dir>"';

/**
 * The failures of a requirement, one for each lack. `markedDocuments` is the number of the documents that implement an item by a mark, which no state holds
 */
// @implements CONFORM-1, CONFORM-2, CONFORM-5
export async function checkConformance(
  specs: SsotSpecs,
  inventory: SsotInventory | undefined,
  states: ProjectStates,
  { rootDir, configFile, reviewDir, settings, tested, markedDocuments }: { rootDir: string; configFile: string | undefined; reviewDir: string; settings: SsotSettings; tested: ReadonlyMap<string, TestedRequirement>; markedDocuments: number },
): Promise<VerificationReport> {
  const issues: SsotIssue[] = [];
  const error = reporterOf(issues);
  if ((inventory?.scanned.length ?? 0) + (inventory?.wholeFiles.length ?? 0) === 0) error('PROOF-011', 'No code was read for the verification: write its globs in fragments');
  const dir = evidenceDir(reviewDir);
  const requirements = await withChangedCode(judgeRequirements(specs, states, settings, dir, tested), { rootDir, configFile });
  for (const judged of requirements) {
    const file = (name: string): string => projectPath(rootDir, join(dir, judged.id, name));
    for (const { name, problem } of judged.problems) error('PROOF-009', `An evidence file was changed by hand, and counts as none: ${problem} (${file(name)})`, judged.id);
    for (const lack of judged.conformance.lacks) {
      const said = failureOf(lack, judged, { tested: tested.get(judged.id), rigor: Object.keys(settings.rigor ?? {}), item: specs.items.get(judged.id)?.file, file });
      if (said !== undefined) error(said.code, [said.message, ...(lack === 'impact' || lack === 'audit' ? codeLines(judged) : [])].join('\n      '), judged.id);
    }
  }

  const { level, policy } = ruleOf(settings, undefined);
  const audits = requirements.flatMap(({ evidence, signatures }) => evidence.filter(({ name, evidence: { kind } }) => kind !== 'authored' && !signatures.has(name)));
  const levels = Object.keys(settings.rigor ?? {}).map((name) => `${name} ${requirements.filter(({ rule }) => rule.rigor === name).length}`);
  const head = `Verification level: ${level} (${ASKED[level]}; audits and judgments without one: ${audits.length})${levels.length === 0 ? '' : `; requirements at the levels of rigor: ${levels.join(', ')}`}`;
  const lacking = (...lacks: Lack[]): number => requirements.filter(({ conformance }) => conformance.lacks.some((lack) => lacks.includes(lack))).length;
  const unseenIn = (inventory?.scanned ?? []).map((source) => source.unseen()).filter((places) => places > 0);
  const unseen = { places: unseenIn.reduce((sum, places) => sum + places, 0), files: unseenIn.length };
  const there = requirements.filter(({ state }) => state !== undefined);
  const conforming = there.filter(({ conformance }) => conformance.conforms).length;
  const summary = [
    `Verification: requirements ${there.length}; conforming ${conforming}, lacking a passed test of what they are now ${lacking('test')}, an audit ${lacking('audit')}, a judgment of the impact of a change ${lacking('impact')}, ` +
      `an answer to a bad result ${lacking('returned')}, the evidence of who made or changed them ${lacking('authored', 'change-reason', 'removal-reason')}`,
    `  Policy: ${Object.entries(policy).map(([part, asked]) => `${part} ${asked.join(' and ')}`).join(', ')}`,
    `  Code that no state tells a change of (outside the blocks, and imports that no name ties to one): ${unseen.places} places in ${unseen.files} files${markedDocuments === 0 ? '' : `; documents that implement an item by a mark: ${markedDocuments}`}`,
    ...premiseLines(states),
  ].join('\n');
  const { precision, widened, undecided, premiseOfNone } = states;
  const premises = { languages: Object.entries(precision).map(([language, counts]) => ({ language, ...counts })), widened, undecided, premiseOfNone };
  return { issues, head, summary, details: premiseDetails(states), requirements, json: { level, policy, unsigned: audits.length, ...jsonOf(requirements), unseen, premises } };
}

/** What the summary says of the code that the requirements rest on: how much of it is there, and how much of that because a place is not decided */
// @implements FINGERPRINT-8, CONFORM-5
function premiseLines({ precision, undecided, premiseOfNone, withoutTsconfig, unreadLanguages }: ProjectStates): string[] {
  const languages = Object.entries(precision);
  if (languages.length === 0) return [];
  const said = (what: string): number => undecided.filter((place) => place.what === what).length;
  return [
    `  Premises: ${languages.map(([language, { blocks, inRange, widened, places }]) => `${language} ${inRange} of ${blocks} blocks, ${widened} of them widened at ${places} places`).join('; ')}`,
    ...(unreadLanguages.length === 0 ? [] : [`  Languages whose uses are not read, so that a requirement with a block of them rests on all files: ${unreadLanguages.join(', ')}`]),
    ...(undecided.length === 0 ? [] : [`  Places that are not decided, and that no premise tells: files read by a path in a variable ${said('read')}, processes whose command or script is in a variable ${said('process')}`]),
    `  Files that are a premise of no requirement: ${premiseOfNone.length}`,
    ...(withoutTsconfig ? ['  There is no tsconfig.json: more of the types may be unknown, and the premises wider'] : []),
  ];
}

/** The places and the files behind the counts of `premiseLines` */
// @implements FINGERPRINT-8, CONFORM-5
function premiseDetails({ widened, undecided, premiseOfNone }: ProjectStates): string[] {
  const list = (title: string, lines: string[]): string[] => (lines.length === 0 ? [] : [title, ...lines.map((line) => `  ${line}`)]);
  return [
    ...list('Widened premises:', widened.map(({ file, line, to, by }) => `${file}:${line} ${by} -> ${to}`)),
    ...list('Places that are not decided:', undecided.map(({ file, line, what }) => `${file}:${line} ${what}`)),
    ...list('Files that are a premise of no requirement:', premiseOfNone),
  ];
}

/** What a failure of a requirement is made of besides its judgment */
// @implements CONFORM-2
interface Around {
  tested: TestedRequirement | undefined;
  /** The names of the levels of the settings */
  rigor: string[];
  /** The file of the requirement */
  item: string | undefined;
  /** The path of an evidence file by its name */
  file: (name: string) => string;
}

/** The failure of a lack; none when another check says it already */
// @implements CONFORM-1, CONFORM-2, CONFORM-3, CONFORM-4
function failureOf(lack: Lack, judged: JudgedRequirement, { tested, rigor, item, file }: Around): { code: SsotIssueCode; message: string } | undefined {
  const { id, state, sources, evidence, signatures, rule, conformance } = judged;
  switch (lack) {
    case 'test':
      return tested?.said === true ? undefined : { code: 'PROOF-001', message: `The tests of the requirement have no passed result of what it is now, so they are to be run again${runsSince(tested?.before ?? [], state!, sources!)}` };
    case 'audit': {
      const since = changesSince(judged);
      if (since === undefined) return { code: 'PROOF-002', message: `The requirement awaits an audit, and none has approved it: ${EMIT}` };
      const { sides, changes, linked } = since;
      if (sides.length > 0) return { code: 'PROOF-002', message: `The requirement awaits an audit, as ${sides.join(' and ')} changed since the approved state (${file(since.file)}): ${listed(describeChanges(changes))}${linked.length === 0 ? '' : `. Linked: ${listed(linked)}`}` };
      const approval = evidence.find(({ name }) => name === since.file)!.evidence;
      const premises = premisesSince(approval.state, evidenceState(state!));
      if (premises.length > 0) return { code: 'PROOF-002', message: `The requirement awaits an audit, as what it rests on changed since the approved state (${file(since.file)}): ${premises.join(', ')}` };
      return { code: 'PROOF-002', message: `The requirement awaits an audit: the approval of what it is now has ${signatures.has(since.file) ? 'the signature of one who made it' : 'no signature that is checked'}, and the level ${rule.level} asks for ${rule.level === 'signed' ? 'one' : 'that of another key'} (${file(since.file)})` };
    }
    case 'impact':
      return { code: 'PROOF-003', message: `The impact of a changed premise is to be judged: ${premisesSince(conformance.base!.state, evidenceState(state!)).join(', ')} changed since the approved state: ${EMIT}` };
    case 'returned':
      return { code: 'PROOF-004', message: `An audit returned the requirement, and no approval answers it: ${conformance.open.map(file).join(', ')}` };
    case 'authored':
      return { code: 'PROOF-005', message: `No evidence with a checked signature tells who made the requirement, its design, its code and its tests as they are now: ${EMIT}` };
    case 'change-reason':
      return { code: 'PROOF-006', message: `The requirement was changed after it was approved, and no evidence gives the reason and the basis of ${conformance.unreasoned.join(', ')}: ${EMIT} (the packet authored)` };
    case 'removal-reason':
      return { code: 'PROOF-007', message: `The requirement was removed, and no evidence gives the reason and the basis: ${EMIT} (the packet authored; ${file('')})` };
    case 'from-missing':
      return { code: 'PROOF-008', message: `Evidence of who made ${id} names in from what is not there: ${absent(evidence, conformance.missing, 'authored', file)}` };
    case 'answers-missing':
      return { code: 'PROOF-008', message: `An audit names in answers what is not there: ${absent(evidence, conformance.missing, 'audit', file)}` };
    case 'rigor':
      return { code: 'PROOF-010', message: `The requirement names the level "${rule.rigor}" in rigor, which is not one of ssot.rigor (${rigor.join(', ') || 'none'}) (${item})` };
  }
}

/** The files that the evidence of a kind names and that are not there, each with the file that names it */
// @implements CONFORM-1
const absent = (evidence: readonly NamedEvidence[], missing: readonly string[], kind: 'authored' | 'audit', file: (name: string) => string): string =>
  evidence.flatMap(({ name, evidence: each }) => (each.kind !== kind ? [] : (each.kind === 'authored' ? each.from : (each as AuditEvidence).answers).filter((other) => missing.includes(other)).map((other) => `${other} (${file(name)})`))).join('; ');

/** What changed since the runs of the tests in an earlier state, by the blocks that the file of the state holds */
// @implements EVIDENCE-3
function runsSince(before: readonly TestedState[], state: RequirementState, sources: StateSources): string {
  const [run] = before;
  if (run === undefined) return ' (testedState or testedCommit of results tells what a result is of)';
  const blocks = run.blocks(state.target);
  const changes = blocks === undefined ? [] : describeChanges(changedUnits(blocks, state.blocks, sources.blocks));
  return `: since the state in ${run.file}, ${changes.length === 0 ? 'what it promises or what it rests on changed' : listed(changes)}`;
}

/** The judgments for the JSON. The blocks are listed once for all requirements, and each requirement has the places of its own in the list */
// @implements CONFORM-2, EVIDENCE-3
function jsonOf(requirements: readonly JudgedRequirement[]): Pick<NonNullable<CheckReport['verification']>, 'blocks' | 'requirements'> {
  const blocks: { block: string; hash: string }[] = [];
  const places = new Map<string, number>();
  const placeOf = (block: string, hash: string): number => {
    const key = `${block}\0${hash}`;
    if (!places.has(key)) places.set(key, blocks.push({ block, hash }) - 1);
    return places.get(key)!;
  };
  return {
    blocks,
    requirements: requirements.map(({ id, state, rule, conformance }) => ({
      id, state: state === undefined ? null : { test: stateValue(state, 'test'), audit: stateValue(state, 'audit') },
      blocks: Object.entries(state?.blocks ?? {}).map(([block, hash]) => placeOf(block, hash)), conforms: conformance.conforms, lacks: conformance.lacks,
      ...(rule.rigor === undefined || rule.unknown ? {} : { rigor: { name: rule.rigor, level: rule.level, policy: rule.policy } }),
    })),
  };
}

/** The signatures of the evidence of what the requirement is now, for the check of the roles */
// @implements ROLE-3
export function currentSignatures({ state, evidence, signatures }: JudgedRequirement): CheckedSignature[] {
  if (state === undefined) return [];
  const subject = subjectValue(state);
  return evidence.filter((each) => subjectValue(each.evidence.state) === subject).flatMap(({ name }) => signatures.get(name) ?? []);
}
