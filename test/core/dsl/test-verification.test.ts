/**
 * COMMON-107-04: core provides the test verification common logic — test file
 * search, spec ID reference check and test result parsing — driven by a test
 * file path.
 *
 * Uses real files on disk, so the search and the reads actually run.
 *
 * Test design of the result formats of go test -json and node:test:
 *  - Question: are the pass, fail and skip events of the tests in the output of `go test -json` read, with a skip not counted as a
 *    pass, and is a file that is no such stream reported as not found? Source: the result formats that the SSOT check reads (the
 *    JSON of Vitest and Jest, JUnit XML, go test -json, the JUnit of node:test). Method: a stream that `go test -json` printed for a
 *    package of three tests (one with a subtest, one failing, one skipped), with its output events; a broken stream and an empty
 *    file. Criterion: the IDs of the passing, failing and skipped tests are passed, failed and failed; the broken and empty files are
 *    not found. Without the reader of the stream the file is not JSON and every ID is not found.
 *  - Question: does the JUnit reader name the IDs of the titles that node:test writes (`--test-reporter=junit`), whose names are no
 *    function names? Source: as above. Method: a report that node:test printed for a describe block of a passing and a skipped test,
 *    a failing test and a todo test. Criterion: the IDs in the titles are classified; an ID that is only the beginning of a longer ID
 *    in a title is not found. Without the title match of JUnit every ID is not found.
 *  - Question: does each result give the names of the suites around it and its own (its path), the same way for each format that nests
 *    suites? Source: the coverage ties a result by its path (`ancestorTitles` and `title` of Vitest and Jest, the `testsuite` elements
 *    around a `testcase` of JUnit). Method: the reports above, nested `testsuite` elements and a result of Vitest with `ancestorTitles`.
 *    Criterion: the path, outermost first; without the reading of the suites the path holds the name only.
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import {
  verifyTests,
  findTestFiles,
  parseTestResults,
  readTestReport,
  summarizeTestReport,
} from '../../../src/core/dsl/test-verification.js';

let tempDir: string;

const ORDERS_TEST = `describe('FR-001: order placement', () => {
  it('FR-001-01 stores the order', () => {});
  it('rejects an empty cart', () => {});
});
`;

const SHIPPING_TEST = `describe('FR-002: shipping', () => {
  it('FR-002-01 picks the cheapest carrier', () => {});
});
`;

const RESULT_JSON = JSON.stringify({
  testResults: [
    {
      name: 'test/orders.test.ts',
      status: 'passed',
      assertionResults: [
        { fullName: 'FR-001: order placement > FR-001-01 stores the order', status: 'passed' },
      ],
    },
    {
      name: 'test/shipping.test.ts',
      status: 'failed',
      assertionResults: [
        { fullName: 'FR-002: shipping > FR-002-01 picks the cheapest carrier', status: 'failed' },
      ],
    },
  ],
});

beforeEach(() => {
  tempDir = mkdtempSync(join(tmpdir(), 'speckeeper-testverify-'));
  mkdirSync(join(tempDir, 'test'));
  writeFileSync(join(tempDir, 'test', 'orders.test.ts'), ORDERS_TEST);
  writeFileSync(join(tempDir, 'test', 'shipping.test.ts'), SHIPPING_TEST);
  writeFileSync(join(tempDir, 'results.json'), RESULT_JSON);
});

afterEach(() => {
  rmSync(tempDir, { recursive: true, force: true });
});

// @verifies COMMON-107-04
describe('COMMON-107, COMMON-107-04: core-provided test verification common logic', () => {
  it('COMMON-107-04 finds the test files, checks spec ID references and parses results from the test file path', () => {
    const result = verifyTests({
      path: 'test/*.test.ts',
      specIds: ['FR-001', 'FR-002', 'FR-003'],
      testCasePatterns: [
        { acceptanceCriteriaId: 'FR-001-01', pattern: 'FR-001-01 stores the order' },
        { acceptanceCriteriaId: 'FR-003-01', pattern: 'FR-003-01 never written' },
      ],
      resultPath: 'results.json',
      basePath: tempDir,
    });

    // test file search
    expect(result.files).toEqual(['test/orders.test.ts', 'test/shipping.test.ts']);

    // spec ID reference check: FR-001 is named in a describe title, FR-003 nowhere
    expect(result.mentionedSpecIds).toEqual(['FR-001', 'FR-002']);
    expect(result.unmentionedSpecIds).toEqual(['FR-003']);

    // test case patterns
    expect(result.matchedPatterns.map(p => p.acceptanceCriteriaId)).toEqual(['FR-001-01']);
    expect(result.unmatchedPatterns.map(p => p.acceptanceCriteriaId)).toEqual(['FR-003-01']);

    // test result parsing
    expect(result.results).toEqual({
      found: true,
      passed: ['FR-001'],
      failed: ['FR-002'],
      notFound: ['FR-003'],
    });
  });

  it('COMMON-107-04 reports nothing verified when the path matches no test file', () => {
    const result = verifyTests({
      path: 'test/missing/*.test.ts',
      specIds: ['FR-001'],
      testCasePatterns: [{ acceptanceCriteriaId: 'FR-001-01', pattern: 'anything' }],
      basePath: tempDir,
    });

    expect(result.files).toEqual([]);
    expect(result.mentionedSpecIds).toEqual([]);
    expect(result.unmentionedSpecIds).toEqual(['FR-001']);
    expect(result.unmatchedPatterns).toHaveLength(1);
    expect(result.results).toBeUndefined();
  });

  it('COMMON-107-04 reports an unreadable result file as not found rather than as a pass', () => {
    const missing = parseTestResults(join(tempDir, 'no-such-results.json'), ['FR-001']);
    expect(missing).toEqual({ found: false, passed: [], failed: [], notFound: ['FR-001'] });

    writeFileSync(join(tempDir, 'broken.json'), '{ not json');
    const broken = parseTestResults(join(tempDir, 'broken.json'), ['FR-001']);
    expect(broken).toEqual({ found: false, passed: [], failed: [], notFound: ['FR-001'] });
  });

  it('COMMON-107-04 only counts a spec ID named inside a test title', () => {
    writeFileSync(
      join(tempDir, 'test', 'comment.test.ts'),
      "// FR-900 is only mentioned in a comment\ndescribe('unrelated', () => {});\n",
    );

    const result = verifyTests({
      path: 'test/comment.test.ts',
      specIds: ['FR-900'],
      basePath: tempDir,
    });

    expect(result.unmentionedSpecIds).toEqual(['FR-900']);
  });

  it('COMMON-107-04 expands a glob into a stable file list', () => {
    expect(findTestFiles('test/*.test.ts', tempDir)).toEqual([
      'test/orders.test.ts',
      'test/shipping.test.ts',
    ]);
  });
});

// @verifies COMMON-107-04
describe('COMMON-107-04: a spec ID is not confused with a longer ID', () => {
  const testFile = (titles: string[]) => {
    writeFileSync(join(tempDir, 'test', 'ids.test.ts'), titles.map(t => `it('${t}', () => {});\n`).join(''));
    return (specIds: string[]) => verifyTests({ path: 'test/ids.test.ts', specIds, basePath: tempDir }).mentionedSpecIds;
  };
  const results = (testResults: unknown[], specIds: string[]) => {
    writeFileSync(join(tempDir, 'ids.json'), JSON.stringify({ testResults }));
    return parseTestResults(join(tempDir, 'ids.json'), specIds);
  };

  it('COMMON-107-04 does not take FR-10, FR-1.2 or FR-1-01 in a title for FR-1', () => {
    const named = testFile(['FR-10 works', 'FR-1.2 works', 'FR-1-01 works', 'XFR-1 works']);

    expect(named(['FR-1', 'FR-10', 'FR-1.2', 'FR-1-01'])).toEqual(['FR-10', 'FR-1.2', 'FR-1-01']);
  });

  it.each(['FR-1 works', '(FR-1) works', 'FR-1: works', 'covers FR-1.', 'FR-1の注文', '[FR-1, FR-2]'])(
    'COMMON-107-04 finds FR-1 in the title "%s"',
    title => {
      expect(testFile([title])(['FR-1'])).toEqual(['FR-1']);
    },
  );

  it('COMMON-107-04 does not take the result of FR-10 or FR-1.2 for FR-1', () => {
    const summary = results(
      [
        { name: '/p/test/FR-10.test.ts', status: 'passed', assertionResults: [{ fullName: 'FR-10 works', status: 'passed' }] },
        { name: '/p/test/FR-1.2.test.ts', status: 'passed', assertionResults: [{ fullName: 'FR-1.2 works', status: 'passed' }] },
        { name: '/p/test/FR-1-01.test.ts', status: 'passed', assertionResults: [] },
      ],
      ['FR-1', 'FR-10', 'FR-1.2'],
    );

    expect(summary.notFound).toEqual(['FR-1']);
    expect(summary.passed).toEqual(['FR-10', 'FR-1.2']);
  });

  it.each(['auth-FR-001.test.ts', 'FR-001-login.test.ts', 'FR-001.test.ts', 'auth_FR-001_login.test.ts'])(
    'COMMON-107-04 takes the result file %s for FR-001',
    file => {
      expect(results([{ name: `/p/test/${file}`, status: 'passed' }], ['FR-001']).passed).toEqual(['FR-001']);
    },
  );
});

// @verifies COMMON-107-04
describe('COMMON-107-04: native annotations and JUnit XML', () => {
  it.each([
    ['order_test.go', '//', 'Test_FR_001__ok/count=2', 'Test_FR_001__rejects_empty'],
    ['order.rs', '//', 'order::test_fr_001__ok', 'order::test_fr_001__rejects_empty'],
    ['test_order.py', '#', 'test_fr_001[valid]', 'test_fr_001[empty]'],
    ['OrderTest.php', '//', 'test_fr_001 with data set #0', 'test_fr_001 with data set #1'],
  ])('keeps exact IDs and aggregates all cases in %s', (path, comment, good, bad) => {
    const specIds = ['FR-001', 'FR-001-01', 'FR-0010', 'FR-002'];
    writeFileSync(join(tempDir, path), `${comment} @verifies FR-001-01, FR-0010\n${comment} @verifies FR-001\n`);
    writeFileSync(join(tempDir, 'report.xml'), `<testsuites><testsuite>
      <testcase name="${bad}"><failure/></testcase><testcase name="${good}"/>
      <testcase name="test_fr_001_01"/><testcase name="test_fr_0010"/>
      <testcase name="test_fr_002_extra"/><testcase name="test_fr_002.other"/>
    </testsuite></testsuites>`);
    const result = verifyTests({ path, specIds, resultPath: 'report.xml', basePath: tempDir });
    expect(result.mentionedSpecIds).toEqual(specIds.slice(0, 3));
    expect(result.unmentionedSpecIds).toEqual(['FR-002']);
    expect(result.results).toEqual({ found: true, passed: ['FR-001-01', 'FR-0010'], failed: ['FR-001'], notFound: ['FR-002'] });
    writeFileSync(join(tempDir, path), `${comment} @verifies FR-001-01, FR-0010`);
    expect(verifyTests({ path, specIds, basePath: tempDir }).unmentionedSpecIds).toContain('FR-001');
  });

  it('does not pass ambiguous, missing, skipped or erroneous cases', () => {
    const path = join(tempDir, 'report.xml');
    const ids = ['FR-001', 'FR_001', 'FR-002', 'FR-003', 'FR-004'];
    writeFileSync(path, `<testsuite>
      <testcase name="test_fr_001"/><testcase name="test_fr_002"><skipped/></testcase>
      <testcase name="test_fr_003"><error/></testcase><testcase name="test_fr_0040"/>
    </testsuite>`);
    expect(parseTestResults(path, ids)).toEqual({
      found: true, passed: [], failed: ['FR-002', 'FR-003'], notFound: ['FR-001', 'FR_001', 'FR-004'],
    });
    writeFileSync(path, '<testsuite><testcase name="test_fr_004"/>');
    expect(parseTestResults(path, ids)).toEqual({ found: false, passed: [], failed: [], notFound: ids });
  });
});

// @verifies COMMON-107-04
it('COMMON-107-04 counts a failure even when the test prefix differs in case', () => {
  const path = join(tempDir, 'mixed.xml');
  writeFileSync(path, `<testsuite>
    <testcase name="Test_FR_001"/>
    <testcase name="TEST_fr_001__rejects_empty"><failure/></testcase>
  </testsuite>`);
  expect(parseTestResults(path, ['FR-001'])).toEqual({
    found: true, passed: [], failed: ['FR-001'], notFound: [],
  });
});

// @verifies COMMON-107-04
describe('COMMON-107-04: the events of go test -json', () => {
  // As `go test -json` prints it for a package of three tests; the output events are kept, the times shortened.
  const STREAM = [
    { Action: 'start', Package: 'example.com/orders' },
    { Action: 'run', Package: 'example.com/orders', Test: 'Test_FR_001__stores' },
    { Action: 'output', Package: 'example.com/orders', Test: 'Test_FR_001__stores', Output: '=== RUN   Test_FR_001__stores\n' },
    { Action: 'run', Package: 'example.com/orders', Test: 'Test_FR_001__stores/count=2' },
    { Action: 'pass', Package: 'example.com/orders', Test: 'Test_FR_001__stores/count=2', Elapsed: 0 },
    { Action: 'pass', Package: 'example.com/orders', Test: 'Test_FR_001__stores', Elapsed: 0 },
    { Action: 'run', Package: 'example.com/orders', Test: 'Test_FR_002' },
    { Action: 'output', Package: 'example.com/orders', Test: 'Test_FR_002', Output: '    orders_test.go:9: no\n' },
    { Action: 'fail', Package: 'example.com/orders', Test: 'Test_FR_002', Elapsed: 0 },
    { Action: 'run', Package: 'example.com/orders', Test: 'Test_FR_003' },
    { Action: 'skip', Package: 'example.com/orders', Test: 'Test_FR_003', Elapsed: 0 },
    { Action: 'output', Package: 'example.com/orders', Output: 'FAIL\n' },
    { Action: 'fail', Package: 'example.com/orders', Elapsed: 0.003 },
  ].map(event => JSON.stringify({ Time: '2026-01-01T00:00:00Z', ...event })).join('\n') + '\n';

  it('COMMON-107-04 classifies the passing, failing and skipped tests, and does not count a skip as a pass', () => {
    const path = join(tempDir, 'go-test.json');
    writeFileSync(path, STREAM);

    expect(parseTestResults(path, ['FR-001', 'FR-002', 'FR-003', 'FR-004'])).toEqual({
      found: true, passed: ['FR-001'], failed: ['FR-002', 'FR-003'], notFound: ['FR-004'],
    });
    // The final events of the tests and of the package are results (the one of the package names no test); the output events are not.
    expect(readTestReport(path)).toEqual({
      format: 'go',
      cases: [
        { name: 'Test_FR_001__stores/count=2', path: ['Test_FR_001__stores/count=2'], suite: 'example.com/orders', passed: true },
        { name: 'Test_FR_001__stores', path: ['Test_FR_001__stores'], suite: 'example.com/orders', passed: true },
        { name: 'Test_FR_002', path: ['Test_FR_002'], suite: 'example.com/orders', passed: false },
        { name: 'Test_FR_003', path: ['Test_FR_003'], suite: 'example.com/orders', passed: false, skipped: true },
        { suite: 'example.com/orders', passed: false },
      ],
    });
  });

  it('COMMON-107-04 fails the ID when a subtest fails, though its parent is read first', () => {
    const path = join(tempDir, 'go-test.json');
    writeFileSync(path, [
      { Action: 'pass', Package: 'p', Test: 'Test_FR_001__ok' },
      { Action: 'fail', Package: 'p', Test: 'Test_FR_001__ok/empty' },
    ].map(event => JSON.stringify(event)).join('\n'));

    expect(parseTestResults(path, ['FR-001']).failed).toEqual(['FR-001']);
  });

  it.each([
    ['a stream with a line that is not JSON', `${STREAM}panic: build failed\n`],
    ['a stream of objects that are not events', '{"Test":"Test_FR_001"}\n{"Test":"Test_FR_002"}\n'],
    ['an empty file', ''],
  ])('COMMON-107-04 reports %s as not found', (_, text) => {
    const path = join(tempDir, 'go-test.json');
    writeFileSync(path, text);

    expect(parseTestResults(path, ['FR-001'])).toEqual({ found: false, passed: [], failed: [], notFound: ['FR-001'] });
  });
});

// @verifies COMMON-107-04
describe('COMMON-107-04: the JUnit report of node:test', () => {
  // As `node --test --test-reporter=junit` prints it (the stack of the failure shortened, the path made up).
  const REPORT = `<?xml version="1.0" encoding="utf-8"?>
<testsuites>
	<testsuite name="FR-001 orders" time="0.000724" disabled="0" errors="0" tests="2" failures="0" skipped="1" timestamp="2026-01-01T00:00:00.000Z" hostname="host">
		<testcase name="FR-001-01 stores the order" time="0.000213" classname="FR-001 orders" file="/p/test/orders.test.mjs"/>
		<testcase name="FR-001-02 rejects" time="0.000041" classname="FR-001 orders" file="/p/test/orders.test.mjs">
			<skipped type="skipped" message="later"/>
		</testcase>
	</testsuite>
	<testcase name="FR-002 ships" time="0.000075" classname="test" file="/p/test/orders.test.mjs" failure="no">
		<failure type="testCodeFailure" message="no">
[Error [ERR_TEST_FAILURE]: no] { code: 'ERR_TEST_FAILURE' }
		</failure>
	</testcase>
	<testcase name="FR-003 todo" time="0.000033" classname="test" file="/p/test/orders.test.mjs">
		<skipped type="todo" message="true"/>
	</testcase>
	<!-- tests 4 -->
	<!-- pass 1 -->
</testsuites>
`;

  it('COMMON-107-04 classifies the IDs in the titles, and a skip and a todo are no pass', () => {
    const path = join(tempDir, 'node-test.xml');
    writeFileSync(path, REPORT);

    // FR-001 is the title of the describe block (the classname), which names no result; FR-0010 is not in FR-001-01.
    expect(parseTestResults(path, ['FR-001', 'FR-001-01', 'FR-001-02', 'FR-002', 'FR-003', 'FR-0010'])).toEqual({
      found: true, passed: ['FR-001-01'], failed: ['FR-001-02', 'FR-002', 'FR-003'], notFound: ['FR-001', 'FR-0010'],
    });
  });

  it('COMMON-107-04 gives the file, the classname, the name and the names of the testsuite elements around each test case', () => {
    const path = join(tempDir, 'node-test.xml');
    writeFileSync(path, REPORT);

    expect(readTestReport(path)).toEqual({
      format: 'junit',
      cases: [
        { name: 'FR-001-01 stores the order', path: ['FR-001 orders', 'FR-001-01 stores the order'], file: '/p/test/orders.test.mjs', suite: 'FR-001 orders', passed: true },
        { name: 'FR-001-02 rejects', path: ['FR-001 orders', 'FR-001-02 rejects'], file: '/p/test/orders.test.mjs', suite: 'FR-001 orders', passed: false, skipped: true },
        { name: 'FR-002 ships', path: ['FR-002 ships'], file: '/p/test/orders.test.mjs', suite: 'test', passed: false, reason: 'no' },
        { name: 'FR-003 todo', path: ['FR-003 todo'], file: '/p/test/orders.test.mjs', suite: 'test', passed: false, skipped: true },
      ],
    });
  });

  it('COMMON-107-04 gives the names of nested testsuite elements, outermost first, and leaves out a testsuite without a name', () => {
    const path = join(tempDir, 'nested.xml');
    writeFileSync(path, '<testsuites name="run"><testsuite><testsuite name="a"><testsuite name="b"><testcase name="t"/></testsuite></testsuite><testcase name="u"/></testsuite></testsuites>');

    expect(readTestReport(path).cases.map((result) => result.path)).toEqual([['a', 'b', 't'], ['u']]);
  });
});

// Test design of what a runner takes for no failure:
//  - Question: is the failure of a test that is still to be done (node:test writes `skipped` and `failure`), and the status `focused` or `skipped` of
//    a file of Jest, told from a failure, while the IDs that they name are no passed ones, as in 0.21.1? Source: the reports of node:test 24
//    and `formatTestResults` of Jest; the outcome of the IDs in 0.21.1. Method: such reports, and the ones of real failures. Criterion: `skipped`
//    of each result, and the lists of parseTestResults.
// @verifies COMMON-107-04
describe('COMMON-107-04: a result that is no failure of the run', () => {
  const read = (name: string, content: string, ids: string[]) => {
    const path = join(tempDir, name);
    writeFileSync(path, content);
    const { passed, failed, notFound } = parseTestResults(path, ids);
    return { cases: readTestReport(path).cases.map((result) => [result.passed, result.skipped === true, result.reason]), passed, failed, notFound };
  };

  it('COMMON-107-04 takes the failure of a test to be done of node:test for a skip, and one after another skip for a failure', () => {
    const testcase = (inner: string) => `<testsuites><testcase name="test_fr_001">${inner}</testcase></testsuites>`;
    const no = { passed: [], failed: ['FR-001'], notFound: [] };
    expect(read('todo.xml', testcase('<skipped type="todo" message="later"/><failure message="1 == 2">x</failure>'), ['FR-001'])).toEqual({ cases: [[false, true, undefined]], ...no });
    // pytest: a test that was skipped and whose teardown failed
    expect(read('error.xml', testcase('<skipped type="pytest.skip" message="s"/><error><![CDATA[\n  boom\nmore]]></error>'), ['FR-001'])).toEqual({ cases: [[false, false, 'boom']], ...no });
    // the mark is of its test case only
    const two = '<testsuites><testcase name="a"><skipped type="todo"/></testcase><testcase name="test_fr_001"><skipped/><failure message="m"/></testcase></testsuites>';
    expect(read('two.xml', two, ['FR-001'])).toEqual({ cases: [[false, true, undefined], [false, false, 'm']], ...no });
  });

  it('COMMON-107-04 takes only the status failed of Vitest and Jest for a failure, and only passed for a pass', () => {
    const report = (status: string) => JSON.stringify({ testResults: [{ name: 'FR-001.test.ts', status, message: 'why', assertionResults: [{ fullName: 'FR-002 ships', status }] }] });
    for (const status of ['focused', 'skipped', 'pending', 'todo', 'failed']) {
      const results = read('v.json', report(status), ['FR-001', 'FR-002']);
      expect([status, results]).toEqual([status, {
        cases: [[false, status !== 'failed', status === 'failed' ? 'why' : undefined], [false, status !== 'failed', undefined]],
        passed: [], failed: ['FR-001', 'FR-002'], notFound: [],
      }]);
    }
  });
});

// @verifies COMMON-107-04
it('COMMON-107-04 gives a result of a whole file and the results of its tests from the JSON of Vitest', () => {
  expect(readTestReport(join(tempDir, 'results.json')).cases).toEqual([
    { file: 'test/orders.test.ts', passed: true },
    { file: 'test/orders.test.ts', name: 'FR-001: order placement > FR-001-01 stores the order', path: ['FR-001: order placement > FR-001-01 stores the order'], passed: true },
    { file: 'test/shipping.test.ts', passed: false },
    { file: 'test/shipping.test.ts', name: 'FR-002: shipping > FR-002-01 picks the cheapest carrier', path: ['FR-002: shipping > FR-002-01 picks the cheapest carrier'], passed: false },
  ]);
});

// @verifies COMMON-107-04
it('COMMON-107-04 gives the ancestorTitles and the title of a test of the JSON of Vitest as its path, its full name as its name', () => {
  const path = join(tempDir, 'nested.json');
  writeFileSync(path, JSON.stringify({
    testResults: [{ name: 'test/a.test.ts', status: 'passed', assertionResults: [{ ancestorTitles: ['a', 'b'], title: 't', fullName: 'a b t', status: 'passed' }] }],
  }));

  expect(readTestReport(path).cases[1]).toEqual({ file: 'test/a.test.ts', name: 'a b t', path: ['a', 'b', 't'], titled: true, passed: true });
});

// Test design of many IDs:
//  - Question: does a title name the IDs that stand in it, each within its boundaries, and does the time to read the titles not grow with the
//    number of IDs? Source: the boundaries of src/core/spec-id.ts; a report of 10,000 results took 4 seconds with 4,000 IDs, each of which was looked
//    for in each title. Method: titles with IDs that begin with another ID; the same titles read with 40 and with 4,000 IDs. Criterion: the IDs
//    of each title; the time with 100 times the IDs is no multiple of that order.
// @verifies COMMON-107-04
describe('COMMON-107-04: the IDs in the titles, among many IDs', () => {
  const report = (names: string[], format: 'json' | 'junit' = 'json') => ({ format, cases: names.map((name) => ({ name, path: [name], passed: true })) });

  it('COMMON-107-04 names each ID within its boundaries, and no ID that is a part of a longer one', () => {
    const ids = ['DS-1', 'DS-1-1', 'DS-1-1-01', 'DS-10', 'DS-1.2', 'DS_1', '要件-1', 'a.b', 'x y'];
    const cases: [string, string[]][] = [
      ['DS-1 adds', ['DS-1']],
      ['(DS-1-1) and DS-1-1-01.', ['DS-1-1', 'DS-1-1-01']],
      ['DS-1-2, DS-100, ADS-1, xDS-1', []],
      ['DS-1.2 is not DS-1', ['DS-1', 'DS-1.2']],
      ['DS-1.3', []],
      ['DS-1. It ends a sentence', ['DS-1']],
      ['_DS_1_ DS-10', ['DS-10', 'DS_1']],
      ['ds-1 in lower case', []],
      ['要件-1を満たす', ['要件-1']],
      ['a.b.c and x y', ['a.b', 'x y']],
    ];
    for (const [title, found] of cases) expect([title, summarizeTestReport(report([title]), ids).passed.sort()]).toEqual([title, [...found].sort()]);
  });

  it('COMMON-107-04 reads the titles in a time that does not grow with the number of IDs', () => {
    const titles = Array.from({ length: 3000 }, (_, i) => `the store keeps the order ${i} of DS-${i % 40} (case ${i})`);
    const time = (count: number, format: 'json' | 'junit') => {
      const ids = Array.from({ length: count }, (_, i) => `DS-${i}`);
      const times = Array.from({ length: 3 }, () => {
        const started = performance.now();
        expect(summarizeTestReport(report(titles, format), ids).passed).toHaveLength(40);
        return performance.now() - started;
      });
      return Math.min(...times);
    };
    for (const format of ['json', 'junit'] as const) expect(time(4000, format)).toBeLessThan(15 * time(40, format) + 50);
  });
});

// Test design of the parts that a runner adds to a name:
//  - Question: does an ID in the arguments, a subtest or a data set of a test count as a test of the ID? Source: the naming rules of the
//    README (module paths, subtests, arguments and data sets are left out). Method: names as pytest 9, `go test -json`, PHPUnit, cargo
//    nextest, node:test, bats and the JUnit of Vitest write them. Criterion: only the ID of the function or of the title is a result.
// @verifies COMMON-107-04
describe('COMMON-107-04: the parts that a runner adds to the name of a test name no ID', () => {
  const ids = ['FR-001', 'FR-002', 'FR_009'];
  const escaped = (name: string) => name.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  const junit = (...cases: [name: string, outcome?: 'failure' | 'skipped'][]) => {
    const path = join(tempDir, 'names.xml');
    writeFileSync(path, `<testsuite>${cases.map(([name, outcome]) => `<testcase name="${escaped(name)}">${outcome ? `<${outcome}/>` : ''}</testcase>`).join('')}</testsuite>`);
    const { passed, failed } = parseTestResults(path, ids);
    return { passed, failed };
  };
  const go = (name: string) => {
    const path = join(tempDir, 'names.json');
    writeFileSync(path, `${JSON.stringify({ Action: 'run', Test: name })}\n${JSON.stringify({ Action: 'pass', Test: name })}\n`);
    return parseTestResults(path, ids).passed;
  };

  it.each([
    'test_login[FR-001]', 'test_login[FR-001 works a/b]', 'test_login[x[FR-001]]', 'test_login[a b-FR-001]',
    'TestLogin/FR-001', 'TestLogin/FR-001/deep', 'TestLogin/[FR-001]', 'TestLogin/a[FR-001]',
    'testLogin with data set "FR-001"', 'testLogin with data set "FR-001 works a/b"', 'testLogin with data set #0 (\'FR-001\')',
    'it logs in with data set "FR-001"', 'FR-001::test_login', 'test_FR_009_extra', 'order::test_FR_009_extra',
  ])('COMMON-107-04 %s is a result of no ID', (name) => {
    expect(junit([name])).toEqual({ passed: [], failed: [] });
  });

  it.each(['TestLogin/FR-001', 'TestLogin/FR-001/FR-002_deep', 'TestLogin/[FR-001]'])('COMMON-107-04 %s of go test -json is a result of no ID', (name) => {
    expect(go(name)).toEqual([]);
  });

  it.each([
    'FR-001', '[FR-001]', 'FR-001 stores a/b', '[FR-001] stores the order', 'adds the order [FR-001]', 'stores a/b (FR-001)', 'a[0] stores FR-001',
    'orders/api > FR-001 stores', 'orders > login FR-001', 'loads with data set FR-001', 'FR-001 stores with data set "x"', 'FR-001の注文',
    'test_fr_001', 'test_fr_001[FR-002 ok]', 'Test_FR_001__ok/FR-002', 'test_fr_001__ok with data set "FR-002"', 'order::test_fr_001__ok',
  ])('COMMON-107-04 %s is a result of FR-001 only', (name) => {
    expect(junit([name])).toEqual({ passed: ['FR-001'], failed: [] });
  });

  it('COMMON-107-04 a title names every ID in it', () => {
    expect(junit(['FR-002 adds [FR-001]'])).toEqual({ passed: ['FR-001', 'FR-002'], failed: [] });
  });

  it('COMMON-107-04 a failure of a test that names the ID in its arguments only does not fail the ID', () => {
    expect(junit(['test_fr_001'], ['test_login[FR-001]', 'failure'])).toEqual({ passed: ['FR-001'], failed: [] });
  });

  it('COMMON-107-04 a skipped test that names the ID in its title fails the ID', () => {
    expect(junit(['test_fr_001'], ['FR-001 later', 'skipped'])).toEqual({ passed: [], failed: ['FR-001'] });
  });
});

// @verifies COMMON-107-04
describe('COMMON-107-04: a JSON file that is no report', () => {
  it.each([
    ['null', 'the file holds null'],
    ['{"testResults":[null]}', 'testResults holds null'],
    ['{"testResults":{}}', 'testResults is not a list'],
    ['{"testResults":5}', 'testResults is not a list'],
    ['{"testResults":[{"name":"a","assertionResults":[null]}]}', 'assertionResults holds null'],
    ['{"testResults":[{"name":"a","assertionResults":{}}]}', 'assertionResults is not a list'],
  ])('COMMON-107-04 throws for %s with the path of the file', (text, cause) => {
    const path = join(tempDir, 'form.json');
    writeFileSync(path, text);

    expect(() => parseTestResults(path, ['FR-001'])).toThrow(`The form of the test result file cannot be read: ${path} (${cause})`);
    expect(() => readTestReport(path)).toThrow(cause);
  });
});
