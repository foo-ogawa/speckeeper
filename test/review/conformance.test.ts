/**
 * What a requirement lacks (src/review/conformance.ts): the state of now, the evidence and the policy, without a project.
 *
 * Test design:
 *  - Question 1: is an evidence of another state none of this one, and does a passed test bring no audit back? Source: FR-050-04, CONFORM-1. Method: one part of the state is changed at a
 *    time, with tests that passed. Criterion: exactly the lacks that the policy names for the kind of the change.
 *  - Question 2: can a bad result be gone around? Source: CONFORM-3. Method: a `returned` or a `reaudit` at each place on the way from the approved state to the one of now. Negative control: an approval that answers it.
 *  - Question 3: is an audit of one who made what is audited counted for none? Source: EVIDENCE-2, the level `audited`. Method: who made each state, in one line, with a line left out, in two branches and after going back;
 *    each time the audit of a maker and of another one.
 *  - Question 4: is a change and a removal of a promise asked for its reason, and the first one not? Source: CR-002-02.
 *  - Question 5: does the order of the evidence, and its time, decide nothing? Method: every case is judged in several orders, and the times of the evidence go backwards (test/support/evidence.ts).
 *
 * The keys: W, X and Y make, Z only audits.
 */
import { describe, expect, it } from 'vitest';
import { assessConformance, DEFAULT_POLICY, type ConformanceInput, type Lack } from '../../src/review/conformance.js';
import type { RequirementState } from '../../src/review/state.js';
import { BASIS, Ledger, S1, withBlock, withPremise, withPromise } from '../support/evidence.js';

/** The lacks under a policy, which are the same in every order of the evidence */
function lacks(state: RequirementState | undefined, ledger: Ledger, rest: Partial<ConformanceInput> = {}): Lack[] {
  const { evidence, signatures } = ledger;
  const orders = [evidence, [...evidence].reverse(), ...evidence.map((_, k) => [...evidence.slice(k), ...evidence.slice(0, k)])];
  const judged = orders.map((order) => assessConformance({ target: 'FR-1', state, evidence: order, signatures, tests: 'passed', level: 'recorded', policy: DEFAULT_POLICY, ...rest }));
  for (const each of judged) {
    expect([...each.lacks].sort()).toEqual([...judged[0]!.lacks].sort());
    expect(each.conforms).toBe(each.lacks.length === 0);
    expect(new Set(each.lacks).size).toBe(each.lacks.length);
  }
  return [...judged[0]!.lacks].sort();
}
/** The state of the requirement after a change of a premise only */
const S2 = withPremise(S1, 'code', 'code 2');
const S3 = withPremise(S1, 'code', 'code 3');
const REASON = { reason: 'The limit was raised.', basis: [BASIS] };

// @verifies FR-050-04, FR-050-06, CONFORM-1-01, CONFORM-4-01
describe('a change of the state, with tests that passed after it', () => {
  const approved = () => {
    const ledger = new Ledger();
    ledger.audit(S1, 'approved');
    return ledger;
  };

  it('conforms while nothing changed', () => {
    expect(lacks(S1, approved())).toEqual([]);
  });

  it.each<[string, RequirementState, Lack[]]>([
    ['the code of the requirement asks for an audit again', withBlock(S1, 'block 2'), ['audit']],
    ['the statement of a design item asks for an audit again, and for no reason', withPromise(S1, 'DS-1 statement', 'x'), ['audit']],
    ['a called block asks for a judgment of its impact', withPremise(S1, 'code', 'x'), ['impact']],
    ['a package asks for a judgment of its impact', withPremise(S1, 'packages', 'x'), ['impact']],
    ['the test data asks for a judgment of its impact', withPremise(S1, 'data', 'x'), ['impact']],
    ['the environment asks for no audit', withPremise(S1, 'environment', 'x'), []],
    ['the way of reading asks for a judgment of its impact', { ...S1, reading: { ...S1.reading, ts: 2 } }, ['impact']],
  ])('%s', (_what, state, expected) => {
    expect(lacks(state, approved())).toEqual(expected);
  });

  it('asks for the tests of the state of now beside the audit, and says both', () => {
    expect(lacks(withBlock(S1, 'block 2'), approved(), { tests: 'none' })).toEqual(['audit', 'test']);
    expect(lacks(S2, approved(), { tests: 'none' })).toEqual(['impact', 'test']);
    expect(lacks(withPremise(S1, 'environment', 'x'), approved(), { tests: 'none' })).toEqual(['test']);
    expect(lacks(S1, approved(), { tests: 'failed' })).toEqual(['test']);
  });

  it('takes a judgment from the approved state to the one of now, and none of two in a row', () => {
    const ledger = approved();
    ledger.impact(S1, S2, 'unaffected');
    expect(lacks(S2, ledger)).toEqual([]);
    ledger.impact(S2, S3, 'unaffected');
    expect(lacks(S3, ledger)).toEqual(['impact']);
    ledger.impact(S1, S3, 'unaffected');
    expect(lacks(S3, ledger)).toEqual([]);
  });

  it('takes no judgment of the impact for a change of the code of the requirement', () => {
    const ledger = approved();
    const changed = withBlock(S1, 'block 2');
    ledger.impact(S1, changed, 'unaffected');
    expect(lacks(changed, ledger)).toEqual(['audit']);
  });

  it('judges the same evidence by another policy, and changes none of it', () => {
    const ledger = approved();
    ledger.impact(S1, S2, 'unaffected');
    const before = structuredClone(ledger.evidence);
    expect(lacks(S2, ledger)).toEqual([]);
    expect(lacks(S2, ledger, { policy: { ...DEFAULT_POLICY, premises: ['test', 'audit'] } })).toEqual(['audit']);
    expect(lacks(S3, ledger, { policy: { ...DEFAULT_POLICY, premises: ['test'] } })).toEqual([]);
    expect(ledger.evidence).toEqual(before);
  });
});

