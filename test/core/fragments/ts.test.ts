/**
 * The fragments of TypeScript and JavaScript files (src/core/fragments/ts.ts).
 *
 * Test design:
 *  - Question: does the scanner return, for a file that is not a test file, its outermost declarations, the methods of its outermost classes and
 *    its runs of outermost statements, and nothing for imports and re-exports; for a test file only its outermost describe, it and test calls;
 *    and for each fragment the comments that immediately precede it?
 *  - Source: the units of the fragments of the SSOT model (declarations, methods, statements, tests; imports and re-exports are not fragments,
 *    an import that only loads a module is a statement; consecutive statements without a blank line are one statement) and the types of
 *    src/core/fragments/types.ts (the first line of a fragment is its decorator line; a blank line ends the leading comments).
 *  - Method: scan short invented sources and compare the whole list of fragments (kind, name, first and last line) with the list the rules give.
 *    Each rule has a negative control: an input that the rule keeps out of the list, or a variant that a scanner without the rule would read the
 *    same as the positive example.
 *  - Criterion: the lists are equal; the negative controls are absent or differ.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { loadTypeScript, tsScanner } from '../../../src/core/fragments/ts.ts';
import type { Fragment } from '../../../src/core/fragments/types.ts';

beforeAll(loadTypeScript);

const source = (...lines: string[]): string => lines.join('\n');
const shape = ({ kind, name, line, endLine }: Fragment) => ({ kind, name, line, endLine });
const scan = (content: string, options: { test?: boolean; path?: string } = {}) =>
  tsScanner.scan(content, { test: options.test ?? false, path: options.path });
const shapes = (content: string, options: { test?: boolean; path?: string } = {}) => scan(content, options).map(shape);

describe('declarations', () => {
  it('returns each outermost declaration once, with the functions inside it as part of it', () => {
    const content = source(
      'export function alpha(): number {',
      '  function inner() { return 1; }',
      '  return [1].map(() => inner())[0]!;',
      '}',
      'export class Beta {}',
      'interface Gamma { m(): void }',
      'type Delta = string;',
      'enum Epsilon { A }',
      'const zeta = () => 1, eta = 2;',
      'let { theta, iota: kappa } = { theta: 1, iota: 2 };',
      'namespace Lambda { export function mu() {} }',
      "declare module 'nu' {}",
      'export default { xi: 1 };',
    );
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'alpha', line: 1, endLine: 4 },
      { kind: 'declaration', name: 'Beta', line: 5, endLine: 5 },
      { kind: 'declaration', name: 'Gamma', line: 6, endLine: 6 },
      { kind: 'declaration', name: 'Delta', line: 7, endLine: 7 },
      { kind: 'declaration', name: 'Epsilon', line: 8, endLine: 8 },
      { kind: 'declaration', name: 'zeta, eta', line: 9, endLine: 9 },
      { kind: 'declaration', name: 'theta, kappa', line: 10, endLine: 10 },
      { kind: 'declaration', name: 'Lambda', line: 11, endLine: 11 },
      { kind: 'declaration', name: 'nu', line: 12, endLine: 12 },
      { kind: 'declaration', name: 'default', line: 13, endLine: 13 },
    ]);
  });

  it('reads overload signatures and their implementation as one declaration, and functions of other names apart', () => {
    const content = source(
      'export function parse(input: string): number;',
      'export function parse(input: number): number;',
      'export function parse(input: unknown): number { return Number(input); }',
      'export function format(): string { return ""; }',
      'declare function left(): void;',
      'declare function right(): void;',
    );
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'parse', line: 1, endLine: 3 },
      { kind: 'declaration', name: 'format', line: 4, endLine: 4 },
      { kind: 'declaration', name: 'left', line: 5, endLine: 5 },
      { kind: 'declaration', name: 'right', line: 6, endLine: 6 },
    ]);
  });
});

describe('methods', () => {
  it('returns the methods, constructors and accessors of an outermost class as Owner.method, and keeps its fields in the class', () => {
    const content = source(
      'class Store {',
      '  size = 0;',
      '  static create(): Store { return new Store("s"); }',
      '  constructor(private readonly name: string) {}',
      '  get label(): string { return this.name; }',
      '  set label(value: string) { void value; }',
      '  #secret(): void {}',
      "  ['computed'](): void {}",
      '  put(key: string): void;',
      '  put(key: number): void;',
      '  put(key: unknown): void { void key; }',
      '}',
      'export default class {',
      '  run(): void {}',
      '}',
      'const Hidden = class { skip(): void {} };',
      'interface Port { send(): void }',
    );
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'Store', line: 1, endLine: 12 },
      { kind: 'method', name: 'Store.create', line: 3, endLine: 3 },
      { kind: 'method', name: 'Store.constructor', line: 4, endLine: 4 },
      { kind: 'method', name: 'Store.label', line: 5, endLine: 5 },
      { kind: 'method', name: 'Store.label', line: 6, endLine: 6 },
      { kind: 'method', name: 'Store.#secret', line: 7, endLine: 7 },
      { kind: 'method', name: "Store.['computed']", line: 8, endLine: 8 },
      { kind: 'method', name: 'Store.put', line: 9, endLine: 11 },
      { kind: 'declaration', name: 'default', line: 13, endLine: 15 },
      { kind: 'method', name: 'default.run', line: 14, endLine: 14 },
      { kind: 'declaration', name: 'Hidden', line: 16, endLine: 16 },
      { kind: 'declaration', name: 'Port', line: 17, endLine: 17 },
    ]);
  });
});

describe('imports and re-exports', () => {
  it('returns no fragment for imports, re-exports and type-only exports, and a statement for an import that only loads a module', () => {
    const content = source(
      '#!/usr/bin/env node',
      "import { readFileSync } from 'node:fs';",
      "import type { Stats } from 'node:fs';",
      "import * as path from 'node:path';",
      "import os from 'node:os';",
      "import cp = require('node:child_process');",
      'export { readFileSync };',
      "export * from './a.js';",
      "export { b } from './b.js';",
      'export type { Stats };',
      "import './setup.js';",
      '',
      'export type Id = string;',
      'export interface Shape { id: Id }',
    );
    expect(shapes(content)).toEqual([
      { kind: 'statement', name: '<statement>', line: 11, endLine: 11 },
      { kind: 'declaration', name: 'Id', line: 13, endLine: 13 },
      { kind: 'declaration', name: 'Shape', line: 14, endLine: 14 },
    ]);
  });
});

describe('statements', () => {
  it('joins outermost statements that follow each other without a blank line or a comment, and splits them at either or at a declaration', () => {
    const content = source(
      'setup();',
      'configure(); // a note on the line of configure',
      'if (ready) start();',
      '',
      'finish();',
      '// reason',
      'report();',
      'const done = true;',
      'close();',
    );
    expect(shapes(content)).toEqual([
      { kind: 'statement', name: '<statement>', line: 1, endLine: 3 },
      { kind: 'statement', name: '<statement>', line: 5, endLine: 5 },
      { kind: 'statement', name: '<statement>', line: 7, endLine: 7 },
      { kind: 'declaration', name: 'done', line: 8, endLine: 8 },
      { kind: 'statement', name: '<statement>', line: 9, endLine: 9 },
    ]);
  });
});

describe('leading comments', () => {
  it('returns the comments right before a fragment, without their markers, and stops at a blank line', () => {
    const content = source(
      '/** File header */',
      '',
      '// first',
      '//   second  ',
      '@sealed',
      '// between the decorator and the class',
      'export class A {}',
      '/** Doc of b. */',
      'export function b() {}',
      '/* block',
      ' * second line */',
      'export const c = 1;',
      '/// <reference types="node" />',
      'export const d = 2;',
      '// far',
      '',
      'export const e = 3;',
      'export const f = 4; // trailing of f',
      'export const g = 5;',
    );
    const byName = new Map(scan(content).map((fragment) => [fragment.name, fragment]));
    expect({ line: byName.get('A')!.line, endLine: byName.get('A')!.endLine }).toEqual({ line: 5, endLine: 7 });
    expect(byName.get('A')!.leadingComments).toEqual([
      { line: 3, text: 'first', style: 'line' },
      { line: 4, text: 'second', style: 'line' },
      { line: 6, text: 'between the decorator and the class', style: 'line' },
    ]);
    expect(byName.get('b')!.leadingComments).toEqual([{ line: 8, text: 'Doc of b.', style: 'doc' }]);
    expect(byName.get('c')!.leadingComments).toEqual([{ line: 10, text: 'block\nsecond line', style: 'block' }]);
    expect(byName.get('d')!.leadingComments).toEqual([{ line: 13, text: '<reference types="node" />', style: 'doc' }]);
    expect(byName.get('e')!.leadingComments).toEqual([]);
    expect(byName.get('g')!.leadingComments).toEqual([]);
  });

  it('does not read the #! line as a comment', () => {
    const [fragment] = scan(source('#!/usr/bin/env node', 'export const a = 1;'));
    expect(fragment!.leadingComments).toEqual([]);
    const [control] = scan(source('// a comment', 'export const a = 1;'));
    expect(control!.leadingComments).toEqual([{ line: 1, text: 'a comment', style: 'line' }]);
  });
});

