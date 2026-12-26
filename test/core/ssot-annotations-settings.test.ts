/**
 * The lists of `@implements` and `@verifies`, the form of the settings `ssot`, and the requirements that the fragments implement and test.
 *
 * Test design:
 *  - Question 1: is every ID of a list read, and is a word of a list that is no ID an error? Source: the list of an annotation holds IDs
 *    only, separated by spaces or commas (`@implements A B`, `@implements A, B`, `@implements A,B`); a word that is no ID is not dropped but
 *    fails. Method: the three separators in the line comments of a TypeScript file, read by `scanFile`, beside the former reading (the
 *    pattern that read a list only through commas), which reads the first ID of `@implements A B` only; then `check` on a project whose
 *    annotation adds an unknown ID after a space, an ID-like word, or a word that is no ID, in a fragment and in the head of a whole file.
 *    Criterion: both IDs of each list, the word that is no ID apart, and the error with its file and line in `check` (exit code 1).
 *  - Question 2: does a field of `ssot` that is not known, or a value of another form, fail, the same way in a YAML and a TypeScript
 *    config? Source: the settings `SsotSettings` (`src/core/ssot-specs.ts`); one function checks them (`ssotSettingsErrors`). Method: the
 *    function on well-formed settings and on each kind of error; `check` with the same wrong settings in speckeeper.config.yaml and in
 *    speckeeper.config.ts. Criterion: no error for the well-formed settings; the name of the field and the path of the value for each error;
 *    the same errors and the exit code 1 for both configs. A line of each of the five roles of files has the one form `{ files, items }`: without
 *    `items` it fails, and the former `by` of generated and vendored is a field that is not known; `coverage.criteria` takes error or count.
 *  - Question 3: with `fragments`, and by the annotations of the sources without them, are the errors `No implementation names the requirement` and `No test names the requirement` given by
 *    the trace through the design items (requirement ← `satisfiesTargets` of a design item ← `@implements`, a decision through the design
 *    item that it refines)? Source: the trace of the inventory (`reachOfAll`). Method: a project with a requirement implemented through a
 *    design item, one through a decision, and one that no design item satisfies; the same project without `fragments`. Criterion: with
 *    `fragments`, the warnings for the third requirement only; without, the warnings for all as before.
 */
