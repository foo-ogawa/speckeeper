/**
 * `speckeeper check --format json` (src/cli/check-report.ts, src/core/ssot-report.ts).
 *
 * Test design:
 *  - Question 1: is stdout one JSON document of the form that the contract gives (`CheckReport` of cli-contract.yaml), and nothing else, for each kind of
 *    project: without `ssot`, with it and without `coverage`, in the modes `markers` and `results`, and with `--coverage`? Source: CHECK-609. Method: the schema
 *    of the contract reads the output, with no field beside those it declares. Negative control: the schema refuses a report with a field left out.
 *  - Question 2: does it say what the text says? Source: CHECK-609 (one count for both). Method: both runs of each project. Criterion: the lines of the issues made
 *    from the JSON are those of the text in their order, the numbers are those of the lines of the summary, and the exit code is the same.
 *  - Question 3: is the verdict of each requirement right? Source: CHECK-609 and FR-009-02. Method: one requirement for each case (all is there, by a design
 *    item in two languages; no test; a test that failed; no record; a record; nothing), and the settings that change what counts.
 *  - Question 4: are the commit, the changes and the places of the issues right? Method: a commit and a change after it, a folder without git; the paths of the
 *    issues as fields, also one with a space and a bracket.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stringify } from 'yaml';
import { z } from 'zod';
import { checkCommand, type CheckCommandOptions } from '../../src/cli/check.js';
import { schemas } from '../../src/generated/schemas.js';
import type { CheckReport } from '../../src/generated/types.js';
import { VERSION } from '../../src/utils/version.js';
import { repoRoot, writeSsotProject } from '../support/ssot-project.js';

/** The schema of the contract, which refuses fields that it does not declare */
const closed = (schema: unknown): unknown =>
  Array.isArray(schema)
    ? schema.map(closed)
    : typeof schema === 'object' && schema !== null
      ? {
          ...Object.fromEntries(Object.entries(schema).map(([key, value]) => [key, closed(value)])),
          ...('properties' in schema && !('additionalProperties' in schema) && 'type' in schema ? { additionalProperties: false } : {}),
        }
      : schema;
const contract = z.fromJSONSchema(closed(schemas.CheckReport) as Parameters<typeof z.fromJSONSchema>[0]);

const criterion = (id: string, verificationMethod: string, rest: object = {}) => ({ id, description: 'd', verificationMethod, ...rest });
const requirement = (id: string, criteria: object[]) => ({ id, name: id, description: 'd', acceptanceCriteria: criteria });
const design = (id: string, satisfiesTargets: string[], languages: string[]) => ({
  id, title: id, statement: 's', derivedFrom: 'requirement', satisfiesTargets, appliesTo: { languages }, acceptanceCriteria: [criterion(`${id}-01`, 'test')],
});
const ITEMS = {
  requirement: [
    requirement('FR-1', [criterion('FR-1-01', 'test')]), // code and tests in two languages, by DS-1
    requirement('FR-2', [criterion('FR-2-01', 'test')]), // code, no test
    requirement('FR-3', [criterion('FR-3-01', 'inspection', { evidence: ['docs/seen.md'] })]), // code, a record
    requirement('FR-4', [criterion('FR-4-01', 'analysis')]), // code, no record
    requirement('FR-5', [criterion('FR-5-01', 'test')]), // nothing
    requirement('FR-6', [criterion('FR-6-01', 'test')]), // code and a test, which fails in the results
  ],
  design: [design('DS-1', ['FR-1'], ['ts', 'python'])],
};
const FILES = {
  'docs/seen.md': 'seen\n',
  'src/a.ts': ['DS-1', 'FR-2', 'FR-3', 'FR-4', 'FR-6'].map((id, k) => `// @implements ${id}\nexport const v${k} = ${k};\n`).join('\n'),
  'src/a.py': '# @implements DS-1\na = 1\n',
  'test/a.test.ts': "// @verifies DS-1-01, FR-1-01\nit('sums', () => {});\n\n// @verifies FR-6-01\nit('fails', () => {});\n",
  'test/test_a.py': '# @verifies DS-1-01, FR-1-01\ndef test_sums():\n    pass\n',
  'build/results.xml':
    '<testsuites><testsuite name="s"><testcase file="test/a.test.ts" name="sums"/><testcase file="test/a.test.ts" name="fails"><failure/></testcase>' +
    '<testcase file="test/test_a.py" classname="test.test_a" name="test_sums"/></testsuite></testsuites>',
};
const FRAGMENTS = [{ sources: ['src/**'], tests: ['test/**'] }];
const SPECS = {
  models: [],
  sources: [{ type: 'annotation', paths: ['src/**'], relation: 'implements' }, { type: 'annotation', paths: ['test/**'], relation: 'verifiedBy' }],
};
const RELAXED = { requireRequirementTrace: { enforce: false, reason: 'to be confirmed' } };
const SETTINGS: Record<string, object> = {
  'without ssot': SPECS,
  'with ssot and sources only': { ...SPECS, ssot: {} },
  'with fragments and without coverage': { ssot: { fragments: FRAGMENTS } },
  'in the mode markers': { ssot: { fragments: FRAGMENTS, coverage: { mode: 'markers' } } },
  'in the mode markers, the criteria counted and the trace relaxed': { ssot: { fragments: FRAGMENTS, coverage: { mode: 'markers', criteria: 'count' }, ...RELAXED } },
  'in the mode results': { ssot: { fragments: FRAGMENTS, results: ['build/results.xml'], coverage: { mode: 'results' } } },
  'in a mode that is not known': { ssot: { fragments: FRAGMENTS, coverage: { mode: 'all' } } },
};