describe('test files', () => {
  const content = source(
    "import { describe, it, test, expect, beforeEach } from 'vitest';",
    '',
    'const fixture = () => 1;',
    'function helper() { return 2; }',
    'beforeEach(() => {});',
    '',
    '// @verifies X',
    "describe('store', () => {",
    "  it('puts', () => { expect(helper()).toBe(2); });",
    '});',
    "it.skip('skipped', () => {});",
    "test.each([1, 2])('each %i', (n) => { void n; });",
    'describe.only.each`',
    '  a',
    '  ${1}',
    "`('table $a', () => {});",
    'it(`template`, () => {});',
    'test(Store.name, () => {});',
    'expect(fixture()).toBe(1);',
  );

  it('returns the outermost describe, it and test calls as tests, chains included, named by their first argument, and the other fragments as helpers', () => {
    expect(shapes(content, { test: true })).toEqual([
      { kind: 'declaration', name: 'fixture', line: 3, endLine: 3 },
      { kind: 'declaration', name: 'helper', line: 4, endLine: 4 },
      { kind: 'statement', name: '<statement>', line: 5, endLine: 5 },
      { kind: 'test', name: 'store', line: 8, endLine: 10 },
      { kind: 'test', name: 'skipped', line: 11, endLine: 11 },
      { kind: 'test', name: 'each %i', line: 12, endLine: 12 },
      { kind: 'test', name: 'table $a', line: 13, endLine: 16 },
      { kind: 'test', name: 'template', line: 17, endLine: 17 },
      { kind: 'test', name: 'Store.name', line: 18, endLine: 18 },
      { kind: 'statement', name: '<statement>', line: 19, endLine: 19 },
    ]);
    expect(scan(content, { test: true }).find((f) => f.kind === 'test')!.leadingComments).toEqual([{ line: 7, text: '@verifies X', style: 'line' }]);
  });

  it('reads the same calls in a file that is not a test file as statements, and its helpers as declarations', () => {
    expect(shapes(content)).toEqual([
      { kind: 'declaration', name: 'fixture', line: 3, endLine: 3 },
      { kind: 'declaration', name: 'helper', line: 4, endLine: 4 },
      { kind: 'statement', name: '<statement>', line: 5, endLine: 5 },
      { kind: 'statement', name: '<statement>', line: 8, endLine: 19 },
    ]);
  });
});

