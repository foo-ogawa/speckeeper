/**
 * The evidence files (src/review/evidence.ts) and the values of a state (src/review/state.ts).
 *
 * Test design:
 *  - Question 1: is a file that was changed, renamed or moved after it was written found, by the file alone? Source: EVIDENCE-1. Method: one change of each kind to a written file. Negative control: the line
 *    endings of a checkout.
 *  - Question 2: is a file that is there never written again? Source: FR-050-05.
 *  - Question 3: does the text of a signature hold every field of an evidence but the signature? Method: each field is changed, one at a time.
 *  - Question 4: which kinds of premises are in the value for the tests and which in the one for an audit? Source: FINGERPRINT-11. Method: each kind is changed, one at a time.
 */
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { evidenceName, evidenceState, evidenceText, readEvidence, writeEvidence, type AuditEvidence, type AuthoredEvidence, type ImpactEvidence } from '../../src/review/evidence.js';
import { stateValue, subjectValue, type RequirementState } from '../../src/review/state.js';
import { BASIS, hash, S1, withBlock, withPremise, withPromise } from '../support/evidence.js';

const common = { target: 'FR-1', state: evidenceState(S1), commit: '0'.repeat(40), tool: '1.0.0', recordedAt: '2026-01-02T03:04:05.000Z', note: 'n' };
const signature = { role: 'audit' as const, key: `SHA256:${'A'.repeat(43)}`, signature: '-----BEGIN SSH SIGNATURE-----\nAAAA\n-----END SSH SIGNATURE-----\n' };
const AUDIT: AuditEvidence = { ...common, kind: 'audit', result: 'approved', answers: [], accepted: [{ item: 'FR-1-01', lacks: 'test', reason: 'r', basis: [BASIS] }], signature };
const IMPACT: ImpactEvidence = { ...common, kind: 'impact', from: hash('from'), result: 'unaffected', changes: [{ input: 'src/b.ts#add', from: hash('1'), to: hash('2') }], signature };
const AUTHORED: AuthoredEvidence = { ...common, kind: 'authored', from: [], reason: 'r', basis: [BASIS], requests: ['#12'], signature: { ...signature, role: 'author' } };

// @verifies EVIDENCE-1-01, FR-050-05
describe('an evidence file', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'speckeeper-evidence-'));
  });
  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });
  const at = (name: string, target = 'FR-1') => join(dir, target, name);

  it.each([['audit', AUDIT], ['impact', IMPACT], ['authored', AUTHORED]] as const)('of the kind %s is read as it was written, under a name of its subject and its content', (kind, evidence) => {
    const name = writeEvidence(dir, evidence);
    expect(name).toBe(evidenceName(evidence));
    expect(name).toMatch(new RegExp(`^${kind}-${subjectValue(S1).slice('sha256:'.length, 'sha256:'.length + 16)}-[0-9a-f]{64}\\.yaml$`));
    expect(readEvidence(dir, 'FR-1')).toEqual({ evidence: [{ name, evidence }], problems: [] });
  });

  it('is a problem after a change of one letter, under another name, and in the folder of another requirement', () => {
    const name = writeEvidence(dir, AUDIT);
    const text = readFileSync(at(name), 'utf-8');
    const problemOf = (target = 'FR-1') => {
      const { evidence, problems } = readEvidence(dir, target);
      expect(evidence).toEqual([]);
      return problems.length;
    };

    writeFileSync(at(name), text.replace('approved', 'approve'));
    expect(problemOf()).toBe(1);
    writeFileSync(at(name), `# seen\n${text}`);
    expect(problemOf()).toBe(1);
    writeFileSync(at(name), text);

    const other = name.replace(/[0-9a-f]\.yaml$/, (end) => (end.startsWith('0') ? '1.yaml' : '0.yaml'));
    renameSync(at(name), at(other));
    expect(problemOf()).toBe(1);
    renameSync(at(other), at(name));

    mkdirSync(join(dir, 'FR-2'));
    renameSync(at(name), at(name, 'FR-2'));
    expect(problemOf('FR-2')).toBe(1);
    renameSync(at(name, 'FR-2'), at(name));

    // negative control: the line endings of a checkout
    writeFileSync(at(name), text.replace(/\n/g, '\r\n'));
    expect(readEvidence(dir, 'FR-1').problems).toEqual([]);
  });

  it('is not written again when it is there, and another one is a file beside it', () => {
    const name = writeEvidence(dir, AUDIT);
    const then = new Date('2020-01-01T00:00:00Z');
    utimesSync(at(name), then, then);
    expect(writeEvidence(dir, AUDIT)).toBe(name);
    expect(statSync(at(name)).mtime).toEqual(then);
    writeEvidence(dir, { ...AUDIT, result: 'returned' });
    writeEvidence(dir, { ...AUDIT, note: 'another' });
    expect(readdirSync(join(dir, 'FR-1'))).toHaveLength(3);
    expect(existsSync(at(name))).toBe(true);
  });

  it('has no evidence and no problem for a requirement without a folder', () => {
    expect(readEvidence(dir, 'FR-9')).toEqual({ evidence: [], problems: [] });
  });
});

// @verifies EVIDENCE-1-02
describe('the text that a signature is over', () => {
  it.each([['audit', AUDIT], ['impact', IMPACT], ['authored', AUTHORED]] as const)('of the kind %s changes with every field but the signature, and with the role', (_kind, evidence) => {
    const as = { role: 'audit' as const };
    const text = evidenceText(evidence, as);
    for (const field of Object.keys(evidence)) expect(evidenceText({ ...evidence, [field]: 'another' } as typeof evidence, as) === text, field).toBe(field === 'signature');
    expect(evidenceText(evidence, { role: 'author' })).not.toBe(text);
    expect(evidenceText(evidence, { role: 'audit', roleId: 'ROLE-1' })).not.toBe(text);
  });
});

// @verifies FINGERPRINT-11-01
describe('the values of a state', () => {
  it('are of the subject alone, for the tests, and for an audit', () => {
    const changed = (state: RequirementState) => ({
      subject: subjectValue(state) !== subjectValue(S1),
      test: stateValue(state, 'test') !== stateValue(S1, 'test'),
      audit: stateValue(state, 'audit') !== stateValue(S1, 'audit'),
    });
    expect(changed(structuredClone(S1))).toEqual({ subject: false, test: false, audit: false });
    expect(changed(withPromise(S1, 'FR-1 statement', 'x'))).toEqual({ subject: true, test: true, audit: true });
    expect(changed(withBlock(S1, 'x'))).toEqual({ subject: true, test: true, audit: true });
    for (const kind of Object.keys(S1.premises) as (keyof RequirementState['premises'])[]) {
      expect(changed(withPremise(S1, kind, 'x')), kind).toEqual({ subject: false, test: kind !== 'risks', audit: kind !== 'environment' });
    }
    expect(changed({ ...S1, reading: { ...S1.reading, ts: 2 } })).toEqual({ subject: false, test: true, audit: true });
    // a kind that is not there is another state than one that is
    expect(changed({ ...S1, premises: { ...S1.premises, data: null } })).toEqual({ subject: false, test: true, audit: true });
  });
});
