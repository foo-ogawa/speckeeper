/**
 * Whether a requirement conforms: what it lacks under a policy, from its state of now, the evidence that is there, the checked signatures of it and what the results of its
 * tests say. It is judged each time anew and written nowhere, so another policy gives another judgment of the same evidence.
 *
 * It reads no file, and no time: the order in which the evidence was written decides nothing. Of two results that differ, the bad one holds until an approval answers it.
 * It checks no signature (src/review/signatures.ts), and makes no message (src/review/conformance-check.ts).
 */
import { compareStrings } from '../core/model.js';
import type { CurrentResult } from '../core/ssot-coverage.js';
import type { Asked, VerificationLevel, VerificationPolicy } from '../core/ssot-specs.js';
import { canonicalJson } from '../utils/canonical.js';
import { evidenceState, type AcceptedGap, type AuditEvidence, type AuthoredEvidence, type Evidence, type EvidenceState, type ImpactEvidence, type NamedEvidence } from './evidence.js';
import type { CheckedSignature } from './signatures.js';
import { PREMISE_KINDS, subjectValue, type PremiseKind, type RequirementState } from './state.js';

export type { Asked, VerificationLevel, VerificationPolicy } from '../core/ssot-specs.js';

/** What each part asks for when the settings do not say it */
// @implements CONFORM-2
export const DEFAULT_POLICY: VerificationPolicy = { subject: ['test', 'audit'], premises: ['test', 'impact'], data: ['test', 'impact'], environment: ['test'], reading: ['test', 'impact'] };

// @implements CONFORM-1
export interface ConformanceInput {
  target: string;
  /** Undefined for a requirement that is not in the SSOT any more */
  state: RequirementState | undefined;
  evidence: readonly NamedEvidence[];
  /** The checked signature of an evidence file, by its name */
  signatures: ReadonlyMap<string, CheckedSignature>;
  /** What the results say that were taken in the state of now */
  tests: CurrentResult;
  level: VerificationLevel;
  policy: VerificationPolicy;
}

/**
 * What a requirement may lack: a passed test in its state (`test`); an answer to a bad result (`returned`), else an audit of what it is (`audit`) or a judgment of a change of what it
 * rests on (`impact`); the evidence of who made it (`authored`); the reason and the basis of a changed promise (`change-reason`) or of its removal (`removal-reason`); a file
 * that an evidence names (`from-missing`, `answers-missing`); and the level of strictness that it names (`rigor`), which the check of the settings tells.
 */
// @implements CONFORM-1, CONFORM-2
export type Lack = 'authored' | 'change-reason' | 'removal-reason' | 'from-missing' | 'answers-missing' | 'rigor' | 'test' | 'returned' | 'audit' | 'impact';

// @implements CONFORM-1
export interface Conformance {
  conforms: boolean;
  /** Every lack, each once */
  lacks: Lack[];
  /** The gaps that are accepted, of the audits that count */
  accepted: AcceptedGap[];
  /** The bad results that no approval answers */
  open: string[];
  /** With the lack `impact`: the approved state that the change is judged from */
  base?: AuditEvidence;
  /** The evidence of who made it that no other one names: `from` of the next one */
  latest: string[];
  /** The files that an evidence names and that are not there */
  missing: string[];
  /** With the lack `change-reason`: the promises that differ between the versions without a reason */
  unreasoned: string[];
}

/** The evidence of one kind */
// @implements CONFORM-1
interface Of<E extends Evidence> {
  name: string;
  evidence: E;
  /** The value of the promises and the blocks of its state */
  subject: string;
}

// @implements CONFORM-1
const ofKind = <E extends Evidence>(evidence: readonly NamedEvidence[], kind: E['kind']): Of<E>[] =>
  evidence.flatMap(({ name, evidence: each }) => (each.kind === kind ? [{ name, evidence: each as E, subject: subjectValue(each.state) }] : []));

