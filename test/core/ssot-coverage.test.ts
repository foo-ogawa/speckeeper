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

describe('check: the coverage by language and the ties of the test results', { timeout: 180_000 }, () => {
  let directory: string;
  let output: string[];

  const write = (path: string, content: string) => {
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), content);
  };
  const project = (options: { ssot?: Record<string, unknown>; instances?: Record<string, object[]>; sources?: Record<string, string> } = {}) => {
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
    write('speckeeper.config.yaml', stringify({ ssot: { root: '.', fragments: FRAGMENTS, vendored: VENDORED, ...options.ssot } }));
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

    it('counts the results that tie to no fragment without failing: another file, another package, another name', async () => {
      project({ ssot: results() });
      write(
        'build/vitest.json',
        JSON.stringify({
          testResults: [
            { name: join(directory, 'test/add.test.ts'), status: 'passed', assertionResults: [{ fullName: 'add sums', status: 'passed' }, { fullName: 'orders', status: 'passed' }, { fullName: 'unknown', status: 'failed' }] },
            { name: join(directory, 'test/other.test.ts'), status: 'passed', assertionResults: [{ fullName: 'add sums', status: 'passed' }] },
          ],
        }),
      );
      write('build/go.json', goEvents('example.com/m/go', [['TestAdd', 'pass']]) + '\n' + goEvents('example.com/other', [['TestAdd', 'fail']]));
      const text = await check();
      expect(text).toContain('Test results: 2 files, 6 results, tied to a test 3, tied to none 3');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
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
          "describe('配列の往復', () => {",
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
        // 配列の往復 > ts passed, map > ts failed, ts passed
        expect(text).toContain('Coverage of design items: ts 1/1');
        expect(text).toContain('Coverage of decisions: ts 0/1 (unmet: DS-1-1)');
        expect(text).toContain('The decision is not covered in ts: no passing test');
        expect(text).toContain('Coverage of requirements: ts 1/1');
        expect(text).toContain('Coverage of acceptance criteria verified by test: 2/2');
      };

      it('ties a testcase of JUnit by the names of the testsuite elements around it, to the fragment of the outermost', async () => {
        nested('build/ts.xml');
        write(
          'build/ts.xml',
          '<?xml version="1.0"?>\n<testsuites name="run"><testsuite name="test/nested.test.ts">' +
            '<testsuite name="配列の往復"><testcase name="ts"/></testsuite>' +
            '<testsuite name="map"><testcase name="ts"><failure/></testcase></testsuite>' +
            '<testcase name="ts"/></testsuite></testsuites>',
        );
        expectTies(await check());
      });

      it('ties a result of Vitest by its ancestorTitles and its title the same way', async () => {
        nested('build/vitest.json');
        write('build/vitest.json', vitest('test/nested.test.ts', [['配列の往復 > ts', 'passed'], ['map > ts', 'failed'], ['ts', 'passed']]));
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
      expect(text).not.toContain('FR-002-02');
      expect(process.exitCode).toBe(1);
    });

    it('fails a test whose result failed, and a test whose subtest failed', async () => {
      project({ ssot: results() });
      write('build/vitest.json', vitest('test/add.test.ts', [['add > sums', 'passed'], ['add > nested > deep', 'failed'], ['orders', 'passed']]));
      write('build/go.json', goEvents('example.com/m/go', [['TestAdd/one', 'pass'], ['TestAdd/two', 'fail'], ['TestAdd', 'fail']]));
      const text = await check();
      // in ts the passing test orders names DS-1-01, the criterion of DS-1, so it is a test of DS-1 too; the failed add counts for none
      expect(text).toContain('Coverage of design items: ts 1/1, go 0/1 (unmet: DS-1)');
      expect(text).toContain('The acceptance criterion verified by test is not covered in ts: no passing test');
      // the decision has its own test, which passed
      expect(text).toContain('Coverage of decisions: ts 1/1');
      expect(text).toContain('The acceptance criterion verified by test is not covered in go: no passing test');
      expect(process.exitCode).toBe(1);
    });

    it('fails a test that was only skipped, and a test without results', async () => {
      project({ ssot: results() });
      write('build/vitest.json', vitest('test/add.test.ts', [['add > sums', 'passed'], ['orders', 'skipped']]));
      write('build/go.json', goEvents('example.com/m/go', [['TestOther', 'pass']]));
      const text = await check();
      expect(text).toContain('The decision is not covered in ts: no passing test');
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
      expect(text).toContain('The acceptance criterion verified by test is not covered in php: no passing test');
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
      'design.yaml': [...INSTANCES['design.yaml']!, untested('DS-W', ['file']), untested('DS-D', ['doc']), untested('DS-B', ['ts', 'file']), design('DS-T', ['file'], ['FR-001'])],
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
  describe('4. without coverage', () => {
    it('reports none of the findings of the coverage and none of its lines', async () => {
      project({ ssot: { results: RESULTS }, sources: { ...SOURCES, 'go/add.go': SOURCES['go/add.go']!.replace('@implements DS-1', '@implements DS-1-1') } });
      write('build/vitest.json', vitest('test/add.test.ts', [['orders', 'skipped']]));
      write('build/go.json', goEvents('example.com/m/go', [['TestAdd', 'pass']]));
      const text = await check();
      expect(text).not.toContain('Coverage');
      expect(text).not.toContain('Test results:');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });
  });
});