// @verifies CONFORM-3-01
describe('a bad result on the way from the approved state', () => {
  it('J7 stops the way when the approved state was returned later, although its impact is judged as none', () => {
    const ledger = new Ledger();
    ledger.audit(S1, 'approved');
    ledger.audit(S1, 'returned');
    ledger.impact(S1, S2, 'unaffected');
    expect(lacks(S2, ledger)).toEqual(['returned']);
    expect(lacks(S1, ledger)).toEqual(['returned']);
  });

  it('J8 stops the way when the state of now was returned, although its impact is judged as none', () => {
    const ledger = new Ledger();
    ledger.audit(S1, 'approved');
    ledger.audit(S2, 'returned');
    ledger.impact(S1, S2, 'unaffected');
    expect(lacks(S2, ledger)).toEqual(['returned']);
  });

  it.each(['returned', 'reaudit'] as const)('J9 stops the way over a state between with the result %s, until an approval answers it', (bad) => {
    const ledger = new Ledger();
    ledger.audit(S1, 'approved');
    const name = bad === 'returned' ? ledger.audit(S2, 'returned') : ledger.impact(S1, S2, 'reaudit');
    ledger.impact(S1, S3, 'unaffected');
    expect(lacks(S3, ledger)).toEqual(['returned']);
    ledger.audit(S3, 'approved');
    expect(lacks(S3, ledger)).toEqual(['returned']);
    ledger.audit(S3, 'approved', undefined, { answers: [name] });
    expect(lacks(S3, ledger)).toEqual([]);
  });

  it('is of the code that it saw: after a change of that code, a new audit is asked for and no answer', () => {
    const ledger = new Ledger();
    ledger.audit(S1, 'returned');
    const changed = withBlock(S1, 'block 2');
    expect(lacks(changed, ledger)).toEqual(['audit']);
    ledger.audit(changed, 'approved');
    expect(lacks(changed, ledger)).toEqual([]);
  });

  it('J10 is not answered by an approval that lacks the signature of the level, and counts without one itself', () => {
    const ledger = new Ledger();
    const name = ledger.audit(S1, 'returned');
    ledger.audit(S1, 'approved', undefined, { answers: [name] });
    expect(lacks(S1, ledger, { level: 'recorded' })).toEqual([]);
    expect(lacks(S1, ledger, { level: 'signed' })).toEqual(['returned']);
    ledger.audit(S1, 'approved', 'Z', { answers: [name] });
    expect(lacks(S1, ledger, { level: 'signed' })).toEqual([]);
  });

  it('fails for an answer to an evidence that is not there', () => {
    const ledger = new Ledger();
    ledger.audit(S1, 'approved', undefined, { answers: [`audit-${'0'.repeat(16)}-${'0'.repeat(64)}.yaml`] });
    expect(lacks(S1, ledger)).toEqual(['answers-missing']);
  });
});

