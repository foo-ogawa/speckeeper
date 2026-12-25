/**
 * `speckeeper check` with the coverage by language (`coverage` of `ssot`) and the ties of the test results to the test fragments.
 *
 * Test design:
 *  - Question 1: is each result of a result file tied to the one test fragment that it is of? Source: the keys of the test results of the
 *    model (by language: the file and the title of the outer `describe` or `it` of Vitest and Jest, the `Package` and `TestX` of Go with its
 *    subtests, the module path of Rust, the module of Python); a result with a file is looked up in that file, one without in the test files
 *    of the `tests` of its entry; a name that ties to two fragments there is an error; a result that ties to none is counted, not failed; a
 *    child (`TestX/sub`, a nested `it`) counts for its outer fragment, which passes only when each of its results passed; a skip is no pass.
 *    Method: a git repository in a temporary folder with short TypeScript, Go, Rust and Python sources and tests, the JSON of Vitest, JUnit XML
 *    and the events of `go test -json`. Criterion: the line of the counts of the ties, and the error for two fragments of one name.
 *  - Question 2: are the design items, decisions, requirements and acceptance criteria covered, by language, in the modes markers and results?
 *    Source: in each language of `appliesTo.languages`, a design item or a decision has an implementation fragment that names it (that of a
 *    decision does not count for its design item) and a test that names it (in the mode results, one whose results all passed); a requirement,
 *    in each language of the design items derived from it that satisfy it, has an implementation fragment of one of them or of their decisions,
 *    and a test of it, of one of them or of their decisions; an acceptance criterion verified by test has a test that names it. The mode is the
 *    first line of the summary; a kind seen 0 times, and the mode results without a result file, fail. Method: the well-formed project passes in
 *    both modes; each rule is broken once. Criterion: the exit code 1, the error of the item with what it lacks, and the line of the kind with
 *    the counts and the unmet IDs.
 *  - Question 3: do the fragments of a glob with `targets` and the generated files count for the languages they stand for, and do the children
 *    of a test that name a language (`languageNames`) count for that language only? Method: a generator project whose sources are TypeScript
 *    and whose tests run once for each language. Criterion: a language whose children did not run, or failed, is not covered; the others are.
 *  - Question 4: without `coverage`, are the diagnostics as before? Method: the project that fails the coverage passes without the field and
 *    has none of its lines.
 *  - Question 5: is each result file read once, though both the results of the requirements and the coverage of the mode results use it?
 *    Source: the check reads a file once (the reading of the result files is `readTestReport`). Method: the reads of `readFileSync` of
 *    node:fs are counted, passed through unchanged. Criterion: one read of each result file.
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
  'go/add_test.go': ['package add', '', 'import "testing"', '', '// @verifies DS-1', 'func TestAdd(t *testing.T) {}', ''].join('\n'),
  'vendor/lib.js': 'export const lib = 1;\n',
};

const FRAGMENTS = [{ sources: ['src/**/*.ts', 'go/add.go'], tests: ['test/**/*.test.ts', 'go/*_test.go'] }];
const VENDORED = [{ files: ['vendor/**'], by: 'EXT-1' }];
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
  /** The JSON of Vitest for one test file: the result of the file and of each test (its full name) */
  const vitest = (file: string, cases: [string, Status][]) =>
    JSON.stringify({
      testResults: [{ name: join(directory, file), status: 'passed', assertionResults: cases.map(([fullName, status]) => ({ fullName, status })) }],
    });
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
    write('build/vitest.json', vitest('test/add.test.ts', [['add sums', 'passed'], ['orders', 'passed']]));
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
      write('build/vitest.json', vitest('test/add.test.ts', [['add sums', 'passed'], ['add nested deep', 'passed'], ['orders', 'passed']]));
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
          'rust/src/calc/mod.rs': '#[cfg(test)]\nmod tests {\n    // @verifies DS-1\n    #[test]\n    fn adds() {}\n}\n',
          'py/add.py': '# @implements DS-1\ndef add(a, b):\n    return a + b\n',
          'py/test_add.py': '# @verifies DS-1\ndef test_add():\n    pass\n',
        },
      });
      passingResults();
      write('build/rust.xml', junit([{ name: 'calc::tests::adds', classname: 'calc' }, { name: 'tests::adds', classname: 'calc' }]));
      write('build/py.xml', junit([{ name: 'test_add[1]', classname: 'py.test_add' }, { name: 'test_add', classname: 'other.test_add' }]));
      const text = await check();
      expect(text).toContain('Test results: 4 files, 7 results, tied to a test 5, tied to none 2');
      expect(text).toContain('Coverage of design items: ts 1/1, go 1/1, rust 1/1, python 1/1');
      expect(process.exitCode).toBeUndefined();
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

    it('fails a design item and its requirement without a test in one language; a test of an acceptance criterion does not count for its item', async () => {
      project({ ssot: markers, sources: { ...SOURCES, 'go/add_test.go': SOURCES['go/add_test.go']!.replace('@verifies DS-1', '@verifies FR-001-01') } });
      const text = await check();
      expect(text).toContain('The design item is not covered in go: no test');
      expect(text).toContain('The requirement is not covered in go: no test');
      expect(text).toContain('Coverage of design items: ts 1/1, go 0/1 (unmet: DS-1)');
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

    it('fails a requirement that no design item derived from it satisfies, and an acceptance criterion without a test', async () => {
      project({
        ssot: markers,
        instances: { ...INSTANCES, 'fr.yaml': [requirement('FR-001'), requirement('FR-002')], 'design.yaml': [...INSTANCES['design.yaml']!, design('DS-2', ['ts'], ['FR-002'], 'record')] },
        sources: { ...SOURCES, 'src/add.ts': `${SOURCES['src/add.ts']}\n// @implements DS-2\nexport const MAX = 3;\n`, 'test/add.test.ts': `${SOURCES['test/add.test.ts']}\n// @verifies DS-2\nit('max', () => {});\n` },
      });
      const text = await check();
      expect(text).toContain('The requirement applies to no language (no design item derived from it satisfies it)');
      expect(text).toContain('Coverage of requirements: ts 1/1, go 1/1, without a language 0/1 (unmet: FR-002)');
      // FR-002-01 and DS-2-01 have no test; the criterion FR-002-02 is verified by review
      expect(text).toContain('Coverage of acceptance criteria verified by test: 2/4 (unmet: FR-002-01, DS-2-01)');
      expect(text).not.toContain('FR-002-02');
      expect(process.exitCode).toBe(1);
    });

    it('fails a test whose result failed, and a test whose subtest failed', async () => {
      project({ ssot: results() });
      write('build/vitest.json', vitest('test/add.test.ts', [['add sums', 'passed'], ['add nested deep', 'failed'], ['orders', 'passed']]));
      write('build/go.json', goEvents('example.com/m/go', [['TestAdd/one', 'pass'], ['TestAdd/two', 'fail'], ['TestAdd', 'fail']]));
      const text = await check();
      expect(text).toContain('Coverage of design items: ts 0/1 (unmet: DS-1), go 0/1 (unmet: DS-1)');
      // the decision has its own test, which passed
      expect(text).toContain('Coverage of decisions: ts 1/1');
      expect(text).toContain('The acceptance criterion verified by test has no passing test');
      expect(process.exitCode).toBe(1);
    });

    it('fails a test that was only skipped, and a test without results', async () => {
      project({ ssot: results() });
      write('build/vitest.json', vitest('test/add.test.ts', [['add sums', 'passed'], ['orders', 'skipped']]));
      write('build/go.json', goEvents('example.com/m/go', [['TestOther', 'pass']]));
      const text = await check();
      expect(text).toContain('The decision is not covered in ts: no passing test');
      expect(text).toContain('The design item is not covered in go: no passing test');
      expect(text).toContain('Coverage of acceptance criteria verified by test: 1/2 (unmet: DS-1-01)');
      expect(process.exitCode).toBe(1);
    });

    it('fails the mode results without a result file', async () => {
      project({ ssot: results([]) });
      const text = await check();
      expect(text).toContain('The coverage of mode results has no test result file to read');
      expect(text).toContain('Coverage of design items: ts 0/1 (unmet: DS-1), go 0/1 (unmet: DS-1)');
      expect(process.exitCode).toBe(1);
    });

    it('fails a kind that was seen 0 times', async () => {
      project({
        ssot: markers,
        instances: { 'fr.yaml': INSTANCES['fr.yaml']!, 'design.yaml': INSTANCES['design.yaml']!, 'external.yaml': INSTANCES['external.yaml']! },
        sources: {
          ...SOURCES,
          'src/add.ts': SOURCES['src/add.ts']!.replace('@implements DS-1-1', '@implements DS-1'),
          'test/add.test.ts': SOURCES['test/add.test.ts']!.replace('@verifies DS-1-1, DS-1-01', '@verifies DS-1-01'),
        },
      });
      const text = await check();
      expect(text).toContain('No decision was seen for the coverage');
      expect(text).toContain('Coverage of decisions: none');
      expect(text).toContain('Coverage of design items: ts 1/1, go 1/1');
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
        ssot: { ...markers, generated: [{ files: ['gen/**'], by: 'DS-1' }] },
        sources: { ...SOURCES, 'go/add.go': SOURCES['go/add.go']!.replace('@implements DS-1', '@implements DS-1-1'), 'gen/out.go': '// Code generated by a tool. DO NOT EDIT.\npackage gen\n' },
      });
      const text = await check();
      expect(text).toContain('Coverage of design items: ts 1/1, go 1/1');
      expect(process.exitCode).toBeUndefined();
    });

    it('counts the children that name a language for that language with languageNames', async () => {
      generator(['ts', 'go'], results(['build/vitest.json'], names));
      emitResults([['emit ts', 'passed'], ['emit go', 'passed'], ['emit keeps the order', 'passed']]);
      const text = await check();
      expect(text).toContain('Coverage of design items: ts 1/1, go 1/1');
      expect(text).not.toContain('✗');
      expect(process.exitCode).toBeUndefined();
    });

    it('does not pass a language whose children did not run', async () => {
      generator(['ts', 'go'], results(['build/vitest.json'], names));
      emitResults([['emit ts', 'passed'], ['emit keeps the order', 'passed']]);
      const text = await check();
      expect(text).toContain('The design item is not covered in go: no passing test');
      expect(text).toContain('Coverage of design items: ts 1/1, go 0/1 (unmet: DS-1)');
      expect(process.exitCode).toBe(1);
    });

    it('does not pass a language whose child failed, and passes the other', async () => {
      generator(['ts', 'go'], results(['build/vitest.json'], names));
      emitResults([['emit ts', 'passed'], ['emit go', 'failed'], ['emit keeps the order', 'passed']]);
      const text = await check();
      expect(text).toContain('Coverage of design items: ts 1/1, go 0/1 (unmet: DS-1)');
      expect(process.exitCode).toBe(1);
    });

    it('fails each language for a failed child that names no language', async () => {
      generator(['ts', 'go'], results(['build/vitest.json'], names));
      emitResults([['emit ts', 'passed'], ['emit go', 'passed'], ['emit keeps the order', 'failed']]);
      const text = await check();
      expect(text).toContain('Coverage of design items: ts 0/1 (unmet: DS-1), go 0/1 (unmet: DS-1)');
      expect(process.exitCode).toBe(1);
    });

    it('counts a test for each of its languages without languageNames', async () => {
      generator(['ts', 'go'], results(['build/vitest.json']));
      emitResults([['emit ts', 'passed'], ['emit keeps the order', 'passed']]);
      const text = await check();
      expect(text).toContain('Coverage of design items: ts 1/1, go 1/1');
      expect(process.exitCode).toBeUndefined();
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
