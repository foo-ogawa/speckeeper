/**
 * `speckeeper check` with the fields of a requirement that say where it comes from and what it takes: `derived` and `derivedRationale`,
 * `acceptsInput` with the `kind` of the acceptance criteria, and `basis`.
 *
 * Test design:
 *  - Question 1: with `requireUsecase`, does a requirement either name a use case or say that it is derived and why? Source: the plan of the
 *    verification of the tool: a requirement that comes from no purpose is marked and explained, and the list of them is given. Method: a
 *    requirement with and without a use case, `derived` and its rationale. Criterion: the error, and the IDs of the derived ones in the summary;
 *    nothing of it without the setting.
 *  - Question 2: does a requirement that accepts input need a criterion of the kind robust, and is one that does not say so asked for none? Source:
 *    the same plan: the field is written for the requirements that take an input, and holds for them alone. Method: the field true, false and
 *    left out, with criteria of each kind.
 *  - Question 3: are the requirements without a basis counted apart from those whose basis says that none was found? Source: the same plan. Method: a
 *    requirement without the field, with an empty one, with the kind none, and with none and a decision. Criterion: the line of the summary.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { stringify } from 'yaml';
import { checkCommand } from '../../src/cli/check.js';

// @verifies TRACE-20-02, TRACE-25-01, TRACE-16-02
describe('check: the fields of a requirement', { timeout: 60_000 }, () => {
  let directory: string;
  let output: string[];

  const write = (path: string, content: string) => {
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), content);
  };
  /** The check of requirements FR-1, FR-2, …, each implemented and tested, with the fields given */
  const check = async (requirements: object[], ssot: object = {}, contract = 'speckeeper.functional-requirement') => {
    output.length = 0;
    process.exitCode = undefined;
    const contracts = { 'usecase.yaml': 'speckeeper.usecase', 'fr.yaml': contract };
    for (const id of Object.values(contracts)) write(`node_modules/local/${id}.contract.yaml`, stringify({ id, version: '1.0.0', typeName: 'Item', schema: { type: 'object' } }));
    write('ssot.config.yaml', stringify({ contracts: ['node_modules/local'], instances: Object.entries(contracts).map(([file, id]) => ({ files: [file], contract: `${id}@1.0.0` })) }));
    write('.gitignore', 'node_modules\n');
    write('usecase.yaml', stringify({ id: 'UC-1' }));
    const items = requirements.map((fields, i) => ({ id: `FR-${i + 1}`, ...fields }));
    write('fr.yaml', items.map((each) => stringify(each)).join('---\n'));
    const ids = items.map(({ id }) => id).join(' ');
    write('src/a.ts', `// @implements ${ids}\nexport const A = 1;\n`);
    write('test/a.test.ts', `// @verifies ${ids}\nit('a', () => {});\n`);
    write('speckeeper.config.yaml', stringify({ ssot: { fragments: [{ sources: ['src/**'], tests: ['test/**'] }], ...ssot } }));
    execFileSync('git', ['init', '-q'], { cwd: directory });
    execFileSync('git', ['add', '-A'], { cwd: directory, stdio: 'ignore' });
    await checkCommand(undefined, {});
    const lines = output.join('\n').split('\n').map((line) => line.trim());
    return { errors: lines.filter((line) => /[✗⚠]|Check failed/.test(line)), lines, exit: process.exitCode };
  };
  const UC = { satisfiesTargets: ['UC-1'] };

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-ssot-fields-'));
    output = [];
    vi.spyOn(process, 'cwd').mockReturnValue(directory);
    vi.spyOn(console, 'log').mockImplementation((...args) => void output.push(args.join(' ')));
    vi.spyOn(console, 'error').mockImplementation((...args) => void output.push(args.join(' ')));
  });
  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(directory, { recursive: true, force: true });
  });

  describe('derived, with requireUsecase', () => {
    const required = { requireUsecase: true };
    const WHY = { derived: true, derivedRationale: 'The limit follows from the size of the buffer.' };
    const NO_USECASE = '✗ [FR-1] INSTANCE-004 The requirement names no use case (speckeeper.usecase) in satisfiesTargets (fr.yaml)';
    const NO_WHY = '✗ [FR-1] INSTANCE-006 The requirement is derived and does not say why it is needed: write derivedRationale (fr.yaml)';

    it('passes a requirement that is derived and says why, and lists it', async () => {
      const { errors, lines, exit } = await check([WHY, UC, WHY], required);
      expect({ errors, exit }).toEqual({ errors: [], exit: undefined });
      expect(lines).toContain('Requirements that name a use case: 1 of 3 (use cases 1)');
      expect(lines).toContain('Requirements that name none and are derived: 2 (FR-1, FR-3)');
      expect((await check([UC], required)).lines).toContain('Requirements that name none and are derived: 0');
    });

    it('asks a requirement that names a use case for no rationale, derived or not', async () => {
      expect(await check([{ ...UC, derived: true }, { ...UC, derived: true, derivedRationale: ' ' }], required)).toMatchObject({ errors: [], exit: undefined });
    });

    it.each([
      ['without a use case and derived', {}, NO_USECASE],
      ['with derived: false', { derived: false, derivedRationale: 'x' }, NO_USECASE],
      ['with a rationale alone', { derivedRationale: 'x' }, NO_USECASE],
      ['derived without a rationale', { derived: true }, NO_WHY],
      ['derived with a blank rationale', { derived: true, derivedRationale: ' \n' }, NO_WHY],
    ])('fails a requirement %s', async (_, fields, error) => {
      expect(await check([fields], required)).toMatchObject({ errors: [error], exit: 1 });
      // without the setting, nothing of it is said
      const { errors, lines } = await check([fields]);
      expect(errors).toEqual([]);
      expect(lines.filter((line) => line.includes('derived:'))).toEqual([]);
    });
  });

  describe('acceptsInput', () => {
    const criteria = (...kinds: (string | undefined)[]) => ({ acceptanceCriteria: kinds.map((kind, i) => ({ id: `FR-1-0${i + 1}`, ...(kind === undefined ? {} : { kind }) })) });
    const NO_ROBUST = '✗ [FR-1] INSTANCE-007 The requirement accepts input and has no acceptance criterion of the kind robust (fr.yaml)';

    it('fails a requirement that accepts input without a robust criterion, of each kind of requirement', async () => {
      for (const fields of [{}, criteria(), criteria('normal'), criteria('normal', undefined)]) {
        expect(await check([{ acceptsInput: true, ...fields }])).toMatchObject({ errors: [NO_ROBUST], exit: 1 });
      }
      for (const contract of ['speckeeper.nonfunctional-requirement', 'speckeeper.constraint']) {
        expect((await check([{ acceptsInput: true }], {}, contract)).errors).toEqual([NO_ROBUST]);
      }
    });

    it('passes one with a robust criterion, and asks for none without the field or with false', async () => {
      for (const fields of [{ acceptsInput: true, ...criteria('normal', 'robust') }, criteria('normal'), { acceptsInput: false, ...criteria('normal') }]) {
        expect(await check([fields])).toMatchObject({ errors: [], exit: undefined });
      }
    });
  });

  it('counts apart the requirements without a basis and those whose basis is none, each with its ID', async () => {
    const basis = (...kinds: string[]) => ({ basis: kinds.map((kind) => ({ kind, note: 'n' })) });
    const { errors, lines } = await check([{}, basis(), basis('none'), basis('none', 'none'), basis('none', 'decision'), basis('record')]);
    expect(errors).toEqual([]);
    expect(lines).toContain('Requirement bases: without the field basis 2 (FR-1, FR-2), of the kind none only 2 (FR-3, FR-4)');
    expect((await check([basis('decision')])).lines).toContain('Requirement bases: without the field basis 0, of the kind none only 0');
  });
});
