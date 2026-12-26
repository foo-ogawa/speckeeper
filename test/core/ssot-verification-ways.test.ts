/**
 * `speckeeper check` with the records of the acceptance criteria (`coverage.evidence`) and with the criteria of several methods (`verificationMethods`).
 *
 * Test design:
 *  - Question 1: with `evidence: error`, does each criterion verified otherwise than by a test need its record, and is the count the default?
 *    Source: the plan of the verification of the tool: a criterion verified by inspection, analysis, review or demo has to be tied to its record,
 *    by a setting, as the criteria without a record were only counted before. Method: a design item with a criterion of each method with and
 *    without `evidence`, in the three settings. Criterion: the error of the criterion with its method, or none and the same counts.
 *  - Question 2: does a criterion of several methods need all of them, or one? Source: the same plan: with `all`, the lack of one fails; with `any`, one is
 *    enough. Method: `all` and `any` of a test and an inspection, and of two records, with each combination of the test and the records; in the
 *    modes markers and results. Criterion: the errors, and the lines of the criteria by how they are verified.
 *  - Question 3: is a record of such a criterion read as `evidence` is: an entry that is no file and no item fails? Method: a wrong entry in one way.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { stringify } from 'yaml';
import { checkCommand } from '../../src/cli/check.js';

const RECORD = ['docs/record.md'];
const inspection = (evidence?: string[]) => ({ method: 'inspection', ...(evidence === undefined ? {} : { evidence }) });

// @verifies COVER-15-01, COVER-15-02
describe('check: the records and the methods of the acceptance criteria', { timeout: 60_000 }, () => {
  let directory: string;
  let output: string[];

  const write = (path: string, content: string) => {
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), content);
  };
  /** The errors of the check of a design item with one criterion, `DS-1-01`, which a test names when `test` is given */
  const check = async (criterion: object, { test, coverage = { mode: 'markers', evidence: 'error' }, languages = ['ts'] }: { test?: boolean | 'failed'; coverage?: object; languages?: string[] } = {}) => {
    output.length = 0;
    process.exitCode = undefined;
    write('.gitignore', 'node_modules\nbuild\n');
    write('node_modules/local/design-item.contract.yaml', stringify({ id: 'speckeeper.design-item', version: '1.0.0', typeName: 'Item', schema: { type: 'object' } }));
    write('ssot.config.yaml', stringify({ contracts: ['node_modules/local'], instances: [{ files: ['design.yaml'], contract: 'speckeeper.design-item@1.0.0' }] }));
    write('design.yaml', stringify({ id: 'DS-1', appliesTo: { languages }, derivedFrom: 'record', acceptanceCriteria: [{ id: 'DS-1-01', description: 'd', ...criterion }] }));
    write('docs/record.md', 'Seen.\n');
    write('src/a.ts', '// @implements DS-1\nexport const A = 1;\n');
    write('deploy/a.yaml', 'a: 1\n');
    write('test/a.test.ts', `// @verifies DS-1${test ? ', DS-1-01' : ''}\nit('adds', () => {});\n`);
    write('build/r.json', JSON.stringify({ testResults: [{ name: join(directory, 'test/a.test.ts'), status: 'passed', assertionResults: [{ ancestorTitles: [], title: 'adds', fullName: 'adds', status: test === 'failed' ? 'failed' : 'passed' }] }] }));
    write(
      'speckeeper.config.yaml',
      stringify({
        ssot: {
          fragments: [{ sources: ['src/**'], tests: ['test/**'] }],
          files: [{ files: ['deploy/**'], items: ['DS-1'] }],
          requireRequirementTrace: { enforce: false, reason: 'no requirement here' },
          results: ['build/r.json'],
          coverage,
        },
      }),
    );
    execFileSync('git', ['init', '-q'], { cwd: directory });
    execFileSync('git', ['add', '-A'], { cwd: directory, stdio: 'ignore' });
    await checkCommand(undefined, {});
    const lines = output.join('\n').split('\n').map((line) => line.trim());
    return {
      errors: lines.filter((line) => /[✗⚠]|Check failed/.test(line)),
      state: lines.find((line) => line.startsWith('Verification of acceptance criteria'))?.replace(/^.*?: /, ''),
      exit: process.exitCode,
    };
  };
  const NO_RECORD = (methods: string) => `✗ [DS-1-01] COVERAGE-014 The acceptance criterion has no record (evidence) of its verification by ${methods}`;
  const NO_TEST = '✗ [DS-1-01] COVERAGE-009 The acceptance criterion verified by test is not covered in ts: no test';
  const TESTED = 'by a test 1, otherwise with a record 0; not yet: without a test 0, without a record 0';
  const RECORDED = 'by a test 0, otherwise with a record 1 (DS-1-01); not yet: without a test 0, without a record 0';
  const UNTESTED = 'by a test 0, otherwise with a record 0; not yet: without a test 1 (DS-1-01), without a record 0';
  const UNRECORDED = 'by a test 0, otherwise with a record 0; not yet: without a test 0, without a record 1 (DS-1-01)';

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-ssot-ways-'));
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

  describe('the records that coverage.evidence asks for', () => {
    it.each(['inspection', 'analysis', 'review', 'demo'])('fails a criterion verified by %s without a record with error, and only counts it with count and by default', async (verificationMethod) => {
      expect(await check({ verificationMethod })).toEqual({ errors: [NO_RECORD(verificationMethod)], state: UNRECORDED, exit: 1 });
      expect(await check({ verificationMethod, evidence: [] })).toMatchObject({ errors: [NO_RECORD(verificationMethod)] });
      expect(await check({ verificationMethod, evidence: RECORD })).toEqual({ errors: [], state: RECORDED, exit: undefined });
      for (const evidence of ['count', undefined]) {
        expect(await check({ verificationMethod }, { coverage: { mode: 'markers', evidence } })).toEqual({ errors: [], state: UNRECORDED, exit: undefined });
      }
    });

    it('asks a criterion verified by a test, and one without a method, for no record', async () => {
      expect(await check({ verificationMethod: 'test' }, { test: true })).toEqual({ errors: [], state: TESTED, exit: undefined });
      expect((await check({}, { coverage: { mode: 'markers', evidence: 'error', criteria: 'count' } })).errors).toEqual([]);
    });

    it('does not fail by criteria: count, which is of the tests', async () => {
      expect((await check({ verificationMethod: 'review' }, { coverage: { mode: 'markers', criteria: 'count' } })).errors).toEqual([]);
      expect((await check({ verificationMethod: 'review' }, { coverage: { mode: 'markers', criteria: 'count', evidence: 'error' } })).errors).toEqual([NO_RECORD('review')]);
    });

    it('says a record that is no file and no item once', async () => {
      expect((await check({ verificationMethod: 'review', evidence: ['docs/none.md'] })).errors).toEqual([expect.stringContaining('INSTANCE-003 The evidence "docs/none.md" is neither')]);
    });

    it('refuses another value', async () => {
      expect((await check({}, { coverage: { mode: 'markers', evidence: 'all' } })).errors).toHaveLength(1);
      expect(output.join('\n')).toContain('ssot.coverage.evidence is "all": write one of error, count');
    });
  });

  describe('a criterion of several methods', () => {
    const all = (...ways: object[]) => ({ verificationMethods: { all: ways } });
    const any = (...ways: object[]) => ({ verificationMethods: { any: ways } });
    const TEST = { method: 'test' };

    it('with all, needs the test and the record', async () => {
      expect(await check(all(TEST, inspection(RECORD)), { test: true })).toEqual({ errors: [], state: TESTED, exit: undefined });
      expect(await check(all(TEST, inspection()), { test: true })).toEqual({ errors: [NO_RECORD('inspection')], state: UNRECORDED, exit: 1 });
      expect(await check(all(TEST, inspection(RECORD)))).toEqual({ errors: [NO_TEST], state: UNTESTED, exit: 1 });
      expect((await check(all(TEST, inspection()))).errors.sort()).toEqual([NO_TEST, NO_RECORD('inspection')]);
    });

    it('with all, needs each record, and says the methods of those that are missing', async () => {
      const analysis = { method: 'analysis' };
      expect(await check(all(inspection(RECORD), { ...analysis, evidence: RECORD }))).toEqual({ errors: [], state: RECORDED, exit: undefined });
      expect(await check(all(inspection(RECORD), analysis))).toEqual({ errors: [NO_RECORD('analysis')], state: UNRECORDED, exit: 1 });
      expect((await check(all(inspection(), analysis))).errors).toEqual([NO_RECORD('inspection, analysis')]);
    });

    it('with any, needs the test or the record', async () => {
      expect(await check(any(TEST, inspection()), { test: true })).toEqual({ errors: [], state: TESTED, exit: undefined });
      expect(await check(any(TEST, inspection(RECORD)))).toEqual({ errors: [], state: RECORDED, exit: undefined });
      expect(await check(any(TEST, inspection()))).toEqual({ errors: [`${NO_TEST}, and no record of its verification by inspection`], state: UNTESTED, exit: 1 });
      expect(await check(any(inspection(), TEST), { languages: ['file'] })).toMatchObject({
        errors: ['✗ [DS-1-01] COVERAGE-010 The acceptance criterion verified by test has no test, and no record of its verification by inspection'],
      });
    });

    it('with any, needs one of the records', async () => {
      const analysis = { method: 'analysis' };
      expect(await check(any(inspection(RECORD), analysis))).toEqual({ errors: [], state: RECORDED, exit: undefined });
      expect(await check(any(inspection(), analysis))).toEqual({ errors: [NO_RECORD('inspection or analysis')], state: UNRECORDED, exit: 1 });
      expect((await check(any(inspection(), analysis), { coverage: { mode: 'markers' } })).errors).toEqual([]);
    });

    it('a test that failed fails the check, whatever the records are', async () => {
      const coverage = { mode: 'results', evidence: 'error' };
      expect((await check(any(TEST, inspection(RECORD)), { test: true, coverage })).errors).toEqual([]);
      expect((await check(any(TEST, inspection(RECORD)), { test: 'failed', coverage })).errors).toEqual([expect.stringContaining('RESULT-003')]);
      expect((await check(all(TEST, inspection(RECORD)), { test: 'failed', coverage })).errors).toEqual([expect.stringContaining('RESULT-003')]);
    });

    it('checks the entries of the records of each method, and counts no method with a wrong one', async () => {
      const wrong = ['docs/none.md'];
      expect(await check(all(inspection(RECORD), { method: 'analysis', evidence: wrong }))).toMatchObject({ errors: [expect.stringContaining('[DS-1-01] INSTANCE-003')], state: UNRECORDED });
      expect(await check(any(inspection(RECORD), { method: 'analysis', evidence: wrong }))).toMatchObject({ errors: [expect.stringContaining('[DS-1-01] INSTANCE-003')], state: RECORDED });
    });

    it('does not take a record that is not there for a test: with any, the criterion asks for the test', async () => {
      const wrong = any(TEST, inspection(['docs/none.md']));
      expect(await check(wrong)).toMatchObject({
        errors: expect.arrayContaining([`${NO_TEST}, and no record of its verification by inspection`, expect.stringContaining('INSTANCE-003')]),
        state: UNTESTED,
      });
      expect(await check(wrong, { test: true })).toMatchObject({ errors: [expect.stringContaining('INSTANCE-003')], state: TESTED });
    });

    it('asks a requirement the same without the coverage (before the change, it passed with neither a test nor a record)', async () => {
      const requirement = async (evidence: string[]) => {
        write('fr.yaml', stringify({ id: 'FR-1', acceptanceCriteria: [{ id: 'FR-1-01', ...any(TEST, inspection(evidence)) }] }));
        write('docs/record.md', 'Seen.\n');
        write('.gitignore', 'node_modules\n');
        write('src/a.ts', '// @implements FR-1\nexport const A = 1;\n');
        write('node_modules/local/fr.contract.yaml', stringify({ id: 'speckeeper.functional-requirement', version: '1.0.0', typeName: 'Item', schema: { type: 'object' } }));
        write('ssot.config.yaml', stringify({ contracts: ['node_modules/local'], instances: [{ files: ['fr.yaml'], contract: 'speckeeper.functional-requirement@1.0.0' }] }));
        const errors: string[][] = [];
        // by the fragments, and by the annotations of the sources alone
        for (const ssot of [{ fragments: [{ sources: ['src/**'] }] }, {}]) {
          write('speckeeper.config.yaml', stringify({ ssot, sources: [{ type: 'annotation', paths: ['src/*'], relation: 'implements' }] }));
          execFileSync('git', ['init', '-q'], { cwd: directory });
          execFileSync('git', ['add', '-A'], { cwd: directory, stdio: 'ignore' });
          output.length = 0;
          await checkCommand(undefined, {});
          errors.push(output.join('\n').split('\n').filter((line) => /[✗⚠]|Check failed/.test(line)).map((line) => line.trim()));
        }
        return errors;
      };
      const NO_TEST_OF_FR = ['✗ [FR-1] REQUIREMENT-002 No test names the requirement'];
      expect(await requirement(['docs/none.md'])).toEqual([NO_TEST_OF_FR, NO_TEST_OF_FR]);
      expect(await requirement([])).toEqual([NO_TEST_OF_FR, NO_TEST_OF_FR]);
      expect(await requirement(RECORD)).toEqual([[], []]);
    });

    it('with criteria: count, only counts the lack of the test, in all and in any', async () => {
      const coverage = { mode: 'markers', criteria: 'count', evidence: 'error' };
      expect(await check(all(TEST, inspection(RECORD)), { coverage })).toMatchObject({ errors: [], state: UNTESTED });
      expect(await check(any(TEST, inspection()), { coverage })).toMatchObject({ errors: [], state: UNTESTED });
    });
  });
});