// @implements CONFORM-1, CONFORM-2, CONFORM-3, CONFORM-4
export function assessConformance({ target, state, evidence, signatures, tests, level, policy }: ConformanceInput): Conformance {
  const authored = ofKind<AuthoredEvidence>(evidence, 'authored');
  const audits = ofKind<AuditEvidence>(evidence, 'audit');
  const impacts = ofKind<ImpactEvidence>(evidence, 'impact');
  const names = new Set(evidence.map(({ name }) => name));
  const lacks = new Set<Lack>();
  const unfound = (of: string[], lack: Lack): string[] => {
    const missing = of.filter((name) => !names.has(name));
    if (missing.length > 0) lacks.add(lack);
    return missing;
  };
  const missing = [...unfound(authored.flatMap((each) => each.evidence.from), 'from-missing'), ...unfound(audits.flatMap((each) => each.evidence.answers), 'answers-missing')];
  const named = new Set(authored.flatMap((each) => each.evidence.from));
  const latest = authored.map(({ name }) => name).filter((name) => !named.has(name));
  let unreasoned: string[] = [];
  const found = (rest: Partial<Conformance> = {}): Conformance => ({ conforms: lacks.size === 0, lacks: [...lacks], accepted: [], open: [], latest, missing: [...new Set(missing)], unreasoned, ...rest });

  if (state === undefined) {
    if (!authored.some(({ evidence: each }) => each.state.value === null && hasReason(each))) lacks.add('removal-reason');
    return found();
  }
  const now = evidenceState(state);
  const subject = subjectValue(now);
  if (level === 'audited' && !authored.some((each) => each.subject === subject && signatures.get(each.name)?.role === 'author')) lacks.add('authored');
  unreasoned = changedWithoutReason(target, now, authored, audits);
  if (unreasoned.length > 0) lacks.add('change-reason');
  if (tests !== 'passed') lacks.add('test');

  const { counts, open, approved } = auditsOf({ audits, impacts, authored, latest, signatures, level, now: subject });
  const bad = open(subject);
  if (bad.length > 0) {
    lacks.add('returned');
    return found({ open: bad });
  }
  const bases = audits.filter((each) => each.evidence.result === 'approved' && approved.has(each.subject) && counts(each)).map((each) => ({ ...each, asks: asksFor(each.evidence.state, now, policy) }));
  const judged = (base: AuditEvidence): boolean =>
    impacts.some((each) => each.evidence.from === base.state.value && each.evidence.result === 'unaffected' && asksFor(each.evidence.state, now, policy) === undefined && counts(each));
  const settled = bases.filter(({ evidence: base, asks }) => asks === undefined || (asks === 'impact' && judged(base)));
  if (settled.length > 0) return found({ accepted: level === 'recorded' ? [] : settled.flatMap(({ evidence: base }) => base.accepted ?? []) });
  const unjudged = bases.filter(({ asks }) => asks === 'impact').map(({ name, evidence: base }) => ({ name, base, kinds: changedPremises(base.state, now).length }));
  const nearest = unjudged.sort((a, b) => a.kinds - b.kinds || compareStrings(a.name, b.name))[0];
  lacks.add(nearest === undefined ? 'audit' : 'impact');
  return found(nearest === undefined ? {} : { base: nearest.base });
}

// @implements CONFORM-1
const hasReason = ({ reason, basis }: AuthoredEvidence): boolean => reason !== undefined && basis !== undefined;

/**
 * The promises of the requirement itself (and not of its design) that were changed without a word of why. Of the versions of its promises that were approved, and that of now, each needs an
 * evidence with a reason and a basis, but for one: the first has none to give. So an approval of the new one does not settle it, and going back to the first asks for nothing.
 */
// @implements CONFORM-1
function changedWithoutReason(target: string, now: EvidenceState, authored: readonly Of<AuthoredEvidence>[], audits: readonly Of<AuditEvidence>[]): string[] {
  const own = ({ promises }: EvidenceState): string => canonicalJson(Object.fromEntries(Object.entries(promises).filter(([unit]) => unit.startsWith(`${target} `))));
  const reasoned = new Set(authored.filter(({ evidence }) => hasReason(evidence)).map(({ evidence }) => own(evidence.state)));
  const versions = new Set([now, ...audits.filter(({ evidence }) => evidence.result === 'approved').map(({ evidence }) => evidence.state)].map(own));
  const [first, ...others] = [...versions].filter((version) => !reasoned.has(version)).map((version) => JSON.parse(version) as Record<string, string>);
  if (first === undefined || others.length === 0) return [];
  const units = new Set([first, ...others].flatMap((version) => Object.keys(version)));
  return [...units].filter((unit) => others.some((version) => version[unit] !== first[unit])).sort(compareStrings);
}

/** The kinds of the premises that an audit reads and that differ */
// @implements CONFORM-4
export const changedPremises = (before: EvidenceState, now: EvidenceState): PremiseKind[] =>
  PREMISE_KINDS.filter((kind) => kind !== 'environment' && (before.premises[kind] ?? null) !== (now.premises[kind] ?? null));

/** Whether speckeeper read the content of one state in another way than that of the other */
// @implements CONFORM-4
export const readOtherwise = (before: EvidenceState, now: EvidenceState): boolean => canonicalJson(before.reading) !== canonicalJson(now.reading);