// @verifies EVIDENCE-2-01
describe('the level audited: one who made what is audited does not audit it', () => {
  const B1 = S1;
  const B2 = withBlock(S1, 'block 2');
  const B3 = withBlock(S1, 'block 3');
  /** The makers whose audit of the state counts, and those whose audit does not; each alone */
  const auditors = (state: RequirementState, build: (ledger: Ledger) => void) => {
    const counted = ['W', 'X', 'Y', 'Z'].filter((key) => {
      const ledger = new Ledger();
      build(ledger);
      ledger.audit(state, 'approved', key);
      const found = lacks(state, ledger, { level: 'audited' });
      expect([[], ['audit']]).toContainEqual(found);
      return found.length === 0;
    });
    return counted.join('');
  };

  it('J2 fails for an approval without an evidence of who made it', () => {
    const ledger = new Ledger();
    ledger.audit(S1, 'approved', 'X');
    expect(lacks(S1, ledger, { level: 'audited' })).toEqual(['authored']);
    // the same for one that is not signed, and for one of another state
    ledger.authored(S1, []);
    ledger.authored(B2, [], 'Y');
    expect(lacks(S1, ledger, { level: 'audited' })).toEqual(['authored']);
    // the other levels ask for none
    expect(lacks(S1, ledger, { level: 'signed' })).toEqual([]);
  });

  it('J3 counts no audit of either of two who made it one after the other, and counts that of another one', () => {
    expect(auditors(B2, (ledger) => void ledger.authored(B2, [ledger.authored(B1, [], 'X')], 'Y'))).toBe('WZ');
  });

  it('J4 counts the audit of the first maker when another one approved the first state', () => {
    expect(auditors(B2, (ledger) => {
      const first = ledger.authored(B1, [], 'X');
      ledger.audit(B1, 'approved', 'Z');
      ledger.authored(B2, [first], 'Y');
    })).toBe('WXZ');
    // an approval by the maker is none, so it ends nothing
    expect(auditors(B2, (ledger) => {
      const first = ledger.authored(B1, [], 'X');
      ledger.audit(B1, 'approved', 'X');
      ledger.authored(B2, [first], 'Y');
    })).toBe('WZ');
  });

  it('J5 does not lose the first maker when the second leaves `from` empty, and does not fail for it', () => {
    expect(auditors(B2, (ledger) => {
      ledger.authored(B1, [], 'X');
      ledger.authored(B2, [], 'Y');
    })).toBe('WZ');
  });

  it('J15 does not lose the maker of a state between that the last one leaves out', () => {
    expect(auditors(B3, (ledger) => {
      const first = ledger.authored(B1, [], 'W');
      ledger.audit(B1, 'approved', 'Z');
      ledger.authored(B2, [first], 'X');
      ledger.authored(B3, [first], 'Y');
    })).toBe('WZ');
  });

  it('J16 fails for a `from` whose file is gone', () => {
    const ledger = new Ledger();
    ledger.authored(B2, [ledger.authored(B1, [], 'X')], 'Y');
    ledger.audit(B2, 'approved', 'Z');
    expect(lacks(B2, ledger, { level: 'audited' })).toEqual([]);
    ledger.evidence.shift();
    expect(lacks(B2, ledger, { level: 'audited' })).toEqual(['from-missing']);
  });

  it('J6 asks for a new evidence when two branches are joined into what is neither, and then counts no audit of the makers of either', () => {
    const branches = (ledger: Ledger) => [ledger.authored(B1, [], 'X'), ledger.authored(B2, [], 'Y')];
    const ledger = new Ledger();
    branches(ledger);
    ledger.audit(B3, 'approved', 'Z');
    expect(lacks(B3, ledger, { level: 'audited' })).toEqual(['authored']);
    expect(auditors(B3, (joined) => void joined.authored(B3, branches(joined), 'W'))).toBe('Z');
    // one of the two left out changes nothing
    expect(auditors(B3, (joined) => void joined.authored(B3, branches(joined).slice(1), 'W'))).toBe('Z');
  });

  it('J6 asks for nothing new when two branches are joined into what one of them is, also when each was the first', () => {
    expect(auditors(B1, (ledger) => {
      ledger.authored(B1, [], 'X');
      ledger.authored(B2, [], 'Y');
    })).toBe('WZ');
    expect(auditors(B1, (ledger) => {
      const start = ledger.authored(B3, [], 'W');
      ledger.audit(B3, 'approved', 'Z');
      ledger.authored(B1, [start], 'X');
      ledger.authored(B2, [start], 'Y');
    })).toBe('WZ');
  });

  it('J17 does not fail after going back to an earlier state, and counts no audit of the one who made the later state', () => {
    expect(auditors(B1, (ledger) => void ledger.authored(B2, [ledger.authored(B1, [], 'W')], 'X'))).toBe('YZ');
  });

  it.each(['signed', 'audited'] as const)('J12 counts no judgment of the impact without a signature at the level %s, and none by a maker at audited', (level) => {
    const ledger = new Ledger();
    ledger.authored(S1, [], 'X');
    ledger.audit(S1, 'approved', 'Z');
    ledger.impact(S1, S2, 'unaffected');
    expect(lacks(S2, ledger, { level })).toEqual(['impact']);
    ledger.impact(S1, S2, 'unaffected', 'X');
    expect(lacks(S2, ledger, { level })).toEqual(level === 'signed' ? [] : ['impact']);
    ledger.impact(S1, S2, 'unaffected', 'Z');
    expect(lacks(S2, ledger, { level })).toEqual([]);
  });
});

