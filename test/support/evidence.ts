/** States and evidence that are made by hand, for the tests of what a requirement lacks: no project is read */
import { createHash } from 'node:crypto';
import { evidenceName, evidenceState, type AuditEvidence, type AuthoredEvidence, type Evidence, type NamedEvidence } from '../../src/review/evidence.js';
import type { CheckedSignature } from '../../src/review/signatures.js';
import { stateValue, type RequirementState } from '../../src/review/state.js';

/** A hash that stands for a content */
export const hash = (content: string): string => `sha256:${createHash('sha256').update(content).digest('hex')}`;

export const BASIS = { kind: 'decision' as const, ref: 'docs/decisions.md', note: 'The limit is 200.' };

/** A requirement with one promise, one block, and premises of three kinds */
export const S1: RequirementState = {
  target: 'FR-1',
  reading: { graph: 1, items: 1, ts: 1 },
  promises: { 'FR-1 statement': hash('statement 1') },
  blocks: { 'src/a.ts#total (FR-1)': hash('block 1') },
  premises: { code: hash('code 1'), items: null, packages: null, generators: null, config: hash('config 1'), risks: null, data: hash('data 1'), environment: hash('environment 1') },
};

/** The state after a change of one part of it */
export const withPremise = (state: RequirementState, kind: keyof RequirementState['premises'], content: string): RequirementState => ({ ...state, premises: { ...state.premises, [kind]: hash(content) } });
export const withBlock = (state: RequirementState, content: string): RequirementState => ({ ...state, blocks: { ...state.blocks, 'src/a.ts#total (FR-1)': hash(content) } });
export const withPromise = (state: RequirementState, unit: string, content: string): RequirementState => ({ ...state, promises: { ...state.promises, [unit]: hash(content) } });

/** What is written of a requirement: each evidence with the key that signed it, when one did */
export class Ledger {
  readonly evidence: NamedEvidence[] = [];
  readonly signatures = new Map<string, CheckedSignature>();
  private count = 0;

  /** Adds an evidence, checked as signed by the key of one letter, and returns its name */
  private add(evidence: Evidence, key: string | undefined): string {
    const name = evidenceName(evidence);
    this.evidence.push({ name, evidence });
    const role = evidence.kind === 'authored' ? 'author' : 'audit';
    // only the check of the signatures makes a checked one, and a test by hand
    if (key !== undefined) this.signatures.set(name, { target: evidence.target, role, key: `SHA256:${key.repeat(43)}` } as unknown as CheckedSignature);
    return name;
  }

  /** The fields of every evidence. The times go backwards, so that a rule that reads them is found */
  private common(state: RequirementState) {
    return { target: state.target, state: evidenceState(state), tool: '1.0.0', recordedAt: new Date(Date.UTC(2026, 0, 1) - 86_400_000 * this.count++).toISOString() };
  }

  audit(state: RequirementState, result: AuditEvidence['result'], key?: string, rest: Partial<Pick<AuditEvidence, 'answers' | 'accepted'>> = {}): string {
    return this.add({ ...this.common(state), kind: 'audit', result, answers: [], ...rest }, key);
  }

  impact(from: RequirementState, to: RequirementState, result: 'unaffected' | 'reaudit', key?: string): string {
    return this.add({ ...this.common(to), kind: 'impact', from: stateValue(from, 'audit'), result, changes: [{ input: 'code', from: from.premises.code, to: to.premises.code }] }, key);
  }

  authored(state: RequirementState, from: string[], key?: string, rest: Partial<Pick<AuthoredEvidence, 'reason' | 'basis'>> = {}): string {
    return this.add({ ...this.common(state), kind: 'authored', from, ...rest }, key);
  }

  /** The evidence of the removal of the requirement */
  removed(from: string[], rest: Partial<Pick<AuthoredEvidence, 'reason' | 'basis'>> = {}): string {
    const state = { value: null, reading: {}, promises: {}, blocks: {}, premises: {} };
    return this.add({ ...this.common(S1), state, kind: 'authored', from, ...rest }, undefined);
  }
}