describe('the parse of the file kind', () => {
  it('parses JSX in .tsx and .jsx files, and does not in .ts files', () => {
    const content = source('export const View = () => <a href="/">x</a>;', 'export function after() {}');
    const expected = [
      { kind: 'declaration', name: 'View', line: 1, endLine: 1 },
      { kind: 'declaration', name: 'after', line: 2, endLine: 2 },
    ];
    expect(shapes(content, { path: 'view.tsx' })).toEqual(expected);
    expect(shapes(content, { path: 'view.jsx' })).toEqual(expected);
    expect(shapes(content, { path: 'view.ts' })).not.toEqual(expected);
  });

  it('parses type assertions in .ts files, and does not in .tsx files', () => {
    const content = source('const n = <number>value;', 'export function after() {}');
    const expected = [
      { kind: 'declaration', name: 'n', line: 1, endLine: 1 },
      { kind: 'declaration', name: 'after', line: 2, endLine: 2 },
    ];
    expect(shapes(content, { path: 'a.ts' })).toEqual(expected);
    expect(shapes(content, { path: 'a.tsx' })).not.toEqual(expected);
  });
});

describe('loading the TypeScript compiler API', () => {
  it('refuses to scan before the API is loaded', async () => {
    vi.resetModules();
    const fresh = await import('../../../src/core/fragments/ts.ts');
    expect(() => fresh.tsScanner.scan('export const a = 1;', { test: false })).toThrow(/await loadTypeScript\(\)/);
  });

  it('says how to install typescript when it is missing', async () => {
    vi.resetModules();
    vi.doMock('typescript', () => {
      throw new Error('Cannot find package typescript');
    });
    try {
      const fresh = await import('../../../src/core/fragments/ts.ts');
      await expect(fresh.loadTypeScript()).rejects.toThrow(/typescript is not installed[\s\S]*npm install --save-dev typescript/);
    } finally {
      vi.doUnmock('typescript');
      vi.resetModules();
    }
  });
});
