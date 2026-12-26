/**
 * `speckeeper check` with the coverage by language (`coverage` of `ssot`) and the ties of the test results to the test fragments.
 *
 * Test design:
 *  - Question 1: is each result of a result file tied to the one test fragment that it is of? Source: the keys of the test results of the
 *    model (by language: the file and the title of the outer `describe` or `it` of Vitest and Jest, the `Package` and `TestX` of Go with its
 *    subtests, the module path of Rust, the module of Python); a result with a file is looked up in that file, one without in the test files
 *    of the `tests` of its entry; a name that ties to two fragments there is an error; a result that ties to none is counted, not failed; a
 *    child (`TestX/sub`, a nested `it`) counts for its outer fragment, which passes only when each of its results passed; a skip is no pass.
 *    A result is named by the names of the suites around it and its own (the `testsuite` elements of JUnit, `ancestorTitles` of Vitest and
 *    Jest), and ties to the fragment named by the outermost of them. Method: a git repository in a temporary folder with short TypeScript,
 *    Go, Rust and Python sources and tests, the JSON of Vitest, JUnit XML and the events of `go test -json`; one child name (`ts`) under two
 *    suites and as a test of its own. Criterion: the line of the counts of the ties, the error for two fragments of one name, and the coverage
 *    of the items that only the right ties cover.
 *  - Question 2: are the design items, decisions, requirements and acceptance criteria covered, by language, in the modes markers and results?
 *    Source: in each language of `appliesTo.languages`, a design item or a decision has an implementation fragment that names it (that of a
 *    decision does not count for its design item) and a test that names it (in the mode results, one whose results all passed); a requirement,
 *    in each language of the design items and decisions that reach it by `satisfiesTargets` (`reachOfAll`, whatever a design item is derived
 *    from), has an implementation fragment of one of them and a test of it or of one of them; an acceptance criterion verified by test has, in
 *    each language of its item, a test that names it. The mode is the first line of the summary; a kind that is bound and seen 0 times, and the mode results
 *    without a result file, fail. Method: the well-formed project passes in both modes; each rule is broken once; a requirement satisfied by a
 *    design item derived from a record. Criterion: the exit code 1, the error of the item with what it lacks, and the line of the kind with
 *    the counts and the unmet IDs.
 *  - Question 3: do the fragments of a glob with `targets` and the generated files count for the languages they stand for, and do the children
 *    of a test that name a language (`languageNames`, one name or a list of names, each a run of words) count for that language only?
 *    Method: a generator project whose sources are TypeScript and whose tests run once for each language. Criterion: a language whose
 *    children did not run, or failed, is not covered; the others are; another name of a language and a name of two words name it; a word that
 *    only begins with the name (`tsx`), and one word of a name of two, do not.
 *  - Question 4: without `coverage`, are the diagnostics as before? Method: the project that fails the coverage passes without the field and
 *    has none of its lines.
 *  - Question 5: is each result file read once, though both the results of the requirements and the coverage of the mode results use it?
 *    Source: the check reads a file once (the reading of the result files is `readTestReport`). Method: the reads of `readFileSync` of
 *    node:fs are counted, passed through unchanged. Criterion: one read of each result file.
 *  - Question 6: is an acceptance criterion met by the union of its tests over the languages, and does a test count for the language of its
 *    glob, or for the language that its `@verifies(<language>)` names? Source: an acceptance criterion verified by test has, in each
 *    language of its item, a passing test (a test need not pass in all of them); a test is of the `targets` of its glob, or else of the
 *    language of its file, unless its `@verifies(<language>)` names one. Method: a criterion of five languages verified by a test of three
 *    and a test of two; the same with one language failed or without a test; a test of a TypeScript file marked `@verifies(go)`. Criterion:
 *    the line of the acceptance criteria, the error of the language that lacks a test, and the coverage of the language that the mark names
 *    and not of the language of the file.
 *  - Question 7: are the languages `file` and `doc` covered by an implementation without a test? Source: `file` is met by a file of
 *    `files` whose head names the design item with `@implements`, `doc` by a document of `docs` with an `ssot_text` marker whose `id` is the
 *    design item or an `<!-- @implements <ID> -->` comment; neither asks for a test fragment, but an acceptance criterion verified by test of
 *    the design item still asks for its test; their counts are on a line of their own with the number of counts without a test. Method: a
 *    workflow and a Markdown document beside the sources; each is taken away once. Criterion: the line of files and documents, the error
 *    of the language that lacks an implementation, and the error of the acceptance criterion without a test.
 *  - Question 8: does a test of an acceptance criterion count as a test of the item that holds it, does a kind that no binding of
 *    ssot.config.yaml binds pass as none, and is the coverage of the acceptance criteria a check apart that `criteria: count` only counts?
 *    Source: the requests of the users of the check (a test names the criterion and need not name its item again; a project without
 *    decisions; the criteria counted apart from the items), with the default `criteria: error` as before. Method: the well-formed project
 *    whose go test names only the criteria (before the change, its item and requirement were not covered in go); the project without the
 *    binding of decisions (before, "No decision was seen" failed it) and with a binding that selects none; the project whose tests do not
 *    name DS-1-01, in both settings of `criteria`. Criterion: the lines of the kinds and of the criteria, the line of the covered items that
 *    still have criteria without a test with their IDs, and the exit code.
 *  - Question 9: is a requirement that a fragment implements directly (`@implements` of the requirement) counted in the language of the
 *    fragment, and is a helper of a test file no implementation? Source: the rule that a fragment may implement a requirement directly, and
 *    the helpers of a test file, which belong to the IDs of its tests. Method: a Go fragment that implements FR-002 with its test, and without
 *    it; a helper of a test file whose tests name a decision, with the decision implemented nowhere else. Criterion: the line of the
 *    requirements with go, the error of the language without a test, and the error of the decision without an implementation.
 *  - Question 10: is a call with `@verifies` of a function that holds the tests (`suite(make)`) a test, and which results are its? Source: the
 *    report of a user whose suites are shared by test files, each of which only calls them, and the rule decided for it: the titles of such
 *    tests are not known, so every result of the test file that ties to no other test is a result of the call (of each such call of the
 *    file), and none is no pass. Method: a file with one call and one `it`, and a file with two calls, in both modes; one result failed or
 *    skipped; no result left for the call; results of another file. Criterion: the coverage of the items that only the call verifies, and
 *    the line of the counts of the ties. Negative control: the same call without `@verifies`. A result that is of another test by its title,
 *    with or without `@verifies`, is none of the call, and a call beside a test whose title is no string (a variable, a template with values)
 *    fails, as the results left may be of either; so does one beside a statement that holds a call of a test, or a call without `@verifies` that is no
 *    hook and none of vi or jest. Method: a file with the call, whose tests did not run, and a test of each form of title or statement.
 *  - Question 11: are the results of a test of `.each` (and `.for`) tied to it? Source: Vitest and Jest write a value in the place of each
 *    `%s`, `%i`, … and `$name` of the title, so a title fits when the texts around these places are in it in order. Method: results of each
 *    form of the title, one of them failed; titles that lack a text; a `.each` that fits any title beside a test with a title of its own, one
 *    with more text, and one of the same text; JUnit; a value that names a language. Criterion: the coverage of the item that only the
 *    `.each` verifies, the line of the counts of the ties and the error for two tests.
 *  - Question 13: is an item whose acceptance criteria are all verified otherwise than by a test (review, demo, inspection, analysis) asked for
 *    no test but still for its implementation, and are the items and the criteria counted apart as verified by a test, otherwise with a record,
 *    and not yet? Source: the rule decided for such items; `evidence` of a criterion is its record (files of the repository, IDs of items), its
 *    lack is counted and not failed, and an entry that is neither fails. Method: a design item, a requirement and a decision without a test, by
 *    each method, in both modes; with and without records; entries of no file, of a file that git does not track, of a folder, of no item.
 *    Criterion: no error, the lines of the ratio (whose numerator is the items verified by a test) and of the three counts, and the error of the
 *    entry. Negative controls, which ask for a test as before: no criterion, one of them verified by test, without a method or of an unknown one.
 *  - Question 14: with `fragments` and `results`, in both modes and without `coverage`, are the diagnostics of the results of a requirement (none, or one that failed or was skipped) given by the
 *    results that tie to its tests, and not by the IDs in the titles? Source: the report of the examples of the README, where a requirement
 *    whose results passed was still said to have none, which fails `--strict`; the results are judged in one way. Method: tests whose titles
 *    hold no ID, one of them failed or skipped, one without a result, a title that names another requirement than its test, a requirement that
 *    is verified by inspection; `ssot.results` without `fragments`. Criterion: the warnings and errors of the requirements, all of them listed.
 *
 *  - Question 15: is a result never counted for a test that it is not of, and a failure never lost? Source: the findings of a review of the ties,
 *    each shown by a run: a title that begins with the one of another test, a failure outside the tests of a file or a package, the failure of a
 *    test itself beside children of languages, a failed test of an item with a record, classes of one file, files of one name, long titles, and a
 *    failure or a skip that ties to no test: the requirement FR-009 takes a passed result for a verification, and results that hold a failed test are
 *    none; what a runner takes for no failure (a test to be done, a test that did not run, a rerun that passed) is none here.
 *    Method: for each, the reports of the runner with and without the failure. Criterion: the line of the design items by their results, no
 *    error of a name of 2 tests, and the time for the long title.
 *
 *  - Question 17: does a failed or skipped result of a test fail the check, once, whatever the test names and whatever else tests it? Source: the
 *    rule decided for it: no way of verification, no setting of the coverage, no requirement that is not reached and no other test takes a
 *    failure away. Method: a test of two results, one of them failed or skipped, for each kind of item that a test may name, each with another
 *    test that passed, in the three settings of `coverage`; a test whose children are languages. Criterion: exactly one error, the one of the
 *    test, and none with the same results passed.
 *  - Question 16: does the summary give the number and the ratio of the requirements with code, and with a test, of all requirements? Source: the
 *    acceptance criterion FR-009-02. Method: a number of requirements of which some have code, a test or a criterion verified by inspection; 999
 *    of 1000 and 1 of 3000; no requirement. Criterion: the line of the ratios; no ratio of 100% that is not all, none of 0% that is some, and
 *    the requirements verified otherwise than by a test in no ratio of the tests.
 *  - Question 18: can the design items be listed apart from the requirements? Source: the acceptance criterion FR-029-02. Method: a project of three
 *    requirements and three design items, of which one has a passed result, one has no test and one is verified by a review, in the mode results.
 *    Criterion: the line of the design items holds the IDs of all of them and no other ID, and so does the line of the requirements.
 *
 * The Contracts are written here with their IDs only: the check tells the kinds by the ID of the Contract and reads the fields `appliesTo`,
 * `derivedFrom`, `satisfiesTargets`, `refinesTargets` and `acceptanceCriteria`.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { stringify } from 'yaml';
import { checkCommand } from '../../src/cli/check.js';

/** The paths that `readFileSync` of node:fs read, in order: the reads themselves are passed through unchanged */
const reads = vi.hoisted((): string[] => []);
vi.mock('node:fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs')>();
  const readFileSync = ((path: Parameters<typeof actual.readFileSync>[0], options?: Parameters<typeof actual.readFileSync>[1]) => {
    reads.push(String(path));
    return actual.readFileSync(path, options);
  }) as typeof actual.readFileSync;
  return { ...actual, readFileSync, default: { ...actual, readFileSync } };
});

const CONTRACTS: Record<string, string> = {
  'fr.yaml': 'speckeeper.functional-requirement',
  'design.yaml': 'speckeeper.design-item',
  'decision.yaml': 'speckeeper.decision',
  'external.yaml': 'speckeeper.external',
};
const criteria = (id: string) => [
  { id: `${id}-01`, description: 'd', verificationMethod: 'test' },
  { id: `${id}-02`, description: 'd', verificationMethod: 'review' },
];
const requirement = (id: string) => ({ id, acceptanceCriteria: criteria(id) });
const design = (id: string, languages: string[], satisfies: string[], derivedFrom = 'requirement') => ({
  id,
  appliesTo: { languages },
  derivedFrom,
  satisfiesTargets: satisfies,
  acceptanceCriteria: criteria(id).slice(0, 1),
});
const decision = (id: string, refines: string, languages: string[]) => ({ id, appliesTo: { languages }, refinesTargets: [refines] });

const INSTANCES: Record<string, object[]> = {
  'fr.yaml': [requirement('FR-001')],
  'design.yaml': [design('DS-1', ['ts', 'go'], ['FR-001'])],
  'decision.yaml': [decision('DS-1-1', 'DS-1', ['ts'])],
  'external.yaml': [{ id: 'EXT-1' }],
};

/** The sources of the well-formed project */
const SOURCES: Record<string, string> = {
  '.gitignore': 'node_modules\n',
  'go.mod': 'module example.com/m\n\ngo 1.22\n',
  'src/add.ts': ['// @implements DS-1', 'export function add(a: number, b: number): number {', '  return a + b;', '}', '', '// @implements DS-1-1', "export const ORDER = 'left';", ''].join('\n'),
  'test/add.test.ts': [
    "import { describe, it } from 'vitest';",
    '',
    '// @verifies DS-1, FR-001-01',
    "describe('add', () => {",
    "  it('sums', () => {});",
    '});',
    '',
    '// @verifies DS-1-1, DS-1-01',
    "it('orders', () => {});",
    '',
  ].join('\n'),
  'go/add.go': ['package add', '', '// @implements DS-1', 'func Add(a, b int) int { return a + b }', ''].join('\n'),
  'go/add_test.go': ['package add', '', 'import "testing"', '', '// @verifies DS-1, FR-001-01, DS-1-01', 'func TestAdd(t *testing.T) {}', ''].join('\n'),
  'vendor/lib.js': 'export const lib = 1;\n',
};

const FRAGMENTS = [{ sources: ['src/**/*.ts', 'go/add.go'], tests: ['test/**/*.test.ts', 'go/*_test.go'] }];
const VENDORED = [{ files: ['vendor/**'], items: ['EXT-1'] }];
const RESULTS = ['build/vitest.json', 'build/go.json'];

type Status = 'passed' | 'failed' | 'skipped' | 'pending';

