import { createRequire } from 'node:module';
import { reasonOf, type TestCaseResult } from './test-verification.js';

/**
 * The test cases of a JUnit XML report: each `testcase`, failed when it holds a `failure`, an `error` or a `skipped`, with the names of the
 * `testsuite` elements around it (a `testsuite` without a name is left out). A `failure` beside a `skipped` of the type `todo` is no failure:
 * node:test writes both for a test that is still to be done, whose failure does not fail the run. The case is `skipped` then, and has not `passed`:
 * `summarizeTestReport` asks for the latter only
 */
// @implements COMMON-107, COVER-5
export function readJUnit(xml: string): TestCaseResult[] {
  // XML is optional on the synchronous verification path. Do not load it for JSON.
  const { SaxesParser } = createRequire(import.meta.url)('saxes') as typeof import('saxes');
  const parser = new SaxesParser();
  const cases: TestCaseResult[] = [];
  const suites: string[] = [];
  let current: TestCaseResult | undefined;
  let todo = false;
  /** The text of the `failure` or `error` that is open, when it has no attribute `message` */
  let message: string | undefined;
  let root: string | undefined;
  parser.on('opentag', ({ name, attributes }) => {
    root ??= name;
    if (name === 'testsuite') {
      suites.push(attributes.name ?? '');
    } else if (name === 'testcase') {
      const own = attributes.name ?? '';
      current = { name: own, path: [...suites.filter((suite) => suite !== ''), own], passed: true };
      if (attributes.file !== undefined) current.file = attributes.file;
      if (attributes.classname !== undefined) current.suite = attributes.classname;
      cases.push(current);
      todo = false;
    } else if (current && ['failure', 'error', 'skipped'].includes(name)) {
      current.passed = false;
      if (name === 'skipped') {
        current.skipped = true;
        todo = attributes.type === 'todo';
      } else if (!todo) {
        delete current.skipped;
        if (current.reason === undefined) Object.assign(current, reasonOf(attributes.message));
        if (current.reason === undefined) message = '';
      }
    }
  });
  const addText = (text: string): void => {
    if (message !== undefined) message += text;
  };
  parser.on('text', addText);
  parser.on('cdata', addText);
  parser.on('closetag', tag => {
    if (current && message !== undefined && (tag.name === 'failure' || tag.name === 'error')) {
      Object.assign(current, reasonOf(message));
      message = undefined;
    }
    if (tag.name === 'testcase') current = undefined;
    else if (tag.name === 'testsuite') suites.pop();
  });
  parser.write(xml).close();
  if (root !== 'testsuite' && root !== 'testsuites') throw new Error('Not a JUnit report');
  return cases;
}