import { describe, it, expect, vi, beforeAll, beforeEach, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { stringify } from 'yaml';
import { checkCommand } from '../../src/cli/check.js';
import { prepareFragmentScanners, scanFile } from '../../src/core/fragments/index.js';
import { SPEC_ID_SOURCE } from '../../src/core/spec-id.js';
import { ssotSettingsErrors } from '../../src/core/ssot-specs.js';
import { repoRoot } from '../support/ssot-project.js';

// @verifies TRACE-3-02
describe('the list of an annotation', () => {
  beforeAll(() => prepareFragmentScanners(['ts']));

  /** The former reading: IDs joined by commas only, so a space ended the list */
  const FORMER = new RegExp(`@(implements|verifies)\\s+(${SPEC_ID_SOURCE}(?:\\s*,\\s*${SPEC_ID_SOURCE})*)`, 'g');
  const formerIds = (line: string): string[] => [...line.matchAll(FORMER)].flatMap((match) => match[2]!.split(/\s*,\s*/));
  const implementsOf = (comment: string): { ids: string[]; invalid: string[] } => {
    const scanned = scanFile('src/a.ts', `${comment}\nexport const a = 1;\n`, { test: false })!;
    return { ids: scanned.fragments[0]!.implements, invalid: scanned.invalidAnnotations.flatMap((found) => found.words) };
  };

  it.each(['// @implements A B', '// @implements A, B', '// @implements A,B'])('reads both IDs of %s', (comment) => {
    expect(implementsOf(comment)).toEqual({ ids: ['A', 'B'], invalid: [] });
  });

  it('read only the first ID of a list separated by a space before', () => {
    expect(formerIds('// @implements A B')).toEqual(['A']);
    expect(formerIds('// @implements A, B')).toEqual(['A', 'B']);
  });

  it('reads an ID-like word as an ID and returns a word that is no ID apart, with its line, tag and fragment', () => {
    expect(implementsOf('// @implements A foo')).toEqual({ ids: ['A', 'foo'], invalid: [] });
    const scanned = scanFile('test/a.test.ts', "// @verifies A (see the docs)\nit('a', () => {});\n", { test: true })!;
    expect(scanned.fragments[0]!.verifies).toEqual(['A', 'the']);
    expect(scanned.invalidAnnotations).toEqual([{ line: 1, tag: 'verifies', words: ['(see', 'docs)'], fragment: 'a' }]);
  });

  it('ends a list at the next tag and at the period that ends a sentence', () => {
    const scanned = scanFile('test/a.test.ts', "// @verifies A @verifies B.\nit('a', () => {});\n", { test: true })!;
    expect(scanned.fragments[0]!.verifies).toEqual(['A', 'B']);
    expect(scanned.invalidAnnotations).toEqual([]);
  });

  it('does not read the tag of the documentation in a doc comment as an annotation', () => {
    const scanned = scanFile('src/a.ts', '/** @implements {Shape} */\nexport class D {}\n', { test: false })!;
    expect(scanned.misplacedAnnotations).toEqual([]);
    expect(scanned.invalidAnnotations).toEqual([]);
  });
});

// @verifies CONFIG-1-01, TRACE-10-03, FR-059-01
describe('the form of the settings ssot', () => {
  const WELL_FORMED = {
    root: '.',
    results: ['build/junit.xml', { file: 'build/vitest.json', tests: ['test/**'] }],
    fragments: [{ sources: ['src/**/*.ts'], tests: ['test/**/*.test.ts'], targets: ['ts', 'go'] }],
    files: [{ files: ['deploy/*.yaml'], items: ['DS-2'] }],
    generated: [{ files: ['gen/**'], items: ['DS-1'] }],
    vendored: [{ files: ['vendor/**'], items: ['EXT-1'] }],
    testSupport: [{ files: ['bench/**'], items: ['DS-1'] }],
    testData: [{ files: ['test/data/**'], items: ['DS-1'] }],
    requireRequirementTrace: true,
    values: true,
    docs: ['docs/**/*.md'],
    requireUsecase: false,
    coverage: { mode: 'markers', languageNames: { ts: ['ts', 'typescript-typed'], go: 'go', rust: ['cargo build'] }, criteria: 'count' },
  };

  it('finds no error in settings of every field', () => {
    expect(ssotSettingsErrors(WELL_FORMED)).toEqual([]);
    expect(ssotSettingsErrors({})).toEqual([]);
    // a field whose value is undefined is not there (a TypeScript config)
    expect(ssotSettingsErrors({ fragments: undefined })).toEqual([]);
  });

  it('names a field that is not known, at each level', () => {
    expect(ssotSettingsErrors({ fragment: [] })).toEqual([expect.stringMatching(/^ssot has the field "fragment", which is not known \(the fields: root, /)]);
    expect(ssotSettingsErrors({ fragments: [{ source: ['src/**'] }] })).toEqual([
      'ssot.fragments[0] has the field "source", which is not known (the fields: sources, tests, targets)',
    ]);
    expect(ssotSettingsErrors({ coverage: { mode: 'markers', languageNames: { typescript: 'ts' } } })).toEqual([
      expect.stringMatching(/^ssot\.coverage\.languageNames has the field "typescript", which is not known/),
    ]);
  });


  it.each(['files', 'generated', 'vendored', 'testSupport', 'testData'])('asks a line of %s for the IDs of its items, in the one form of the five roles', (role) => {
    expect(ssotSettingsErrors({ [role]: [{ files: ['x/**'], items: ['DS-1'] }] })).toEqual([]);
    expect(ssotSettingsErrors({ [role]: [{ files: ['x/**'] }] })).toEqual([`ssot.${role}[0] has no field "items"`]);
    // negative control: the form `by` of generated and vendored before the change is no second spelling
    expect(ssotSettingsErrors({ [role]: [{ files: ['x/**'], by: 'DS-1' }] })).toEqual([
      `ssot.${role}[0] has the field "by", which is not known (the fields: files, items)`,
      `ssot.${role}[0] has no field "items"`,
    ]);
  });

  it('takes requireRequirementTrace as true, or as not enforced with a reason', () => {
    expect(ssotSettingsErrors({ requireRequirementTrace: { enforce: false, reason: 'the requirements are being confirmed' } })).toEqual([]);
    // before the change, false was taken, without a reason
    expect(ssotSettingsErrors({ requireRequirementTrace: false })).toEqual(["ssot.requireRequirementTrace is false: write true or { enforce: false, reason: '<why>' }"]);
    expect(ssotSettingsErrors({ requireRequirementTrace: { enforce: false } })).toEqual(['ssot.requireRequirementTrace has no field "reason"']);
    for (const reason of ['', '  ']) {
      expect(ssotSettingsErrors({ requireRequirementTrace: { enforce: false, reason } })).toEqual([`ssot.requireRequirementTrace.reason is "${reason}": write a text that is not empty`]);
    }
    expect(ssotSettingsErrors({ requireRequirementTrace: { enforce: true, reason: 'r' } })).toEqual(['ssot.requireRequirementTrace.enforce is true: write false']);
  });

  it('names a value of another form, with its path', () => {
    expect(ssotSettingsErrors(true)).toEqual(['ssot is true: write an object']);
    expect(ssotSettingsErrors({ docs: 'README.md' })).toEqual(['ssot.docs is "README.md": write a list']);
    expect(ssotSettingsErrors({ fragments: [{ tests: ['test/**', 1] }] })).toEqual(['ssot.fragments[0].tests[1] is 1: write a string']);
    expect(ssotSettingsErrors({ fragments: [{ targets: ['typescript'] }] })).toEqual([
      expect.stringMatching(/^ssot\.fragments\[0\]\.targets\[0\] is "typescript": write one of ts, go, /),
    ]);
    expect(ssotSettingsErrors({ results: [3] })).toEqual(['ssot.results[0] is 3: write a string or an object']);
    expect(ssotSettingsErrors({ coverage: { mode: 'markers', languageNames: { ts: 3, go: ['go', 1] } } })).toEqual([
      'ssot.coverage.languageNames.ts is 3: write a string or a list',
      'ssot.coverage.languageNames.go is ["go",1]: write a string or a list',
    ]);
    expect(ssotSettingsErrors({ requireUsecase: 'yes' })).toEqual(['ssot.requireUsecase is "yes": write true or false']);
    expect(ssotSettingsErrors({ generated: [{ files: ['gen/**'] }] })).toEqual(['ssot.generated[0] has no field "items"']);
    expect(ssotSettingsErrors({ coverage: { mode: 'markers', criteria: 'warn' } })).toEqual(['ssot.coverage.criteria is "warn": write one of error, count']);
    expect(ssotSettingsErrors({ fragments: null })).toEqual(['ssot.fragments is null: write a list']);
  });
});

const TYPES = ['implements', 'satisfies', 'refines', 'verifies', 'verifiedBy', 'dependsOn', 'uses', 'includes', 'traces', 'relatedTo'];
const requirement = (id: string) => ({
  id,
  level: 'L1',
  name: id,
  description: id,
  type: 'functional',
  priority: 'must',
  acceptanceCriteria: [{ id: `${id}-01`, description: 'd', verificationMethod: 'test' }],
  ...Object.fromEntries(TYPES.map((type) => [`${type}Targets`, []])),
  relationNotes: [],
  confirmation: 'confirmed',
  basis: [{ kind: 'decision', note: 'Decided by the owner.', ref: 'https://example.com/decision/1' }],
});
const design = (id: string, satisfies: string[]) => ({
  id,
  title: id,
  statement: 'The sum of two numbers.',
  appliesTo: { languages: ['ts'] },
  derivedFrom: 'requirement',
  satisfiesTargets: satisfies,
  acceptanceCriteria: [{ id: `${id}-01`, description: 'd', verificationMethod: 'test' }],
});

const CONTRACTS: Record<string, { contract: string; local: boolean }> = {
  'fr.yaml': { contract: 'speckeeper.functional-requirement', local: false },
  'design.yaml': { contract: 'speckeeper.design-item', local: true },
  'decision.yaml': { contract: 'speckeeper.decision', local: true },
};
/** The files of ssot/standard that the local Contracts stand for, left out of the copy */
const LOCAL = new Set(['design-item', 'decision', 'explanation', 'external', 'trace-item'].map((name) => `${name}.contract.yaml`));
// FR-001 through the design item DS-1; FR-002 through the decision DS-2-1, which refines DS-2; FR-003 satisfied by no design item
const INSTANCES: Record<string, object[]> = {
  'fr.yaml': [requirement('FR-001'), requirement('FR-002'), requirement('FR-003')],
  'design.yaml': [design('DS-1', ['FR-001']), design('DS-2', ['FR-002'])],
  'decision.yaml': [{ id: 'DS-2-1', title: 'DS-2-1', statement: 'The order of the terms.', appliesTo: { languages: ['ts'] }, refinesTargets: ['DS-2'] }],
};
const SOURCES: Record<string, string> = {
  '.gitignore': 'node_modules\n',
  'src/a.ts': ['// @implements DS-1', 'export function add(a: number, b: number): number {', '  return a + b;', '}', '', '// @implements DS-2-1', 'export const ORDER = 1;', ''].join('\n'),
  'test/a.test.ts': ["import { it } from 'vitest';", '', '// @verifies DS-1-01', "it('adds', () => {});", '', '// @verifies FR-002-01', "it('orders', () => {});", ''].join('\n'),
  'deploy/app.yaml': '# @implements DS-1\nname: app\n',
};
const FRAGMENTS = { root: '.', fragments: [{ sources: ['src/**/*.ts'], tests: ['test/**/*.test.ts'] }], files: [{ files: ['deploy/*.yaml'], items: ['DS-2'] }] };

// @verifies TRACE-5-02, TRACE-7-01, TRACE-22-02, CONFIG-1-01, COVER-9-01, FR-059-01
describe('check: the lists, the settings and the requirements through the design items', { timeout: 180_000 }, () => {
  let directory: string;
  let output: string[];

  const write = (path: string, content: string) => {
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), content);
  };
  const project = (ssot: Record<string, unknown> = FRAGMENTS, config: 'yaml' | 'ts' = 'yaml') => {
    cpSync(join(repoRoot, 'ssot', 'standard'), join(directory, 'node_modules', 'speckeeper', 'ssot', 'standard'), {
      recursive: true,
      filter: (path) => !LOCAL.has(basename(path)),
    });
    for (const { contract, local } of Object.values(CONTRACTS)) {
      if (local) write(`node_modules/local/${contract}.contract.yaml`, stringify({ id: contract, version: '1.0.0', typeName: 'Item', schema: { type: 'object' } }));
    }
    write(
      'ssot.config.yaml',
      stringify({
        contracts: ['node_modules/speckeeper/ssot/standard', 'node_modules/local'],
        instances: Object.keys(INSTANCES).map((file) => ({ files: [file], contract: `${CONTRACTS[file]!.contract}@1.0.0` })),
      }),
    );
    for (const [file, docs] of Object.entries(INSTANCES)) write(file, docs.map((doc) => stringify(doc)).join('---\n'));
    if (config === 'yaml') write('speckeeper.config.yaml', stringify({ ssot }));
    else write('speckeeper.config.ts', `export default ${JSON.stringify({ ssot })};\n`);
    for (const [path, content] of Object.entries(SOURCES)) write(path, content);
  };
  const git = (...args: string[]) => execFileSync('git', args, { cwd: directory, stdio: ['ignore', 'pipe', 'pipe'] });
  const check = async () => {
    git('init', '-q');
    git('add', '-A');
    await checkCommand(undefined, {});
    return output.join('\n');
  };

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-ssot-annotations-'));
    output = [];
    vi.spyOn(process, 'cwd').mockReturnValue(directory);
    vi.spyOn(console, 'log').mockImplementation((...args) => void output.push(args.join(' ')));
    vi.spyOn(console, 'error').mockImplementation((...args) => void output.push(args.join(' ')));
    process.exitCode = undefined;
  });
  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(directory, { recursive: true, force: true });
  });

  describe('1. the lists of the annotations', () => {
    it('passes the well-formed project', async () => {
      project();
      const text = await check();
      expect(text).toContain('Fragments: ts 2 files (implementation 2, test 2)');
      expect(text).toContain('Annotated fragments: 4, IDs seen: 4, files: 1');
      // only the requirement that nothing implements and tests fails (question 3)
      expect(text.split('\n').filter((line) => line.includes('✗') && !line.includes('[FR-003]'))).toEqual([]);
    });

    it('fails for an unknown ID after a space, which was dropped before', async () => {
      project();
      write('src/a.ts', SOURCES['src/a.ts']!.replace('// @implements DS-1', '// @implements DS-1 DS-9'));
      expect(await check()).toContain('Annotation names the unknown ID "DS-9" (src/a.ts:1)');
      expect(process.exitCode).toBe(1);
    });

    it('fails for an ID-like word after the IDs, as an unknown ID', async () => {
      project();
      write('src/a.ts', SOURCES['src/a.ts']!.replace('// @implements DS-1', '// @implements DS-1 foo'));
      expect(await check()).toContain('Annotation names the unknown ID "foo" (src/a.ts:1)');
      expect(process.exitCode).toBe(1);
    });

    it('fails for a word that is no ID, in a fragment and in the head of a whole file', async () => {
      project();
      write('src/a.ts', SOURCES['src/a.ts']!.replace('// @implements DS-2-1', '// @implements DS-2-1 (see)'));
      write('deploy/app.yaml', '# @implements DS-1 (see)\nname: app\n');
      const text = await check();
      expect(text).toContain('@implements lists "(see)", which is no ID: write only IDs, separated by spaces or commas (src/a.ts:6)');
      expect(text).toContain('@implements lists "(see)", which is no ID: write only IDs, separated by spaces or commas (deploy/app.yaml:1)');
      expect(process.exitCode).toBe(1);
    });
  });

  describe('2. the settings in a YAML and a TypeScript config', () => {
    const WRONG = { ...FRAGMENTS, fragment: [], docs: 'README.md', fragments: [{ sources: 'src/**/*.ts' }] };

    it.each(['yaml', 'ts'] as const)('fails for a field that is not known and for values of another form in the %s config', async (config) => {
      project(WRONG, config);
      const text = await check();
      expect(text).toContain('The settings of ssot are not valid');
      expect(text).toContain('ssot has the field "fragment", which is not known');
      expect(text).toContain('ssot.docs is "README.md": write a list');
      expect(text).toContain('ssot.fragments[0].sources is "src/**/*.ts": write a list');
      expect(process.exitCode).toBe(1);
    });

    it('passes the well-formed settings in the TypeScript config', async () => {
      project(FRAGMENTS, 'ts');
      // only the requirement that nothing implements and tests fails (question 3)
      const failures = (await check()).split('\n').filter((line) => line.includes('✗'));
      expect(failures.map((line) => line.trim())).toEqual(['✗ [FR-003] REQUIREMENT-001 No implementation names the requirement', '✗ [FR-003] REQUIREMENT-002 No test names the requirement']);
    });
  });

  describe('3. the requirements implemented and tested through the design items', () => {
    it('with fragments, fails for the requirement that no design item satisfies only (before the change, it warned)', async () => {
      project();
      const text = await check();
      expect(text).toContain('Requirements: 3, implemented: 2, tested: 2');
      expect(text).toContain('✗ [FR-003] REQUIREMENT-001 No implementation names the requirement');
      expect(text).toContain('✗ [FR-003] REQUIREMENT-002 No test names the requirement');
      expect(process.exitCode).toBe(1);
      for (const id of ['FR-001', 'FR-002']) {
        expect(text).not.toContain(`[${id}] REQUIREMENT-001 No implementation names the requirement`);
        expect(text).not.toContain(`[${id}] REQUIREMENT-002 No test names the requirement`);
      }
    });

    describe('without fragments, by the annotations of the sources', () => {
      const inspected = { ...requirement('FR-001'), acceptanceCriteria: [{ id: 'FR-001-01', description: 'd', verificationMethod: 'inspection' }] };
      /** `check` of Go code and tests with these IDs in their annotations, whose titles name the IDs of the results */
      const failuresOf = async (code: string, test: string, options: { results?: [name: string, passed: boolean][]; inspected?: boolean; ssot?: object } = {}) => {
        output.length = 0;
        process.exitCode = undefined;
        project();
        if (options.inspected) write('fr.yaml', [inspected, requirement('FR-002'), requirement('FR-003')].map((item) => stringify(item)).join('---\n'));
        const sources = [
          { type: 'annotation', paths: ['go/add.go'], relation: 'implements' },
          { type: 'annotation', paths: ['go/add_test.go'], relation: 'verifiedBy' },
        ];
        write('speckeeper.config.yaml', stringify({ ssot: { root: '.', ...options.ssot, ...(options.results === undefined ? {} : { results: ['build/junit.xml'] }) }, sources }));
        write('go/add.go', `package add\n\n// ${code}\nfunc Add() {}\n`);
        write('go/add_test.go', `package add\n\n// ${test}\nfunc TestAdd(t *testing.T) {}\n`);
        const cases = (options.results ?? []).map(([name, passed]) => `<testcase name="${name}">${passed ? '' : '<failure/>'}</testcase>`).join('');
        write('build/junit.xml', `<testsuite name="go">${cases}</testsuite>`);
        const text = await check();
        // FR-003 is satisfied by no design item, and named by nothing: it fails in each
        return { text, lines: text.split('\n').filter((line) => line.includes('✗') && !line.includes('[FR-003]')).map((line) => line.trim()) };
      };

      it('counts the code and the tests of a design item and of a decision for the requirement that they satisfy (before the change, each requirement failed)', async () => {
        const { text, lines } = await failuresOf('@implements DS-1, DS-2-1', '@verifies DS-1-01, DS-2-1');
        expect(lines).toEqual([]);
        expect(text).toContain('Requirements: 3, implemented: 2, tested: 2');
        expect(text).toContain('Of all 3 requirements, with code: 2 (66.6%); with a test: 2 (66.6%)');
        // the requirement itself, or its criterion, as before
        expect((await failuresOf('@implements FR-001, FR-002-01', '@verifies FR-001-01, FR-002')).lines).toEqual([]);
      });

      it('still fails a requirement whose design item is there and no annotation names, each side for itself', async () => {
        expect((await failuresOf('@implements DS-2', '@verifies DS-1, DS-2')).lines).toEqual(['✗ [FR-001] REQUIREMENT-001 No implementation names the requirement']);
        expect((await failuresOf('@implements DS-1, DS-2', '@verifies DS-2-1')).lines).toEqual(['✗ [FR-001] REQUIREMENT-002 No test names the requirement']);
      });

      it('asks a requirement verified otherwise than by a test for none, and counts only a test that names it itself', async () => {
        const through = await failuresOf('@implements DS-1, DS-2', '@verifies DS-1, DS-2', { inspected: true });
        expect(through.lines).toEqual([]);
        expect(through.text).toContain('with a test: 1 (33.3%); verified otherwise than by a test (not counted as with a test): 1');
        expect((await failuresOf('@implements DS-1, DS-2', '@verifies FR-001, DS-2', { inspected: true })).text).toContain('with a test: 2 (66.6%); verified otherwise than by a test (not counted as with a test): 0');
        expect((await failuresOf('@implements DS-1, DS-2', '@verifies DS-2', { inspected: true })).lines).toEqual([]);
      });

      it('reads the IDs in the names of the results the same way: of the design item, the decision and their criteria', async () => {
        const all = ['@implements DS-1, DS-2-1', '@verifies DS-1, DS-2-1'] as const;
        expect((await failuresOf(...all, { results: [['DS-1-01 adds', true], ['DS-2-1 orders', true]] })).lines).toEqual([]);
        expect((await failuresOf(...all, { results: [['FR-001 adds', true], ['FR-002-01 orders', true]] })).lines).toEqual([]);
        // negative controls: a failed result, and none
        expect((await failuresOf(...all, { results: [['DS-1 adds', false], ['DS-2-1 orders', true]] })).lines).toEqual(['✗ [FR-001] REQUIREMENT-003 A test of the requirement failed or was skipped']);
        expect((await failuresOf(...all, { results: [['DS-2-1 orders', true]] })).lines).toEqual(['✗ [FR-001] REQUIREMENT-004 No test result names the requirement']);
      });
    });

    it('without fragments, fails for every requirement that no annotation names (before the change, it warned)', async () => {
      project({ root: '.' });
      const text = await check();
      expect(text).toContain('Requirements: 3, implemented: 0, tested: 0');
      for (const id of ['FR-001', 'FR-002', 'FR-003']) {
        expect(text).toContain(`✗ [${id}] REQUIREMENT-001 No implementation names the requirement`);
        expect(text).toContain(`✗ [${id}] REQUIREMENT-002 No test names the requirement`);
      }
      expect(process.exitCode).toBe(1);
    });
  });
});
