/**
 * The contradictions that a reader found between two requirements (`relationFindings`), in `speckeeper check`.
 *
 * Test design:
 *  - Question 1: does a contradiction that is recorded fail the check with the two requirements until its resolution is recorded? Source: the
 *    acceptance criterion FR-003-02. Method: two requirements, with the finding on either of them or on both, with and without `resolution`.
 *    Criterion: one error for the two, with both IDs and the note; none after the resolution of each finding.
 *  - Question 2: does it fail whatever the state of the requirements and the settings are, and does nothing fail without the field? Method: requirements
 *    that are not confirmed; the check without the fragments; the finding of no relation.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { stringify } from 'yaml';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkCommand } from '../../src/cli/check.ts';

// @verifies FR-003-02, TRACE-28-01
describe('the contradictions of the texts of two requirements', () => {
  let root: string;
  let output: string[];
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'speckeeper-contradictions-'));
    mkdirSync(join(root, 'contracts'));
    output = [];
    vi.spyOn(process, 'cwd').mockReturnValue(root);
    vi.spyOn(console, 'log').mockImplementation((...args) => void output.push(args.join(' ')));
  });
  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(root, { recursive: true, force: true });
  });

  const errors = async (a: object[] | undefined, b?: object[]) => {
    output.length = 0;
    process.exitCode = undefined;
    writeFileSync(join(root, 'contracts/c.contract.yaml'), stringify({ id: 'speckeeper.functional-requirement', version: '1.0.0', typeName: 'Item', schema: { type: 'object' } }));
    writeFileSync(join(root, 'ssot.config.yaml'), stringify({ contracts: ['contracts'], instances: [{ files: ['a.yaml', 'b.yaml'], contract: 'speckeeper.functional-requirement@1.0.0' }] }));
    const requirement = (id: string, relationFindings?: object[]) => stringify({ id, confirmation: 'unconfirmed', ...(relationFindings === undefined ? {} : { relationFindings }) });
    writeFileSync(join(root, 'a.yaml'), requirement('FR-A', a));
    writeFileSync(join(root, 'b.yaml'), requirement('FR-B', b));
    writeFileSync(join(root, 'code.ts'), '// @implements FR-A FR-B\n// @verifies FR-A FR-B\n');
    writeFileSync(join(root, 'speckeeper.config.yaml'), stringify({ ssot: {}, sources: ['implements', 'verifiedBy'].map((relation) => ({ type: 'annotation', paths: ['code.ts'], relation })) }));
    await checkCommand(undefined, {});
    const lines = output.join('\n').split('\n').filter((line) => /[✗⚠]/.test(line)).map((line) => line.trim());
    expect(process.exitCode).toBe(lines.length > 0 ? 1 : undefined);
    return lines;
  };
  const contradiction = (target: string, resolution?: string) => ({ target, finding: 'contradiction', note: `The limit is not the one of ${target}.`, ...(resolution === undefined ? {} : { resolution }) });

  it('fails until the resolution is recorded, wherever the finding is written', async () => {
    expect(await errors([contradiction('FR-B')])).toEqual(['✗ [FR-A] INSTANCE-009 FR-A (a.yaml) and FR-B (b.yaml) were found to contradict each other, and no resolution is recorded: The limit is not the one of FR-B.']);
    expect(await errors(undefined, [contradiction('FR-A')])).toEqual(['✗ [FR-B] INSTANCE-009 FR-B (b.yaml) and FR-A (a.yaml) were found to contradict each other, and no resolution is recorded: The limit is not the one of FR-A.']);
    expect(await errors([contradiction('FR-B', 'Both have the limit of 10 now.')])).toEqual([]);
    expect(await errors([contradiction('FR-B', ' ')])).toHaveLength(1);
  });

  it('says the two once, and fails while one of several findings is not resolved', async () => {
    expect(await errors([contradiction('FR-B'), contradiction('FR-B')], [contradiction('FR-A')])).toHaveLength(1);
    expect(await errors([contradiction('FR-B', 'Resolved.')], [contradiction('FR-A')])).toHaveLength(1);
    expect(await errors([contradiction('FR-B', 'Resolved.')], [contradiction('FR-A', 'Resolved.')])).toEqual([]);
  });

  it('says one with a requirement that is not there by its ID', async () => {
    expect(await errors([contradiction('FR-C')])).toEqual([expect.stringContaining('FR-A (a.yaml) and FR-C were found')]);
  });

  it('fails for no finding of no relation, and for no requirement without the field', async () => {
    expect(await errors([{ target: 'FR-B', finding: 'none', note: 'Both read dates.' }])).toEqual([]);
    expect(await errors(undefined)).toEqual([]);
  });
});
