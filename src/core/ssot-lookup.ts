/**
 * From the code to the SSOT: the block of code at a place of a file, and the tests of a name, with the items that they name and the requirements that
 * these reach. It reads the inventory of the check, so that a block is tied to what the check ties it to.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Fragment } from './fragments/index.js';
import { reachOfAll, type SsotInventory } from './ssot-inventory.js';
import type { SsotSpecs } from './ssot-specs.js';

/** A block of code or a test, or a file that is one block (of `files` and `generated`) */
// @implements IMPACT-706
export interface CodeMatch {
  path: string;
  line: number;
  endLine: number;
  /** The name of the block; `<file>` for a file that is one */
  name: string;
  kind: Fragment['kind'] | 'file';
  /** `verifiedBy` for a test and for a helper of the tests of its file, `implements` for the rest */
  relation: 'implements' | 'verifiedBy';
  /** The IDs that it names, or (a helper, a file) belongs to, as they are written */
  items: string[];
  /** The requirements that the items reach, each by those of the items that reach it (`via`; the requirement itself, or a criterion of it, when it is named) */
  requirements: { id: string; via: string[] }[];
}

/**
 * The innermost block of code at a line of a file of the inventory (a method before its class), with the comments that lead it; more than one when
 * the line holds several. `file: false` when the inventory read no such file, and no match when the line is in no block or after the end.
 */
// @implements IMPACT-706
export function codeAt(specs: SsotSpecs, inventory: SsotInventory, rootDir: string, path: string, line: number): { file: boolean; matches: CodeMatch[] } {
  const matchOf = matcher(specs);
  const source = inventory.scanned.find((scanned) => scanned.path === path);
  if (source !== undefined) {
    const around = source.fragments
      .map((fragment) => ({ fragment, from: Math.min(fragment.line, ...fragment.leadingComments.map((comment) => comment.line)) }))
      .filter(({ fragment, from }) => from <= line && line <= fragment.endLine);
    const inner = around.filter((outer) => !around.some((each) => each !== outer && isInside(each.fragment, outer.fragment)));
    return { file: true, matches: inner.map(({ fragment }) => matchOf(path, fragment, source.test)) };
  }
  const whole = [
    ...inventory.wholeFiles.filter((file) => file.path === path).map((file) => ({ items: file.implements })),
    ...inventory.generated.filter((file) => file.path === path),
  ];
  if (whole.length === 0) return { file: false, matches: [] };
  const endLine = readFileSync(resolve(rootDir, path), 'utf-8').replace(/\r?\n$/, '').split('\n').length;
  const matches = whole.map(({ items }): CodeMatch => ({ path, line: 1, endLine, name: '<file>', kind: 'file', relation: 'implements', items, requirements: requirementsOf(specs, items) }));
  return { file: true, matches: line >= 1 && line <= endLine ? matches : [] };
}

/**
 * The tests of a name: those of the whole name (the title, the name of the function, `Class.method`), or else the first that finds some of: a title of the path that
 * a runner writes, from the outermost (`file > outer > inner`), the function of a subtest of Go (`TestX/case`), a method or a function without its class or module.
 */
// @implements IMPACT-706
export function testsNamed(specs: SsotSpecs, inventory: SsotInventory, name: string): CodeMatch[] {
  const matchOf = matcher(specs);
  const tests = inventory.scanned.flatMap((source) => source.fragments.filter((fragment) => fragment.kind === 'test').map((fragment) => ({ path: source.path, fragment })));
  const found = [
    ...[name, ...name.split(' > '), name.split('/', 1)[0]!].map((title) => (test: string) => test === title),
    (test: string) => test.endsWith(`.${name}`) || test.endsWith(`::${name}`),
  ].map((named) => tests.filter(({ fragment }) => named(fragment.name)));
  return (found.find((each) => each.length > 0) ?? []).map(({ path, fragment }) => matchOf(path, fragment, true));
}

/** A block is inside another one when its lines are and are fewer */
// @implements IMPACT-706
const isInside = (inner: Fragment, outer: Fragment): boolean =>
  inner.line >= outer.line && inner.endLine <= outer.endLine && inner.endLine - inner.line < outer.endLine - outer.line;

// @implements IMPACT-706
const matcher =
  (specs: SsotSpecs) =>
  (path: string, fragment: Fragment & { implements: string[]; verifies: string[] }, test: boolean): CodeMatch => {
    const { line, endLine, name, kind } = fragment;
    const items = test ? fragment.verifies : fragment.implements;
    return { path, line, endLine, name, kind, relation: test ? 'verifiedBy' : 'implements', items, requirements: requirementsOf(specs, items) };
  };

// @implements IMPACT-706
function requirementsOf(specs: SsotSpecs, items: string[]): CodeMatch['requirements'] {
  const via = new Map<string, string[]>();
  for (const item of items) {
    const reach = reachOfAll(specs, [specs.criteria.get(item) ?? item]);
    if (reach.kind === 'requirement') for (const id of reach.requirements) via.set(id, [...(via.get(id) ?? []), item]);
  }
  return [...via].map(([id, items]) => ({ id, via: items }));
}
