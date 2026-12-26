/**
 * Core DSL — Test verification common logic
 *
 * Verifies a spec against the test code that covers it: finds the test files,
 * checks that they name the spec IDs, matches the declared test case patterns,
 * and reads the framework's result file. A model supplies the test file path and
 * consumes the result.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { globSync } from '../../utils/glob.js';
import { annotationScanner } from '../global-scanner.js';
import { readJUnit } from './junit.js';
import { specIdInTitleSource, specIdsInFileName, specIdsInTitle } from '../spec-id.js';

/** A spec ID paired with the test case name pattern that covers it */
// @implements COMMON-107
export interface TestCasePatternInput {
  /** ID of the criteria this pattern covers */
  acceptanceCriteriaId: string;
  /** Test case name pattern (regular expression source) */
  pattern: string;
}

// @implements COMMON-107
export interface TestVerificationInput {
  /** Test file path or glob */
  path: string;
  /** Spec IDs the test files must name */
  specIds: string[];
  /** Patterns that must match a test case name */
  testCasePatterns?: TestCasePatternInput[];
  /** Path of the framework's JSON or JUnit XML report */
  resultPath?: string;
  /** Directory the paths resolve against; defaults to the working directory */
  basePath?: string;
}

// @implements COMMON-107
export interface TestVerificationResult {
  /** Test files the path matched */
  files: string[];
  /** Spec IDs named by at least one test file */
  mentionedSpecIds: string[];
  /** Spec IDs no test file names */
  unmentionedSpecIds: string[];
  /** Patterns that matched a test case name */
  matchedPatterns: TestCasePatternInput[];
  /** Patterns no test case name matched */
  unmatchedPatterns: TestCasePatternInput[];
  /** Result file outcome, or undefined when no result path was given */
  results?: TestResultSummary;
}

// @implements COMMON-107
export interface TestResultSummary {
  /** The result file was present and parsed */
  found: boolean;
  /** Spec IDs whose tests all passed */
  passed: string[];
  /** Spec IDs with at least one failing test */
  failed: string[];
  /** Spec IDs no test result mentions */
  notFound: string[];
}

/** One result of a test result file */
// @implements COMMON-107, COVER-5
export interface TestCaseResult {
  /** The test file: `testResults[].name` (Vitest, Jest), the `file` attribute of a `testcase` (JUnit; node:test writes it) */
  file?: string;
  /** The `classname` of a `testcase` (JUnit), the `Package` of the event (`go test -json`) */
  suite?: string;
  /**
   * The test: `assertionResults[].fullName` (Vitest, Jest), the `name` of a `testcase` (JUnit), the `Test` of the event (`go test -json`;
   * a subtest is `TestX/name`). Absent for the result of a whole test file of Vitest or Jest, and of a whole package of Go.
   */
  name?: string;
  /**
   * The names of the suites around the test, outermost first, and its own name last: `ancestorTitles` and `title` (Vitest, Jest), the
   * `name` of each `testsuite` around a `testcase` and its `name` (JUnit), the `Test` (`go test -json`). Present when `name` is.
   */
  path?: string[];
  /** `path` holds the titles each by itself (`ancestorTitles` of Vitest and Jest); otherwise a name of it may hold several, joined */
  titled?: true;
  /** The test passed; a failure, an error and a skip are not a pass */
  passed: boolean;
  /** It did not pass because it did not run */
  skipped?: true;
  /** The first line of what the report says of the failure, when it says something */
  reason?: string;
}

// @implements COMMON-107, COVER-5
export interface TestReport {
  /** `json`: Vitest and Jest; `junit`: JUnit XML (node:test, pytest, PHPUnit, cargo nextest, bats); `go`: `go test -json` */
  format: 'json' | 'junit' | 'go';
  cases: TestCaseResult[];
}

/** Shape of a vitest/jest JSON report, narrowed to the fields read here */
// @implements COMMON-107, COVER-5
interface FrameworkResultFile {
  testResults?: Array<{
    name?: string;
    status?: string;
    message?: string;
    assertionResults?: Array<{ ancestorTitles?: string[]; title?: string; fullName?: string; status?: string; failureMessages?: string[] }>;
  }>;
}

/** Shape of an event of `go test -json`, narrowed to the fields read here */
// @implements COVER-5
interface GoTestEvent {
  Action?: unknown;
  Package?: unknown;
  Test?: unknown;
}

/**
 * Test file search: expand the declared path or glob.
 */
// @implements COMMON-107
export function findTestFiles(path: string, basePath: string): string[] {
  return globSync(path, { cwd: basePath, filesOnly: true });
}

/**
 * Spec ID reference check: a spec ID counts as named when it appears in a
 * `describe`, `it` or `test` title, not as part of a longer ID.
 */
// @implements COMMON-107
function specIdsNamedIn(content: string, specIds: string[]): Set<string> {
  const named = new Set<string>();
  for (const specId of specIds) {
    const titled = new RegExp(`(?:describe|it|test)\\s*\\(\\s*['"\`][^'"\`]*${specIdInTitleSource(specId)}`, 'm');
    if (titled.test(content)) named.add(specId);
  }
  return named;
}

