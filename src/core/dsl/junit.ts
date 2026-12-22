import { createRequire } from 'node:module';
import type { TestResultSummary } from './test-verification.js';

// Remove runner-specific decorations before matching the whole function name.
// A single underscore belongs to the ID; only a double underscore starts a description.
function testKey(name: string): string {
  const fn = name.split(/[\s/[]/, 1)[0].split('::').at(-1)!;
  return fn.replace(/^(?:Test_|test_)/, '').toLowerCase();
}

export function parseJUnit(xml: string, specIds: string[]): TestResultSummary {
  const keys = new Map<string, string | null>();
  for (const id of new Set(specIds)) {
    const key = id.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
    keys.set(key, keys.has(key) ? null : id);
  }

  // XML is optional on the synchronous verification path. Do not load it for JSON.
  const { SaxesParser } = createRequire(import.meta.url)('saxes') as typeof import('saxes');
  const parser = new SaxesParser();
  const outcomes = new Map<string, boolean>();
  let current: string | undefined;
  let root: string | undefined;
  parser.on('opentag', ({ name, attributes }) => {
    root ??= name;
    if (name === 'testcase') {
      const key = testKey(attributes.name ?? '');
      const id = keys.has(key) ? keys.get(key) : keys.get(key.replace(/__.+$/, ''));
      current = id ?? undefined;
      if (current && !outcomes.has(current)) outcomes.set(current, true);
    } else if (current && ['failure', 'error', 'skipped'].includes(name)) {
      outcomes.set(current, false);
    }
  });
  parser.on('closetag', tag => {
    if (tag.name === 'testcase') current = undefined;
  });
  parser.write(xml).close();
  if (root !== 'testsuite' && root !== 'testsuites') throw new Error('Not a JUnit report');
  return {
    found: true,
    passed: specIds.filter(id => outcomes.get(id) === true),
    failed: specIds.filter(id => outcomes.get(id) === false),
    notFound: specIds.filter(id => !outcomes.has(id)),
  };
}
