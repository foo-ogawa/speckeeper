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
import { specIdInFileNameSource, specIdInTitleSource } from '../spec-id.js';

/** A spec ID paired with the test case name pattern that covers it */
export interface TestCasePatternInput {
  /** ID of the criteria this pattern covers */
  acceptanceCriteriaId: string;
  /** Test case name pattern (regular expression source) */
  pattern: string;
}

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
export interface TestCaseResult {
  /** The test file: `testResults[].name` (Vitest, Jest), the `file` attribute of a `testcase` (JUnit; node:test writes it) */
  file?: string;
  /** The `classname` of a `testcase` (JUnit), the `Package` of the event (`go test -json`) */
  suite?: string;
  /**
   * The test: `assertionResults[].fullName` (Vitest, Jest), the `name` of a `testcase` (JUnit), the `Test` of the event (`go test -json`;
   * a subtest is `TestX/name`). Absent for the result of a whole test file of Vitest or Jest.
   */
  name?: string;
  /**
   * The names of the suites around the test, outermost first, and its own name last: `ancestorTitles` and `title` (Vitest, Jest), the
   * `name` of each `testsuite` around a `testcase` and its `name` (JUnit), the `Test` (`go test -json`). Present when `name` is.
   */
  path?: string[];
  /** The test passed; a failure, an error and a skip are not a pass */
  passed: boolean;
}

export interface TestReport {
  /** `json`: Vitest and Jest; `junit`: JUnit XML (node:test, pytest, PHPUnit, cargo nextest, bats); `go`: `go test -json` */
  format: 'json' | 'junit' | 'go';
  cases: TestCaseResult[];
}

/** Shape of a vitest/jest JSON report, narrowed to the fields read here */
interface FrameworkResultFile {
  testResults?: Array<{
    name?: string;
    status?: string;
    assertionResults?: Array<{ ancestorTitles?: string[]; title?: string; fullName?: string; status?: string }>;
  }>;
}

/** Shape of an event of `go test -json`, narrowed to the fields read here */
interface GoTestEvent {
  Action?: unknown;
  Package?: unknown;
  Test?: unknown;
}

/**
 * Test file search: expand the declared path or glob.
 */
export function findTestFiles(path: string, basePath: string): string[] {
  return globSync(path, { cwd: basePath });
}

/**
 * Spec ID reference check: a spec ID counts as named when it appears in a
 * `describe`, `it` or `test` title, not as part of a longer ID.
 */
function specIdsNamedIn(content: string, specIds: string[]): Set<string> {
  const named = new Set<string>();
  for (const specId of specIds) {
    const titled = new RegExp(`(?:describe|it|test)\\s*\\(\\s*['"\`][^'"\`]*${specIdInTitleSource(specId)}`, 'm');
    if (titled.test(content)) named.add(specId);
  }
  return named;
}

/**
 * Test result reading: the results of the framework's report — the JSON of Vitest and Jest, JUnit XML, or the events of
 * `go test -json` (one JSON object per line). Throws when the file cannot be read or is none of these.
 */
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
  const cases: TestCaseResult[] = [];
  for (const suite of report.testResults ?? []) {
    cases.push({ file: suite.name ?? '', passed: suite.status === 'passed' });
    for (const assertion of suite.assertionResults ?? []) {
      const name = assertion.fullName ?? '';
      // a report without the titles of the suites names the test by its full name only
      const path = [...(assertion.ancestorTitles ?? []), assertion.title ?? name];
      cases.push({ file: suite.name ?? '', name, path, passed: assertion.status === 'passed' });
    }
  }
  return { format: 'json', cases };
}

/** The final events (`pass`, `fail`, `skip`) of the tests in the output of `go test -json`; the events of a package have no `Test` */
function readGoTestEvents(text: string): TestCaseResult[] {
  const cases: TestCaseResult[] = [];
  let events = 0;
  for (const line of text.split('\n')) {
    if (line.trim() === '') continue;
    const event = JSON.parse(line) as GoTestEvent;
    if (typeof event?.Action !== 'string') throw new Error('Not an event of go test -json');
    events++;
    if (typeof event.Test !== 'string' || !['pass', 'fail', 'skip'].includes(event.Action)) continue;
    const result: TestCaseResult = { name: event.Test, path: [event.Test], passed: event.Action === 'pass' };
    if (typeof event.Package === 'string') result.suite = event.Package;
    cases.push(result);
  }
  if (events === 0) throw new Error('No event of go test -json');
  return cases;
}

/**
 * The key of a test case name of JUnit or `go test -json` that the function name of a test gives: the runner's decorations
 * (parameters, subtests, the module path) and the `test_` prefix removed. A single underscore belongs to the ID; only a double
 * underscore starts a description.
 */
function testKey(name: string): string {
  const fn = name.split(/[\s/[]/, 1)[0].split('::').at(-1)!;
  return fn.replace(/^test_/i, '').toLowerCase();
}

/**
 * Test result parsing: read the framework's report (`readTestReport`) and classify each spec ID.
 * A report that cannot be read or parsed is reported as not found rather than as
 * a pass, so a missing report never looks like a green run.
 *
 * A result of Vitest and Jest names the IDs in its title (and a result of a whole file, in the file name). A test case of JUnit and
 * `go test -json` names the ID that its function name spells (`test_fr_001`, `Test_FR_001__ok`); a name that spells none (a title of
 * node:test or bats, `FR-001 stores the order`) names the IDs in it as a title does. A name that spells two IDs (`FR-001` and
 * `FR_001`) names neither.
 */
export function parseTestResults(resultPath: string, specIds: string[]): TestResultSummary {
  let report: TestReport;
  try {
    report = readTestReport(resultPath);
  } catch {
    return { found: false, passed: [], failed: [], notFound: [...specIds] };
  }
  return summarizeTestReport(report, specIds);
}

/** The classification of each spec ID by the results of a report that `readTestReport` read (the naming rules of `parseTestResults`) */
export function summarizeTestReport(report: TestReport, specIds: string[]): TestResultSummary {
  const patterns = specIds.map(id => ({
    id,
    inFileName: new RegExp(specIdInFileNameSource(id)),
    inTitle: new RegExp(specIdInTitleSource(id)),
  }));
  const keys = new Map<string, string | null>();
  for (const id of new Set(specIds)) {
    const key = id.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
    keys.set(key, keys.has(key) ? null : id);
  }
  const inTitle = (name: string) => patterns.filter(p => p.inTitle.test(name)).map(p => p.id);
  const named = (result: TestCaseResult): string[] => {
    if (result.name === undefined) return patterns.filter(p => p.inFileName.test(result.file ?? '')).map(p => p.id);
    if (report.format === 'json') return inTitle(result.name);
    const key = testKey(result.name);
    const short = key.replace(/__.+$/, '');
    if (keys.has(key)) return keys.get(key) === null ? [] : [keys.get(key)!];
    if (keys.has(short)) return keys.get(short) === null ? [] : [keys.get(short)!];
    return inTitle(result.name);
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