/** A JSON result file whose values are not laid out as a report of Vitest or Jest */
// @implements COMMON-107
class TestReportFormError extends Error {
  override readonly name = 'TestReportFormError';

  // @implements COMMON-107
  constructor(resultPath: string, cause: string) {
    super(`The form of the test result file cannot be read: ${resultPath} (${cause})`);
  }
}

/** The first line with a text of the message of a failure, without its colors, for `reason` of a result */
// @implements COVER-5
export function reasonOf(message: string | undefined): { reason?: string } {
  if (typeof message !== 'string') return {};
  // eslint-disable-next-line no-control-regex
  const line = message.replace(/\u001b\[[0-9;]*m/g, '').split('\n').map((each) => each.trim()).find((each) => each !== '');
  return line === undefined ? {} : { reason: line };
}

/**
 * How a status of Vitest and Jest ended: what neither passed nor failed did not run (`skipped`, `pending`, `todo`; of a file in Jest, `skipped`,
 * and `focused` when tests of it did not run and none failed)
 */
// @implements COMMON-107, COVER-5
function outcomeOf(status: string | undefined, message: string | undefined): Pick<TestCaseResult, 'passed' | 'skipped' | 'reason'> {
  if (status === 'passed') return { passed: true };
  return status === 'failed' ? { passed: false, ...reasonOf(message) } : { passed: false, skipped: true };
}

/** The entries of a list of a report, empty when the report has none; a value that is no list and a null entry are no report */
// @implements COMMON-107, COVER-5
function entriesOf<T>(list: T[] | null | undefined, field: string, resultPath: string): T[] {
  if (list == null) return [];
  if (typeof list[Symbol.iterator] !== 'function') throw new TestReportFormError(resultPath, `${field} is not a list`);
  const entries = [...list];
  if (entries.includes(null as T)) throw new TestReportFormError(resultPath, `${field} holds null`);
  return entries;
}

/**
 * Test result reading: the results of the framework's report — the JSON of Vitest and Jest, JUnit XML, or the events of
 * `go test -json` (one JSON object per line). Throws when the file cannot be read or is none of these.
 */
// @implements COMMON-107, COVER-5
export function readTestReport(resultPath: string): TestReport {
  const text = readFileSync(resultPath, 'utf-8');
  if (text.trimStart().startsWith('<')) return { format: 'junit', cases: readJUnit(text) };
  let report: FrameworkResultFile;
  try {
    report = JSON.parse(text) as FrameworkResultFile;
  } catch {
    // Not one JSON value: the parse stopped at the end of the first line of a stream of events.
    return { format: 'go', cases: readGoTestEvents(text) };
  }
  if (report === null) throw new TestReportFormError(resultPath, 'the file holds null');
  const cases: TestCaseResult[] = [];
  for (const suite of entriesOf(report.testResults, 'testResults', resultPath)) {
    cases.push({ file: suite.name ?? '', ...outcomeOf(suite.status, suite.message) });
    for (const assertion of entriesOf(suite.assertionResults, 'assertionResults', resultPath)) {
      const name = assertion.fullName ?? '';
      // a report without the titles of the suites names the test by its full name only
      const path = [...(assertion.ancestorTitles ?? []), assertion.title ?? name];
      cases.push({
        file: suite.name ?? '',
        name,
        path,
        ...(assertion.ancestorTitles === undefined ? {} : { titled: true as const }),
        ...outcomeOf(assertion.status, assertion.failureMessages?.[0]),
      });
    }
  }
  return { format: 'json', cases };
}

/** The final events (`pass`, `fail`, `skip`) of the tests in the output of `go test -json`; the events of a package have no `Test` */
// @implements COVER-5
function readGoTestEvents(text: string): TestCaseResult[] {
  const cases: TestCaseResult[] = [];
  let events = 0;
  for (const line of text.split('\n')) {
    if (line.trim() === '') continue;
    const event = JSON.parse(line) as GoTestEvent;
    if (typeof event?.Action !== 'string') throw new Error('Not an event of go test -json');
    events++;
    if (!['pass', 'fail', 'skip'].includes(event.Action)) continue;
    const outcome = { passed: event.Action === 'pass', ...(event.Action === 'skip' ? { skipped: true as const } : {}) };
    const suite = typeof event.Package === 'string' ? { suite: event.Package } : {};
    if (typeof event.Test === 'string') cases.push({ name: event.Test, path: [event.Test], ...suite, ...outcome });
    else cases.push({ ...suite, ...outcome });
  }
  if (events === 0) throw new Error('No event of go test -json');
  return cases;
}

/**
 * The name of a test case of JUnit or `go test -json` without the parts that the runner adds: the data set of PHPUnit
 * (`testX with data set "…"`) and, of a function name (no space before its end), the arguments of pytest (`test_x[…]`), the subtests of Go
 * (`TestX/…`, whose names have no space) and the module path of Rust (`module::test_x`). `fn` is the function name (the first word of a
 * title); `title` is the title, or the function name of a test without one. The brackets and the slashes of a title belong to it.
 */
// @implements COMMON-107
function undecorated(name: string): { fn: string; title: string } {
  const own = name.replace(/ with data set ["#].*$/s, '');
  const fn = own.split(/[\s/[]/, 1)[0].split('::').at(-1)!;
  const isTitle = fn === '' || (/\s/.test(own) && !/^[^\s/[]+\[.*\]$/s.test(own));
  return { fn, title: isTitle ? own : fn };
}

/**
 * Test result parsing: read the framework's report (`readTestReport`) and classify each spec ID.
 * A report that cannot be read or parsed is reported as not found rather than as
 * a pass, so a missing report never looks like a green run. A JSON file that is
 * no report (`TestReportFormError`) throws, so the check that asked for it fails.
 *
 * A result of Vitest and Jest names the IDs in its title (and a result of a whole file, in the file name). A test case of JUnit and
 * `go test -json` names the ID that its function name spells (`test_fr_001`, `Test_FR_001__ok`); a title that spells none (of node:test,
 * bats or Vitest, `FR-001 stores the order`) names the IDs in it. The parts that the runner adds to the name (`undecorated`) name no ID.
 * A name that spells two IDs (`FR-001` and `FR_001`) names neither.
 */
// @implements COMMON-107
export function parseTestResults(resultPath: string, specIds: string[]): TestResultSummary {
  let report: TestReport;
  try {
    report = readTestReport(resultPath);
  } catch (error) {
    if (error instanceof TestReportFormError && specIds.length > 0) throw error;
    return { found: false, passed: [], failed: [], notFound: [...specIds] };
  }
  return summarizeTestReport(report, specIds);
}

/** The classification of each spec ID by the results of a report that `readTestReport` read (the naming rules of `parseTestResults`) */
// @implements COMMON-107
export function summarizeTestReport(report: TestReport, specIds: string[]): TestResultSummary {
  const inTitle = specIdsInTitle(specIds);
  const inFileName = specIdsInFileName(specIds);
  const keys = new Map<string, string | null>();
  for (const id of new Set(specIds)) {
    const key = id.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
    keys.set(key, keys.has(key) ? null : id);
  }
  const named = (result: TestCaseResult): string[] => {
    if (result.name === undefined) return inFileName(result.file ?? '');
    if (report.format === 'json') return inTitle(result.name);
    const { fn, title } = undecorated(result.name);
    // A single underscore belongs to the ID; only a double underscore starts a description.
    const key = fn.replace(/^test_/i, '').toLowerCase();
    const short = key.replace(/__.+$/, '');
    if (keys.has(key)) return keys.get(key) === null ? [] : [keys.get(key)!];
    if (keys.has(short)) return keys.get(short) === null ? [] : [keys.get(short)!];
    return /^[\w$]+$/.test(title) ? [] : inTitle(title);
  };

  const outcomes = new Map<string, boolean>();
  for (const result of report.cases) {
    for (const id of named(result)) outcomes.set(id, (outcomes.get(id) ?? true) && result.passed);
  }
  return {
    found: true,
    passed: specIds.filter(id => outcomes.get(id) === true),
    failed: specIds.filter(id => outcomes.get(id) === false),
    notFound: specIds.filter(id => !outcomes.has(id)),
  };
}

/**
 * Verify a spec against its test code.
 *
 * With no matching test file nothing can be confirmed, so every spec ID is
 * reported as unmentioned and every pattern as unmatched.
 */
// @implements COMMON-107
export function verifyTests(input: TestVerificationInput): TestVerificationResult {
  const basePath = input.basePath ?? process.cwd();
  const files = findTestFiles(input.path, basePath);
  const patterns = input.testCasePatterns ?? [];

  const mentioned = new Set<string>();
  const matched = new Map<string, TestCasePatternInput>();

  for (const file of files) {
    let content: string;
    try {
      content = readFileSync(join(basePath, file), 'utf-8');
    } catch {
      continue;
    }

    if (/\.(go|py|php|rs)$/.test(file)) {
      for (const match of annotationScanner.findSpecIds(content, input.specIds, file)) mentioned.add(match.specId);
    } else {
      for (const id of specIdsNamedIn(content, input.specIds)) mentioned.add(id);
    }

    for (const pattern of patterns) {
      if (new RegExp(pattern.pattern, 'm').test(content)) {
        matched.set(pattern.acceptanceCriteriaId, pattern);
      }
    }
  }

  const results = input.resultPath === undefined
    ? undefined
    : parseTestResults(join(basePath, input.resultPath), input.specIds);

  return {
    files,
    mentionedSpecIds: input.specIds.filter(id => mentioned.has(id)),
    unmentionedSpecIds: input.specIds.filter(id => !mentioned.has(id)),
    matchedPatterns: patterns.filter(p => matched.has(p.acceptanceCriteriaId)),
    unmatchedPatterns: patterns.filter(p => !matched.has(p.acceptanceCriteriaId)),
    results,
  };
}