// @verifies CHECK-609-01, CHECK-609-02, CHECK-609-03, CHECK-609-04, FR-009-02, FR-029-02
describe('CHECK-609: check --format json', { timeout: 60_000 }, () => {
  let directory: string;
  const git = (...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: directory, encoding: 'utf-8' });
  const configure = (config: object) => writeFileSync(join(directory, 'speckeeper.config.yaml'), stringify(config));
  const run = async (options: CheckCommandOptions): Promise<{ stdout: string; exit: number }> => {
    const lines: string[] = [];
    vi.spyOn(process, 'cwd').mockReturnValue(directory);
    vi.spyOn(console, 'log').mockImplementation((...args) => void lines.push(args.join(' ')));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    process.exitCode = undefined;
    await checkCommand(undefined, options);
    const exit = Number(process.exitCode ?? 0);
    vi.restoreAllMocks();
    process.exitCode = undefined;
    return { stdout: lines.join('\n'), exit };
  };
  const json = async (options: CheckCommandOptions = {}): Promise<{ report: CheckReport; exit: number }> => {
    const { stdout, exit } = await run({ ...options, format: 'json' });
    return { report: contract.parse(JSON.parse(stdout)) as CheckReport, exit };
  };
  /** The command as it is run, for a config that is code */
  const cli = (...args: string[]) => spawnSync(process.execPath, [join(repoRoot, 'dist', 'speckeeper.bundle.mjs'), 'check', ...args], { cwd: directory, encoding: 'utf-8' });
  /** A percentage as the text writes it */
  const tenths = (percent: unknown): number => Math.floor((percent as number) * 10) / 10;
  const verdicts = (report: CheckReport) => Object.fromEntries(report.ssot!.requirements.map(({ id, verdict, verification }) => [id, [verdict, verification]]));

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-check-json-'));
    writeSsotProject(directory, ITEMS, FILES);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(directory, { recursive: true, force: true });
  });

  it.each(Object.entries(SETTINGS))('says what the text says, in the form of the contract: %s', async (_name, config) => {
    configure(config);
    const text = await run({});
    const { report, exit } = await json();
    expect(exit).toBe(text.exit);
    expect([report.success, report.type, report.tool]).toEqual([exit === 0, 'all', { name: 'speckeeper', version: VERSION }]);

    const lines = text.stdout.split('\n');
    const written = report.issues.map(({ severity, specId, code, message }) => `  ${severity === 'error' ? '✗' : '⚠'} ${specId ? `[${specId}] ` : ''}${code ? `${code} ` : ''}${message}`);
    expect(written).toEqual(lines.filter((line) => /^ {2}[✗⚠] /.test(line)));
    if (written.length > 0) expect(text.stdout).toContain(`Summary: ${report.errors} errors, ${report.warnings} warnings`);

    if (!('ssot' in config)) {
      expect(report.ssot).toBeUndefined();
      return;
    }
    const { counts, coverage } = report.ssot!;
    expect(text.stdout).toContain(`Requirements: ${counts.requirements}, implemented: ${counts.implemented.count}, tested: `);
    expect(text.stdout).toContain(
      `with code: ${counts.implemented.count} (${tenths(counts.implemented.percent)}%); with a test: ${counts.tested.count} (${tenths(counts.tested.percent)}%); ` +
        `verified otherwise than by a test (not counted as with a test): ${counts.verifiedOtherwise}`,
    );
    expect(counts.implemented.percent).toBe((counts.implemented.count * 100) / counts.requirements);
    expect(counts.met.count + counts.partial.count + counts.none.count).toBe(counts.requirements);
    if (coverage === undefined) return;
    const line = coverage.requirements.languages.map(({ language, met, total }) => `${language} ${met}/${total}`);
    const said = lines.find((each) => each.startsWith('  Coverage of requirements: '))!;
    for (const each of line) expect(said).toContain(each);
    expect(text.stdout).toContain(`${coverage.acceptanceCriteria.met}/${coverage.acceptanceCriteria.total}`);
  });

  it('negative control: the form of the contract refuses a report that lacks a field, and one with a field that is not declared', async () => {
    configure(SETTINGS['in the mode markers']!);
    const { report } = await json();
    const { issues: _issues, ...lacking } = report;
    expect(contract.safeParse(lacking).success).toBe(false);
    expect(contract.safeParse({ ...report, more: 1 }).success).toBe(false);
    expect(contract.safeParse({ ...report, ssot: { ...report.ssot, more: 1 } }).success).toBe(false);
  });

  it('gives the verdict of each requirement, with its languages and its criteria', async () => {
    configure(SETTINGS['in the mode markers']!);
    const { report } = await json();
    expect(verdicts(report)).toEqual({
      'FR-1': ['met', 'tested'], 'FR-2': ['partial', 'untested'], 'FR-3': ['met', 'recorded'], 'FR-4': ['partial', 'unrecorded'], 'FR-5': ['none', 'untested'], 'FR-6': ['met', 'tested'],
    });
    const { mode, criteria, evidence, counts, coverage, requirementTrace, requirements } = report.ssot!;
    expect({ mode, criteria, evidence, requirementTrace }).toEqual({ mode: 'markers', criteria: 'error', evidence: 'count', requirementTrace: { enforced: true } });
    expect(counts).toEqual({
      requirements: 6, implemented: { count: 5, percent: 500 / 6 }, tested: { count: 2, percent: 200 / 6 }, verifiedOtherwise: 2,
      met: { count: 3, percent: 50 }, partial: { count: 2, percent: 200 / 6 }, none: { count: 1, percent: 100 / 6 },
    });
    // a kind that is not bound is told from one with nothing met
    expect(coverage!.decisions).toEqual({ bound: false, total: 0, languages: [], verification: {} });
    expect(requirements[0]).toEqual({
      id: 'FR-1', file: 'requirement.yaml', verdict: 'met', implementation: true, test: true, testRequired: true, result: null, verification: 'tested',
      languages: ['ts', 'python'].map((language) => ({ language, met: true, implementation: true, verification: 'tested' })),
      criteria: [{ id: 'FR-1-01', methods: ['test'], combination: 'all', record: false, verification: 'tested' }],
    });
    expect(requirements[2]).toMatchObject({ test: false, testRequired: false, criteria: [{ methods: ['inspection'], record: true, verification: 'recorded' }] });
  });

  it('counts by the results in the mode results, and by the annotations without coverage', async () => {
    configure(SETTINGS['in the mode results']!);
    const results = (await json()).report;
    expect(results.ssot!.requirements.map(({ id, verdict, result }) => [id, verdict, result])).toEqual([
      ['FR-1', 'met', 'passed'], ['FR-2', 'partial', 'none'], ['FR-3', 'met', 'none'], ['FR-4', 'partial', 'none'], ['FR-5', 'none', 'none'], ['FR-6', 'partial', 'failed'],
    ]);

    configure(SETTINGS['with fragments and without coverage']!);
    const { ssot } = (await json()).report;
    expect([ssot!.mode, ssot!.criteria, ssot!.coverage]).toEqual(['none', null, undefined]);
    expect(ssot!.requirements.map(({ id, verdict, verification, languages }) => [id, verdict, verification, languages.length])).toEqual([
      ['FR-1', 'met', null, 0], ['FR-2', 'partial', null, 0], ['FR-3', 'met', null, 0], ['FR-4', 'partial', null, 0], ['FR-5', 'none', null, 0], ['FR-6', 'met', null, 0],
    ]);
  });

  it('takes a language and a criterion without a test into the verdict, and the criterion only when it fails', async () => {
    // the test in Python and that of the criterion of the requirement are gone
    writeFileSync(join(directory, 'test/test_a.py'), '');
    writeFileSync(join(directory, 'test/a.test.ts'), "// @verifies DS-1-01\nit('sums', () => {});\n");
    configure(SETTINGS['in the mode markers']!);
    const both = (await json()).report.ssot!.requirements[0]!;
    expect([both.verdict, both.languages.map(({ language, met }) => [language, met])]).toEqual(['partial', [['ts', true], ['python', false]]]);

    writeFileSync(join(directory, 'test/test_a.py'), '# @verifies DS-1-01\ndef test_sums():\n    pass\n');
    expect((await json()).report.ssot!.requirements[0]).toMatchObject({ verdict: 'partial', verification: 'tested', criteria: [{ verification: 'untested' }] });
    configure(SETTINGS['in the mode markers, the criteria counted and the trace relaxed']!);
    const counted = (await json()).report.ssot!;
    expect(counted.requirements[0]!.verdict).toBe('met');
    expect(counted.criteria).toBe('count');
    expect(counted.requirementTrace).toMatchObject({ enforced: false, reason: 'to be confirmed', unreached: 0 });
  });

  it('gives the methods of a criterion with several, and takes a record that one asks for into the verdict only when its lack fails', async () => {
    const ways = (key: 'all' | 'any', id: string) => ({ id, description: 'd', verificationMethods: { [key]: [{ method: 'test' }, { method: 'review' }] } });
    writeSsotProject(directory, { requirement: [requirement('FR-1', [ways('all', 'FR-1-01')]), requirement('FR-2', [ways('any', 'FR-2-01')])] }, {
      'src/a.ts': '// @implements FR-1 FR-2\nexport const a = 1;\n', 'src/a.py': '', 'test/test_a.py': '', 'test/a.test.ts': "// @verifies FR-1-01 FR-2-01\nit('sums', () => {});\n",
    });
    const judged = async (coverage: object) => {
      configure({ ssot: { fragments: FRAGMENTS, coverage: { mode: 'markers', ...coverage } } });
      return (await json()).report.ssot!.requirements.map(({ verdict, criteria: [first] }) => [verdict, first!.methods, first!.combination, first!.record, first!.verification]);
    };
    const methods = ['test', 'review'];
    expect(await judged({})).toEqual([['met', methods, 'all', false, 'unrecorded'], ['met', methods, 'any', false, 'tested']]);
    expect(await judged({ evidence: 'error' })).toEqual([['partial', methods, 'all', false, 'unrecorded'], ['met', methods, 'any', false, 'tested']]);
  });

  it('gives the commit and the number of the files that changed after it, and null outside a repository', async () => {
    configure(SETTINGS['in the mode markers']!);
    git('add', '-A');
    git('commit', '-qm', 'all');
    const head = git('rev-parse', 'HEAD').trim();
    const clean = (await json()).report;
    expect([clean.commit, clean.uncommittedChanges]).toEqual([head, 0]);
    appendFileSync(join(directory, 'src/a.ts'), '\n');
    writeFileSync(join(directory, 'new.txt'), '');
    const changed = (await json()).report;
    expect([changed.commit, changed.uncommittedChanges]).toEqual([head, 2]);

    rmSync(join(directory, '.git'), { recursive: true });
    configure(SPECS);
    const outside = (await json()).report;
    expect([outside.commit, outside.uncommittedChanges]).toEqual([null, null]);
  });

  const lineOf = (content: string, text: string): number => content.split('\n').indexOf(text) + 1;
  it('gives the places of an issue as fields: those that its message names, or else where its ID is written', async () => {
    writeSsotProject(directory, ITEMS, { ...FILES, 'src/b (old) c.ts': '// @implements NO-1\nexport const b = 1;\n' });
    configure(SETTINGS['in the mode markers']!);
    const { issues } = (await json()).report;
    const places = (code: string, specId?: string) => issues.filter((issue) => issue.code === code && issue.specId === specId).map((issue) => issue.locations);
    expect(places('ANNOTATION-001', 'NO-1')).toEqual([[{ file: 'src/b (old) c.ts', line: 1 }]]);
    const line = lineOf(readFileSync(join(directory, 'requirement.yaml'), 'utf-8'), 'id: FR-5');
    expect(line).toBeGreaterThan(1);
    expect(places('COVERAGE-006', 'FR-5')).toEqual([[{ file: 'requirement.yaml', line }]]);
  });

  it('gives a share that is 0 for none only and 100 for all only', async () => {
    const many = Array.from({ length: 1500 }, (_, k) => requirement(`FR-${k + 1}`, [criterion(`FR-${k + 1}-01`, 'test')]));
    writeSsotProject(directory, { requirement: many }, { ...FILES, 'src/a.ts': '// @implements FR-1\nexport const a = 1;\n', 'src/a.py': '', 'test/a.test.ts': '', 'test/test_a.py': '' });
    configure({ ssot: { fragments: FRAGMENTS } });
    const { counts } = (await json()).report.ssot!;
    expect(counts.implemented.count).toBe(1);
    expect(counts.implemented.percent).toBeCloseTo(1 / 15, 10);
    expect(counts.tested).toEqual({ count: 0, percent: 0 });
    expect((await run({})).stdout).toContain('with code: 1 (<0.1%); with a test: 0 (0%)');
  });

  it('is one JSON document when the config of the project writes to stdout, whose text goes to stderr', async () => {
    rmSync(join(directory, 'speckeeper.config.yaml'), { force: true });
    writeFileSync(join(directory, 'speckeeper.config.ts'), "console.log('from the config');\nprocess.stdout.write('and more\\n');\nexport default { models: [] };\n");
    const { stdout, stderr, status } = cli('--format', 'json');
    expect(JSON.parse(stdout)).toMatchObject({ type: 'all', success: true });
    expect(stderr).toContain('from the config\nand more\n');
    expect(status).toBe(0);
    // the text is as it was
    expect(cli().stdout).toContain('from the config\nand more\n');
  });

  it('says a coverage below the threshold as one error, lists every item that is not covered, and counts what the text counts', async () => {
    rmSync(join(directory, 'speckeeper.config.yaml'), { force: true });
    const covering = (covered: number) => `
      const items = Array.from({ length: 20 }, (_, k) => ({ id: 'T-' + (k + 1) }));
      const model = { id: 'req', name: 'Req', getCoverageChecker: () => ({ description: 'd', targetModel: 'test' }), getReviewChecks: () => [],
        checkCoverage: () => ({ total: 20, covered: ${covered}, uncovered: 20 - ${covered}, coveragePercent: ${covered} * 5, uncoveredItems: items.slice(${covered}) }) };
      export default { models: [model], specs: [{ model: { id: 'req', register() {} }, data: [{ id: 'R-1' }] }], sources: [{ type: 'annotation', paths: ['src/*.ts'], relation: 'implements' }] } as never;`;
    const of = async (covered: number, ...options: string[]) => {
      writeFileSync(join(directory, 'speckeeper.config.ts'), covering(covered));
      const text = cli('--coverage', ...options);
      const { stdout, status } = cli('--coverage', '--format', 'json', ...options);
      expect(status).toBe(text.status);
      const report = contract.parse(JSON.parse(stdout)) as CheckReport;
      expect(report.issues.length).toBe(report.errors + report.warnings);
      return {
        exit: status, errors: report.errors, warnings: report.warnings, uncovered: report.coverage!.models[0]!.uncovered.length, summary: /Summary: .*/.exec(text.stdout)![0],
        of: report.issues.filter((issue) => issue.type.startsWith('coverage')).map(({ severity, message }) => `${severity} ${message}`),
      };
    };
    const summary = 'Summary: 0 errors, 1 warnings';
    expect(await of(5)).toEqual({ exit: 1, errors: 1, warnings: 1, of: ['error [Req→test] 15 of 20 not covered: 25%, below the 80% threshold'], uncovered: 15, summary });
    expect(await of(18)).toEqual({ exit: 0, errors: 0, warnings: 1, of: [], uncovered: 2, summary });
    // with --strict an item that is not covered fails the run, and the JSON says why
    expect(await of(18, '--strict')).toEqual({ exit: 1, errors: 0, warnings: 2, of: ['warning [Req→test] 2 of 20 not covered: 90%'], uncovered: 2, summary });
  });

  it('holds the coverage of the specs of the models with --coverage', async () => {
    configure(SPECS);
    expect((await json({ coverage: true })).report.coverage).toEqual({ threshold: 80, models: [] });
    expect((await json()).report.coverage).toBeUndefined();
  });
});