/** What the difference of two states asks an audit for: a new audit, a judgment of the impact, or nothing. A change of the subject is settled by a new audit only */
// @implements CONFORM-2, CONFORM-4
function asksFor(before: EvidenceState, now: EvidenceState, policy: VerificationPolicy): 'audit' | 'impact' | undefined {
  const premises = changedPremises(before, now);
  const parts: (keyof VerificationPolicy)[] = [
    ...(subjectValue(before) === subjectValue(now) ? [] : (['subject'] as const)),
    ...(premises.some((kind) => kind !== 'data') ? (['premises'] as const) : []),
    ...(premises.includes('data') ? (['data'] as const) : []),
    ...(readOtherwise(before, now) ? (['reading'] as const) : []),
  ];
  const asked = new Set<Asked>(parts.flatMap((part) => policy[part]));
  return asked.has('audit') ? 'audit' : asked.has('impact') ? 'impact' : undefined;
}

// @implements CONFORM-3, EVIDENCE-2
interface Audits {
  /** Whether an audit or a judgment has the signature that the level asks for */
  counts: (each: Of<AuditEvidence | ImpactEvidence>) => boolean;
  /** The names of the bad results of a subject that no approval answers, sorted */
  open: (subject: string) => string[];
  /** The subjects with an approval that counts, and no bad result open */
  approved: ReadonlySet<string>;
}

/**
 * What the audits say of each subject. At the level `audited`, an audit counts by a key of none who made what it read, and who made it is told by the approvals of what it was made of:
 * a line of makers ends at an approved state. So the approvals are found from none on, and each one found can only add others, until there are no more.
 */
// @implements CONFORM-3, EVIDENCE-2
function auditsOf(input: {
  audits: readonly Of<AuditEvidence>[]; impacts: readonly Of<ImpactEvidence>[]; authored: readonly Of<AuthoredEvidence>[]; latest: readonly string[];
  signatures: ReadonlyMap<string, CheckedSignature>; level: VerificationLevel; now: string;
}): Audits {
  const { audits, impacts, signatures, level } = input;
  const approvals = audits.filter(({ evidence }) => evidence.result === 'approved');
  const bad = [...audits.filter(({ evidence }) => evidence.result === 'returned'), ...impacts.filter(({ evidence }) => evidence.result === 'reaudit')];
  const from = (approved: ReadonlySet<string>): Audits => {
    const makers = makersOf(input, approved);
    const counts: Audits['counts'] = ({ name, subject }) => {
      if (level === 'recorded') return true;
      const signature = signatures.get(name);
      return signature?.role === 'audit' && (level === 'signed' || !makers(subject).has(signature.key));
    };
    const answered = new Set(approvals.filter(counts).flatMap(({ evidence }) => evidence.answers));
    const open = (subject: string): string[] => bad.filter((each) => each.subject === subject && !answered.has(each.name)).map(({ name }) => name).sort(compareStrings);
    const found = new Set(approvals.filter((each) => counts(each) && open(each.subject).length === 0).map(({ subject }) => subject));
    return found.size === approved.size ? { counts, open, approved } : from(found);
  };
  return from(new Set());
}

/**
 * The keys of those who made a subject: of the evidence of it and of each that no other one names, and from there back by `from`, to the first state that is approved. An evidence that
 * no other one names is of a line that nobody took up: it may be one that was left out, so its maker counts as one of these. For a subject of the past, one that was made of it is none.
 */
// @implements EVIDENCE-2
function makersOf({ authored, latest, signatures, now }: { authored: readonly Of<AuthoredEvidence>[]; latest: readonly string[]; signatures: ReadonlyMap<string, CheckedSignature>; now: string }, approved: ReadonlySet<string>): (subject: string) => ReadonlySet<string> {
  const byName = new Map(authored.map((each) => [each.name, each]));
  /** The evidence from the starts back, as long as `goes` lets it */
  const back = (starts: readonly string[], goes: (each: Of<AuthoredEvidence>) => boolean): Of<AuthoredEvidence>[] => {
    const seen = new Set(starts);
    for (const name of seen) for (const before of byName.get(name)?.evidence.from ?? []) if (byName.has(before) && goes(byName.get(before)!)) seen.add(before);
    return [...seen].map((name) => byName.get(name)!);
  };
  const made = new Map<string, ReadonlySet<string>>();
  return (subject) => {
    let keys = made.get(subject);
    if (keys === undefined) {
      const own = authored.filter((each) => each.subject === subject).map(({ name }) => name);
      const others = latest.filter((name) => subject === now || !back([name], () => true).some((each) => each.subject === subject));
      const makers = back([...own, ...others], (each) => !approved.has(each.subject));
      keys = new Set(makers.flatMap(({ name }) => { const signature = signatures.get(name); return signature?.role === 'author' ? [signature.key] : []; }));
      made.set(subject, keys);
    }
    return keys;
  };
}