// @verifies COVER-1-01, COVER-2-01, COVER-3-01, COVER-4-01, COVER-5-01, COVER-5-02, COVER-6-01, COVER-7-01, COVER-8-01, COVER-10-01, DOCS-8
// @verifies COVER-5-03, COVER-5-04, COVER-5-05, COVER-5-06, COVER-5-07, COVER-13-01, FR-009-02, FR-029-02, COVER-9-02, COVER-11-01, COVER-12-01, TRACE-17-01, FR-009-01, FR-009-03, NFR-002-01
describe('check: the coverage by language and the ties of the test results', { timeout: 180_000 }, () => {
  let directory: string;
  let output: string[];

  const write = (path: string, content: string) => {
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), content);
  };
  /** The annotations of the tests by a source of the config, for the settings without fragments */
  const ANNOTATIONS = { sources: [{ type: 'annotation', paths: ['test/*.ts'], relation: 'verifiedBy' }] };
  const project = (options: { ssot?: Record<string, unknown>; rest?: Record<string, unknown>; instances?: Record<string, object[]>; sources?: Record<string, string> } = {}) => {
    const instances = options.instances ?? INSTANCES;
    for (const contract of Object.values(CONTRACTS)) {
      write(`node_modules/local/${contract}.contract.yaml`, stringify({ id: contract, version: '1.0.0', typeName: 'Item', schema: { type: 'object' } }));
    }
    write(
      'ssot.config.yaml',
      stringify({
        contracts: ['node_modules/local'],
        instances: Object.keys(instances).map((file) => ({ files: [file], contract: `${CONTRACTS[file]!}@1.0.0` })),
      }),
    );
    for (const [file, docs] of Object.entries(instances)) write(file, docs.map((doc) => stringify(doc)).join('---\n'));
    // some design items here satisfy no requirement, which is no question of these tests
    const requireRequirementTrace = { enforce: false, reason: 'the coverage is counted here' };
    write('speckeeper.config.yaml', stringify({ ssot: { root: '.', fragments: FRAGMENTS, vendored: VENDORED, requireRequirementTrace, ...options.ssot }, ...options.rest }));
    for (const [path, content] of Object.entries(options.sources ?? SOURCES)) write(path, content);
  };
  /**
   * The JSON of Vitest for test files: the result of each file and of each test, whose titles are written `describe > it` (its
   * `ancestorTitles`, its `title` and its full name, the titles joined by a space)
   */
  const vitestFiles = (files: [string, [string, Status][]][]) =>
    JSON.stringify({
      testResults: files.map(([file, cases]) => ({
        name: join(directory, file),
        status: 'passed',
        assertionResults: cases.map(([titles, status]) => {
          const path = titles.split(' > ');
          return { ancestorTitles: path.slice(0, -1), title: path.at(-1), fullName: path.join(' '), status };
        }),
      })),
    });
  const vitest = (file: string, cases: [string, Status][]) => vitestFiles([[file, cases]]);
  /** The events of `go test -json`: a run and an end event for each test, and the end event of the package */
  const goEvents = (pkg: string, cases: [string, 'pass' | 'fail' | 'skip'][]) =>
    [
      ...cases.flatMap(([test, action]) => [{ Action: 'run', Package: pkg, Test: test }, { Action: action, Package: pkg, Test: test, Elapsed: 0 }]),
      { Action: 'pass', Package: pkg, Elapsed: 0 },
    ]
      .map((event) => JSON.stringify(event))
      .join('\n');
  const junit = (cases: { name: string; classname?: string; file?: string; status?: 'failure' | 'skipped' }[]) =>
    `<?xml version="1.0"?>\n<testsuites><testsuite name="s">${cases
      .map((c) => {
        const attributes = Object.entries({ name: c.name, classname: c.classname, file: c.file })
          .filter(([, value]) => value !== undefined)
          .map(([key, value]) => ` ${key}="${value}"`)
          .join('');
        return c.status === undefined ? `<testcase${attributes}/>` : `<testcase${attributes}><${c.status}/></testcase>`;
      })
      .join('')}</testsuite></testsuites>`;
  const passingResults = () => {
    write('build/vitest.json', vitest('test/add.test.ts', [['add > sums', 'passed'], ['orders', 'passed']]));
    write('build/go.json', goEvents('example.com/m/go', [['TestAdd', 'pass']]));
  };
  const git = (...args: string[]) => execFileSync('git', args, { cwd: directory, stdio: ['ignore', 'pipe', 'pipe'] });
  const check = async () => {
    git('init', '-q');
    git('add', '-A');
    await checkCommand(undefined, {});
    return output.join('\n');
  };
  const markers = { coverage: { mode: 'markers' } };
  const results = (entries: unknown[] = RESULTS, coverage: Record<string, unknown> = {}) => ({ results: entries, coverage: { mode: 'results', ...coverage } });

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-ssot-coverage-'));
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

  describe('1. the ties of the test results to the test fragments', () => {
    it('reads each result file once for the results of the requirements and for the coverage', async () => {
      project({ ssot: results() });
      passingResults();
      reads.length = 0;
      const text = await check();
      expect(text).toContain('Test results: 2 files, 3 results, tied to a test 3, tied to none 0');
      for (const file of RESULTS) expect(reads.filter((path) => path === resolve(directory, file))).toHaveLength(1);
    });

    it('ties the results of Vitest by their file and of go test -json by their package, a child to its outer fragment', async () => {
      project({ ssot: results() });
      write('build/vitest.json', vitest('test/add.test.ts', [['add > sums', 'passed'], ['add > nested > deep', 'passed'], ['orders', 'passed']]));
      write('build/go.json', goEvents('example.com/m/go', [['TestAdd/one', 'pass'], ['TestAdd', 'pass']]));
      const text = await check();
      expect(text).toContain('Test results: 2 files, 5 results, tied to a test 5, tied to none 0');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it('counts the results that tie to no fragment, without failing when none of them failed: another file, another package, another name', async () => {
      project({ ssot: results() });
      write(
        'build/vitest.json',
        JSON.stringify({
          testResults: [
            { name: join(directory, 'test/add.test.ts'), status: 'passed', assertionResults: [{ fullName: 'add sums', status: 'passed' }, { fullName: 'orders', status: 'passed' }, { fullName: 'unknown', status: 'skipped' }] },
            { name: join(directory, 'test/other.test.ts'), status: 'passed', assertionResults: [{ fullName: 'add sums', status: 'passed' }] },
          ],
        }),
      );
      write('build/go.json', goEvents('example.com/m/go', [['TestAdd', 'pass']]) + '\n' + goEvents('example.com/other', [['TestAdd', 'skip']]));
      const text = await check();
      expect(text).toContain('Test results: 2 files, 6 results, tied to a test 3, tied to none 3');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it('does not take an ID in the name of a subtest for a result of the requirement, in go test -json and in JUnit, whether it passed or failed', async () => {
      const UNNAMED = '[FR-001] REQUIREMENT-004 No test result names the requirement';
      const FAILED = '[FR-001] REQUIREMENT-003 A test of the requirement failed or was skipped';
      const read = async (format: 'go' | 'junit', test: string, passed: boolean) => {
        output.length = 0;
        // without fragments, the names of the results name the requirements
        project({ ssot: { fragments: undefined, vendored: undefined, results: [format === 'go' ? 'build/tests.report.json' : 'build/tests.xml'] }, rest: ANNOTATIONS });
        if (format === 'go') write('build/tests.report.json', goEvents('example.com/m/go', [[test, passed ? 'pass' : 'fail']]));
        else write('build/tests.xml', junit([{ name: test, ...(passed ? {} : { status: 'failure' as const }) }]));
        return check();
      };
      for (const format of ['go', 'junit'] as const) {
        for (const test of ['TestX/FR-001_scene', 'TestX/FR-001-01', 'TestX/FR-001']) {
          for (const passed of [true, false]) {
            const text = await read(format, test, passed);
            expect([format, test, passed, text.includes(UNNAMED), text.includes(FAILED)]).toEqual([format, test, passed, true, false]);
          }
        }
        // negative control: the name of the test function itself, with a subtest too
        for (const test of ['Test_FR_001', 'Test_FR_001/case']) {
          expect(await read(format, test, true)).not.toContain(UNNAMED);
          expect(await read(format, test, false)).toContain(FAILED);
        }
      }
    });

    it('ties the results of JUnit without a file in the test files of the tests of the entry', async () => {
      project({ ssot: results([{ file: 'build/ts.xml', tests: ['test/**'] }, { file: 'build/go.xml', tests: ['go/**'] }]) });
      write('build/ts.xml', junit([{ name: 'add &gt; sums', classname: 'test/add.test.ts' }, { name: 'orders' }]));
      write('build/go.xml', junit([{ name: 'TestAdd', classname: 'example.com/m/go' }, { name: 'TestAdd/two', classname: 'example.com/m/go' }]));
      const text = await check();
      expect(text).toContain('Test results: 2 files, 4 results, tied to a test 4, tied to none 0');
      expect(text).not.toContain('✗');
    });

    it('does not tie a result outside the tests of its entry, though the name matches', async () => {
      project({ ssot: results([{ file: 'build/ts.xml', tests: ['go/**'] }, 'build/go.json']) });
      write('build/ts.xml', junit([{ name: 'add &gt; sums' }, { name: 'orders' }]));
      write('build/go.json', goEvents('example.com/m/go', [['TestAdd', 'pass']]));
      const text = await check();
      expect(text).toContain('Test results: 2 files, 3 results, tied to a test 1, tied to none 2');
      expect(text).toContain('The design item is not covered in ts: no passing test');
      expect(process.exitCode).toBe(1);
    });

    it('fails for a name that ties to two fragments of the file of the result', async () => {
      project({ ssot: results() });
      write('test/add.test.ts', `${SOURCES['test/add.test.ts']}\n// @verifies DS-1-1\nit('orders', () => {});\n`);
      passingResults();
      const text = await check();
      expect(text).toContain('The test result "orders" (build/vitest.json) ties to 2 tests: test/add.test.ts:9 orders; test/add.test.ts:12 orders');
      expect(process.exitCode).toBe(1);
    });

    it('fails for a name that ties to two fragments of the test files of the entry', async () => {
      project({ ssot: results([{ file: 'build/ts.xml', tests: ['test/**'] }, 'build/go.json']) });
      write('test/more.test.ts', "import { it } from 'vitest';\n\n// @verifies DS-1-1\nit('orders', () => {});\n");
      write('build/ts.xml', junit([{ name: 'add &gt; sums' }, { name: 'orders' }]));
      write('build/go.json', goEvents('example.com/m/go', [['TestAdd', 'pass']]));
      const text = await check();
      expect(text).toContain('The test result "orders" (build/ts.xml) ties to 2 tests: test/add.test.ts:9 orders; test/more.test.ts:4 orders');
      expect(process.exitCode).toBe(1);
    });

    it('ties the results of Rust by the module path and of Python by the module', async () => {
      const languages = ['ts', 'go', 'rust', 'python'];
      project({
        instances: { ...INSTANCES, 'design.yaml': [design('DS-1', languages, ['FR-001'])] },
        ssot: {
          ...results(['build/vitest.json', 'build/go.json', 'build/rust.xml', 'build/py.xml']),
          fragments: [...FRAGMENTS, { sources: ['rust/src/**/*.rs', 'py/add.py'], tests: ['py/test_*.py'] }],
        },
        sources: {
          ...SOURCES,
          'rust/src/lib.rs': '// @implements DS-1\npub fn add(a: i32, b: i32) -> i32 { a + b }\n',
          'rust/src/calc/mod.rs': '#[cfg(test)]\nmod tests {\n    // @verifies DS-1, FR-001-01, DS-1-01\n    #[test]\n    fn adds() {}\n}\n',
          'py/add.py': '# @implements DS-1\ndef add(a, b):\n    return a + b\n',
          'py/test_add.py': '# @verifies DS-1, FR-001-01, DS-1-01\ndef test_add():\n    pass\n',
        },
      });
      passingResults();
      write('build/rust.xml', junit([{ name: 'calc::tests::adds', classname: 'calc' }, { name: 'tests::adds', classname: 'calc' }]));
      write('build/py.xml', junit([{ name: 'test_add[1]', classname: 'py.test_add' }, { name: 'test_add', classname: 'other.test_add' }]));
      const text = await check();
      expect(text).toContain('Test results: 4 files, 7 results, tied to a test 5, tied to none 2');
      expect(text).toContain('Coverage of design items: ts 1/1, go 1/1, rust 1/1, python 1/1');
      expect(text).toContain('Coverage of acceptance criteria verified by test: 2/2');
      expect(process.exitCode).toBeUndefined();
    });

    describe('a result of nested suites', () => {
      // The child `ts` under two suites and a test `ts` of its own; each item is covered only through the right one of the three
      const NESTED: Record<string, string> = {
        '.gitignore': 'node_modules\n',
        'src/add.ts': SOURCES['src/add.ts']!,
        'test/nested.test.ts': [
          "import { describe, it } from 'vitest';",
          '',
          '// @verifies DS-1, FR-001-01',
          "describe('round trip of arrays', () => {",
          "  it('ts', () => {});",
          '});',
          '',
          '// @verifies DS-1-1',
          "describe('map', () => {",
          "  it('ts', () => {});",
          '});',
          '',
          '// @verifies DS-1-01',
          "it('ts', () => {});",
          '',
        ].join('\n'),
      };
      const nested = (file: string) =>
        project({
          instances: { ...INSTANCES, 'design.yaml': [design('DS-1', ['ts'], ['FR-001'])] },
          ssot: { ...results([{ file, tests: ['test/**'] }]), fragments: [{ sources: ['src/**/*.ts'], tests: ['test/**/*.test.ts'] }], vendored: undefined },
          sources: NESTED,
        });
      const expectTies = (text: string) => {
        expect(text).toContain('tied to a test 3, tied to none 0');
        expect(text).not.toContain('ties to 2 tests');
        // round trip of arrays > ts passed, map > ts failed, ts passed
        expect(text).toContain('Coverage of design items: ts 1/1');
        expect(text).toContain('Coverage of decisions: ts 0/1 (unmet: DS-1-1)');
        expect(text).toContain('The test "map" failed or was skipped: it verifies DS-1-1 (');
        expect(text).toContain('Coverage of requirements: ts 1/1');
        expect(text).toContain('Coverage of acceptance criteria verified by test: 2/2');
      };

      it('ties a testcase of JUnit by the names of the testsuite elements around it, to the fragment of the outermost', async () => {
        nested('build/ts.xml');
        write(
          'build/ts.xml',
          '<?xml version="1.0"?>\n<testsuites name="run"><testsuite name="test/nested.test.ts">' +
            '<testsuite name="round trip of arrays"><testcase name="ts"/></testsuite>' +
            '<testsuite name="map"><testcase name="ts"><failure/></testcase></testsuite>' +
            '<testcase name="ts"/></testsuite></testsuites>',
        );
        expectTies(await check());
      });

      it('ties a result of Vitest by its ancestorTitles and its title the same way', async () => {
        nested('build/vitest.json');
        write('build/vitest.json', vitest('test/nested.test.ts', [['round trip of arrays > ts', 'passed'], ['map > ts', 'failed'], ['ts', 'passed']]));
        expectTies(await check());
      });
    });
  });

  describe('2. the coverage by language', () => {
    it('passes the well-formed project in the mode markers, the mode the first line of the summary', async () => {
      project({ ssot: markers });
      const text = await check();
      expect(text).not.toContain('✗');
      expect(text).toMatch(/ {2}Coverage mode: markers \(a test counts by its @verifies\)\n {2}Requirements: /);
      expect(text).toContain('Coverage of design items: ts 1/1, go 1/1');
      expect(text).toContain('Coverage of decisions: ts 1/1');
      expect(text).toContain('Coverage of requirements: ts 1/1, go 1/1');
      expect(text).toContain('Coverage of acceptance criteria verified by test: 2/2');
      // once, from the inventory; the external item is no item of the coverage
      expect(text.split('The coverage is counted by language, not by database (dialects).').length - 1).toBe(1);
      expect(text).not.toMatch(/Coverage of .*EXT-1/);
      expect(process.exitCode).toBeUndefined();
    });

    it('passes the well-formed project in the mode results', async () => {
      project({ ssot: results() });
      passingResults();
      const text = await check();
      expect(text).not.toContain('✗');
      expect(text).toMatch(/ {2}Coverage mode: results \(a test counts when its results all passed\)\n {2}Requirements: /);
      expect(text).toContain('Coverage of design items: ts 1/1, go 1/1');
      expect(text).toContain('Coverage of acceptance criteria verified by test: 2/2');
      expect(process.exitCode).toBeUndefined();
    });

    it('fails a design item without an implementation in one language; the implementation of its decision does not count for it', async () => {
      project({ ssot: markers, sources: { ...SOURCES, 'go/add.go': SOURCES['go/add.go']!.replace('@implements DS-1', '@implements DS-1-1') } });
      const text = await check();
      expect(text).toContain('The design item is not covered in go: no implementation fragment');
      expect(text).toContain('Coverage of design items: ts 1/1, go 0/1 (unmet: DS-1)');
      // the requirement counts the implementations of the decisions of its design items
      expect(text).toContain('Coverage of requirements: ts 1/1, go 1/1');
      expect(process.exitCode).toBe(1);
    });

    it('counts a test of an acceptance criterion as a test of its item: the design item and the requirement in go by DS-1-01 and FR-001-01', async () => {
      project({ ssot: markers, sources: { ...SOURCES, 'go/add_test.go': SOURCES['go/add_test.go']!.replace('@verifies DS-1, ', '@verifies ') } });
      const text = await check();
      // before the change, the item had to be named beside its criterion: "The design item is not covered in go: no test"
      expect(text).not.toContain('is not covered in go');
      expect(text).toContain('Coverage of design items: ts 1/1, go 1/1');
      expect(text).toContain('Coverage of requirements: ts 1/1, go 1/1');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it('negative control: fails a design item and its requirement whose go test names neither them nor their criteria', async () => {
      // the go test names only DS-9, a design item that reaches no requirement
      project({
        ssot: markers,
        instances: { ...INSTANCES, 'design.yaml': [...INSTANCES['design.yaml']!, design('DS-9', ['go'], [], 'record')] },
        sources: { ...SOURCES, 'go/add_test.go': SOURCES['go/add_test.go']!.replace('@verifies DS-1, FR-001-01, DS-1-01', '@verifies DS-9') },
      });
      const text = await check();
      expect(text).toContain('The design item is not covered in go: no test');
      expect(text).toContain('The requirement is not covered in go: no test');
      expect(text).toContain('Coverage of design items: ts 1/1, go 0/2 (unmet: DS-1, DS-9)');
      expect(text).toContain('Coverage of requirements: ts 1/1, go 0/1 (unmet: FR-001)');
      expect(process.exitCode).toBe(1);
    });

    it('fails a decision without an implementation', async () => {
      project({ ssot: markers, sources: { ...SOURCES, 'src/add.ts': SOURCES['src/add.ts']!.replace('@implements DS-1-1', '@implements DS-1') } });
      const text = await check();
      expect(text).toContain('The decision is not covered in ts: no implementation fragment');
      expect(text).toContain('Coverage of decisions: ts 0/1 (unmet: DS-1-1)');
      expect(process.exitCode).toBe(1);
    });

    it('counts a requirement in the languages of a design item that satisfies it, though the design item is derived from a record', async () => {
      project({
        ssot: markers,
        instances: { ...INSTANCES, 'fr.yaml': [requirement('FR-001'), requirement('FR-002')], 'design.yaml': [...INSTANCES['design.yaml']!, design('DS-2', ['ts'], ['FR-002'], 'record')] },
        sources: {
          ...SOURCES,
          'src/add.ts': `${SOURCES['src/add.ts']}\n// @implements DS-2\nexport const MAX = 3;\n`,
          'test/add.test.ts': `${SOURCES['test/add.test.ts']}\n// @verifies DS-2, FR-002-01, DS-2-01\nit('max', () => {});\n`,
        },
      });
      const text = await check();
      // the former count took only the design items derived from a requirement: FR-002 was of no language
      expect(text).not.toContain('without a language');
      expect(text).not.toContain('applies to no language');
      expect(text).toContain('Coverage of requirements: ts 2/2, go 1/1');
      expect(text).toContain('Coverage of acceptance criteria verified by test: 4/4');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it('fails a requirement that no design item satisfies, and an acceptance criterion without a test', async () => {
      project({
        ssot: markers,
        instances: { ...INSTANCES, 'fr.yaml': [requirement('FR-001'), requirement('FR-002')], 'design.yaml': [...INSTANCES['design.yaml']!, design('DS-2', ['ts'], [], 'record')] },
        sources: { ...SOURCES, 'src/add.ts': `${SOURCES['src/add.ts']}\n// @implements DS-2\nexport const MAX = 3;\n`, 'test/add.test.ts': `${SOURCES['test/add.test.ts']}\n// @verifies DS-2\nit('max', () => {});\n` },
      });
      const text = await check();
      expect(text).toContain('The requirement applies to no language (no design item or decision satisfies it, and no fragment implements it)');
      expect(text).toContain('Coverage of requirements: ts 1/1, go 1/1, without a language 0/1 (unmet: FR-002)');
      // FR-002-01 is of no language, and DS-2-01 has no test; the criterion FR-002-02 is verified by review
      expect(text).toContain('The acceptance criterion verified by test applies to no language (its item applies to none)');
      expect(text).toContain('The acceptance criterion verified by test is not covered in ts: no test');
      expect(text).toContain('Coverage of acceptance criteria verified by test: 2/4 (unmet: FR-002-01, DS-2-01)');
      expect(text.split('\n').filter((line) => line.includes('FR-002-02'))).toEqual([expect.stringContaining('without a record 2 (FR-001-02, FR-002-02)')]);
      expect(process.exitCode).toBe(1);
    });

    it('fails a test whose result failed, and a test whose subtest failed', async () => {
      project({ ssot: results() });
      write('build/vitest.json', vitest('test/add.test.ts', [['add > sums', 'passed'], ['add > nested > deep', 'failed'], ['orders', 'passed']]));
      write('build/go.json', goEvents('example.com/m/go', [['TestAdd/one', 'pass'], ['TestAdd/two', 'fail'], ['TestAdd', 'fail']]));
      const text = await check();
      // in ts the passing test orders names DS-1-01, the criterion of DS-1, so it is a test of DS-1 too; the failed add counts for none
      expect(text).toContain('Coverage of design items: ts 1/1, go 0/1 (unmet: DS-1)');
      // each failed test is one error, and the items that lack a passing test for it are in the counts only
      expect(text.split('\n').filter((line) => line.includes('✗')).map((line) => line.trim())).toEqual([
        '✗ RESULT-003 The test "TestAdd" failed or was skipped: it verifies DS-1, FR-001-01, DS-1-01 (go/add_test.go:6)',
        '✗ RESULT-003 The test "add" failed or was skipped: it verifies DS-1, FR-001-01 (test/add.test.ts:4)',
      ]);
      expect(text).toContain('Coverage of acceptance criteria verified by test: 0/2 (unmet: FR-001-01, DS-1-01)');
      // the decision has its own test, which passed
      expect(text).toContain('Coverage of decisions: ts 1/1');
      expect(process.exitCode).toBe(1);
    });

    it('fails a test that was only skipped, and a test without results', async () => {
      project({ ssot: results() });
      write('build/vitest.json', vitest('test/add.test.ts', [['add > sums', 'passed'], ['orders', 'skipped']]));
      write('build/go.json', goEvents('example.com/m/go', [['TestOther', 'pass']]));
      const text = await check();
      expect(text).toContain('The test "orders" failed or was skipped: it verifies DS-1-1, DS-1-01 (test/add.test.ts:9)');
      expect(text).not.toContain('The decision is not covered in ts');
      // a test without a result is no failed one: the coverage says it
      expect(text).toContain('The design item is not covered in go: no passing test');
      expect(text).toContain('Coverage of acceptance criteria verified by test: 0/2 (unmet: FR-001-01, DS-1-01)');
      expect(process.exitCode).toBe(1);
    });

    it('fails the mode results without a result file', async () => {
      project({ ssot: results([]) });
      const text = await check();
      expect(text).toContain('The coverage of mode results has no test result file to read');
      expect(text).toContain('Coverage of design items: ts 0/1 (unmet: DS-1), go 0/1 (unmet: DS-1)');
      expect(process.exitCode).toBe(1);
    });

    /** The project without decisions: the sources name no decision */
    const withoutDecisions = (instances: Record<string, object[]>) =>
      project({
        ssot: markers,
        instances,
        sources: {
          ...SOURCES,
          'src/add.ts': SOURCES['src/add.ts']!.replace('@implements DS-1-1', '@implements DS-1'),
          'test/add.test.ts': SOURCES['test/add.test.ts']!.replace('@verifies DS-1-1, DS-1-01', '@verifies DS-1-01'),
        },
      });

    it('passes a kind that no binding of ssot.config.yaml binds, as none (no instances)', async () => {
      withoutDecisions({ 'fr.yaml': INSTANCES['fr.yaml']!, 'design.yaml': INSTANCES['design.yaml']!, 'external.yaml': INSTANCES['external.yaml']! });
      const text = await check();
      // before the change, a project without decisions always failed: "No decision was seen for the coverage"
      expect(text).not.toContain('No decision was seen for the coverage');
      expect(text).toContain('Coverage of decisions: none (no instances)');
      expect(text).toContain('Coverage of design items: ts 1/1, go 1/1');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it('passes requirements that no binding binds the same way', async () => {
      project({
        ssot: markers,
        instances: { 'design.yaml': INSTANCES['design.yaml']!, 'decision.yaml': INSTANCES['decision.yaml']!, 'external.yaml': INSTANCES['external.yaml']! },
        sources: {
          ...SOURCES,
          'test/add.test.ts': SOURCES['test/add.test.ts']!.replace('@verifies DS-1, FR-001-01', '@verifies DS-1'),
          'go/add_test.go': SOURCES['go/add_test.go']!.replace('@verifies DS-1, FR-001-01, DS-1-01', '@verifies DS-1, DS-1-01'),
        },
      });
      const text = await check();
      expect(text).toContain('Coverage of requirements: none (no instances)');
      expect(text).not.toContain('No requirement was seen for the coverage');
      expect(process.exitCode).toBeUndefined();
    });

    it('negative control: fails a kind whose binding is there and selects no Instance', async () => {
      withoutDecisions({ 'fr.yaml': INSTANCES['fr.yaml']!, 'design.yaml': INSTANCES['design.yaml']!, 'external.yaml': INSTANCES['external.yaml']! });
      write(
        'ssot.config.yaml',
        stringify({
          contracts: ['node_modules/local'],
          instances: [
            ...['fr.yaml', 'design.yaml', 'external.yaml'].map((file) => ({ files: [file], contract: `${CONTRACTS[file]!}@1.0.0` })),
            { files: ['decision.yaml'], contract: 'speckeeper.decision@1.0.0', select: '/items/*' },
          ],
        }),
      );
      write('decision.yaml', 'items: []\n');
      const text = await check();
      expect(text).toContain('No decision was seen for the coverage');
      expect(text).toContain('Coverage of decisions: none');
      expect(text).not.toContain('Coverage of decisions: none (no instances)');
      expect(process.exitCode).toBe(1);
    });

    it('fails a mode that is not known', async () => {
      project({ ssot: { coverage: { mode: 'all' } } });
      expect(await check()).toContain('ssot.coverage.mode is "all": write markers or results');
      expect(process.exitCode).toBe(1);
    });
  });

  describe('3. targets, generated files and languageNames', () => {
    const GENERATOR: Record<string, string> = {
      '.gitignore': 'node_modules\n',
      'src/emit.ts': '// @implements DS-1\nexport function emit(): string {\n  return "";\n}\n\n// @implements DS-1-1\nexport const ORDER = 1;\n',
      'test/emit.test.ts': [
        "import { describe, it } from 'vitest';",
        '',
        '// @verifies DS-1, FR-001-01, DS-1-01',
        "describe('emit', () => {",
        "  it('ts', () => {});",
        "  it('go', () => {});",
        "  it('keeps the order', () => {});",
        '});',
        '',
        '// @verifies DS-1-1',
        "it('orders', () => {});",
        '',
      ].join('\n'),
    };
    const generator = (targets: string[], ssot: Record<string, unknown>, sources: Record<string, string> = GENERATOR) =>
      project({ ssot: { fragments: [{ sources: ['src/**/*.ts'], tests: ['test/**/*.test.ts'], targets }], vendored: undefined, ...ssot }, sources });
    const emitResults = (cases: [string, Status][]) => write('build/vitest.json', vitest('test/emit.test.ts', [...cases, ['orders', 'passed']]));
    const names = { languageNames: { ts: 'ts', go: 'go' } };

    it('counts the fragments of a glob with targets for each of its languages', async () => {
      generator(['ts', 'go'], markers);
      const text = await check();
      expect(text).toContain('Coverage of design items: ts 1/1, go 1/1');
      expect(text).toContain('Coverage of decisions: ts 1/1');
      expect(process.exitCode).toBeUndefined();
    });

    it('does not count them for a language that targets does not name', async () => {
      generator(['ts'], markers);
      const text = await check();
      expect(text).toContain('The design item is not covered in go: no implementation fragment, no test');
      expect(text).toContain('Coverage of design items: ts 1/1, go 0/1 (unmet: DS-1)');
      expect(process.exitCode).toBe(1);
    });

    it('counts a generated file for the ID of by in its language', async () => {
      project({
        ssot: { ...markers, generated: [{ files: ['gen/**'], items: ['DS-1'] }] },
        sources: { ...SOURCES, 'go/add.go': SOURCES['go/add.go']!.replace('@implements DS-1', '@implements DS-1-1'), 'gen/out.go': '// Code generated by a tool. DO NOT EDIT.\npackage gen\n' },
      });
      const text = await check();
      expect(text).toContain('Coverage of design items: ts 1/1, go 1/1');
      expect(process.exitCode).toBeUndefined();
    });

    it('counts the children that name a language for that language with languageNames', async () => {
      generator(['ts', 'go'], results(['build/vitest.json'], names));
      emitResults([['emit > ts', 'passed'], ['emit > go', 'passed'], ['emit > keeps the order', 'passed']]);
      const text = await check();
      expect(text).toContain('Coverage of design items: ts 1/1, go 1/1');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it('does not pass a language whose children did not run', async () => {
      generator(['ts', 'go'], results(['build/vitest.json'], names));
      emitResults([['emit > ts', 'passed'], ['emit > keeps the order', 'passed']]);
      const text = await check();
      expect(text).toContain('The design item is not covered in go: no passing test');
      expect(text).toContain('Coverage of design items: ts 1/1, go 0/1 (unmet: DS-1)');
      expect(process.exitCode).toBe(1);
    });

    it('does not pass a language whose child failed, and passes the other', async () => {
      generator(['ts', 'go'], results(['build/vitest.json'], names));
      emitResults([['emit > ts', 'passed'], ['emit > go', 'failed'], ['emit > keeps the order', 'passed']]);
      const text = await check();
      expect(text).toContain('Coverage of design items: ts 1/1, go 0/1 (unmet: DS-1)');
      expect(process.exitCode).toBe(1);
    });

    it('fails each language for a failed child that names no language', async () => {
      generator(['ts', 'go'], results(['build/vitest.json'], names));
      emitResults([['emit > ts', 'passed'], ['emit > go', 'passed'], ['emit > keeps the order', 'failed']]);
      const text = await check();
      expect(text).toContain('Coverage of design items: ts 0/1 (unmet: DS-1), go 0/1 (unmet: DS-1)');
      expect(process.exitCode).toBe(1);
    });

    it('counts a test for each of its languages without languageNames', async () => {
      generator(['ts', 'go'], results(['build/vitest.json']));
      emitResults([['emit > ts', 'passed'], ['emit > keeps the order', 'passed']]);
      const text = await check();
      expect(text).toContain('Coverage of design items: ts 1/1, go 1/1');
      expect(process.exitCode).toBeUndefined();
    });

    it('counts a child for a language by another of its names and by a name of two words', async () => {
      generator(['ts', 'go'], results(['build/vitest.json'], { languageNames: { ts: ['ts', 'typescript-typed'], go: ['go build'] } }));
      emitResults([['emit > typescript-typed', 'passed'], ['emit > go build', 'passed'], ['emit > keeps the order', 'passed']]);
      const text = await check();
      expect(text).toContain('Coverage of design items: ts 1/1, go 1/1');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it('does not count a child for a language by a word that only begins with its name', async () => {
      generator(['ts', 'go'], results(['build/vitest.json'], names));
      emitResults([['emit > tsx', 'passed'], ['emit > go', 'passed']]);
      const text = await check();
      expect(text).toContain('The design item is not covered in ts: no passing test');
      expect(text).toContain('Coverage of design items: ts 0/1 (unmet: DS-1), go 1/1');
      expect(process.exitCode).toBe(1);
    });

    it('does not count a child for a language by one word of a name of two words', async () => {
      generator(['ts', 'go'], results(['build/vitest.json'], { languageNames: { ts: 'ts', go: ['go build'] } }));
      emitResults([['emit > ts', 'passed'], ['emit > go', 'passed']]);
      const text = await check();
      expect(text).toContain('The design item is not covered in go: no passing test');
      expect(text).toContain('Coverage of design items: ts 1/1, go 0/1 (unmet: DS-1)');
      expect(process.exitCode).toBe(1);
    });
  });

  describe('5. the acceptance criteria by language and the language of a test', () => {
    const FIVE = ['ts', 'go', 'rust', 'python', 'php'];
    const UNION: Record<string, string> = {
      '.gitignore': 'node_modules\n',
      'src/emit.ts': '// @implements DS-1\nexport function emit(): string {\n  return "";\n}\n\n// @implements DS-1-1\nexport const ORDER = 1;\n',
      'test/three/emit.test.ts': [
        "import { describe, it } from 'vitest';",
        '',
        '// @verifies DS-1, FR-001-01, DS-1-01',
        "describe('emit', () => {",
        "  it('ts', () => {});",
        "  it('go', () => {});",
        "  it('rust', () => {});",
        '});',
        '',
        '// @verifies DS-1-1',
        "it('orders', () => {});",
        '',
      ].join('\n'),
      'test/two/emit.test.ts': [
        "import { describe, it } from 'vitest';",
        '',
        '// @verifies DS-1, FR-001-01, DS-1-01',
        "describe('emit', () => {",
        "  it('python', () => {});",
        "  it('php', () => {});",
        '});',
        '',
      ].join('\n'),
    };
    /** The tests of three languages and of `twoTargets` for a design item of five */
    const union = (twoTargets: string[], ssot: Record<string, unknown>) =>
      project({
        instances: { ...INSTANCES, 'design.yaml': [design('DS-1', FIVE, ['FR-001'])] },
        ssot: {
          fragments: [
            { sources: ['src/**/*.ts'], targets: FIVE },
            { tests: ['test/three/**/*.test.ts'], targets: ['ts', 'go', 'rust'] },
            { tests: ['test/two/**/*.test.ts'], targets: twoTargets },
          ],
          vendored: undefined,
          ...ssot,
        },
        sources: UNION,
      });
    const names = { languageNames: Object.fromEntries(FIVE.map((language) => [language, language])) };
    const unionResults = (php: Status) =>
      write(
        'build/vitest.json',
        vitestFiles([
          ['test/three/emit.test.ts', [['emit > ts', 'passed'], ['emit > go', 'passed'], ['emit > rust', 'passed'], ['orders', 'passed']]],
          ['test/two/emit.test.ts', [['emit > python', 'passed'], ['emit > php', php]]],
        ]),
      );

    it('meets a criterion of five languages by a test of three languages and a test of two', async () => {
      union(['python', 'php'], results(['build/vitest.json'], names));
      unionResults('passed');
      const text = await check();
      expect(text).toContain('Coverage of design items: ts 1/1, go 1/1, rust 1/1, python 1/1, php 1/1');
      expect(text).toContain('Coverage of acceptance criteria verified by test: 2/2');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it('does not meet it when the test of one language failed, though the test of three passed in each of its languages', async () => {
      union(['python', 'php'], results(['build/vitest.json'], names));
      unionResults('failed');
      const text = await check();
      expect(text).toMatch(/The test "[^"]*" failed or was skipped in php: it verifies [^(]* \(/);
      expect(text).toContain('Coverage of acceptance criteria verified by test: 0/2 (unmet: FR-001-01, DS-1-01)');
      expect(process.exitCode).toBe(1);
    });

    it('does not meet it when one language has no test', async () => {
      union(['python'], markers);
      const text = await check();
      expect(text).toContain('The acceptance criterion verified by test is not covered in php: no test');
      expect(text).toContain('Coverage of acceptance criteria verified by test: 0/2 (unmet: FR-001-01, DS-1-01)');
      expect(process.exitCode).toBe(1);
    });

    // The well-formed project, its Go test verifying the design item only
    const goOnlyDesign = { ...SOURCES, 'go/add_test.go': SOURCES['go/add_test.go']!.replace('@verifies DS-1, FR-001-01, DS-1-01', '@verifies DS-1') };

    it('counts a test of a TypeScript file marked @verifies(go) for Go', async () => {
      project({ ssot: markers, sources: { ...goOnlyDesign, 'test/add.test.ts': `${SOURCES['test/add.test.ts']}\n// @verifies(go) FR-001-01, DS-1-01\nit('emits go', () => {});\n` } });
      const text = await check();
      expect(text).toContain('Coverage of acceptance criteria verified by test: 2/2');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it('counts it for the language of the mark and not for the language of its file', async () => {
      const marked = SOURCES['test/add.test.ts']!.replace('// @verifies DS-1-1, DS-1-01', '// @verifies(go) DS-1-1, DS-1-01');
      project({ ssot: markers, sources: { ...goOnlyDesign, 'test/add.test.ts': marked } });
      const text = await check();
      expect(text).toContain('The decision is not covered in ts: no test');
      expect(text).toContain('Coverage of decisions: ts 0/1 (unmet: DS-1-1)');
      // DS-1-01 has its test in Go only; FR-001-01 in TypeScript only
      expect(text).toContain('The acceptance criterion verified by test is not covered in ts: no test');
      expect(text).toContain('The acceptance criterion verified by test is not covered in go: no test');
      expect(text).toContain('Coverage of acceptance criteria verified by test: 0/2 (unmet: FR-001-01, DS-1-01)');
      expect(process.exitCode).toBe(1);
    });

    it('fails a mark whose parentheses name no language', async () => {
      const marked = SOURCES['test/add.test.ts']!.replace('// @verifies DS-1-1, DS-1-01', '// @verifies(golang) DS-1-1, DS-1-01');
      project({ ssot: markers, sources: { ...SOURCES, 'test/add.test.ts': marked } });
      const text = await check();
      expect(text).toContain('@verifies lists "(golang)", which is no ID: write only IDs, separated by spaces or commas (test/add.test.ts:8)');
      expect(process.exitCode).toBe(1);
    });
  });

  describe('6. the languages file and doc', () => {
    /** A design item without an acceptance criterion verified by test */
    const untested = (id: string, languages: string[]) => ({ ...design(id, languages, ['FR-001']), acceptanceCriteria: [{ id: `${id}-01`, description: 'd', verificationMethod: 'review' }] });
    const WHOLE_INSTANCES = {
      ...INSTANCES,
      'design.yaml': [...INSTANCES['design.yaml']!, untested('DS-W', ['file']), { ...untested('DS-D', ['doc']), statement: 'The guide.' }, untested('DS-B', ['ts', 'file']), design('DS-T', ['file'], ['FR-001'])],
    };
    const WHOLE_SOURCES: Record<string, string> = {
      ...SOURCES,
      'src/add.ts': `${SOURCES['src/add.ts']}\n// @implements DS-B\nexport const LIMIT = 2;\n`,
      'test/add.test.ts': `${SOURCES['test/add.test.ts']}\n// @verifies DS-B, DS-T-01\nit('checks the workflow', () => {});\n`,
      '.github/workflows/ci.yml': '# @implements DS-W, DS-B, DS-T\nname: ci\non: push\n',
      'docs/guide.md': '# Guide\n\n<!--@embedoc:ssot_text id="DS-D"-->\nThe guide.\n<!--@embedoc:end-->\n',
    };
    const whole = (sources: Record<string, string> = WHOLE_SOURCES) =>
      project({ ssot: { ...markers, files: [{ files: ['.github/workflows/**'], items: ['DS-W'] }], docs: ['docs/**/*.md'] }, instances: WHOLE_INSTANCES, sources });

    it('covers a design item of file by the head of a workflow and one of doc by an ssot_text marker, without a test', async () => {
      whole();
      const text = await check();
      expect(text).toContain('Coverage of design items: ts 2/2, go 1/1');
      expect(text).toContain('Coverage of design items in files and documents: file 3/3, doc 1/1 (no test asked for: 4)');
      expect(text).toContain('Coverage of requirements: ts 1/1, go 1/1');
      expect(text).toContain('Coverage of requirements in files and documents: file 1/1, doc 1/1 (no test asked for: 2)');
      expect(text).toContain('Coverage of acceptance criteria verified by test: 3/3');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it('does not cover a design item of doc whose document writes another Instance', async () => {
      whole({ ...WHOLE_SOURCES, 'docs/guide.md': WHOLE_SOURCES['docs/guide.md']!.replace('id="DS-D"', 'id="DS-1"') });
      const text = await check();
      expect(text).toContain('The design item is not covered in doc: no document of docs names it');
      expect(text).toContain('Coverage of design items in files and documents: file 3/3, doc 0/1 (unmet: DS-D) (no test asked for: 4)');
      expect(process.exitCode).toBe(1);
    });

    it('counts the @implements of a comment of a document for doc', async () => {
      whole({ ...WHOLE_SOURCES, 'docs/guide.md': '# Guide\n\n<!-- @implements DS-D -->\n' });
      const text = await check();
      expect(text).toContain('Coverage of design items in files and documents: file 3/3, doc 1/1 (no test asked for: 4)');
    });

    it.each([
      ['the workflow', '.github/workflows/ci.yml', '# @implements DS-W, DS-B, DS-T', '# @implements DS-W, DS-T', 'The design item is not covered in file: no file of files names it'],
      ['the source', 'src/add.ts', '// @implements DS-B', '// @implements DS-1', 'The design item is not covered in ts: no implementation fragment'],
    ])('does not cover a design item of ts and file by its implementation in one of them: without %s', async (_, path, from, to, message) => {
      whole({ ...WHOLE_SOURCES, [path]: WHOLE_SOURCES[path]!.replace(from, to) });
      const text = await check();
      expect(text).toContain(message);
      expect(text).toMatch(/unmet: DS-B\)/);
      expect(process.exitCode).toBe(1);
    });

    it('asks for the test of an acceptance criterion verified by test of a design item of file', async () => {
      whole({ ...WHOLE_SOURCES, 'test/add.test.ts': WHOLE_SOURCES['test/add.test.ts']!.replace('@verifies DS-B, DS-T-01', '@verifies DS-B') });
      const text = await check();
      expect(text).toContain('The acceptance criterion verified by test has no test');
      expect(text).toContain('Coverage of acceptance criteria verified by test: 2/3 (unmet: DS-T-01)');
      // the design item itself needs no test
      expect(text).toContain('Coverage of design items in files and documents: file 3/3, doc 1/1 (no test asked for: 4)');
      expect(process.exitCode).toBe(1);
    });
  });


  describe('8. the acceptance criteria, a check apart from the items', () => {
    /** The well-formed project whose tests no longer name DS-1-01: DS-1 stays covered by its tests that name it */
    const untestedCriterion = (criteria?: string) =>
      project({
        ssot: { coverage: { mode: 'markers', ...(criteria === undefined ? {} : { criteria }) } },
        sources: {
          ...SOURCES,
          'test/add.test.ts': SOURCES['test/add.test.ts']!.replace('@verifies DS-1-1, DS-1-01', '@verifies DS-1-1'),
          'go/add_test.go': SOURCES['go/add_test.go']!.replace('@verifies DS-1, FR-001-01, DS-1-01', '@verifies DS-1, FR-001-01'),
        },
      });
    const LEFT = 'Coverage of design items, covered with acceptance criteria without a test: items 1 (DS-1), criteria 1 (DS-1-01)';

    it('fails a criterion without a test by default (criteria: error), and counts the covered item that still has it', async () => {
      untestedCriterion();
      const text = await check();
      expect(text).toContain('The acceptance criterion verified by test is not covered in ts: no test');
      expect(text).toContain('Coverage of acceptance criteria verified by test: 1/2 (unmet: DS-1-01)');
      expect(text).toContain('Coverage of design items: ts 1/1, go 1/1');
      expect(text).toContain(LEFT);
      expect(text).toContain('Coverage of requirements, covered with acceptance criteria without a test: items 0, criteria 0');
      expect(process.exitCode).toBe(1);
    });

    it('only counts the criteria with criteria: count, with the same line of the items', async () => {
      untestedCriterion('count');
      const text = await check();
      expect(text).not.toContain('The acceptance criterion verified by test');
      expect(text).toContain('Coverage of acceptance criteria verified by test (counted, not failed): 1/2 (unmet: DS-1-01)');
      expect(text).toContain(LEFT);
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it('negative control: with every criterion tested, no item is counted as left', async () => {
      project({ ssot: { coverage: { mode: 'markers', criteria: 'count' } } });
      const text = await check();
      expect(text).toContain('Coverage of design items, covered with acceptance criteria without a test: items 0, criteria 0');
      expect(text).toContain('Coverage of acceptance criteria verified by test (counted, not failed): 2/2');
    });

    it('negative control: criteria: count does not take away the failure of an item', async () => {
      project({ ssot: { coverage: { mode: 'markers', criteria: 'count' } }, sources: { ...SOURCES, 'go/add_test.go': SOURCES['go/add_test.go']!.replace('@verifies DS-1, FR-001-01, DS-1-01', '@verifies DS-1-1') } });
      const text = await check();
      expect(text).toContain('The design item is not covered in go: no test');
      expect(process.exitCode).toBe(1);
    });
  });

  describe('9. a requirement that a fragment implements directly, and the helpers of the tests', () => {
    const direct = (sources: Record<string, string>) =>
      project({ ssot: markers, instances: { ...INSTANCES, 'fr.yaml': [requirement('FR-001'), requirement('FR-002')] }, sources });
    const DIRECT_SOURCES = {
      ...SOURCES,
      'go/add.go': `${SOURCES['go/add.go']}\n// @implements FR-002\nfunc Sub(a, b int) int { return a - b }\n`,
      'go/add_test.go': `${SOURCES['go/add_test.go']}\n// @verifies FR-002-01\nfunc TestSub(t *testing.T) {}\n`,
    };

    it('counts a requirement in the language of the fragment that implements it directly (before the change, the @implements failed)', async () => {
      direct(DIRECT_SOURCES);
      const text = await check();
      expect(text).not.toContain('@implements names "FR-002"');
      expect(text).toContain('Coverage of requirements: ts 1/1, go 2/2');
      expect(text).toContain('Coverage of acceptance criteria verified by test: 3/3');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it('negative control: fails the requirement in the language of its fragment without a test there', async () => {
      direct({ ...DIRECT_SOURCES, 'go/add_test.go': SOURCES['go/add_test.go']! });
      const text = await check();
      expect(text).toContain('The requirement is not covered in go: no test');
      expect(text).toContain('Coverage of requirements: ts 1/1, go 1/2 (unmet: FR-002)');
      expect(process.exitCode).toBe(1);
    });

    it('does not count a helper of a test file as an implementation of the IDs of its tests', async () => {
      project({
        ssot: markers,
        sources: {
          ...SOURCES,
          'src/add.ts': SOURCES['src/add.ts']!.replace('// @implements DS-1-1\nexport const ORDER = \'left\';\n', ''),
          'test/add.test.ts': `const order = 'left';\n${SOURCES['test/add.test.ts']}`,
        },
      });
      const text = await check();
      // the helper belongs to the IDs of the tests of its file (DS-1, FR-001-01, DS-1-1, DS-1-01) and implements none of them
      expect(text).toContain('The decision is not covered in ts: no implementation fragment');
      expect(process.exitCode).toBe(1);
    });
  });

  describe('10. a call of tests that another file holds, with @verifies', () => {
    /** A test file whose suites are in functions of another file: the comment before each call names what it verifies */
    const shared = (...calls: string[]) => ({ ...SOURCES, 'test/add.test.ts': ["import { it } from 'vitest';", "import { suite } from './suite.js';", '', ...calls, ''].join('\n') });
    const ONE = ['// @verifies DS-1, DS-1-01, FR-001-01', 'suite(make);', '', '// @verifies DS-1-1', "it('orders', () => {});"];
    const TWO = ['// @verifies DS-1, DS-1-01, FR-001-01', 'suite(make);', '', '// @verifies DS-1-1', "suite('orders', make);"];
    const ran = async (sources: Record<string, string>, cases: [string, Status][], ssot: Record<string, unknown> = results()) => {
      project({ ssot, sources });
      write('build/vitest.json', vitest('test/add.test.ts', cases));
      write('build/go.json', goEvents('example.com/m/go', [['TestAdd', 'pass']]));
      return check();
    };

    it('counts the call as a test in the mode markers (before the change it was a helper, and no test of the file named an ID)', async () => {
      const text = await ran(shared(...TWO), [], markers);
      expect(text).toContain('Coverage of design items: ts 1/1, go 1/1');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it('negative control: does not count the call without @verifies', async () => {
      const text = await ran(shared('suite(make);', '', ...ONE.slice(3)), [], markers);
      expect(text).toContain('The design item is not covered in ts: no test');
      expect(process.exitCode).toBe(1);
    });

    it('ties the results of the file that tie to no other test to the call', async () => {
      const text = await ran(shared(...ONE), [['store > puts', 'passed'], ['store > gets', 'passed'], ['orders', 'passed']]);
      expect(text).toContain('Test results: 2 files, 4 results, tied to a test 4, tied to none 0');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it.each(['failed', 'skipped'] as const)('does not pass the call when one of those results is %s, and passes the other test', async (status) => {
      const text = await ran(shared(...ONE), [['store > puts', 'passed'], ['store > gets', status], ['orders', 'passed']]);
      expect(text).toContain('The test "suite" failed or was skipped: it verifies DS-1, DS-1-01, FR-001-01 (test/add.test.ts:5)');
      expect(text).toContain('Coverage of design items: ts 0/1 (unmet: DS-1)');
      expect(text).toContain('Coverage of decisions: ts 1/1');
      expect(process.exitCode).toBe(1);
    });

    it('does not pass the call without a result of its own: the results of the other test and of another file are not its', async () => {
      const text = await ran(shared(...ONE), [['orders', 'passed']]);
      expect(text).toContain('The design item is not covered in ts: no passing test');
      expect(process.exitCode).toBe(1);

      output.length = 0;
      write('build/vitest.json', vitestFiles([['test/add.test.ts', [['orders', 'passed']]], ['test/other.test.ts', [['store > puts', 'passed']]]]));
      await checkCommand(undefined, {});
      expect(output.join('\n')).toContain('Test results: 2 files, 3 results, tied to a test 2, tied to none 1');
      expect(output.join('\n')).toContain('The design item is not covered in ts: no passing test');
    });

    it('ties the same results to two calls of one file, each result counted once: both pass, or neither', async () => {
      const passed = await ran(shared(...TWO), [['store > puts', 'passed'], ['orders > last', 'passed']]);
      expect(passed).toContain('Test results: 2 files, 3 results, tied to a test 3, tied to none 0');
      expect(passed).not.toContain('✗');

      output.length = 0;
      write('build/vitest.json', vitest('test/add.test.ts', [['store > puts', 'passed'], ['orders > last', 'failed']]));
      await checkCommand(undefined, {});
      expect(output.join('\n')).toContain('The test "suite" failed or was skipped: it verifies DS-1, DS-1-01, FR-001-01 (');
      expect(output.join('\n')).toContain('The test "orders" failed or was skipped: it verifies DS-1-1 (');
      expect(process.exitCode).toBe(1);
    });

    it.each([
      ['a string', "it('lists', () => {});", 'lists'],
      ['a string of .each', "it.each([1, 2])('lists %i', () => {});", 'lists 1'],
      ['a table of .each', 'it.each`\n  a\n  ${1}\n`(\'lists $a\', () => {});', 'lists 1'],
      ['a string of describe.each', "describe.each(['left'])('%s', () => {});", 'left > lists'],
    ])('does not take the result of a test without @verifies for a result of the call: its title is %s', async (_, test, result) => {
      // before the change, the results of .each tied to no test, and passed for the call that had none
      const text = await ran(shared(...ONE, '', test), [[result, 'passed']]);
      expect(text).toContain('The design item is not covered in ts: no passing test');
      expect(process.exitCode).toBe(1);
    });

    it('ties a result to the call by its outermost title: a test of the call with the title of another test of the file is of the call', async () => {
      // before the change, `store > orders` was tied to the outermost `orders`, and its failure was none of the call
      const text = await ran(shared(...ONE), [['store > puts', 'passed'], ['store > orders', 'failed'], ['orders', 'passed']]);
      expect(text).toContain('The test "suite" failed or was skipped: ');
      expect(text).not.toContain('The test "orders" failed');
      expect(text).toContain('Coverage of decisions: ts 1/1');
      expect(process.exitCode).toBe(1);
    });

    it('fails for a call in a file with a test whose title is no string: their results cannot be told apart', async () => {
      const calls = [...ONE, '', '// @verifies DS-1-1', 'it(title, () => {});', '', 'describe(`the ${name}`, () => {});'];
      const text = await ran(shared(...calls), [['orders', 'passed'], ['store > puts', 'passed']]);
      expect(text).toContain(
        'The results of the call "suite" cannot be told from those of other tests of the file whose titles are not known: title (line 11), `the ${name}` (line 13); ' +
          'write each test of the file at the outermost level with a string as its title, or put the call in another file (test/add.test.ts:5)',
      );
      expect(text).toContain('The design item is not covered in ts: no passing test');
      // the test of a title of its own keeps its result
      expect(text).toContain('Coverage of decisions: ts 1/1');
      expect(process.exitCode).toBe(1);
    });

    it.each([
      ['a loop', 'for (const n of [1]) {\n  it(`case ${n}`, () => {});\n}', 'for (const n of [1]) {'],
      ['a condition', "if (process.env.CI) it.skip('case 1', () => {});", "if (process.env.CI) it.skip('case 1', () => {});"],
      ['a block', "{\n  describe.each([1])('case %i', () => {});\n}", '{'],
      ['a callback', '[1].forEach((n) => test(`case ${n}`, () => {}));', '[1].forEach((n) => test(`case ${n}`, () => {}));'],
      ['a call of tests without @verifies', 'suite(other);', 'suite(other);'],
      ['a call after a hook on the line before', 'beforeEach(() => {});\nsuites.shared(other);', 'suites.shared(other);'],
    ])('fails for a call in a file with tests that are not told at the outermost level: %s', async (_, statement, name) => {
      const sources = shared(...ONE, '', statement);
      const line = sources['test/add.test.ts'].split('\n').indexOf(name) + 1;
      // the call ran no test: before the change, it passed by the result of the other tests
      const text = await ran(sources, [['orders', 'passed'], ['case 1', 'passed']]);
      expect(text).toContain(`The results of the call "suite" cannot be told from those of other tests of the file whose titles are not known: ${name} (line ${line}); `);
      expect(text).toContain('The design item is not covered in ts: no passing test');
      expect(process.exitCode).toBe(1);
    });

    it('negative control: does not fail for the hooks, the calls of vi and jest, and what holds no call of a test', async () => {
      const others = [
        'beforeAll(() => {});',
        'afterAll(() => {});',
        'beforeEach(() => {});',
        'afterEach(() => {});',
        "vi.mock('./add.js');",
        'vi.mocked(add).mockReturnValue(1);',
        "jest.mock('./add.js');",
        'for (const n of [1]) cases.push(n);',
        "cases[0] = 'it';",
        "function unused() { describe('case 1', () => {}); }",
        "const later = () => it('case 1', () => {});",
      ];
      const text = await ran(shared(...ONE, '', ...others), [['store > puts', 'passed'], ['orders', 'passed']]);
      expect(text).toContain('Test results: 2 files, 3 results, tied to a test 3, tied to none 0');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it('negative control: does not fail for the same statements in a file without a call with @verifies', async () => {
      const loop = 'for (const n of [1]) it(`case ${n}`, () => {});\nsuite(other);\n';
      project({ ssot: results(), sources: { ...SOURCES, 'test/add.test.ts': `${SOURCES['test/add.test.ts']}\n${loop}` } });
      write('build/vitest.json', vitest('test/add.test.ts', [['add > sums', 'passed'], ['orders', 'passed'], ['case 1', 'skipped']]));
      write('build/go.json', goEvents('example.com/m/go', [['TestAdd', 'pass']]));
      const text = await check();
      expect(text).toContain('Test results: 2 files, 4 results, tied to a test 3, tied to none 1');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it('negative control: does not fail for it in the mode markers, or for a title that is no string in a file without a call', async () => {
      expect(await ran(shared(...ONE, '', '// @verifies DS-1-1', 'it(title, () => {});'), [], markers)).not.toContain('✗');
      output.length = 0;
      project({ ssot: results(), sources: { ...SOURCES, 'test/more.test.ts': "import { it } from 'vitest';\n\n// @verifies DS-1-1\nit(title, () => {});\n" } });
      passingResults();
      expect(await check()).not.toContain('cannot be told');
    });
  });

  describe('11. the results of a test of .each', () => {
    const each = (...tests: string[]) => ({
      ...SOURCES,
      'test/add.test.ts': ["import { describe, it } from 'vitest';", '', '// @verifies DS-1, DS-1-01, FR-001-01', tests[0]!, '', '// @verifies DS-1-1', tests[1] ?? "it('orders', () => {});", ''].join('\n'),
    });
    const ran = async (sources: Record<string, string>, cases: [string, Status][]) => {
      project({ ssot: results(), sources });
      write('build/vitest.json', vitest('test/add.test.ts', cases));
      write('build/go.json', goEvents('example.com/m/go', [['TestAdd', 'pass']]));
      return check();
    };
    const PASSED: [string, Status] = ['orders', 'passed'];

    it.each([
      ["it.each([1, 2])('adds %i + %s', () => {});", ['adds 1 + one', 'adds 2 + two (and more)']],
      ["describe.each(cases)('add $a.b', () => {});", ['add 1 > sums', 'add {"c":2} > nested > sums']],
      ['it.each`\n  a | b\n  ${1} | ${2}\n`(\'adds $a.\', () => {});', ['adds 1.']],
      ["describe.each(cases)('%s', () => {});", ['left > sums', 'right > orders']],
      ["test.for([1])('adds (%i)', () => {});", ['adds (1)']],
    ])('ties them by the texts around the values: %s (before the change, the test had no result)', async (test, titles) => {
      const text = await ran(each(test), [...titles.map((title): [string, Status] => [title, 'passed']), PASSED]);
      expect(text).toContain(`Test results: 2 files, ${titles.length + 2} results, tied to a test ${titles.length + 2}, tied to none 0`);
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();

      output.length = 0;
      write('build/vitest.json', vitest('test/add.test.ts', [...titles.map((title, i): [string, Status] => [title, i === 0 ? 'failed' : 'passed']), PASSED]));
      await checkCommand(undefined, {});
      expect(output.join('\n')).toContain('failed or was skipped: it verifies DS-1, DS-1-01, FR-001-01 (test/add.test.ts:4)');
      expect(output.join('\n')).toContain('Coverage of design items: ts 0/1 (unmet: DS-1)');
      expect(process.exitCode).toBe(1);
    });

    it('does not tie a result that lacks a text of the title, and reads the text as it is', async () => {
      const text = await ran(each("it.each([1])('adds (%i) or .', () => {});"), [['adds 1 or .', 'passed'], ['adds (1) or x', 'passed'], ['it adds (1) or .', 'passed'], PASSED]);
      expect(text).toContain('Test results: 2 files, 5 results, tied to a test 2, tied to none 3');
      expect(text).toContain('The design item is not covered in ts: no passing test');
    });

    it('ties a result to the test whose title it is, and else to the .each with the most text, before a .each that fits any title', async () => {
      // '%s' fits every title: the results of the other tests are not its, and it has none here
      const string = await ran(each("describe.each(cases)('%s', () => {});"), [PASSED]);
      expect(string).toContain('The design item is not covered in ts: no passing test');
      expect(string).toContain('Coverage of decisions: ts 1/1');
      output.length = 0;
      const more = await ran(each("describe.each(cases)('%s', () => {});", "describe.each(cases)('orders (%s)', () => {});"), [['orders (left) > first', 'passed']]);
      expect(more).toContain('The design item is not covered in ts: no passing test');
      expect(more).toContain('Coverage of decisions: ts 1/1');
      output.length = 0;
      const longer = await ran(each("it.each([1])('orders %i', () => {});"), [['orders 1', 'passed'], PASSED]);
      expect(longer).toContain('Test results: 2 files, 3 results, tied to a test 3, tied to none 0');
      expect(longer).not.toContain('✗');
    });

    it('fails for a title that fits two .each of the same text', async () => {
      const text = await ran(each("describe.each(cases)('%s', () => {});", "describe.each(others)('%s', () => {});"), [['left > sums', 'passed']]);
      expect(text).toContain('The test result "left sums" (build/vitest.json) ties to 2 tests: test/add.test.ts:4 %s; test/add.test.ts:7 %s');
      expect(process.exitCode).toBe(1);
    });

    it('ties the results of JUnit, whose suite is the test file and whose names hold the titles joined by >', async () => {
      project({ ssot: results([{ file: 'build/ts.xml', tests: ['test/**'] }, 'build/go.json']), sources: each("describe.each(cases)('%s', () => {});") });
      write('build/go.json', goEvents('example.com/m/go', [['TestAdd', 'pass']]));
      write(
        'build/ts.xml',
        '<?xml version="1.0"?>\n<testsuites><testsuite name="test/add.test.ts"><testcase name="left &gt; sums"/><testcase name="orders"/></testsuite></testsuites>',
      );
      const text = await check();
      expect(text).toContain('Test results: 2 files, 3 results, tied to a test 3, tied to none 0');
      expect(text).not.toContain('✗');

      // negative control: the name of the suite is no result of '%s'
      output.length = 0;
      write('build/ts.xml', '<?xml version="1.0"?>\n<testsuites><testsuite name="test/add.test.ts"><testcase name="orders"/></testsuite></testsuites>');
      await checkCommand(undefined, {});
      expect(output.join('\n')).toContain('The design item is not covered in ts: no passing test');
      expect(output.join('\n')).toContain('Coverage of decisions: ts 1/1');
    });

    it('counts the languages that the values of the title name, and not those of its text', async () => {
      const sources = { ...each("it.each(LANGUAGES)('the ts emitter writes %s', () => {});"), 'src/add.ts': SOURCES['src/add.ts']! };
      project({
        ssot: {
          ...results(RESULTS, { languageNames: { ts: 'ts', go: 'go' } }),
          fragments: [{ sources: ['src/**/*.ts', 'go/add.go'], tests: ['go/*_test.go'] }, { tests: ['test/**/*.test.ts'], targets: ['ts', 'go'] }],
        },
        sources,
      });
      write('build/vitest.json', vitest('test/add.test.ts', [['the ts emitter writes go', 'passed'], PASSED]));
      write('build/go.json', goEvents('example.com/m/go', [['TestAdd', 'pass']]));
      const text = await check();
      expect(text).toContain('The design item is not covered in ts: no passing test');
      expect(text).toContain('Coverage of design items: ts 0/1 (unmet: DS-1), go 1/1');
    });
  });

  describe('12. a test file without a test unit, one test by the annotation at its head', () => {
    const SCRIPT = "// @verifies(ts) DS-1, DS-1-01, FR-001-01\n// @verifies(go) DS-1, DS-1-01, FR-001-01\nimport { execFileSync } from 'node:child_process';\n\nexecFileSync('./add');\n";
    /** The only test of DS-1 is the script; the results are the ones of JUnit with the file of each test */
    const ran = async (cases: { name: string; file?: string; status?: 'failure' | 'skipped' }[], ssot: Record<string, unknown> = results(['build/script.xml', 'build/vitest.json'])) => {
      project({
        ssot: { ...ssot, fragments: [{ sources: ['src/**/*.ts', 'go/add.go'], tests: ['test/**/*.test.ts', 'scripts/check.ts'] }] },
        sources: { ...SOURCES, 'test/add.test.ts': SOURCES['test/add.test.ts']!.replace('// @verifies DS-1, FR-001-01', '// @verifies DS-1-1').replace(', DS-1-01', ''), 'scripts/check.ts': SCRIPT, 'go/add_test.go': '' },
      });
      write('.gitignore', 'go/add_test.go\nnode_modules\n');
      write('build/vitest.json', vitest('test/add.test.ts', [['add > sums', 'passed'], ['orders', 'passed']]));
      write('build/script.xml', junit(cases));
      return check();
    };

    it('counts the file in the mode markers by its annotation, in the languages that it names', async () => {
      const text = await ran([], markers);
      expect(text).toContain('Coverage of design items: ts 1/1, go 1/1');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it('ties all the results of the file to it in the mode results', async () => {
      const text = await ran([{ name: 'go', file: 'scripts/check.ts' }, { name: 'php > adds', file: 'scripts/check.ts' }]);
      expect(text).toContain('Test results: 2 files, 4 results, tied to a test 4, tied to none 0');
      expect(text).toContain('Verification of design items: by a test with a passed result 1 (DS-1), otherwise with a record 0; ');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it.each([
      ['there is none', [], 'with a failed or skipped result 0, with a test and no result 1 (DS-1)'],
      ['there is only one of another file, and one without a file', [{ name: 'go', file: 'scripts/other.ts' }, { name: 'scripts/check.ts' }], 'with a failed or skipped result 0, with a test and no result 1 (DS-1)'],
      ['one of them failed', [{ name: 'go', file: 'scripts/check.ts' }, { name: 'php', file: 'scripts/check.ts', status: 'failure' as const }], 'with a failed or skipped result 1 (DS-1), with a test and no result 0'],
      ['one of them was skipped', [{ name: 'go', file: 'scripts/check.ts' }, { name: 'php', file: 'scripts/check.ts', status: 'skipped' as const }], 'with a failed or skipped result 1 (DS-1), with a test and no result 0'],
    ])('does not pass in the mode results, in any of its languages, when %s', async (_, cases, counted) => {
      const text = await ran(cases);
      expect(text).toContain(`Verification of design items: by a test with a passed result 0, otherwise with a record 0; not yet: ${counted}, without a test 0, without a record 0`);
      expect(text).toContain('Coverage of design items: ts 0/1 (unmet: DS-1), go 0/1 (unmet: DS-1)');
      const failures = text.split('\n').filter((line) => line.includes('[DS-1] COVERAGE-007 The design item') || line.includes('The test ')).map((line) => line.trim());
      expect(failures).toEqual(
        counted.startsWith('with a failed or skipped result 1')
          ? ['✗ RESULT-003 The test "scripts/check.ts" failed or was skipped: it verifies DS-1, DS-1-01, FR-001-01 (scripts/check.ts:1)']
          : ['✗ [DS-1] COVERAGE-007 The design item is not covered in ts: no passing test', '✗ [DS-1] COVERAGE-007 The design item is not covered in go: no passing test'],
      );
      expect(process.exitCode).toBe(1);
    });

    it('counts the results of the file by the languages that they name, with targets and languageNames: a failure in rust is none in go', async () => {
      const HEAD = '// @verifies(go) DS-G\n// @verifies(rust) DS-R\nimport { execFileSync } from \'node:child_process\';\n\nexecFileSync(\'./livedb\');\n';
      const byLanguage = async (glob: Record<string, unknown>, coverage: Record<string, unknown>, status?: 'failure') => {
        output.length = 0;
        project({
          ssot: {
            ...results(['build/script.xml', ...RESULTS], coverage),
            fragments: [...FRAGMENTS, { sources: ['rust/src/lib.rs'] }, { tests: ['scripts/livedb.ts'], ...glob }],
          },
          instances: { ...INSTANCES, 'design.yaml': [...INSTANCES['design.yaml']!, ...[['DS-G', 'go'], ['DS-R', 'rust']].map(([id, language]) => ({ ...design(id!, [language!], ['FR-001'], 'record'), acceptanceCriteria: [] }))] },
          sources: {
            ...SOURCES,
            'go/add.go': `${SOURCES['go/add.go']}\n// @implements DS-G\nfunc Get() {}\n`,
            'rust/src/lib.rs': '// @implements DS-R\npub fn get() {}\n',
            'scripts/livedb.ts': HEAD,
          },
        });
        passingResults();
        write('build/script.xml', junit([{ name: 'go livedb', file: 'scripts/livedb.ts' }, { name: 'rust livedb', file: 'scripts/livedb.ts', ...(status === undefined ? {} : { status }) }]));
        return check();
      };
      const targets = { targets: ['go', 'rust'] };
      const names = { languageNames: { go: 'go', rust: 'rust' } };
      const passed = await byLanguage(targets, names);
      expect(passed).not.toContain('[DS-G]');
      expect(passed).not.toContain('[DS-R]');

      const failed = await byLanguage(targets, names, 'failure');
      expect(failed).not.toContain('[DS-G]');
      expect(failed).toContain('✗ RESULT-003 The test "scripts/livedb.ts" failed or was skipped in rust: it verifies DS-R (scripts/livedb.ts:1)');
      expect(failed).toContain('with a passed result 2 (DS-1, DS-G), otherwise with a record 0; not yet: with a failed or skipped result 1 (DS-R), with a test and no result 0');

      // without the names of the languages, or without the languages of the glob, a failure is one in each language
      for (const [glob, coverage] of [[targets, {}], [{}, names], [{}, {}]] as const) {
        const together = await byLanguage(glob, coverage, 'failure');
        expect(together).toContain('✗ RESULT-003 The test "scripts/livedb.ts" failed or was skipped: it verifies DS-G, DS-R (scripts/livedb.ts:1)');
      }
    });
  });

  describe('13. the items verified otherwise than by a test, and the records of their verification', () => {
    type Criterion = { verificationMethod?: string; evidence?: string[] };
    const criteriaOf = (id: string, list: Criterion[]) => list.map((criterion, i) => ({ id: `${id}-0${i + 1}`, description: 'd', ...criterion }));
    /** The well-formed project with DS-2, a design item of ts with these acceptance criteria, implemented and named by no test */
    const withDesign = (list: Criterion[], options: { ssot?: Record<string, unknown>; implemented?: boolean; instances?: Record<string, object[]> } = {}) => {
      project({
        ssot: options.ssot ?? markers,
        instances: { ...INSTANCES, 'design.yaml': [...INSTANCES['design.yaml']!, { ...design('DS-2', ['ts'], [], 'record'), acceptanceCriteria: criteriaOf('DS-2', list) }], ...options.instances },
        sources: {
          ...SOURCES,
          'src/add.ts': `${SOURCES['src/add.ts']}\n// @implements ${options.implemented === false ? 'DS-1' : 'DS-2'}\nexport const TWO = 2;\n`,
          'docs/review.md': '# The review\n',
          '.gitignore': 'node_modules\nlocal/\n',
          'local/review.md': '# Not tracked\n',
        },
      });
      passingResults();
    };
    const NO_TEST = 'The design item is not covered in ts: no test';

    it.each(['review', 'demo', 'inspection', 'analysis'])('does not ask for a test of a design item whose only acceptance criterion is verified by %s, in both modes (before the change, it failed)', async (method) => {
      for (const ssot of [markers, results()]) {
        output.length = 0;
        withDesign([{ verificationMethod: method }], { ssot });
        const text = await check();
        expect(text).not.toContain('✗');
        // it is no item verified by test: it is in the total of the ratio, and not in its numerator
        expect(text).toContain('Coverage of design items: ts 1/2 (verified without a test: DS-2), go 1/1');
        expect(process.exitCode).toBeUndefined();
      }
    });

    it('still asks for its implementation', async () => {
      withDesign([{ verificationMethod: 'inspection' }], { implemented: false });
      const text = await check();
      expect(text).toContain('The design item is not covered in ts: no implementation fragment');
      expect(text).not.toContain('no implementation fragment, no test');
      expect(text).toContain('Coverage of design items: ts 1/2 (unmet: DS-2), go 1/1');
      expect(process.exitCode).toBe(1);
    });

    it.each<[string, Criterion[]]>([
      ['has no acceptance criterion', []],
      ['has one verified by test among the others', [{ verificationMethod: 'inspection', evidence: ['docs/review.md'] }, { verificationMethod: 'test', evidence: ['docs/review.md'] }]],
      ['has one without a verificationMethod', [{ evidence: ['docs/review.md'] }]],
      ['has one without a verificationMethod among the others', [{ verificationMethod: 'review' }, {}]],
      ['has one with a verificationMethod that is not known', [{ verificationMethod: 'none' }]],
    ])('negative control: asks for a test, as before, of a design item that %s', async (_, list) => {
      withDesign(list, { ssot: { coverage: { mode: 'markers', criteria: 'count' } } });
      const text = await check();
      expect(text).toContain(NO_TEST);
      expect(text).toContain('Coverage of design items: ts 1/2 (unmet: DS-2), go 1/1');
      expect(text).toContain('Verification of design items: by a test 1, otherwise with a record 0; not yet: without a test 1 (DS-2), without a record 0');
      expect(process.exitCode).toBe(1);
    });

    it('takes a requirement and a decision the same way', async () => {
      withDesign([{ verificationMethod: 'review' }], {
        instances: {
          'fr.yaml': [requirement('FR-001'), { id: 'FR-002', acceptanceCriteria: criteriaOf('FR-002', [{ verificationMethod: 'demo' }]) }],
          'design.yaml': [...INSTANCES['design.yaml']!, { ...design('DS-2', ['ts'], ['FR-002']), acceptanceCriteria: criteriaOf('DS-2', [{ verificationMethod: 'review' }]) }],
          'decision.yaml': [decision('DS-1-1', 'DS-1', ['ts']), { ...decision('DS-2-1', 'DS-2', ['ts']), acceptanceCriteria: criteriaOf('DS-2-1', [{ verificationMethod: 'inspection' }]) }],
        },
      });
      write('src/two.ts', '// @implements DS-2-1\nexport const THREE = 3;\n');
      const text = await check();
      expect(text).not.toContain('✗');
      expect(text).toContain('Coverage of requirements: ts 1/2 (verified without a test: FR-002), go 1/1');
      expect(text).toContain('Coverage of decisions: ts 1/2 (verified without a test: DS-2-1)');
      expect(text).toContain('Verification of requirements: by a test 1, otherwise with a record 0; not yet: without a test 0, without a record 1 (FR-002)');
      expect(text).toContain('Verification of decisions: by a test 1, otherwise with a record 0; not yet: without a test 0, without a record 1 (DS-2-1)');
    });

    it('counts such an item as verified by a test when a test names it, and not by the tests of what satisfies it', async () => {
      withDesign([{ verificationMethod: 'inspection' }], {
        instances: { 'fr.yaml': [{ ...requirement('FR-001'), acceptanceCriteria: criteriaOf('FR-001', [{ verificationMethod: 'demo' }]) }] },
      });
      write('test/add.test.ts', `${SOURCES['test/add.test.ts']!.replace(', FR-001-01', '')}\n// @verifies DS-2\nit('two', () => {});\n`);
      write('go/add_test.go', SOURCES['go/add_test.go']!.replace(', FR-001-01', ''));
      const text = await check();
      expect(text).not.toContain('✗');
      expect(text).toContain('Coverage of design items: ts 2/2, go 1/1');
      expect(text).toContain('Verification of design items: by a test 2, otherwise with a record 0; not yet: without a test 0, without a record 0');
      // DS-1, which satisfies FR-001, has a test in ts and in go
      expect(text).toContain('Coverage of requirements: ts 0/1 (verified without a test: FR-001), go 0/1 (verified without a test: FR-001)');
      expect(text).toContain('Verification of requirements: by a test 0, otherwise with a record 0; not yet: without a test 0, without a record 1 (FR-001)');
    });

    it('counts apart the items verified by a test, otherwise with a record, and not yet, and the acceptance criteria the same way', async () => {
      withDesign([{ verificationMethod: 'inspection', evidence: ['docs/review.md'] }, { verificationMethod: 'analysis', evidence: ['FR-001', './docs/review.md'] }]);
      const recorded = await check();
      expect(recorded).not.toContain('✗');
      expect(recorded).toContain('Verification of design items: by a test 1, otherwise with a record 1 (DS-2); not yet: without a test 0, without a record 0');
      expect(recorded).toContain(
        // FR-001-02 is verified by review and has no record
        'Verification of acceptance criteria: by a test 2, otherwise with a record 2 (DS-2-01, DS-2-02); not yet: without a test 0, without a record 1 (FR-001-02)',
      );

      // a record of one of two criteria is no record of the item; the lack of a record is counted and not failed
      output.length = 0;
      withDesign([{ verificationMethod: 'inspection', evidence: ['docs/review.md'] }, { verificationMethod: 'analysis' }]);
      const partly = await check();
      expect(partly).not.toContain('✗');
      expect(partly).toContain('Verification of design items: by a test 1, otherwise with a record 0; not yet: without a test 0, without a record 1 (DS-2)');
      expect(partly).toContain('otherwise with a record 1 (DS-2-01); not yet: without a test 0, without a record 2 (FR-001-02, DS-2-02)');
      expect(process.exitCode).toBeUndefined();
    });

    it('counts an item with a failed test as not yet verified, and a criterion without a verificationMethod apart', async () => {
      withDesign([{ verificationMethod: 'inspection' }, {}], { ssot: results() });
      write('build/go.json', goEvents('example.com/m/go', [['TestAdd', 'fail']]));
      const text = await check();
      expect(text).toContain(
        'Verification of design items: by a test with a passed result 0, otherwise with a record 0; ' +
          'not yet: with a failed or skipped result 1 (DS-1), with a test and no result 0, without a test 1 (DS-2), without a record 0',
      );
      expect(text).toContain('without a verificationMethod 1 (DS-2-02)');
    });

    it('in the mode results, counts apart the items with a passed result, a failed or skipped one, a test and no result, and no test (before the change, the last three were one)', async () => {
      const tests = ['DS-P', 'DS-F', 'DS-S', 'DS-M', 'DS-G', 'DS-X'].map((id) => `// @verifies ${id}\nit('${id}', () => {});\n`).join('\n');
      const languages: Record<string, string[]> = { 'DS-G': ['ts', 'go'], 'DS-X': ['ts', 'go'] };
      const items = ['DS-P', 'DS-F', 'DS-S', 'DS-M', 'DS-N', 'DS-G', 'DS-X'].map((id) => ({ ...design(id, languages[id] ?? ['ts'], ['FR-001'], 'record'), acceptanceCriteria: [] }));
      const cases: [string, Status][] = [['add > sums', 'passed'], ['orders', 'passed'], ['DS-P', 'passed'], ['DS-F', 'failed'], ['DS-S', 'skipped'], ['DS-G', 'passed'], ['DS-X', 'failed']];
      const counted = async (ssot: Record<string, unknown>) => {
        output.length = 0;
        project({ ssot, instances: { ...INSTANCES, 'design.yaml': [...INSTANCES['design.yaml']!, ...items] }, sources: { ...SOURCES, 'test/more.test.ts': `import { it } from 'vitest';\n\n${tests}` } });
        write('build/vitest.json', vitestFiles([['test/add.test.ts', cases.slice(0, 2)], ['test/more.test.ts', cases.slice(2)]]));
        write('build/go.json', goEvents('example.com/m/go', [['TestAdd', 'pass']]));
        return check();
      };
      const text = await counted(results());
      // DS-G passes in ts and has no test in go; DS-X failed in ts and has no test in go: an item is counted once, by its failed result first
      expect(text).toContain(
        'Verification of design items: by a test with a passed result 2 (DS-1, DS-P), otherwise with a record 0; ' +
          'not yet: with a failed or skipped result 3 (DS-F, DS-S, DS-X), with a test and no result 1 (DS-M), without a test 2 (DS-N, DS-G), without a record 0',
      );
      // the failures are as before: a test without a result does not pass
      expect(text).toContain('[DS-M] COVERAGE-007 The design item is not covered in ts: no implementation fragment, no passing test');
      expect(text).toContain('[DS-N] COVERAGE-007 The design item is not covered in ts: no implementation fragment, no test');
      // in the mode markers the results are not read
      expect(await counted(markers)).toContain('Verification of design items: by a test 5, otherwise with a record 0; not yet: without a test 3 (DS-N, DS-G, DS-X), without a record 0');
    });

    it('asks a project whose design items are all of documents for no test fragment', async () => {
      const documents = async (languages: string[], markdown: string) => {
        output.length = 0;
        process.exitCode = undefined;
        project({
          ssot: { fragments: undefined, vendored: undefined, docs: ['docs/**'], coverage: { mode: 'markers', criteria: 'count' } },
          instances: { 'fr.yaml': [{ id: 'FR-001' }], 'design.yaml': [{ ...design('DS-1', languages, ['FR-001']), acceptanceCriteria: [] }] },
          sources: { '.gitignore': 'node_modules\n', 'docs/a.md': markdown },
        });
        return (await check()).split('\n').filter((line) => line.includes('✗')).map((line) => line.trim());
      };
      // before the change, 'No test fragment was seen for the coverage' failed it
      expect(await documents(['doc'], '<!-- @implements DS-1 -->\n')).toEqual([]);
      expect(process.exitCode).toBeUndefined();
      // negative control: a language of fragments asks for one
      expect(await documents(['doc', 'ts'], '<!-- @implements DS-1 -->\n')).toContain('✗ COVERAGE-003 No test fragment was seen for the coverage');
    });

    it('asks a project whose items ask for no test for no acceptance criterion verified by test, in the default setting of criteria', async () => {
      const NONE = '✗ COVERAGE-004 No acceptance criterion verified by test was seen for the coverage';
      const failures = async (...designs: [languages: string[], acceptanceCriteria: object[]][]) => {
        output.length = 0;
        process.exitCode = undefined;
        const ids = designs.map((_, i) => `DS-${i + 1}`);
        project({
          ssot: { fragments: undefined, vendored: undefined, docs: ['docs/**'], coverage: { mode: 'markers' } },
          instances: { 'fr.yaml': [{ id: 'FR-001' }], 'design.yaml': designs.map(([languages, acceptanceCriteria], i) => ({ ...design(ids[i]!, languages, ['FR-001']), acceptanceCriteria })) },
          sources: { '.gitignore': 'node_modules\n', 'docs/a.md': `<!-- @implements ${ids.join(', ')} -->\n` },
        });
        return (await check()).split('\n').filter((line) => line.includes('✗')).map((line) => line.trim());
      };
      const reviewed = (id: string) => [{ id: `${id}-01`, description: 'd', verificationMethod: 'review' }];
      // before the change, NONE failed a project of documents without a criterion
      expect(await failures([['doc'], []])).toEqual([]);
      expect(process.exitCode).toBeUndefined();
      expect(await failures([['doc'], []], [['doc'], reviewed('DS-2')])).toEqual([]);
      // it still fails when an item asks for a test and none has such a criterion
      expect(await failures([['doc'], []], [['doc', 'ts'], []])).toContain(NONE);
      expect(process.exitCode).toBe(1);
    });

    it('counts a design item of a document, of which no test is asked, apart', async () => {
      project({
        ssot: { ...markers, docs: ['docs/**'] },
        instances: { ...INSTANCES, 'design.yaml': [...INSTANCES['design.yaml']!, { ...design('DS-2', ['doc'], [], 'record'), acceptanceCriteria: [] }] },
        sources: { ...SOURCES, 'docs/two.md': '<!-- @implements DS-2 -->\n' },
      });
      const text = await check();
      expect(text).toContain('Verification of design items: by a test 1, otherwise with a record 0; not yet: without a test 0, without a record 0; no test asked for (files and documents) 1 (DS-2)');
    });

    it.each([
      ['a path of no file', 'docs/none.md'],
      ['a file that git does not track', 'local/review.md'],
      ['a folder', 'docs'],
      ['an ID that no item has', 'DS-404'],
    ])('fails for %s in evidence, which is no record, whatever the method', async (_, evidence) => {
      withDesign([{ verificationMethod: 'inspection', evidence: ['docs/review.md', evidence] }]);
      const text = await check();
      const message = `The evidence "${evidence}" is neither a file that git tracks nor the ID of an item of the SSOT (design.yaml)`;
      expect(text).toContain(message);
      expect(text).toContain('without a record 1 (DS-2)');
      expect(process.exitCode).toBe(1);

      output.length = 0;
      withDesign([{ verificationMethod: 'test', evidence: [evidence] }]);
      expect(await check()).toContain(message);
    });

    it.each([
      ['the ID of its item', 'DS-2'],
      ['its own ID', 'DS-2-01'],
      ['the ID of another acceptance criterion of its item', 'DS-2-02'],
    ])('fails for %s in the evidence of a criterion, which is no record of it (before the change, the ID of the item was one)', async (_, evidence) => {
      withDesign([{ verificationMethod: 'inspection', evidence: [evidence] }, { verificationMethod: 'review', evidence: ['docs/review.md'] }]);
      const text = await check();
      expect(text).toContain(`The evidence "${evidence}" is the item of the acceptance criterion itself, or one of its acceptance criteria: name the record of its verification (design.yaml)`);
      expect(text).not.toContain(`The evidence "${evidence}" is neither`);
      expect(text).toContain('Verification of design items: by a test 1, otherwise with a record 0; not yet: without a test 0, without a record 1 (DS-2)');
      expect(process.exitCode).toBe(1);
    });

    it('passes a project whose items are all verified otherwise, without a test, and negative control: fails it when one asks for a test', async () => {
      const only = (method: string) =>
        project({
          ssot: { ...markers, fragments: [{ sources: ['src/**/*.ts'] }], vendored: undefined },
          instances: { 'design.yaml': [{ ...design('DS-1', ['ts'], [], 'record'), acceptanceCriteria: criteriaOf('DS-1', [{ verificationMethod: method }]) }] },
          sources: { '.gitignore': 'node_modules\n', 'src/add.ts': '// @implements DS-1\nexport const ONE = 1;\n' },
        });
      only('review');
      const text = await check();
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
      output.length = 0;
      only('test');
      const asked = await check();
      expect(asked).toContain('No test fragment was seen for the coverage');
      expect(process.exitCode).toBe(1);
    });
  });

  describe('14. the results of each requirement, by the tests that they tie to', () => {
    const NO_RESULT = 'No test result names the requirement';
    const FAILED = '✗ RESULT-003 The test "add" failed or was skipped: it verifies DS-1, FR-001-01 (test/add.test.ts:4)';
    const warnings = (text: string) => text.split('\n').filter((line) => /[⚠✗]/.test(line)).map((line) => line.trim());
    /** `check --strict` of the project: FR-001 is reached by DS-1 (and by its criterion FR-001-01), and no title holds an ID */
    const strict = async (cases: [string, Status][], options: { ssot?: Record<string, unknown>; instances?: Record<string, object[]>; sources?: Record<string, string> } = {}) => {
      output.length = 0;
      process.exitCode = undefined;
      project({ ssot: options.ssot ?? results(), instances: options.instances ?? INSTANCES, sources: options.sources ?? SOURCES });
      write('build/vitest.json', vitest('test/add.test.ts', cases));
      write('build/go.json', goEvents('example.com/m/go', [['TestAdd', 'pass']]));
      git('init', '-q');
      git('add', '-A');
      await checkCommand(undefined, { strict: true });
      return output.join('\n');
    };
    const PASSED: [string, Status][] = [['add > sums', 'passed'], ['orders', 'passed']];

    it('takes the results tied to its tests, with no ID in their titles: no warning, also with --strict (before the change, it had none)', async () => {
      expect(warnings(await strict(PASSED))).toEqual([]);
      expect(process.exitCode).toBeUndefined();

      // by the tests of the design item and the decision only, which name neither the requirement nor its criterion
      const sources = Object.fromEntries(Object.entries(SOURCES).map(([path, content]) => [path, content.replace(', FR-001-01', '')]));
      const count = { ssot: results(RESULTS, { criteria: 'count' }), sources };
      expect(warnings(await strict(PASSED, count))).toEqual([]);
    });

    it.each(['failed', 'skipped'] as const)('still fails it when a result of one of its tests is %s, though the title names no ID', async (status) => {
      const text = await strict([['add > sums', status], ['orders', 'passed']]);
      expect(warnings(text)).toEqual([FAILED]);
      expect(process.exitCode).toBe(1);
    });

    it('still warns when no result ties to its tests, though a title names it', async () => {
      const instances = { ...INSTANCES, 'fr.yaml': [requirement('FR-001'), requirement('FR-002')], 'design.yaml': [...INSTANCES['design.yaml']!, design('DS-2', ['ts'], ['FR-002'])] };
      const sources = {
        ...SOURCES,
        'src/two.ts': '// @implements DS-2\nexport const TWO = 2;\n',
        'test/two.test.ts': "import { it } from 'vitest';\n\n// @verifies DS-2, DS-2-01, FR-002-01\nit('two', () => {});\n",
        // a test of DS-1-1 whose title names FR-002
        'test/add.test.ts': SOURCES['test/add.test.ts']!.replace("it('orders'", "it('FR-002 orders'"),
      };
      const text = await strict([['add > sums', 'passed'], ['FR-002 orders', 'passed']], { instances, sources });
      // the coverage says it, once
      expect(warnings(text).filter((line) => line.includes('[FR-002]'))).toEqual(['✗ [FR-002] COVERAGE-007 The requirement is not covered in ts: no passing test']);
      expect(text).not.toContain(NO_RESULT);
      expect(text).toContain('with a test and no result 1 (FR-002)');
      // and its failure is none of FR-002
      const failing = warnings(await strict([['add > sums', 'passed'], ['FR-002 orders', 'failed']], { instances, sources }));
      expect(failing).toContain('✗ RESULT-003 The test "FR-002 orders" failed or was skipped: it verifies DS-1-1, DS-1-01 (test/add.test.ts:9)');
      expect(failing.filter((line) => line.includes('[FR-002]'))).toEqual(['✗ [FR-002] COVERAGE-007 The requirement is not covered in ts: no passing test']);
    });

    it.each<[string, Record<string, unknown>]>([
      ['in the mode markers', { results: RESULTS, ...markers }],
      ['without coverage', { results: RESULTS }],
    ])('judges them the same way %s (before the change, by the IDs in the titles)', async (_, ssot) => {
      expect(warnings(await strict(PASSED, { ssot }))).toEqual([]);
      expect(process.exitCode).toBeUndefined();
      expect(warnings(await strict([['add > sums', 'skipped'], ['orders', 'passed']], { ssot }))).toEqual([FAILED]);
      // no result ties to a test of FR-001: the one of go is of another package, and a title that names it is of no test
      const sources = { ...SOURCES, 'go.mod': 'module example.com/other\n\ngo 1.22\n' };
      expect(warnings(await strict([['FR-001 sums', 'passed']], { ssot, sources }))).toEqual([`✗ [FR-001] REQUIREMENT-004 ${NO_RESULT}`]);
      // a title of two tests is of neither: the result is said to be undecided
      const twice = { ...SOURCES, 'test/add.test.ts': `${SOURCES['test/add.test.ts']}\n// @verifies DS-1-1\nit('orders', () => {});\n` };
      expect(warnings(await strict(PASSED, { ssot, sources: twice }))).toEqual([
        '✗ RESULT-004 The test result "orders" (build/vitest.json) ties to 2 tests: test/add.test.ts:9 orders; test/add.test.ts:12 orders',
      ]);
    });

    it('in the mode markers, counts the coverage by the annotations as before, whatever the results are', async () => {
      const text = await strict([['add > sums', 'failed'], ['orders', 'failed']], { ssot: { results: RESULTS, ...markers } });
      expect(text).toContain('Coverage of design items: ts 1/1, go 1/1');
      expect(text).toContain('Verification of design items: by a test 1, otherwise with a record 0; not yet: without a test 0, without a record 0');
      expect(warnings(text)).toEqual([FAILED, '✗ RESULT-003 The test "orders" failed or was skipped: it verifies DS-1-1, DS-1-01 (test/add.test.ts:9)']);
    });

    it('asks a requirement verified otherwise than by a test for no test and no result, and still fails one without a criterion, once', async () => {
      const inspected = (acceptanceCriteria: object[]) => ({
        instances: { ...INSTANCES, 'fr.yaml': [requirement('FR-001'), { id: 'FR-002', acceptanceCriteria }] },
        sources: { ...SOURCES, 'src/two.ts': '// @implements FR-002\nexport const TWO = 2;\n' },
      });
      expect(warnings(await strict(PASSED, inspected([{ id: 'FR-002-01', description: 'd', verificationMethod: 'inspection' }])))).toEqual([]);
      const text = await strict(PASSED, inspected([]));
      expect(warnings(text)).toEqual(['✗ [FR-002] COVERAGE-007 The requirement is not covered in ts: no test']);
      const uncovered = await strict(PASSED, { ...inspected([]), ssot: { results: RESULTS } });
      expect(warnings(uncovered)).toEqual(['✗ [FR-002] REQUIREMENT-002 No test names the requirement']);
    });

    it('counts what the coverage counts as an implementation, and asks for no test of a requirement of files and documents only, without coverage too', async () => {
      const whole = {
        instances: { ...INSTANCES, 'fr.yaml': [requirement('FR-001'), { id: 'FR-002' }, { id: 'FR-003' }, { id: 'FR-004' }], 'design.yaml': [...INSTANCES['design.yaml']!, ...[['DS-W', 'file', 'FR-002'], ['DS-D', 'doc', 'FR-003'], ['DS-G', 'ts', 'FR-004']].map(([id, language, satisfies]) => ({ ...design(id!, [language!], [satisfies!]), acceptanceCriteria: [] }))] },
        sources: {
          ...SOURCES,
          'ci/build.yml': 'name: ci\n',
          'docs/guide.md': '<!-- @implements DS-D -->\n',
          'gen/out.ts': '// generated: do not edit\nexport const x = 1;\n',
          'test/gen.test.ts': "import { it } from 'vitest';\n\n// @verifies DS-G\nit('gen', () => {});\n",
        },
      };
      const ssot = { files: [{ files: ['ci/**'], items: ['DS-W'] }], docs: ['docs/**'], generated: [{ files: ['gen/**'], items: ['DS-G'] }] };
      const failures = (text: string) => warnings(text).filter((line) => /\[FR-00[234]\]/.test(line));
      expect(failures(await strict(PASSED, { ...whole, ssot }))).toEqual([]);
      expect(failures(await strict(PASSED, { ...whole, ssot: { ...ssot, ...markers } }))).toEqual([]);
      // negative control: without the files and the document
      expect(failures(await strict(PASSED, { ...whole, ssot: { generated: [{ files: ['gen/**'], items: ['DS-1'] }] } }))).toEqual([
        '✗ [FR-002] REQUIREMENT-001 No implementation names the requirement',
        '✗ [FR-003] REQUIREMENT-001 No implementation names the requirement',
        '✗ [FR-004] REQUIREMENT-001 No implementation names the requirement',
      ]);
    });

    it('negative control: without fragments, the titles name the requirements as before', async () => {
      const only = async (title: string, status: Status = 'passed') => {
        output.length = 0;
        project();
        write('speckeeper.config.yaml', stringify({ ssot: { root: '.', results: ['build/vitest.json'] }, ...ANNOTATIONS }));
        write('build/vitest.json', vitest('test/add.test.ts', [[title, status]]));
        return check();
      };
      expect(await only('add > sums')).toContain(`[FR-001] REQUIREMENT-004 ${NO_RESULT}`);
      expect(await only('FR-001 sums')).not.toContain(NO_RESULT);
      expect(await only('FR-001 sums', 'failed')).toContain('[FR-001] REQUIREMENT-003 A test of the requirement failed or was skipped');
    });
  });
  describe('15. results that would pass, or fail, a test that they are not of', () => {
    /** Design items of a language, each implemented, with the test files and the result files given; only the lines of the design items are looked at */
    const judged = async (items: [id: string, language: string, more?: object][], files: Record<string, string>, options: { coverage?: object; fragments?: object; results?: unknown[]; ssot?: object } = {}) => {
      output.length = 0;
      process.exitCode = undefined;
      const implementations: Record<string, [string, (id: string, i: number) => string]> = {
        ts: ['src/items.ts', (id, i) => `// @implements ${id}\nexport const item${i} = 1;\n`],
        go: ['lib/items.go', (id, i) => `// @implements ${id}\nfunc Item${i}() {}\n`],
        python: ['lib/items.py', (id, i) => `# @implements ${id}\nitem${i} = 1\n`],
        shell: ['lib/items.sh', (id, i) => `# @implements ${id}\nitem${i}() { :; }\n`],
      };
      const sources: Record<string, string> = { '.gitignore': 'node_modules\nbuild\n', 'go.mod': 'module example.com/m\n\ngo 1.22\n' };
      items.forEach(([id, language], i) => {
        const [path, of] = implementations[language]!;
        sources[path] = `${sources[path] ?? (language === 'go' ? 'package lib\n\n' : '')}${of(id, i)}\n`;
      });
      project({
        ssot: {
          fragments: [{ sources: ['src/**', 'lib/**'], tests: ['test/**'], ...options.fragments }],
          vendored: undefined,
          ...results(options.results ?? ['build/*'], { criteria: 'count', ...options.coverage }),
          ...options.ssot,
        },
        instances: { 'fr.yaml': [{ id: 'FR-001' }], 'design.yaml': items.map(([id, language, more]) => ({ ...design(id, [language], ['FR-001']), acceptanceCriteria: [], ...more })) },
        sources: { ...sources, ...Object.fromEntries(Object.entries(files).filter(([path]) => !path.startsWith('build/'))) },
      });
      for (const [path, content] of Object.entries(files)) if (path.startsWith('build/')) write(path, content);
      const text = await check();
      return { text, line: /Verification of design items: (.*)/.exec(text)?.[1] ?? '' };
    };
    const xml = (...suites: [name: string, cases: [name: string, status?: 'failure' | 'skipped'][], classname?: string, file?: string][]) =>
      `<?xml version="1.0"?>\n<testsuites>${suites
        .map(([name, cases, classname = name, file]) => `<testsuite name="${name}">${cases.map(([test, status]) => `<testcase classname="${classname}" name="${test.replaceAll('>', '&gt;')}"${file === undefined ? '' : ` file="${file}"`}>${status === undefined ? '' : `<${status}/>`}</testcase>`).join('')}</testsuite>`)
        .join('')}</testsuites>`;
    /** The JSON of Vitest with the status of each file */
    const vitestStatus = (status: string, file: string, cases: [string, Status][]) => vitest(file, cases).replace('"status":"passed"', `"status":"${status}"`);

    it('ties a result of Vitest and Jest by the whole title of its outermost suite: a longer title is of another test', async () => {
      const test = "import { suite } from './s.js';\n\n// @verifies DS-1\nsuite(1);\n\n// @verifies DS-2\ndescribe('store', () => {});\n";
      const file = 'test/a.test.ts';
      const { text, line } = await judged([['DS-1', 'ts'], ['DS-2', 'ts']], { [file]: test, 'build/v.json': vitest(file, [['store > x', 'passed'], ['shared ok', 'passed'], ['store rejects bad > z', 'failed']]) });
      // before the change, the failure in the suite was one of 'store', and the suite passed
      expect(line).toContain('by a test with a passed result 1 (DS-2)');
      expect(line).toContain('with a failed or skipped result 1 (DS-1)');
      expect(text).toContain('Test results: 1 file, 3 results, tied to a test 3, tied to none 0');
      // a report with the full names only names the outermost suite at the head of the name, as JUnit does
      const names = JSON.stringify({ testResults: [{ name: join(directory, file), status: 'passed', assertionResults: [{ fullName: 'store x', status: 'passed' }, { fullName: 'shared ok', status: 'passed' }] }] });
      expect((await judged([['DS-1', 'ts'], ['DS-2', 'ts']], { [file]: test, 'build/v.json': names })).line).toContain('by a test with a passed result 2 (DS-1, DS-2)');
    });

    it('ties the results of describe.each to it, by the titles of Vitest with values of any characters', async () => {
      const file = 'test/a.test.ts';
      const test = "// @verifies DS-1\ndescribe.each(['@boundTo', '@ownsMany'] as const)('a queue filled by %s', (how) => {\n  it('keeps every entry', () => {});\n});\n\n// @verifies DS-2\ndescribe('a queue', () => {});\n";
      const cases: [string, Status][] = [['a queue filled by @boundTo > keeps every entry', 'passed'], ['a queue filled by @ownsMany > keeps every entry', 'passed'], ['a queue > is empty', 'passed']];
      const { text, line } = await judged([['DS-1', 'ts'], ['DS-2', 'ts']], { [file]: test, 'build/v.json': vitest(file, cases) });
      expect(text).toContain('Test results: 1 file, 3 results, tied to a test 3, tied to none 0');
      expect(line).toContain('by a test with a passed result 2 (DS-1, DS-2)');
      const failed = await judged([['DS-1', 'ts'], ['DS-2', 'ts']], { [file]: test, 'build/v.json': vitest(file, [cases[0]!, [cases[1]![0], 'failed'], cases[2]!]) });
      expect(failed.line).toContain('by a test with a passed result 1 (DS-2)');
      expect(failed.line).toContain('with a failed or skipped result 1 (DS-1)');
    });

    it('takes the longest title for a name that begins with two (before the change, the check failed for a name of 2 tests)', async () => {
      const files = { 'test/a.test.ts': "// @verifies DS-1\ndescribe('store', () => {});\n\n// @verifies DS-2\ndescribe('store fails', () => {});\n" };
      const { text, line } = await judged([['DS-1', 'ts'], ['DS-2', 'ts']], { ...files, 'build/v.xml': xml(['test/a.test.ts', [['store > x'], ['store fails > y', 'failure']]]) });
      expect(text).not.toContain('ties to 2 tests');
      expect(line).toContain('by a test with a passed result 1 (DS-1)');
      expect(line).toContain('with a failed or skipped result 1 (DS-2)');
    });

    it.each([
      ['a file that is one test', "// @verifies DS-1\nimport { it, afterAll } from 'vitest';\n\nfor (const x of [1]) it(`t${x}`, () => {});\n", 't1'],
      ['a describe', "// @verifies DS-1\ndescribe('x', () => {});\n", 'x > t1'],
      ['a call of shared tests', "import { suite } from './s.js';\n\n// @verifies DS-1\nsuite(1);\n", 'shared'],
    ])('does not pass %s whose results passed in a file that failed outside its tests (afterAll)', async (_, test, title) => {
      const file = 'test/a.test.ts';
      const of = async (status: string, cases: [string, Status][]) => (await judged([['DS-1', 'ts']], { [file]: test, 'build/v.json': vitestStatus(status, file, cases) })).line;
      expect(await of('passed', [[title, 'passed']])).toContain('by a test with a passed result 1 (DS-1)');
      expect(await of('failed', [[title, 'passed']])).toContain('with a failed or skipped result 1 (DS-1)');
      // a file of which no test ran
      expect(await of('failed', [])).toContain('with a failed or skipped result 1 (DS-1)');
      // JUnit of Vitest writes such a failure as a testcase named by the file
      const junitOf = async (cases: [string, 'failure'?][]) => (await judged([['DS-1', 'ts']], { [file]: test, 'build/v.xml': xml([file, cases]) }, { results: ['build/v.xml'] })).line;
      expect(await junitOf([[title]])).toContain('by a test with a passed result 1 (DS-1)');
      expect(await junitOf([[title], [file, 'failure']])).toContain('with a failed or skipped result 1 (DS-1)');
    });

    it('takes the failure of a file for the one of the test that failed there, when one did, and not for a skipped one', async () => {
      const file = 'test/a.test.ts';
      const test = "// @verifies DS-1\ndescribe('a', () => {});\n\n// @verifies DS-2\ndescribe('b', () => {});\n\n// @verifies DS-3\ndescribe('c', () => {});\n";
      const of = async (cases: [string, Status][]) => (await judged([['DS-1', 'ts'], ['DS-2', 'ts'], ['DS-3', 'ts']], { [file]: test, 'build/v.json': vitestStatus('failed', file, cases) })).line;
      expect(await of([['a > x', 'passed'], ['b > x', 'failed'], ['c > x', 'passed']])).toContain('by a test with a passed result 2 (DS-1, DS-3)');
      expect(await of([['a > x', 'passed'], ['b > x', 'skipped'], ['c > x', 'passed']])).toContain('with a failed or skipped result 3 (DS-1, DS-2, DS-3)');
    });

    it('does not pass the tests of a Go package that failed outside them (TestMain)', async () => {
      const tests = { 'test/a_test.go': 'package a\n\n// @verifies DS-1\nfunc TestA(t *testing.T) {}\n', 'test/b/b_test.go': 'package b\n\n// @verifies DS-2\nfunc TestB(t *testing.T) {}\n' };
      const events = (action: string, a: string) =>
        [['m/test', 'TestA', a], ['m/test', undefined, action], ['m/test/b', 'TestB', 'pass'], ['m/test/b', undefined, 'pass']]
          .map(([pkg, test, Action]) => JSON.stringify({ Action, Package: `example.com/${pkg}`, ...(test === undefined ? {} : { Test: test }) }))
          .join('\n');
      const of = async (text: string) => (await judged([['DS-1', 'go'], ['DS-2', 'go']], { ...tests, 'build/g.json': text })).line;
      expect(await of(events('pass', 'pass'))).toContain('by a test with a passed result 2 (DS-1, DS-2)');
      const failed = await of(events('fail', 'pass'));
      expect(failed).toContain('by a test with a passed result 1 (DS-2)');
      expect(failed).toContain('with a failed or skipped result 1 (DS-1)');
      // a package without test files is skipped, which is no failure
      expect(await of(events('skip', 'pass'))).toContain('by a test with a passed result 2 (DS-1, DS-2)');
    });

    it('counts the failure of a test itself in each language, when none of its children failed (languageNames)', async () => {
      const test = { 'test/a_test.go': 'package a\n\n// @verifies DS-1, DS-2\nfunc TestEmit(t *testing.T) {}\n' };
      const options = { fragments: { targets: ['ts', 'go'] }, coverage: { languageNames: { ts: 'ts', go: 'go' } } };
      const of = async (cases: [string, 'pass' | 'fail' | 'skip'][]) => (await judged([['DS-1', 'ts'], ['DS-2', 'go']], { ...test, 'build/g.json': goEvents('example.com/m/test', cases) }, options)).line;
      expect(await of([['TestEmit/ts', 'pass'], ['TestEmit/go', 'pass'], ['TestEmit', 'pass']])).toContain('by a test with a passed result 2 (DS-1, DS-2)');
      expect(await of([['TestEmit/ts', 'pass'], ['TestEmit/go', 'pass'], ['TestEmit', 'fail']])).toContain('with a failed or skipped result 2 (DS-1, DS-2)');
      // the failure of a child is the one of its language
      const child = await of([['TestEmit/ts', 'pass'], ['TestEmit/go', 'fail'], ['TestEmit', 'fail']]);
      expect(child).toContain('by a test with a passed result 1 (DS-1)');
      expect(child).toContain('with a failed or skipped result 1 (DS-2)');
      // a skipped child does not fail its parent
      expect(await of([['TestEmit/ts', 'pass'], ['TestEmit/go', 'skip'], ['TestEmit', 'fail']])).toContain('with a failed or skipped result 2 (DS-1, DS-2)');
    });

    it('counts an item verified by a record as failed when a test that names it failed', async () => {
      const recorded = { acceptanceCriteria: [{ id: 'DS-1-01', description: 'd', verificationMethod: 'review', evidence: ['src/items.ts'] }] };
      const of = async (status: Status) =>
        (await judged([['DS-1', 'ts', recorded]], { 'test/a.test.ts': "// @verifies DS-1\ndescribe('x', () => {});\n", 'build/v.json': vitest('test/a.test.ts', [['x > t', status]]) })).line;
      expect(await of('passed')).toContain('by a test with a passed result 1 (DS-1)');
      const failed = await of('failed');
      expect(failed).toContain('otherwise with a record 0');
      expect(failed).toContain('with a failed or skipped result 1 (DS-1)');
    });

    it('tells the tests of one name in two classes of a Python file apart, with the file attribute too', async () => {
      const classes = { 'test/test_a.py': 'class TestA:\n    # @verifies DS-1\n    def test_x(self):\n        pass\n\n\nclass TestB:\n    # @verifies DS-2\n    def test_x(self):\n        pass\n' };
      for (const file of ['test/test_a.py', undefined]) {
        const report = xml(['pytest', [['test_x']], 'test.test_a.TestA', file], ['pytest', [['test_x', 'failure']], 'test.test_a.TestB', file]);
        const { text, line } = await judged([['DS-1', 'python'], ['DS-2', 'python']], { ...classes, 'build/p.xml': report });
        expect(text).not.toContain('ties to 2 tests');
        expect(line).toContain('by a test with a passed result 1 (DS-1)');
        expect(line).toContain('with a failed or skipped result 1 (DS-2)');
      }
    });

    it('reads the test file in the classname and the suite of JUnit (Vitest, bats)', async () => {
      const describes = (id: string) => `// @verifies ${id}\ndescribe('add', () => {});\n`;
      const two = { 'test/a.test.ts': describes('DS-1'), 'test/p/b.test.ts': describes('DS-2') };
      const vitestOf = async (...suites: Parameters<typeof xml>) => await judged([['DS-1', 'ts'], ['DS-2', 'ts']], { ...two, 'build/v.xml': xml(...suites) });
      const both = await vitestOf(['test/a.test.ts', [['add > x']]], ['test/p/b.test.ts', [['add > x', 'failure']]]);
      expect(both.text).not.toContain('ties to 2 tests');
      expect(both.line).toContain('by a test with a passed result 1 (DS-1)');
      // written from the folder of a package
      expect((await vitestOf(['b.test.ts', [['add > x']]])).line).toContain('by a test with a passed result 1 (DS-2)');
      // a file that is no test file of the globs: before the change, its result was one of a test of the same name
      expect((await vitestOf(['e2e/c.test.ts', [['add > x']]])).line).toContain('by a test with a passed result 0');

      const helps = (id: string) => `# @verifies ${id}\n@test "prints help" {\n  true\n}\n`;
      const bats = await judged([['DS-1', 'shell'], ['DS-2', 'shell']], { 'test/a.bats': helps('DS-1'), 'test/b.bats': helps('DS-2'), 'build/b.xml': xml(['a.bats', [['prints help']]], ['b.bats', [['prints help', 'failure']]]) });
      expect(bats.text).not.toContain('ties to 2 tests');
      expect(bats.line).toContain('by a test with a passed result 1 (DS-1)');
      expect(bats.line).toContain('with a failed or skipped result 1 (DS-2)');
    });

    it.each([
      ['a loop', 'for (const x of [1]) it(`t${x}`, () => {});', 'for (const x of [1]) it(`t${x}`, () => {}); (line 4)'],
      ['a title that is no string', 'it(title, () => {});', 'title (line 4)'],
      ['a call without @verifies', 'suite(1);', 'suite(1); (line 4)'],
    ])('fails for a .each whose title is values only, beside tests whose titles are not known: %s', async (_, other, place) => {
      const file = 'test/a.test.ts';
      const test = `// @verifies DS-1\nit.each([])('$name', () => {});\n\n${other}\n`;
      // the .each ran no case: before the change, the result of the other test was its
      const { text, line } = await judged([['DS-1', 'ts']], { [file]: test, 'build/v.json': vitest(file, [['t1', 'passed']]) });
      expect(text).toContain(`The results of the test "$name" cannot be told from those of other tests of the file whose titles are not known: ${place}; `);
      expect(text).toContain('(test/a.test.ts:2)');
      expect(line).toContain('with a test and no result 1 (DS-1)');
      expect(process.exitCode).toBe(1);
    });

    it('fails for a call of shared tests beside a .each whose title is values only, and for the .each', async () => {
      const file = 'test/a.test.ts';
      const test = "import { suite } from './s.js';\n\n// @verifies DS-1\nsuite(1);\n\n// @verifies DS-2\ndescribe.each([])('%s', () => {});\n";
      const { text, line } = await judged([['DS-1', 'ts'], ['DS-2', 'ts']], { [file]: test, 'build/v.json': vitest(file, [['store > x', 'passed']]) });
      expect(text).toContain('The results of the call "suite" cannot be told from those of other tests of the file whose titles are not known: %s (line 7); ');
      expect(text).toContain('The results of the test "%s" cannot be told from those of other tests of the file whose titles are not known: suite (line 4); ');
      expect(line).toContain('with a test and no result 2 (DS-1, DS-2)');
    });

    it('negative control: ties the results to such a .each when no other test of the file can be meant, or when its title has a text', async () => {
      const file = 'test/a.test.ts';
      const of = async (test: string, cases: [string, Status][]) => {
        const { text, line } = await judged([['DS-1', 'ts']], { [file]: test, 'build/v.json': vitest(file, cases) });
        expect(text).not.toContain('cannot be told');
        return line;
      };
      const values = "// @verifies DS-1\ndescribe.each(['a'])('%s', () => {});\n";
      const passed = 'by a test with a passed result 1 (DS-1)';
      expect(await of(values, [['a > x', 'passed']])).toContain(passed);
      // tests of their own titles, hooks and a helper that is not called are no other owners
      expect(await of(`beforeEach(() => {});\nfunction later() { it(title, () => {}); }\n\n${values}\ndescribe('store', () => {});\n`, [['a > x', 'passed'], ['store > y', 'failed']])).toContain(passed);
      expect(await of("// @verifies DS-1\nit.each([1])('adds %i', () => {});\n\nfor (const x of [1]) it(`t${x}`, () => {});\n", [['adds 1', 'passed'], ['t1', 'failed']])).toContain(passed);
      // without @verifies, it covers nothing that could be wrong
      expect(await of(`// @verifies DS-1\nit('own', () => {});\n\nit.each([1])('%i', () => {});\nfor (const x of [1]) it(\`t\${x}\`, () => {});\n`, [['own', 'passed'], ['1', 'passed']])).toContain(passed);
    });

    describe('a failed or skipped result that ties to no test', () => {
      const file = 'test/a.test.ts';
      const OWN = "// @verifies DS-1\nit('own', () => {});\n";
      const UNTITLED = "\n// @verifies DS-1\nit(title, () => {});\n\n// @verifies DS-1\ndescribe(`the ${name}`, () => {});\n";
      const settings: [string, object][] = [
        ['in the mode markers', { coverage: { mode: 'markers' } }],
        ['in the mode results', {}],
        ['without coverage', { ssot: { coverage: undefined } }],
      ];
      const PASSES = { exit: undefined, lines: [] };
      const failuresOf = async (test: string, reports: Record<string, string>, options: object = {}, language = 'ts', path = file) => {
        const { text } = await judged([['DS-1', language]], { [path]: test, ...reports }, { fragments: { sources: language === 'ts' ? ['src/**'] : ['lib/**'] }, results: Object.keys(reports), ...options });
        return { exit: process.exitCode, lines: text.split('\n').filter((line) => /[✗⚠]/.test(line)).map((line) => line.trim()) };
      };
      const OWNERS = 'title (test/a.test.ts:5), `the ${name}` (test/a.test.ts:8)';
      const skip = (title: string, report = 'build/v.json', owners = OWNERS) =>
        `✗ RESULT-006 The skipped result "${title}" (${report}) ties to no test, and may be of a test whose title is not known: ${owners}; write the title of each as a string, in a test at the outermost level`;
      const failed = (count: number, titles: string, report = 'build/v.json', owners = '') =>
        `✗ RESULT-007 ${count} failed result${count === 1 ? ' ties' : 's tie'} to no test (${report}): ${titles}${owners === '' ? '' : `; of these, some may be of a test whose title is not known: ${owners}`}`;

      it.each(settings)('beside tests whose titles are no strings, fails for a skip once for each outermost title, and for the failures of a file once, %s', async (_, options) => {
        const of = (status: Status): Record<string, string> => ({ 'build/v.json': vitest(file, [['own', 'passed'], ['foo', status], ['the store > a', status], ['the store > b', status]]) });
        expect(await failuresOf(OWN + UNTITLED, of('skipped'), options)).toEqual({ exit: 1, lines: [skip('foo'), skip('the store > a')] });
        expect(await failuresOf(OWN + UNTITLED, of('failed'), options)).toEqual({
          exit: 1,
          lines: [failed(3, '"foo" (test/a.test.ts), "the store > a" (test/a.test.ts)', 'build/v.json', OWNERS)],
        });
        // a report without the file of the result: the files of its entry
        const report = junit([{ name: 'own' }, { name: 'foo', status: 'failure' }, { name: 'bar', status: 'skipped' }]);
        expect(await failuresOf(OWN + UNTITLED, { 'build/v.xml': report }, { ...options, results: [{ file: 'build/v.xml', tests: ['test/**'] }] })).toEqual({
          exit: 1,
          lines: [failed(1, '"s > foo"', 'build/v.xml', OWNERS), skip('s > bar', 'build/v.xml')],
        });
      });

      it.each(settings)('fails for a failure wherever it is, and only counts a skip that is of no test with @verifies, %s (before the change, both were in a count only)', async (_, options) => {
        const places: [string, (status: Status) => string][] = [
          // another title of the file, a test of a file outside the globs, a loop without @verifies
          [OWN, (status) => vitest(file, [['own', 'passed'], ['foo', status]])],
          [OWN + UNTITLED, (status) => vitestFiles([[file, [['own', 'passed']]], ['other/a.test.ts', [['foo', status]]]])],
          [`${OWN}\nfor (const x of ['foo']) it(x, () => {});\n`, (status) => vitest(file, [['own', 'passed'], ['foo', status]])],
        ];
        for (const [i, [test, report]] of places.entries()) {
          expect(await failuresOf(test, { 'build/v.json': report('failed') }, options)).toEqual({ exit: 1, lines: [failed(1, `"foo" (${i === 1 ? 'other/a.test.ts' : file})`)] });
          for (const status of ['skipped', 'passed'] as const) expect(await failuresOf(test, { 'build/v.json': report(status) }, options)).toEqual(PASSES);
        }
      });

      it.each([
        ['a loop', 'for (const x of [1]) {\n  it(`t${x}`, () => {});\n}', 'for (const x of [1]) {'],
        ['a condition', "if (process.env) { it('t1', () => {}); }", "if (process.env) { it('t1', () => {}); }"],
        ['a constant', "const t = it('t1', () => {});", "const t = it('t1', () => {});"],
        ['an awaited call', 'await suite(1);', 'await suite(1);'],
      ])('fails for the failed or skipped result that may be of %s with @verifies, though another test of the item passed (before the change, it passed)', async (_, statement, text) => {
        const of = (status: Status) => ({ 'build/v.json': vitest(file, [['own', 'passed'], ['t1', status]]) });
        const owner = `${text} (test/a.test.ts:5)`;
        const marked = `${OWN}\n// @verifies DS-1\n${statement}\n`;
        expect(await failuresOf(marked, of('failed'))).toEqual({ exit: 1, lines: [failed(1, '"t1" (test/a.test.ts)', 'build/v.json', owner)] });
        expect(await failuresOf(marked, of('skipped'))).toEqual({ exit: 1, lines: [skip('t1', 'build/v.json', owner)] });
        expect(await failuresOf(marked, of('passed'))).toEqual(PASSES);
        // negative control: a hook that is awaited, and a constant that holds no test, are no such statement
        const other = `${OWN}\n// @verifies DS-1\nconst n = [1].length;\n\n// @verifies DS-1\nawait vi.importActual('x');\n`;
        expect(await failuresOf(other, of('skipped'))).toEqual(PASSES);
      });

      it('fails for a failure outside the tests, in the form in which each runner writes it (before the change, it was in a count only)', async () => {
        const go = 'package test\n\n// @verifies DS-1\nfunc TestOwn(t *testing.T) {}\n';
        const pkg = 'example.com/m/test';
        // gotestsum: a TestMain that failed; its message is the text when there is no attribute
        const main = `<testsuites><testsuite name="${pkg}"><testcase classname="" name="TestMain"><failure>\n  boom\nmore</failure></testcase><testcase classname="${pkg}" name="TestOwn"/></testsuite></testsuites>`;
        expect(await failuresOf(go, { 'build/a.xml': main }, {}, 'go', 'test/a_test.go')).toEqual({ exit: 1, lines: [failed(1, `"${pkg} > TestMain" (boom)`, 'build/a.xml')] });
        // go test -json: a package without a test that is known, which failed as a whole; and a test of it that failed, with its subtest
        const events = (...more: string[]) => [goEvents(pkg, [['TestOwn', 'pass']]), ...more].join('\n');
        const broken = JSON.stringify({ Action: 'fail', Package: 'example.com/m/other' });
        expect((await failuresOf(go, { 'build/a.json': events(broken) }, {}, 'go', 'test/a_test.go')).lines).toEqual([failed(1, '"package example.com/m/other"', 'build/a.json')]);
        const sub = goEvents('example.com/m/other', [['TestX/a', 'fail'], ['TestX', 'fail']]);
        expect((await failuresOf(go, { 'build/a.json': events(sub, broken) }, {}, 'go', 'test/a_test.go')).lines).toEqual([failed(2, '"TestX/a" (package example.com/m/other)', 'build/a.json')]);
        // bats: teardown_file is one more test of the file
        const bats = xml(['test/a.bats', [['own'], ['teardown_file failed', 'failure']]]);
        expect((await failuresOf('# @verifies DS-1\n@test "own" {\n  true\n}\n', { 'build/a.xml': bats }, {}, 'shell', 'test/a.bats')).lines).toEqual([failed(1, '"teardown_file failed" (test/a.bats)', 'build/a.xml')]);
        // pytest: a file that cannot be imported
        const python = '<testsuites><testsuite name="pytest"><testcase classname="test.test_a" name="test_own"/><testcase classname="" name="test.test_b"><error message="collection failure">ImportError</error></testcase></testsuite></testsuites>';
        expect((await failuresOf('# @verifies DS-1\ndef test_own():\n    pass\n', { 'build/a.xml': python }, {}, 'python', 'test/test_a.py')).lines).toEqual([failed(1, '"pytest > test.test_b" (collection failure)', 'build/a.xml')]);
      });

      it('fails for a file that Vitest could not load, which has no test (before the change, it was in no count)', async () => {
        const loaded = JSON.parse(vitestFiles([[file, [['own', 'passed']]], ['other/b.test.ts', []]])) as { testResults: object[] };
        Object.assign(loaded.testResults[1]!, { status: 'failed', message: '\u001b[31mCannot find module x\u001b[39m\n at y' });
        expect((await failuresOf(OWN, { 'build/v.json': JSON.stringify(loaded) })).lines).toEqual([failed(1, '"other/b.test.ts" (Cannot find module x)')]);
      });

      it('passes what a runner takes for no failure: a test to be done of node:test, a file of Jest of which some tests did not run, and a rerun that passed', async () => {
        const todo = (name: string) => `<testsuites><testcase name="own" file="${file}"/><testcase name="${name}" classname="test" file="${file}" failure="x"><skipped type="todo" message="later"/><failure type="testCodeFailure" message="x">x</failure></testcase></testsuites>`;
        expect(await failuresOf(OWN, { 'build/n.xml': todo('later') })).toEqual(PASSES);
        // of a test with @verifies, it is a skip as before
        expect((await failuresOf(OWN, { 'build/n.xml': todo('own') })).lines).toEqual(['✗ RESULT-003 The test "own" failed or was skipped: it verifies DS-1 (test/a.test.ts:2)']);
        // the status `focused`: some tests did not run and none failed (before the change, it failed each test of the file)
        const focused = (cases: [string, Status][]) => vitestStatus('focused', file, cases);
        expect(await failuresOf(OWN, { 'build/v.json': focused([['own', 'passed'], ['x', 'pending']]) })).toEqual(PASSES);
        const other = JSON.parse(vitestFiles([[file, [['own', 'passed']]], ['other/b.test.ts', [['x', 'pending']]], ['other/c.test.ts', []]])) as { testResults: { status: string }[] };
        other.testResults[1]!.status = 'focused';
        other.testResults[2]!.status = 'skipped';
        expect(await failuresOf(OWN, { 'build/v.json': JSON.stringify(other) })).toEqual(PASSES);
        const flaky = `<testsuites><testcase name="own" file="${file}"/><testcase name="x" file="${file}"><flakyFailure message="x">x</flakyFailure></testcase></testsuites>`;
        expect(await failuresOf(OWN, { 'build/f.xml': flaky })).toEqual(PASSES);
      });

      it('lists the first titles of the failures of a file, each with what the report says of it, and the number of the others', async () => {
        const cases = Array.from({ length: 12 }, (_, i): [string, Status] => [`t${i}`, 'failed']);
        const report = JSON.parse(vitest('other/a.test.ts', cases)) as { testResults: { assertionResults: object[] }[] };
        Object.assign(report.testResults[0]!.assertionResults[0]!, { failureMessages: ['\nError: no order\n    at a.ts:1'] });
        const { lines } = await failuresOf(OWN, { 'build/v.json': JSON.stringify(report), 'build/w.json': vitest(file, [['own', 'passed'], ['x', 'failed']]) });
        const titles = ['"t0" (other/a.test.ts: Error: no order)', ...Array.from({ length: 9 }, (_, i) => `"t${i + 1}" (other/a.test.ts)`), 'and 2 more'];
        expect(lines).toEqual([failed(12, titles.join(', ')), failed(1, '"x" (test/a.test.ts)', 'build/w.json')]);
      });

      it('says no other failure of a test that a result ties to, or that has no @verifies', async () => {
        // a test without @verifies is an error of its own
        const unnamed = await failuresOf(`${OWN}\nit('foo', () => {});\n`, { 'build/v.json': vitest(file, [['own', 'passed'], ['foo', 'failed']]) });
        expect(unnamed.lines).toEqual(['✗ ANNOTATION-008 The test "foo" has no @verifies (test/a.test.ts:4)']);
        // the title of a class is its name, to which the result ties
        const named = await failuresOf(`${OWN}\n// @verifies DS-1\ndescribe(Store, () => {});\n`, { 'build/v.json': vitest(file, [['own', 'passed'], ['Store > x', 'failed']]) });
        expect(named.lines).toEqual(['✗ RESULT-003 The test "Store" failed or was skipped: it verifies DS-1 (test/a.test.ts:5)']);
      });

      it('beside a call or a .each whose results cannot be told from those of the test, says a failure, and not a skip again', async () => {
        for (const test of ["import { suite } from './s.js';\n// @verifies DS-1\nsuite(1);\n", "// @verifies DS-1\nit.each([])('%s', () => {});\n"]) {
          for (const status of ['failed', 'skipped'] as const) {
            const { lines } = await failuresOf(`${test}\n// @verifies DS-1\nit(title, () => {});\n`, { 'build/v.json': vitest(file, [['foo', status]]) }, { coverage: { mode: 'markers' } });
            expect(lines.filter((line) => line.includes('cannot be told from'))).toHaveLength(1);
            expect(lines.filter((line) => line.includes('to no test'))).toEqual(status === 'failed' ? [failed(1, '"foo" (test/a.test.ts)')] : []);
          }
        }
        // a .each without @verifies is no such error: the skip is said
        const { lines } = await failuresOf("// @verifies DS-1\nit(title, () => {});\n\nit.each([])('%s', () => {});\n", { 'build/v.json': vitest(file, [['foo', 'skipped']]) }, { coverage: { mode: 'markers' } });
        expect(lines.filter((line) => line.includes('ties to no test'))).toHaveLength(1);
      });
    });

    describe('the file and the titles that a suite of JUnit names', () => {
      const ADD = (id: string) => `// @verifies ${id}\ndescribe('add', () => {});\n`;
      const two: [string, string][] = [['DS-1', 'ts'], ['DS-2', 'ts']];

      it('looks for the file among the tests of the entry: a run of a folder with a file of the same path at the root', async () => {
        const files = { 'test/a.test.ts': ADD('DS-1'), 'p/test/a.test.ts': ADD('DS-2'), 'build/p.xml': xml(['test/a.test.ts', [['add > s']]]) };
        const options = { fragments: { sources: ['src/**'], tests: ['test/**', 'p/test/**'] }, results: [{ file: 'build/p.xml', tests: ['p/**'] }] };
        // before the change, the file of the root, which did not run, passed
        const { line } = await judged(two, files, options);
        expect(line).toContain('by a test with a passed result 1 (DS-2)');
        expect(line).toContain('with a test and no result 1 (DS-1)');
        // as in the version before the suites were read: an entry without tests takes the file of that very path
        expect((await judged(two, files, { ...options, results: ['build/p.xml'] })).line).toContain('by a test with a passed result 1 (DS-1)');
      });

      it('tells the same path in two folders apart by the tests of two entries', async () => {
        const files = {
          'p/test/a.test.ts': ADD('DS-1'),
          'q/test/a.test.ts': ADD('DS-2'),
          'build/p.xml': xml(['test/a.test.ts', [['add > s']]]),
          'build/q.xml': xml(['test/a.test.ts', [['add > s', 'failure']]]),
        };
        const { text, line } = await judged(two, files, { fragments: { sources: ['src/**'], tests: ['p/test/**', 'q/test/**'] }, results: [{ file: 'build/p.xml', tests: ['p/**'] }, { file: 'build/q.xml', tests: ['q/**'] }] });
        expect(text).not.toContain('ties to 2 tests');
        expect(line).toContain('by a test with a passed result 1 (DS-1)');
        expect(line).toContain('with a failed or skipped result 1 (DS-2)');
      });

      it('takes a suite for a title when it is not the classname, though it looks like a file (jest-junit, node:test)', async () => {
        const test = { 'test/a.test.ts': "// @verifies DS-1\ndescribe('parser.ts', () => {});\n" };
        const passed = 'by a test with a passed result 1 (DS-1)';
        const of = async (report: string) => (await judged([['DS-1', 'ts']], { ...test, 'build/j.xml': report })).line;
        // before the change, the result tied to none
        expect(await of(xml(['parser.ts', [['parser.ts adds']], 'parser.ts adds']))).toContain(passed);
        expect(await of(xml(['parser.ts', [['adds']], 'test', 'test/a.test.ts']))).toContain(passed);
        // node:test writes the suite for the classname too, beside the file
        expect(await of(xml(['parser.ts', [['adds']], 'parser.ts', 'test/a.test.ts']))).toContain(passed);
        // Vitest: the suite is the file, with the attribute or without it, and no title of a .each
        const each = { 'test/a.test.ts': "// @verifies DS-1\ndescribe.each(['x'])('%s', () => {});\n\n// @verifies DS-2\ndescribe('add', () => {});\n" };
        for (const file of [undefined, 'test/a.test.ts']) {
          const { line } = await judged(two, { ...each, 'build/j.xml': xml(['test/a.test.ts', [['add > s']], undefined, file]) });
          expect(line).toContain('by a test with a passed result 1 (DS-2)');
        }
      });
    });

    it('takes no failure of another runner for one of a test whose title is not known, when the test has its own results', async () => {
      const files = {
        'test/a.test.ts': '// @verifies DS-1\ndescribe(Foo, () => {});\n',
        'build/v.json': vitest('test/a.test.ts', [['Foo > x', 'passed']]),
        'build/a.xml': xml(['pytest', [['test_z', 'skipped']], 'tests.test_z']),
      };
      // the file of pytest is read first: the results of all files are tied before
      const { text, line } = await judged([['DS-1', 'ts']], files, { fragments: { sources: ['src/**'] } });
      expect(text).not.toContain('ties to no test');
      expect(line).toContain('by a test with a passed result 1 (DS-1)');
      expect(process.exitCode).toBeUndefined();
      // negative control: without a result of its own, the failure may be of it
      expect((await judged([['DS-1', 'ts']], { ...files, 'build/v.json': vitest('test/a.test.ts', []) }, { fragments: { sources: ['src/**'] } })).text).toContain('may be of a test whose title is not known: Foo (test/a.test.ts:2)');
    });

    it.each([
      ['a loop', 'for (const n of [1]) it(`t${n}`, () => {});'],
      ['a title that is no string', 'it(title, () => {});'],
    ])('fails for a skip that names no file, which may be of %s, whatever the other results are, until the entry of the result file names its tests', async (_, statement) => {
      const file = 'test/a.test.ts';
      const HINT = ', or write the entry of the result file in results as { file, tests }, with the globs of the test files that it is of';
      const skip = (title: string, hint = HINT, report = 'build/a.xml') =>
        expect.stringMatching(new RegExp(`^✗ RESULT-006 The skipped result "${title}" \\(${report}\\) ties to no test, and may be of .* in a test at the outermost level${hint.replace(/[{}]/g, '\\$&')}$`));
      const of = async (reports: Record<string, string>, entry: unknown = 'build/a.xml') => {
        const files = { [file]: `// @verifies DS-1\nit('own', () => {});\n\n// @verifies DS-1\n${statement}\n`, ...reports };
        const results = Object.keys(reports).map((path) => (path === 'build/a.xml' ? entry : path));
        const { text } = await judged([['DS-1', 'ts']], files, { fragments: { sources: ['src/**'] }, results });
        return { exit: process.exitCode, lines: text.split('\n').filter((line) => /[✗⚠]/.test(line)).map((line) => line.trim()) };
      };
      // the test was skipped in a run whose report names no file; the results of its file in another report do not show that it passed
      const skipped = junit([{ name: 'own' }, { name: 't1', status: 'skipped' }]);
      expect(await of({ 'build/a.xml': skipped, 'build/v.json': vitest(file, [['own', 'passed']]) })).toEqual({ exit: 1, lines: [skip('s > t1')] });
      expect(await of({ 'build/a.xml': skipped, 'build/v.xml': xml([file, [['own']]]) })).toEqual({ exit: 1, lines: [skip('s > t1')] });
      // a skip of another runner cannot be told from it by the report alone, also when the results of the file all passed
      const python = xml(['pytest', [['test_z', 'skipped']], 'tests.test_z']);
      const passed = vitest(file, [['own', 'passed'], ['t1', 'passed']]);
      expect(await of({ 'build/a.xml': python, 'build/v.json': passed })).toEqual({ exit: 1, lines: [skip('pytest > test_z')] });
      // the tests of its entry tell it: it is of another file, or, with the glob of the file, still one that may be of the test
      expect(await of({ 'build/a.xml': python, 'build/v.json': passed }, { file: 'build/a.xml', tests: ['python/**'] })).toEqual({ exit: undefined, lines: [] });
      expect(await of({ 'build/a.xml': skipped, 'build/v.json': passed }, { file: 'build/a.xml', tests: ['test/**'] })).toEqual({ exit: 1, lines: [skip('s > t1', '')] });
      // a result that names its file asks for no tests of the entry
      expect(await of({ 'build/v.json': vitest(file, [['own', 'passed'], ['t1', 'skipped']]) })).toEqual({ exit: 1, lines: [skip('t1', '', 'build/v.json')] });
    });

    it('takes no result of go test -json for one of a test of another language whose title is not known', async () => {
      const files = {
        'test/a.test.ts': "// @verifies DS-1\nit('own', () => {});\n\n// @verifies DS-1\nit(title, () => {});\n",
        'build/o.xml': junit([{ name: 'own' }]),
      };
      const options = { fragments: { sources: ['src/**'] } };
      const { text } = await judged([['DS-1', 'ts']], { ...files, 'build/g.json': goEvents('example.com/other', [['TestX', 'skip']]) }, options);
      expect(text).not.toContain('ties to no test');
      expect(process.exitCode).toBeUndefined();
      const failed = await judged([['DS-1', 'ts']], { ...files, 'build/g.json': goEvents('example.com/other', [['TestX', 'fail']]) }, options);
      expect(failed.text).toMatch(/1 failed result ties to no test \(build\/g\.json\): "TestX" \(package example\.com\/other\)$/m);
    });

    it('compares a title of many values with a long name in no time', async () => {
      const test = { 'test/a.test.ts': "// @verifies DS-1\nit.each([])('f(%s, %s, %s, %s, %s, %s) returns', () => {});\n" };
      const values = (count: number) => Array.from({ length: count }, (_, i) => i).join(', ');
      const names: [string, Status][] = [[`f([ ${values(2000)} ]) fails`, 'failed'], [`f(${values(6)}) returns`, 'passed']];
      const started = performance.now();
      const { line } = await judged([['DS-1', 'ts']], { ...test, 'build/v.json': vitest('test/a.test.ts', names), 'build/v.xml': xml(['test/a.test.ts', names.map(([name]) => [name])]) });
      expect(line).toContain('by a test with a passed result 1 (DS-1)');
      // 150 values took 6 seconds before the change
      expect(performance.now() - started).toBeLessThan(5_000);
    });
  });
  describe('17. a test with a failed or skipped result fails the check, once', () => {
    const REVIEWED = { description: 'd', verificationMethod: 'review', evidence: ['src/items.ts'] };
    const TESTED = { description: 'd', verificationMethod: 'test' };
    const SETTINGS: [string, Record<string, unknown>][] = [['without coverage', {}], ['in the mode markers', { coverage: { mode: 'markers', criteria: 'count' } }], ['in the mode results', { coverage: { mode: 'results', criteria: 'count' } }]];
    /** What a test names: each item has another test that passed in the same language, and an implementation */
    const NAMED: [string, string, Record<string, object[]>][] = [
      ['a design item with a criterion verified by test', 'DS-1', { 'design.yaml': [{ ...design('DS-1', ['ts'], ['FR-001']), acceptanceCriteria: [{ ...TESTED, id: 'DS-1-01' }] }] }],
      ['a design item without a criterion', 'DS-1', { 'design.yaml': [{ ...design('DS-1', ['ts'], ['FR-001']), acceptanceCriteria: [] }] }],
      ['a design item verified otherwise', 'DS-1', { 'design.yaml': [{ ...design('DS-1', ['ts'], ['FR-001']), acceptanceCriteria: [{ ...REVIEWED, id: 'DS-1-01' }] }] }],
      ['a design item that reaches no requirement', 'DS-1', { 'design.yaml': [{ ...design('DS-1', ['ts'], [], 'record'), acceptanceCriteria: [] }] }],
      ['an acceptance criterion', 'DS-1-01', { 'design.yaml': [{ ...design('DS-1', ['ts'], ['FR-001']), acceptanceCriteria: [{ ...TESTED, id: 'DS-1-01' }] }] }],
      ['a decision', 'DS-1-1', { 'design.yaml': [{ ...design('DS-1', ['ts'], ['FR-001']), acceptanceCriteria: [] }], 'decision.yaml': [decision('DS-1-1', 'DS-1', ['ts'])] }],
      ['a requirement', 'FR-001', { 'design.yaml': [{ ...design('DS-1', ['ts'], ['FR-001']), acceptanceCriteria: [] }] }],
    ];
    const failuresOf = async (named: string, instances: Record<string, object[]>, settings: Record<string, unknown>, status: Status) => {
      output.length = 0;
      process.exitCode = undefined;
      const all = ['DS-1', 'DS-1-01', 'DS-1-1', 'FR-001'].filter((id) => JSON.stringify({ 'fr.yaml': 'FR-001', ...instances }).includes(`"${id}"`));
      project({
        ssot: { fragments: [{ sources: ['src/**'], tests: ['test/**'] }], vendored: undefined, results: ['build/v.json'], ...settings },
        instances: { 'fr.yaml': [{ id: 'FR-001' }], ...instances },
        sources: {
          '.gitignore': 'node_modules\nbuild\n',
          'src/items.ts': `// @implements ${all.filter((id) => id !== 'DS-1-01').join(', ')}\nexport const item = 1;\n`,
          'test/a.test.ts': `// @verifies ${all.join(', ')}\nit('all', () => {});\n\n// @verifies ${named}\ndescribe('one', () => {});\n`,
        },
      });
      write('build/v.json', vitest('test/a.test.ts', [['all', 'passed'], ['one > x', 'passed'], ['one > y', status]]));
      const text = await check();
      return { exit: process.exitCode, lines: text.split('\n').filter((line) => /[✗⚠]/.test(line)).map((line) => line.trim()) };
    };

    for (const [setting, settings] of SETTINGS) {
      it.each(NAMED)(`${setting}: %s`, async (_, named, instances) => {
        for (const status of ['failed', 'skipped'] as const) {
          expect(await failuresOf(named, instances, settings, status)).toEqual({ exit: 1, lines: [`✗ RESULT-003 The test "one" failed or was skipped: it verifies ${named} (test/a.test.ts:5)`] });
        }
        // negative control: the same tests, passed
        expect(await failuresOf(named, instances, settings, 'passed')).toEqual({ exit: undefined, lines: [] });
      });
    }

    it('fails for a language of the item that the annotation does not name, and not for one that the item does not apply to', async () => {
      const run = async (status: Status, language: string, instances: [string, string[]][] = [['DS-1', ['ts', 'go']]]) => {
        output.length = 0;
        process.exitCode = undefined;
        project({
          ssot: {
            fragments: [{ sources: ['src/**', 'lib/**'] }, { tests: ['test/**'], targets: ['ts', 'go'] }],
            vendored: undefined,
            ...results(['build/v.json'], { criteria: 'count', languageNames: { ts: 'ts', go: 'go', rust: 'rust' } }),
          },
          instances: { 'fr.yaml': [{ id: 'FR-001' }], 'design.yaml': instances.map(([id, languages]) => ({ ...design(id, languages, ['FR-001']), acceptanceCriteria: [] })) },
          sources: {
            '.gitignore': 'node_modules\nbuild\n',
            'src/items.ts': '// @implements DS-1\nexport const item = 1;\n',
            'lib/items.go': 'package lib\n\n// @implements DS-1\nfunc Item() {}\n',
            'test/a.test.ts': "// @verifies(ts) DS-1\ndescribe('emit', () => {});\n\n// @verifies(go) DS-1\nit('other', () => {});\n",
          },
        });
        write('build/v.json', vitest('test/a.test.ts', [['emit > ts', 'passed'], [`emit > ${language}`, status], ['other', 'passed']]));
        const text = await check();
        return { exit: process.exitCode, lines: text.split('\n').filter((line) => line.includes('✗')).map((line) => line.trim()), text };
      };
      for (const status of ['failed', 'skipped'] as const) {
        const { exit, lines } = await run(status, 'go');
        // before the change, the check passed and said nothing of it
        expect({ exit, lines }).toEqual({ exit: 1, lines: ['✗ RESULT-003 The test "emit" failed or was skipped in go: it verifies DS-1 (test/a.test.ts:2)'] });
      }
      // the annotation tells the language that a success counts for: the one of go is the other test's
      expect((await run('passed', 'go')).text).toContain('Coverage of design items: ts 1/1, go 1/1');
      expect(await run('failed', 'rust')).toMatchObject({ exit: undefined, lines: [] });
      expect(await run('failed', 'go', [['DS-1', ['ts']]])).toMatchObject({ exit: undefined, lines: [] });
    });

    it('takes a failure of a language for one of the items of that language only, when the results are told apart by it', async () => {
      const one = async (language: string, cases: [string, 'pass' | 'fail' | 'skip'][], names: object | null = { ts: 'ts', go: 'go' }) => {
        output.length = 0;
        process.exitCode = undefined;
        project({
          ssot: { fragments: [{ sources: ['src/**', 'lib/**'], tests: ['test/**'], targets: ['ts', 'go'] }], vendored: undefined, results: ['build/g.json'], coverage: { mode: 'markers', criteria: 'count', ...(names === null ? {} : { languageNames: names }) } },
          instances: { 'fr.yaml': [{ id: 'FR-001' }], 'design.yaml': [{ ...design('DS-1', [language], ['FR-001']), acceptanceCriteria: [] }] },
          sources: {
            '.gitignore': 'node_modules\nbuild\n',
            'go.mod': 'module example.com/m\n\ngo 1.22\n',
            'src/items.ts': '// @implements DS-1\nexport const item = 1;\n',
            'lib/items.go': 'package lib\n\n// @implements DS-1\nfunc Item() {}\n',
            // the generator is tested once for each language
            'test/a_test.go': 'package a\n\n// @verifies DS-1\nfunc TestEmit(t *testing.T) {}\n',
          },
        });
        write('build/g.json', goEvents('example.com/m/test', cases));
        return (await check()).split('\n').filter((line) => line.includes('✗')).map((line) => line.trim());
      };
      const cases: [string, 'pass' | 'fail' | 'skip'][] = [['TestEmit/ts', 'pass'], ['TestEmit/go', 'skip'], ['TestEmit', 'pass']];
      expect(await one('ts', cases)).toEqual([]);
      expect(await one('go', cases)).toEqual(['✗ RESULT-003 The test "TestEmit" failed or was skipped in go: it verifies DS-1 (test/a_test.go:4)']);
      // not told apart, the skip is one of the test
      expect(await one('ts', cases, null)).toEqual(['✗ RESULT-003 The test "TestEmit" failed or was skipped: it verifies DS-1 (test/a_test.go:4)']);
    });
  });
  describe('16. the ratios of the requirements', () => {
    const CRITERION = { description: 'd', verificationMethod: 'inspection' };
    /** `count` requirements, of which the first `implemented` have code, the first `tested` a test, and the last `inspected` are verified by inspection */
    const ratios = async (count: number, implemented: number, tested: number, inspected = 0, ssot: Record<string, unknown> = {}) => {
      output.length = 0;
      const ids = Array.from({ length: count }, (_, i) => `R-${i + 1}`);
      const list = (tag: string, of: string[], after: string) => (of.length === 0 ? 'export {};\n' : `// @${tag} ${of.join(', ')}\n${after}\n`);
      project({
        ssot,
        instances: { 'fr.yaml': ids.map((id, i) => ({ id, ...(i < count - inspected ? {} : { acceptanceCriteria: [{ ...CRITERION, id: `${id}-01` }] }) })) },
        sources: {
          '.gitignore': 'node_modules\n',
          'go/add.go': 'package add\n\n// @implements EXT-1\nfunc A() {}\n',
          'go/add_test.go': 'package add\n\n// @verifies EXT-1\nfunc TestA(t *testing.T) {}\n',
          'vendor/lib.js': 'export const lib = 1;\n',
          'src/a.ts': list('implements', ids.slice(0, implemented), 'export const a = 1;'),
          'test/a.test.ts': list('verifies', ids.slice(0, tested), "it('a', () => {});"),
        },
      });
      return /^ *(Of all .*)$/m.exec(await check())?.[1];
    };

    it('gives the number and the ratio of all requirements that have code, and that have a test (before the change, the numbers only)', async () => {
      expect(await ratios(3, 2, 1)).toBe('Of all 3 requirements, with code: 2 (66.6%); with a test: 1 (33.3%); verified otherwise than by a test (not counted as with a test): 0');
      expect(await ratios(4, 4, 4)).toContain('with code: 4 (100%); with a test: 4 (100%)');
      // without fragments, by the annotations of the sources
      output.length = 0;
      project({ rest: ANNOTATIONS });
      write('speckeeper.config.yaml', stringify({ ssot: { root: '.' }, ...ANNOTATIONS }));
      expect(await check()).toContain('Of all 1 requirements, with code: 0 (0%); with a test: 1 (100%)');
    });

    it('does not count a requirement verified otherwise than by a test as one with a test, and says their number', async () => {
      // R-3 and R-4 are verified by inspection; a test names R-1 to R-3
      expect(await ratios(4, 4, 2, 2)).toContain('with a test: 2 (50%); verified otherwise than by a test (not counted as with a test): 2');
      // a test that names it is a test of it
      expect(await ratios(4, 4, 3, 2)).toContain('with a test: 3 (75%); verified otherwise than by a test (not counted as with a test): 1');
    });

    it('never rounds up to all, or down to none, and divides nothing by no requirement', async () => {
      expect(await ratios(1000, 999, 1000)).toContain('with code: 999 (99.9%); with a test: 1000 (100%)');
      expect(await ratios(3000, 2999, 1)).toContain('with code: 2999 (99.9%); with a test: 1 (<0.1%)');
      expect(await ratios(2, 0, 0)).toContain('with code: 0 (0%); with a test: 0 (0%)');
      output.length = 0;
      project({ instances: { 'external.yaml': INSTANCES['external.yaml']! } });
      expect(await check()).toContain('Of all 0 requirements, with code: 0 (no ratio); with a test: 0 (no ratio); verified otherwise than by a test (not counted as with a test): 0');
    });
  });
  describe('18. the design items and the requirements, listed apart', () => {
    it('lists every design item and every requirement by its ID, each on the lines of its own kind', async () => {
      const requirements = ['FR-001', 'FR-002', 'FR-003'];
      const designs = ['DS-1', 'DS-2', 'DS-3'];
      project({
        ssot: results(),
        instances: {
          ...INSTANCES,
          'fr.yaml': requirements.map(requirement),
          // one with a passed result, one without a test and one that is verified by a review: each state has its list
          'design.yaml': [
            ...INSTANCES['design.yaml']!,
            design('DS-2', ['ts'], ['FR-002']),
            { ...design('DS-3', ['ts'], ['FR-003']), acceptanceCriteria: [{ id: 'DS-3-01', description: 'd', verificationMethod: 'review' }] },
          ],
        },
      });
      passingResults();
      const lines = (await check()).split('\n');
      const listed = (kind: string): string[] => {
        const found = lines.filter((line) => line.trim().startsWith(`Verification of ${kind}:`));
        expect(found, kind).toHaveLength(1);
        return found[0]!.match(/[A-Z]+-\d+/g) ?? [];
      };
      expect(listed('design items').sort()).toEqual(designs);
      expect(listed('requirements').sort()).toEqual(requirements);
    });
  });

  describe('4. without coverage', () => {
    it('reports none of the findings of the coverage and none of its lines, and ties the results for the requirements only', async () => {
      // in the coverage, DS-1 has no implementation in go, and DS-1-01 no result in ts
      project({ ssot: { results: RESULTS }, sources: { ...SOURCES, 'go/add.go': SOURCES['go/add.go']!.replace('@implements DS-1', '@implements DS-1-1') } });
      write('build/vitest.json', vitest('test/other.test.ts', [['orders', 'skipped']]));
      write('build/go.json', goEvents('example.com/m/go', [['TestAdd', 'pass']]));
      const text = await check();
      expect(text).not.toContain('Coverage');
      expect(text).toContain('Test results: 2 files, 2 results, tied to a test 1, tied to none 1');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });
  });
});