// @verifies CR-002-02, CONFORM-1-02
describe('the reason of a change of the requirement', () => {
  const RAISED = withPromise(S1, 'FR-1 statement', 'statement 2');

  it.each(['recorded', 'signed', 'audited'] as const)('J13 is asked for at the level %s after an approved statement was changed, whoever approves the new one', (level) => {
    const ledger = new Ledger();
    const first = ledger.authored(S1, [], 'X');
    ledger.audit(S1, 'approved', 'Z');
    ledger.audit(RAISED, 'approved', 'Z');
    ledger.authored(RAISED, [first], 'Y');
    expect(lacks(RAISED, ledger, { level })).toEqual(['change-reason']);
    ledger.authored(RAISED, [first], 'Y', { reason: 'r' });
    expect(lacks(RAISED, ledger, { level })).toEqual(['change-reason']);
    ledger.authored(RAISED, [first], 'Y', REASON);
    expect(lacks(RAISED, ledger, { level })).toEqual([]);
  });

  it('is asked for a criterion that is gone, and for one that is new', () => {
    const two = withPromise(S1, 'FR-1 FR-1-02', 'criterion');
    for (const [before, after] of [[two, S1], [S1, two]] as const) {
      const ledger = new Ledger();
      ledger.audit(before, 'approved');
      ledger.audit(after, 'approved');
      expect(lacks(after, ledger)).toEqual(['change-reason']);
    }
  });

  it('is not asked for after going back to a statement that was approved', () => {
    const ledger = new Ledger();
    ledger.audit(S1, 'approved');
    ledger.audit(RAISED, 'approved');
    ledger.authored(RAISED, [], undefined, REASON);
    expect(lacks(S1, ledger)).toEqual([]);
  });

  it('J18 is not asked for before the first approval', () => {
    const ledger = new Ledger();
    ledger.authored(S1, []);
    ledger.authored(RAISED, []);
    expect(lacks(RAISED, ledger)).toEqual(['audit']);
  });

  it('J19 is asked for a requirement that is gone and has evidence, until it is written', () => {
    const ledger = new Ledger();
    ledger.audit(S1, 'approved');
    expect(lacks(undefined, ledger, { tests: 'none' })).toEqual(['removal-reason']);
    ledger.removed([], { reason: 'r' });
    expect(lacks(undefined, ledger, { tests: 'none' })).toEqual(['removal-reason']);
    ledger.removed([], REASON);
    expect(lacks(undefined, ledger, { tests: 'none' })).toEqual([]);
  });
});

// @verifies EVIDENCE-2-06
describe('an accepted gap', () => {
  const GAP = { item: 'FR-1-01', lacks: 'implementation' as const, reason: 'r', basis: [BASIS] };
  const accepted = (state: RequirementState, ledger: Ledger, level: ConformanceInput['level']) =>
    assessConformance({ target: 'FR-1', state, evidence: ledger.evidence, signatures: ledger.signatures, tests: 'passed', level, policy: DEFAULT_POLICY }).accepted;

  it('J14 is none at the level recorded, and one at signed when the audit that holds it counts', () => {
    const ledger = new Ledger();
    ledger.audit(S1, 'approved', undefined, { accepted: [GAP] });
    expect([accepted(S1, ledger, 'recorded'), accepted(S1, ledger, 'signed')]).toEqual([[], []]);
    ledger.audit(S1, 'approved', 'Z', { accepted: [GAP] });
    expect([accepted(S1, ledger, 'recorded'), accepted(S1, ledger, 'signed')]).toEqual([[], [GAP]]);
  });

  it('is gone with the audit after a change of the requirement, and stays after a change of a premise whose impact is judged as none', () => {
    const ledger = new Ledger();
    ledger.audit(S1, 'approved', 'Z', { accepted: [GAP] });
    expect(accepted(withPromise(S1, 'FR-1 statement', 'x'), ledger, 'signed')).toEqual([]);
    expect(accepted(S2, ledger, 'signed')).toEqual([]);
    ledger.impact(S1, S2, 'unaffected', 'Z');
    expect(accepted(S2, ledger, 'signed')).toEqual([GAP]);
  });
});
