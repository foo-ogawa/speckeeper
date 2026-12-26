/**
 * The items that exclude each other (`excludesTargets`), with the functions of the check over Instances that are written here.
 *
 * Test design:
 *  - Question: do two items of which one excludes the other fail when both are in force in one place, and only then? Source: the requirement that a
 *    contradiction that the form decides fails the check, and the design of the exclusion: a requirement is in force when it is not
 *    unconfirmed, a design item and a decision in the languages and the databases of their `appliesTo`. Method: pairs of requirements by their
 *    confirmation, of design items and decisions by their languages and databases, written on one side, on both and on none. Criterion: one error
 *    with both IDs, their files and the places that they share; none for the others.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stringify } from 'yaml';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { checkExclusions } from '../../src/core/ssot-rules.ts';
import { loadSsotSpecs } from '../../src/core/ssot-specs.ts';

// @verifies TYPE-10-01
describe('the items that exclude each other', () => {
  let root: string;
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'speckeeper-exclusions-'));
    mkdirSync(join(root, 'contracts'));
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  const errors = async (contract: string, a: object, b: object) => {
    writeFileSync(join(root, 'contracts/c.contract.yaml'), stringify({ id: contract, version: '1.0.0', typeName: 'Item', schema: { type: 'object' } }));
    writeFileSync(join(root, 'ssot.config.yaml'), stringify({ contracts: ['contracts'], instances: [{ files: ['a.yaml', 'b.yaml'], contract: `${contract}@1.0.0` }] }));
    writeFileSync(join(root, 'a.yaml'), stringify({ id: 'A', ...a }));
    writeFileSync(join(root, 'b.yaml'), stringify({ id: 'B', ...b }));
    const found: string[] = [];
    checkExclusions(await loadSsotSpecs(root, {}), (code, message, id) => void found.push(`[${id}] ${code} ${message}`));
    return found;
  };
  const REQUIREMENT = 'speckeeper.functional-requirement';
  const BOTH = (places = '') => `A (a.yaml) and B (b.yaml) exclude each other, and both are in force${places}`;
  const excludes = (id: string) => ({ excludesTargets: [id] });
  const confirmed = { confirmation: 'confirmed' };
  const unconfirmed = { confirmation: 'unconfirmed' };

  it('fails two confirmed requirements once, wherever the exclusion is written', async () => {
    expect(await errors(REQUIREMENT, { ...confirmed, ...excludes('B') }, confirmed)).toEqual([`[A] INSTANCE-008 ${BOTH()}`]);
    expect(await errors(REQUIREMENT, confirmed, { ...confirmed, ...excludes('A') })).toEqual(['[B] INSTANCE-008 B (b.yaml) and A (a.yaml) exclude each other, and both are in force']);
    expect(await errors(REQUIREMENT, { ...confirmed, ...excludes('B') }, { ...confirmed, ...excludes('A') })).toHaveLength(1);
    expect(await errors(REQUIREMENT, confirmed, confirmed)).toEqual([]);
  });

  it('passes a requirement beside a proposal that would take its place', async () => {
    expect(await errors(REQUIREMENT, { ...confirmed, ...excludes('B') }, unconfirmed)).toEqual([]);
    expect(await errors(REQUIREMENT, { ...unconfirmed, ...excludes('B') }, confirmed)).toEqual([]);
    expect(await errors(REQUIREMENT, { ...unconfirmed, ...excludes('B') }, unconfirmed)).toEqual([]);
  });

  it.each(['speckeeper.design-item', 'speckeeper.decision'])('fails two items of %s where their languages and their databases meet', async (contract) => {
    const of = (languages?: string[], dialects?: string[]) => ({ appliesTo: { languages, dialects } });
    const pair = (a: object, b: object) => errors(contract, { ...a, ...excludes('B') }, b);
    expect(await pair(of(['ts', 'go']), of(['go', 'rust']))).toEqual([`[A] INSTANCE-008 ${BOTH(' in go')}`]);
    expect(await pair(of(['ts']), of(['go']))).toEqual([]);
    expect(await pair(of(['ts'], ['mysql']), of(['ts'], ['sqlite', 'mysql']))).toEqual([`[A] INSTANCE-008 ${BOTH(' in ts, mysql')}`]);
    expect(await pair(of(['ts'], ['mysql']), of(['ts'], ['sqlite']))).toEqual([]);
    // without the field, every one
    expect(await pair(of(['ts'], ['mysql']), of(['ts']))).toEqual([`[A] INSTANCE-008 ${BOTH(' in ts, mysql')}`]);
    expect(await pair(of(['ts']), {})).toEqual([`[A] INSTANCE-008 ${BOTH(' in ts')}`]);
  });

  it('leaves an ID that no Instance has to the validation of the relations', async () => {
    expect(await errors(REQUIREMENT, { ...confirmed, ...excludes('C') }, confirmed)).toEqual([]);
  });
});
