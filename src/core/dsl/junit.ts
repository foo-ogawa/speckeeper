import { createRequire } from 'node:module';
import type { TestCaseResult } from './test-verification.js';

/**
 * The test cases of a JUnit XML report: each `testcase`, failed when it holds a `failure`, an `error` or a `skipped`, with the names of the
 * `testsuite` elements around it (a `testsuite` without a name is left out)
 */
// @implements COMMON-107, COVER-5
export function readJUnit(xml: string): TestCaseResult[] {
  // XML is optional on the synchronous verification path. Do not load it for JSON.
  const { SaxesParser } = createRequire(import.meta.url)('saxes') as typeof import('saxes');
  const parser = new SaxesParser();
  const cases: TestCaseResult[] = [];
  const suites: string[] = [];
  let current: TestCaseResult | undefined;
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
    } else if (current && ['failure', 'error', 'skipped'].includes(name)) {
      current.passed = false;
      if (name === 'skipped') current.skipped = true;
      else delete current.skipped;
    }
  });
  parser.on('closetag', tag => {
    if (tag.name === 'testcase') current = undefined;
    else if (tag.name === 'testsuite') suites.pop();
  });
  parser.write(xml).close();
  if (root !== 'testsuite' && root !== 'testsuites') throw new Error('Not a JUnit report');
  return cases;
}
