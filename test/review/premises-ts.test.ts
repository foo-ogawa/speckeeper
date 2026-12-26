/**
 * The code that a requirement rests on, in TypeScript and JavaScript (src/review/state.ts, src/core/premises).
 *
 * Test design:
 *  - Question 1: does the state of a requirement change with everything that its code and its tests rest on, although the name of it is written nowhere? Source: FR-050-01, FR-050-02, FR-053-04. Method: one small project
 *    for each way to rest on something; one file is changed at a time, and only that. Criterion: which of the two values (for the tests, for an audit) are others.
 *  - Question 2: does it not change with what it does not rest on? Method: in the same project, a change next to the first one: of the same name, in the same file, or of the same kind.
 *  - Question 3: is a range never narrowed in silence? Source: FR-050-03, FR-050-07. Method: the four steps of `widening` below, for each form that is not decided.
 *
 * The title of each group says how the code rests on something. The titles of the tests say what is changed, and whether the state changes with it.
 * `src/a.ts` is the code of FR-1 and `test/a.test.ts` its test, unless a group says otherwise.
 */
import { mkdirSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { Widened } from '../../src/review/state.js';
import { PremisesProject, requirement, type Change, type Files } from '../support/premises-project.js';

let project: PremisesProject | undefined;
afterEach(() => {
  project?.remove();
  project = undefined;
});
const make = (...args: ConstructorParameters<typeof PremisesProject>): PremisesProject => (project = new PremisesProject(...args));

/** The test of FR-1 that calls what `src/a.ts` exports */
const TEST: Files = { 'test/a.test.ts': "import * as a from '../src/a';\n\n// @verifies FR-1-01\nit('works', () => a.main());\n" };
/** The code of FR-1: a function `main` with the body, after the imports */
const main = (body: string, imports = '', signature = 'main()'): string => `${imports}${imports === '' ? '' : '\n\n'}// @implements FR-1\nexport function ${signature} {\n  ${body}\n}\n`;
const lock = (packages: Record<string, object>): string => `${JSON.stringify({ name: 'sample', version: '1.0.0', lockfileVersion: 3, packages: { '': { name: 'sample', version: '1.0.0' }, ...packages } }, undefined, 2)}\n`;

interface Row {
  /** The row of the design, and how the code rests on something */
  title: string;
  files: Files;
  options?: ConstructorParameters<typeof PremisesProject>[1];
  /** What the state changes with; `both` values when it is not said */
  changes: Record<string, Change | [...Change, 'both' | 'test' | 'audit']>;
  keeps?: Record<string, Change>;
  /** The widened places; none when it is not said */
  widened?: Widened[];
}

/** A package without a type for what it takes */
const LIB: Files = {
  'package-lock.json': lock({ 'node_modules/lib': { version: '1.0.0', integrity: 'sha512-lib' } }),
  'node_modules/lib/package.json': '{ "name": "lib", "version": "1.0.0", "types": "index.d.ts" }\n', 'node_modules/lib/index.d.ts': 'export declare function register(value: unknown): void;\n',
};
const STORE = `export interface User { id: string }
export interface Store<T> { get(id: string): T }
export class MemStore<T> implements Store<T> {
  constructor(private value: T) {}
  get(id: string): T { return id === 'mem' ? this.value : this.value; }
}
export class Same { get(id: string): User { return { id: id + 'same' }; } }
export class Num { get(id: string): number { return id.length + 7; } }
`;
const DIST_TEST = "import { execFileSync } from 'node:child_process';\nimport { join } from 'node:path';\n\n// @verifies FR-1-01\nit('runs', () => execFileSync('node', [join(__dirname, '..', 'dist', 'a.mjs')]));\n";
const CLI: Files = {
  'src/a.ts': main('return 1;'),
  'src/cli.ts': "import { print } from './print';\n\n// @implements FR-2\nexport const cli = () => print('cli');\n",
  'src/print.ts': "// @implements FR-2\nexport const print = (text: string) => `print ${text}`;\n",
  'src/far.ts': "// @implements FR-2\nexport const far = () => 'far';\n",
  'templates/page.txt': 'page\n',
  'CHANGELOG.md': '# Changes\n',
};

const ROWS: Row[] = [
  {
    title: 'L1 the test runs a build output, whose path is written in parts and is ignored by git',
    files: { ...CLI, 'test/a.test.ts': DIST_TEST },
    changes: { 'the code of the command, which is of another requirement': ['src/cli.ts', "'cli'", "'new'"], 'any other code': ['src/far.ts', "'far'", "'new'"], 'a tracked file that is no code': ['templates/page.txt', 'page', 'new'] },
    keeps: { 'a file that the table leaves out': ['CHANGELOG.md', 'Changes', 'New'] },
    widened: [{ file: 'test/a.test.ts', line: 5, to: 'all', by: 'build-output' }],
  },
  ...([
    ['a command in one string', "execSync('node dist/a.mjs --version')"],
    ['a template with a value before the path', 'execSync(`node ${process.cwd()}/dist/a.mjs`)'],
  ] as const).map(([what, call]): Row => ({
    title: `L23 the test runs a build output by ${what}`,
    files: { ...CLI, 'test/a.test.ts': `import { execSync } from 'node:child_process';\n\n// @verifies FR-1-01\nit('runs', () => ${call});\n` },
    changes: { 'the code of the command': ['src/cli.ts', "'cli'", "'new'"], 'a tracked file that is no code': ['templates/page.txt', 'page', 'new'] },
    widened: [{ file: 'test/a.test.ts', line: 4, to: 'all', by: 'build-output' }],
  })),
  {
    title: 'L13 the test runs a script of a language without a reader, which reads another one',
    files: {
      'src/a.ts': main('return 1;'), 'scripts/a.sh': '. "$(dirname "$0")/lib.sh"\nhello\n', 'scripts/lib.sh': 'hello() { echo hello; }\n',
      'test/a.test.ts': "import { execFileSync } from 'node:child_process';\n\n// @verifies FR-1-01\nit('runs', () => execFileSync('sh', ['scripts/a.sh']));\n",
    },
    changes: { 'the script': ['scripts/a.sh', '\nhello', '\nhello again'], 'the script that it reads': ['scripts/lib.sh', 'echo hello', 'echo new'] },
    widened: [{ file: 'scripts/a.sh', line: 1, to: 'all', by: 'no-reader' }],
  },
  {
    title: 'L8 the block is in a file that does something when it is loaded',
    files: { ...TEST, 'src/a.ts': `${main('return 1;')}\nconst log = { level: 1 };\nlog.level = 2;\nexport const started = Number('3');\nexport const unused = () => 4;\n` },
    changes: { 'an outermost statement that names nothing of the block': ['src/a.ts', 'log.level = 2', 'log.level = 5'], 'a constant whose first value is a call': ['src/a.ts', "'3'", "'5'"] },
    keeps: { 'a function of the file that nothing uses': ['src/a.ts', '=> 4', '=> 5'] },
  },
  {
    title: 'L20 the file of the block imports a name for another function only, and that file imports a third one',
    files: {
      ...TEST,
      'src/a.ts': `${main('return 1;', "import { h } from './patch';")}\nexport const other = () => h();\n`,
      'src/patch.ts': "import './deep';\n\nexport const settings = { mode: 0, depth: 0 };\nsettings.mode = 1;\nexport const h = () => 7;\n",
      'src/deep.ts': "process.env['DEPTH'] = '2';\n",
    },
    changes: { 'an outermost statement of the imported file': ['src/patch.ts', 'mode = 1', 'mode = 3'], 'an outermost statement of the file behind it': ['src/deep.ts', "'2'", "'3'"] },
    keeps: { 'the imported function, which the block does not use': ['src/patch.ts', '=> 7', '=> 8'] },
  },
  {
    title: 'L9 the receiver is of an abstract class',
    files: {
      ...TEST, 'src/a.ts': main('return checks.map((check) => check.run());', "import { checks } from './checks';"),
      'src/checks.ts': "export abstract class Check { abstract run(): number }\nexport class Links extends Check { run(): number { return 1; } }\nexport class Other { run(): string { return 'other'; } }\nexport const checks: Check[] = [new Links()];\n",
    },
    changes: { 'the override in a class that extends it': ['src/checks.ts', 'return 1', 'return 2'] },
    keeps: { 'a method of the same name in a class that cannot stand for it': ['src/checks.ts', "'other'", "'new'"] },
  },
  ...([
    ['an interface', 'export interface Check { run(): number }', 'export class Links implements Check { run(): number { return 1; } }', 'main(check: Check)'],
    ['an alias of a type', 'export type Check = { run(): number };', 'export class Links { run(): number { return 1; } }', 'main(check: Check)'],
    ['a type parameter with a bound', 'export interface Check { run(): number }', 'export class Links { run(): number { return 1; } }', 'main<T extends Check>(check: T)'],
    ['an interface that an object has', 'export interface Check { run(): number }', 'export const links: Check = { run: () => { return 1; } };', 'main(check: Check)'],
  ] as const).map(([what, type, implementation, signature]): Row => ({
    title: `L10 the receiver is of ${what}`,
    files: {
      'src/a.ts': main('return check.run();', "import type { Check } from './checks';", signature),
      'src/checks.ts': `${type}\n${implementation}\nexport class Other { run(): string { return 'other'; } }\n`,
    },
    // looked at, not tested: no test names the class that is passed
    options: { requirements: [requirement('FR-1', {}, 'inspection'), requirement('FR-2')] },
    changes: { 'the method of what can stand for it': ['src/checks.ts', 'return 1', 'return 2'] },
    keeps: { 'a method of the same name in a class that cannot': ['src/checks.ts', "'other'", "'new'"] },
  })),
  {
    title: 'L21 the receiver is of a generic interface, and the class has a type parameter itself',
    files: { 'src/a.ts': main("return store.get('x');", "import type { Store, User } from './store';", 'main(store: Store<User>)'), 'src/store.ts': STORE },
    options: { requirements: [requirement('FR-1', {}, 'inspection'), requirement('FR-2')] },
    changes: { 'the method of the generic class': ['src/store.ts', "'mem'", "'new'"], 'the method of a class without a parameter': ['src/store.ts', "'same'", "'new'"] },
    keeps: { 'a method that returns another type': ['src/store.ts', '+ 7', '+ 8'] },
  },
  {
    title: 'L28 the receiver is a type parameter with a bound that is generic',
    files: { 'src/a.ts': main("return store.get('x');", "import type { Store, User } from './store';", 'main<T extends Store<User>>(store: T)'), 'src/store.ts': STORE },
    options: { requirements: [requirement('FR-1', {}, 'inspection'), requirement('FR-2')] },
    changes: { 'the method of a class without a parameter': ['src/store.ts', "'same'", "'new'"], 'the method of the generic class': ['src/store.ts', "'mem'", "'new'"] },
  },
  {
    title: 'L28 the receiver is a type parameter without a bound',
    files: { 'src/a.ts': main("return (value as any).get('x');", '', 'main<T>(value: T)'), 'src/store.ts': STORE },
    options: { requirements: [requirement('FR-1', {}, 'inspection'), requirement('FR-2')] },
    changes: { 'every method of the name, of any type': ['src/store.ts', '+ 7', '+ 8'] },
    widened: [{ file: 'src/a.ts', line: 3, to: 'name', by: 'receiver-unknown' }],
  },
  ...([
    ['passed and not called', 'return [check.run];'],
    ['taken out of the receiver', 'const { run } = check;\n  return run;'],
  ] as const).map(([what, body]): Row => ({
    title: `L22 the method is ${what}`,
    files: {
      ...TEST, 'src/a.ts': main(body, "import { check } from './checks';"),
      'src/checks.ts': 'export abstract class Check { abstract run(): number }\nclass Links extends Check { run(): number { return 1; } stop(): number { return 7; } }\nexport const check: Check = new Links();\n',
    },
    changes: { 'the override': ['src/checks.ts', 'return 1', 'return 2'] },
    keeps: { 'another method of the class': ['src/checks.ts', 'return 7', 'return 8'] },
  })),
  ...([
    ['said to be of another type (`as`)', 'return (raw as Shown).show();', ''],
    ['told to be of another type by a function (`is`)', 'return isShown(raw) ? raw.show() : undefined;', 'export const isShown = (value: Raw): value is Shown => true;\n'],
  ] as const).map(([what, body, more]): Row => ({
    title: `L11 the receiver is ${what}`,
    files: {
      'src/a.ts': main(body, `import type { Raw, Shown } from './shown';${more === '' ? '' : "\nimport { isShown } from './shown';"}`, 'main(raw: Raw)'),
      'src/shown.ts': `export class Raw { show(): string { return 'raw'; } }\nexport interface Shown { show(): string; size: number }\nexport class Far { show(a: number, b: number): number { return a + b + 7; } }\n${more}`,
    },
    options: { requirements: [requirement('FR-1', {}, 'inspection'), requirement('FR-2')] },
    changes: { 'the method of the type that it was before': ['src/shown.ts', "'raw'", "'new'"] },
    keeps: { 'a method of the same name of neither type': ['src/shown.ts', '+ 7', '+ 8'] },
  })),
  {
    title: 'L11 the call is on a line whose errors are ignored',
    files: {
      'src/a.ts': main('// @ts-ignore\n  return raw.hidden();', "import type { Raw } from './shown';", 'main(raw: Raw)'),
      'src/shown.ts': "export class Raw { show(): string { return 'raw'; } }\nexport class Far { hidden(): number { return 7; } }\n",
    },
    options: { requirements: [requirement('FR-1', {}, 'inspection'), requirement('FR-2')] },
    changes: { 'every method of the name': ['src/shown.ts', 'return 7', 'return 8'] },
    widened: [{ file: 'src/a.ts', line: 6, to: 'name', by: 'receiver-unknown' }],
  },
  {
    title: 'the class has methods that are called without their names',
    files: {
      ...TEST, 'src/a.ts': main('return `${new Box()}`;', "import { Box } from './box';"),
      'src/box.ts': "export class Box {\n  toString() { return 'text'; }\n  toJSON() { return 'json'; }\n  *[Symbol.iterator]() { yield 'item'; }\n  get size() { return 'size'; }\n  quiet() { return 'quiet'; }\n}\n",
    },
    changes: { 'the text of the instance (toString)': ['src/box.ts', "'text'", "'new'"], 'the JSON of the instance (toJSON)': ['src/box.ts', "'json'", "'new'"], 'the iterator': ['src/box.ts', "'item'", "'new'"], 'a getter': ['src/box.ts', "'size'", "'new'"] },
    keeps: { 'a method that nothing calls': ['src/box.ts', "'quiet'", "'new'"] },
  },
  {
    title: 'the name of a function is in a string',
    files: { ...TEST, 'src/a.ts': main("return ['total'];"), 'src/far.ts': 'export const total = () => 1;\nexport const totals = () => 7;\n' },
    changes: { 'the function of the name': ['src/far.ts', '=> 1', '=> 2'] },
    keeps: { 'a function whose name only begins with it': ['src/far.ts', '=> 7', '=> 8'] },
  },
  {
    title: 'the path of a tracked file is in a string',
    files: { ...TEST, 'src/a.ts': main("return ['data/cases.json'];"), 'data/cases.json': '[1]\n', 'data/more.json': '[7]\n' },
    changes: { 'the file': ['data/cases.json', '[1]', '[]'] },
    keeps: { 'a file beside it': ['data/more.json', '[7]', '[]'] },
  },
  {
    title: 'the function is given on by another file',
    files: { ...TEST, 'src/a.ts': main('return add();', "import { add } from './index';"), 'src/index.ts': "export * from './b';\nexport { far } from './far';\n", 'src/b.ts': 'export const add = () => 1;\nexport const quiet = () => 7;\n', 'src/far.ts': 'export const far = () => 3;\n' },
    changes: { 'the function': ['src/b.ts', '=> 1', '=> 2'] },
    keeps: { 'another one of its file': ['src/b.ts', '=> 7', '=> 8'], 'one of another file': ['src/far.ts', '=> 3', '=> 4'] },
  },
  {
    title: 'the test names a module for a tool by the ending that it has after the build',
    files: { 'src/a.ts': main('return 1;'), 'src/b.ts': 'export const add = () => 1;\n', 'test/a.test.ts': "import { main } from '../src/a';\n\nvi.mock('../src/b.js');\n\n// @verifies FR-1-01\nit('works', () => main());\n" },
    changes: { 'the module': ['src/b.ts', '=> 1', '=> 2'] },
  },
  {
    title: 'the receiver is of an interface, and a generic function makes the object',
    files: {
      'src/a.ts': main("return store.get('x');", "import type { Store, User } from './store';", 'main(store: Store<User>)'), 'src/store.ts': STORE,
      'src/make.ts': "export function storeOf<T>(value: T) { return { get: (id: string) => { return id === 'made' ? value : value; } }; }\nexport const other = () => ({ got: () => 7 });\n",
    },
    options: { requirements: [requirement('FR-1', {}, 'inspection'), requirement('FR-2')] },
    changes: { 'the function that makes it': ['src/make.ts', "'made'", "'new'"] },
    keeps: { 'an object without a member of the name': ['src/make.ts', '=> 7', '=> 8'] },
  },
  {
    title: 'the class goes on from another one, whose method it calls',
    files: { ...TEST, 'src/a.ts': main('return new Box().open();', "import { Box } from './box';"), 'src/box.ts': "class Base { open() { return this.name(); } name() { return 'base'; } shut() { return 'shut'; } }\nexport class Box extends Base { name() { return 'box'; } }\n" },
    changes: { 'the method of the base': ['src/box.ts', 'return this.name()', 'return this.name() + 1'], 'the one that the base calls': ['src/box.ts', "'box'", "'new'"] },
    keeps: { 'one that nothing calls': ['src/box.ts', "'shut'", "'new'"] },
  },
  {
    title: 'a class of the project goes to code outside of it, with its name',
    files: { ...LIB, ...TEST, 'src/a.ts': main('return register(Box);', "import { register } from 'lib'; import { Box } from './b';"), 'src/b.ts': "export class Box { open() { return 'box'; } }\n" },
    changes: { 'a method of it': ['src/b.ts', "'box'", "'new'"] },
    widened: [{ file: 'src/a.ts', line: 5, to: 'name', by: 'escapes' }],
  },
  {
    title: 'the test reads a file below a folder that a constant has, and one below the folder of another file',
    files: {
      'src/a.ts': main('return 1;'), 'data/x.json': '[1]\n', 'test/data/x.json': '[2]\n', 'test/data/y.json': '[3]\n', 'test/support/root.ts': "import { join } from 'node:path';\nexport const ROOT = join(__dirname, '..', '..');\n",
      'test/a.test.ts': "import { readFileSync } from 'node:fs';\nimport { join } from 'node:path';\nimport { ROOT } from './support/root';\nconst DATA = join(__dirname, 'data');\n\n// @verifies FR-1-01\nit('reads', () => [readFileSync(join(DATA, 'x.json')), readFileSync(join(ROOT, 'docs', 'seen.md'))]);\n",
    },
    changes: { 'the file': ['test/data/x.json', '[2]', '[4]'], 'the file from the root': ['docs/seen.md', 'seen', 'new'] },
    keeps: { 'a file beside it': ['test/data/y.json', '[3]', '[4]'] },
  },
  {
    title: 'a script of JavaScript takes its modules by require, and gives an object',
    files: { ...TEST, 'src/a.ts': main('return run();', "import { run } from './b.js';"), 'src/b.js': "const { add } = require('./c');\nexports.run = () => add();\n", 'src/c.js': 'const add = () => 1;\nmodule.exports = { add };\n', 'src/d.js': 'exports.far = () => 7;\n' },
    changes: { 'the function behind both': ['src/c.js', '=> 1', '=> 2'] },
    keeps: { 'a module that nothing takes': ['src/d.js', '=> 7', '=> 8'] },
  },
  {
    title: 'a function of another script is called without an import',
    files: { 'src/a.js': '// @implements FR-1\nfunction main() { return add(); }\n', 'src/b.js': 'function add() { return 5; }\nfunction far() { return 7; }\n' },
    options: { requirements: [requirement('FR-1', {}, 'inspection'), requirement('FR-2')] },
    changes: { 'the function': ['src/b.js', 'return 5', 'return 6'] },
    keeps: { 'another one of the script': ['src/b.js', 'return 7', 'return 8'] },
  },
  {
    title: 'the values of a map are of an interface, and another file puts them there',
    files: {
      'src/a.ts': main("return commands.get('a')!.run();", "import { commands } from './b';"), 'src/b.ts': 'export interface Check { run(): number }\nexport const commands = new Map<string, Check>();\n',
      'src/c.ts': "import { commands, type Check } from './b';\nclass Links implements Check { run() { return 5; } stop() { return 3; } }\ncommands.set('a', new Links());\nexport const far = () => 7;\n",
    },
    options: { requirements: [requirement('FR-1', {}, 'inspection'), requirement('FR-2')] },
    changes: { 'the method of the class': ['src/c.ts', 'return 5', 'return 6'] },
    keeps: { 'a function beside it': ['src/c.ts', '=> 7', '=> 8'] },
    // a map is outside the project too: any method of what is put there may be called
    widened: [{ file: 'src/c.ts', line: 3, to: 'name', by: 'escapes' }],
  },
  {
    title: 'the receiver is of two types at once, and an object takes its method from another one',
    files: {
      'src/a.ts': main('return check.run();', "import type { Check } from './b';", 'main(check: Check & { id: string })'), 'src/b.ts': 'export interface Check { run(): number }\n', 'src/c.ts': 'export class Links { run() { return 5; } stop() { return 7; } }\n',
      'src/d.ts': "const base = { run() { return 3; } };\nexport const full = () => ({ ...base, id: 'x' });\n",
    },
    options: { requirements: [requirement('FR-1', {}, 'inspection'), requirement('FR-2')] },
    changes: { 'the method of a class of one of the types': ['src/c.ts', 'return 5', 'return 6'], 'the method that the object takes': ['src/d.ts', 'return 3', 'return 4'] },
    keeps: { 'another method of the class': ['src/c.ts', 'return 7', 'return 8'] },
  },
  {
    title: 'the receiver is of an interface, and the class that implements it has no name',
    files: { 'src/a.ts': main('return check.run();', "import type { Check } from './b';", 'main(check: Check)'), 'src/b.ts': 'export interface Check { run(): number }\n', 'src/c.ts': 'export default class {\n  size = 5;\n  run() { return this.size; }\n  stop() { return 7; }\n}\n' },
    options: { requirements: [requirement('FR-1', {}, 'inspection'), requirement('FR-2')] },
    changes: { 'the method': ['src/c.ts', 'return this.size', 'return this.size + 1'], 'a field of the class': ['src/c.ts', 'size = 5', 'size = 6'] },
    keeps: { 'another method': ['src/c.ts', 'return 7', 'return 8'] },
  },
  {
    title: 'the code imports a component in a language that is not read',
    files: { ...TEST, 'src/a.ts': main('return App;', "import App from './App.vue';"), 'src/App.vue': '<script setup>\nimport { add } from "./b"\n</script>\n', 'src/b.ts': 'export const add = () => 1;\n' },
    changes: { 'what the component imports': ['src/b.ts', '=> 1', '=> 2'] },
    widened: [{ file: 'src/App.vue', line: 1, to: 'all', by: 'no-reader' }],
  },
  {
    title: 'an import asks a file for a name that it does not have',
    files: { ...TEST, 'src/a.ts': main('return gone();', "import { gone } from './b';"), 'src/b.ts': 'export const quiet = () => 1;\n', 'src/far.ts': 'export const far = () => 7;\n' },
    changes: { 'a function of that file': ['src/b.ts', '=> 1', '=> 2'] },
    keeps: { 'one of another file': ['src/far.ts', '=> 7', '=> 8'] },
    widened: [{ file: 'src/a.ts', line: 5, to: 'file', by: 'import-missing' }],
  },
  {
    title: 'L17 a comment tells a tool what to do',
    files: {
      'src/a.tsx': `/** @jsx h */\n${main('/* eslint-disable no-new */\n  return <p />;', "import { h } from './h';")}`, 'src/h.ts': 'export const h = () => 1;\nexport const k = () => 2;\n',
      'test/a.test.ts': "/** @vitest-environment node */\nimport { main } from '../src/a';\n\n// @verifies FR-1-01\nit('works', () => main());\n",
    },
    changes: { 'the function of the JSX': ['src/a.tsx', '@jsx h', '@jsx k'], 'the environment of a test file': ['test/a.test.ts', 'environment node', 'environment jsdom'] },
    keeps: { 'a rule of a linter': ['src/a.tsx', 'no-new', 'no-var'] },
  },
];

// @verifies FINGERPRINT-7-01
describe.each(ROWS)('$title', ({ files, options, changes, keeps = {}, widened = [] }) => {
  it.each(Object.entries(changes))('changes with %s', async (_what, [path, from, to, values = 'both']) => {
    expect(await make(files, options).alters([path, from, to])).toBe(values);
  });

  it.each(Object.entries(keeps))('does not change with %s', async (_what, change) => {
    expect(await make(files, options).alters(change)).toBe('none');
  });

  it('says each place that was widened, and no other', async () => {
    const states = await make(files, options).states();
    expect(states.widened).toEqual(widened);
    // the blocks are of the languages of the project: what a script of the shell may run is not in TypeScript only
    expect(Object.values(states.precision).some((each) => each.widened > 0)).toBe(widened.length > 0);
  });
});

/**
 * The control that no range is narrowed in silence. For each form that is not decided, four steps:
 *  1. with a form that is decided in its place, nothing is widened, and the hidden block is no premise;
 *  2. with the form, one place is widened, with its reason and its line;
 *  3. the state changes with a block of the range whose name is written nowhere in the code that reaches it;
 *  4. the state does not change with a block outside the range.
 */
interface Form {
  title: string;
  /** The body of `main` when it is decided, and when it is not; both on line 5 */
  decided: string;
  form: string;
  imports: string;
  to: Widened['to'];
  by: Widened['by'];
  hidden: Change;
  outside: Change;
}
const HIDDEN_FAR: Change = ['src/far.ts', "'far'", "'new'"];
const OUTSIDE_ALL: Change = ['CHANGELOG.md', 'Changes', 'New'];
const FORMS: Form[] = [
  { title: 'a module is passed as a value', imports: "import * as b from './b';", decided: 'return b.add();', form: 'return Object.keys(b);', to: 'file', by: 'namespace-value', hidden: ['src/b.ts', "'quiet'", "'new'"], outside: HIDDEN_FAR },
  { title: 'a module is loaded from a folder by a name that is made', imports: "import { add } from './b';", decided: "return import('./plugins/one').then((it) => it.one());", form: "return import('./plugins/' + add());", to: 'folder', by: 'import-unknown', hidden: ['src/plugins/two.ts', "'two'", "'new'"], outside: HIDDEN_FAR },
  { title: 'a module is loaded by a name that is not known', imports: "import { add } from './b';", decided: 'return add();', form: 'return require(add());', to: 'all', by: 'import-unknown', hidden: HIDDEN_FAR, outside: OUTSIDE_ALL },
  { title: 'an import names no file that is there', imports: "import { add } from './b';\nimport { gone } from './gone';".replace('\n', ' '), decided: 'return add();', form: 'return gone();', to: 'all', by: 'import-missing', hidden: HIDDEN_FAR, outside: OUTSIDE_ALL },
  { title: 'a text is run as code', imports: "import { add } from './b';", decided: 'return add();', form: 'return eval(add());', to: 'all', by: 'evaluated', hidden: HIDDEN_FAR, outside: OUTSIDE_ALL },
  { title: 'a global is written', imports: "import { add } from './b';", decided: 'return add();', form: "(globalThis as Record<string, unknown>)['add'] = add;", to: 'all', by: 'global', hidden: HIDDEN_FAR, outside: OUTSIDE_ALL },
  { title: 'the receiver has no type', imports: "import { Box } from './b';", decided: 'return new Box().open();', form: 'return (JSON.parse("{}")).open();', to: 'name', by: 'receiver-unknown', hidden: ['src/far.ts', "'open'", "'new'"], outside: HIDDEN_FAR },
  { title: 'the name of the method is not known', imports: "import { add, Box } from './b';", decided: 'return new Box().open();', form: 'return new Box()[add() as keyof Box]();', to: 'name', by: 'member-unknown', hidden: ['src/b.ts', "'shut'", "'new'"], outside: HIDDEN_FAR },
  { title: 'the name of the method is not known, and the receiver has no type', imports: "import { add, Box } from './b';", decided: 'return new Box().open();', form: 'return JSON.parse("{}")[add()]();', to: 'all', by: 'member-unknown', hidden: HIDDEN_FAR, outside: OUTSIDE_ALL },
  { title: 'an instance goes to a function outside the project', imports: "import { Box } from './b'; import { register } from 'lib';", decided: 'return new Box().open();', form: 'return register(new Box());', to: 'name', by: 'escapes', hidden: ['src/b.ts', "'shut'", "'new'"], outside: HIDDEN_FAR },
];
const FORM_FILES: Files = {
  ...TEST, 'CHANGELOG.md': '# Changes\n',
  'src/b.ts': "export const add = () => 'add';\nexport const quiet = () => 'quiet';\nexport class Box { open() { return 'box'; } shut() { return 'shut'; } }\n",
  'src/far.ts': "export const far = () => 'far';\nexport class Door { open() { return 'open'; } }\n",
  'src/plugins/one.ts': "export const one = () => 'one';\n", 'src/plugins/two.ts': "export const two = () => 'two';\n",
  ...LIB,
};

// @verifies FINGERPRINT-8-01
describe.each(FORMS)('widening: $title', ({ decided, form, imports, to, by, hidden, outside }) => {
  const files = (body: string): Files => ({ ...FORM_FILES, 'src/a.ts': main(body, by === 'import-missing' && body === decided ? "import { add } from './b';" : imports) });

  it('1. a form that is decided widens nothing, and the hidden block is no premise', async () => {
    const states = make(files(decided));
    expect((await states.states()).widened).toEqual([]);
    expect(await states.alters(hidden)).toBe('none');
  });

  it(`2. the form widens to ${to}, and says why and where`, async () => {
    const { widened, precision } = await make(files(form)).states();
    expect(widened).toEqual([{ file: 'src/a.ts', line: by === 'import-missing' ? 1 : 5, to, by }]);
    expect(precision['ts']!.widened).toBeGreaterThan(0);
  });

  it('3. the state changes with a block of the range that is named nowhere', async () => {
    expect(await make(files(form)).alters(hidden)).toBe('both');
  });

  it('4. the state does not change with what is outside the range', async () => {
    expect(await make(files(form)).alters(outside)).toBe('none');
  });
});

// @verifies CONFORM-5-01
describe('what the summary has of the premises', () => {
  it('L24 a process with a variable command is a place that is not decided, and widens nothing', async () => {
    const states = await make({ ...CLI, 'test/a.test.ts': "import { spawnSync } from 'node:child_process';\n\n// @verifies FR-1-01\nit('runs', () => run('node', ['x']));\n\n// @verifies FR-1-01\nconst run = (command: string, args: string[]) => spawnSync(command, args);\n" }).states();
    expect(states.undecided).toEqual([{ file: 'test/a.test.ts', line: 7, what: 'process' }]);
    expect(states.widened).toEqual([]);
  });

  it('a variable path that is read, and a made name that a function of the language calls, are such places too', async () => {
    const body = 'return readFileSync(path);';
    const states = await make({ ...TEST, 'src/a.ts': main(body, "import { readFileSync } from 'node:fs';", 'main(path: string)') }).states();
    expect(states.undecided).toEqual([{ file: 'src/a.ts', line: 5, what: 'read' }]);
    // a name in a folder that is not known is no path of the project either
    const joined = await make({ ...TEST, 'src/a.ts': main("return readFileSync(join(folder, 'x.json'));", "import { readFileSync } from 'node:fs'; import { join } from 'node:path';", 'main(folder: string)') }).states();
    expect(joined.undecided).toEqual([{ file: 'src/a.ts', line: 5, what: 'read' }]);
  });

  it('a path or a command that a constant holds is decided', async () => {
    const body = 'return [readFileSync(CASES), execFileSync(COMMAND, [])];';
    const states = await make({ ...TEST, 'src/a.ts': `${main(body, "import { readFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process';")}\nconst CASES = 'data/cases.json';\nconst COMMAND = 'node';\n`, 'data/cases.json': '[1]\n' }).states();
    expect(states.undecided).toEqual([]);
  });

  it('a package of the project that is found by its build output is the whole project, before the build and after it', async () => {
    const it = make({
      'packages/app/src/a.ts': main('return add();', "import { add } from '@sample/lib';"), 'packages/app/package.json': '{ "name": "@sample/app", "version": "1.0.0", "dependencies": { "@sample/lib": "*" } }\n',
      'packages/lib/src/index.ts': 'export const add = () => 1;\n', 'packages/lib/package.json': '{ "name": "@sample/lib", "version": "1.0.0", "types": "dist/index.d.ts" }\n',
    }, { requirements: [requirement('FR-1', {}, 'inspection')], settings: { fragments: [{ sources: ['packages/*/src/**'], tests: [] }] } });
    mkdirSync(join(it.directory, 'node_modules/@sample'), { recursive: true });
    symlinkSync('../../packages/lib', join(it.directory, 'node_modules/@sample/lib'));
    expect((await it.states()).widened).toEqual([{ file: 'packages/app/src/a.ts', line: 1, to: 'all', by: 'build-output' }]);
    expect(await it.alters(['packages/lib/src/index.ts', '=> 1', '=> 2'])).toBe('both');
    const before = await it.values();
    it.write('packages/lib/dist/index.d.ts', 'export declare const add: () => number;\n');
    expect(await it.values()).toEqual(before);
  });

  it('L15 a tracked file that is a premise of no requirement is listed, and one that the table leaves out is not', async () => {
    const it = make({ ...CLI, ...TEST });
    const before = (await it.states()).premiseOfNone;
    it.write('tool.toml', 'a = 1\n');
    it.write('LICENSE', 'x\n');
    it.add();
    expect((await it.states()).premiseOfNone).toEqual([...before, 'tool.toml'].sort());
  });

  it('L2 building the output, which git ignores, changes no state', async () => {
    const it = make({ ...CLI, 'test/a.test.ts': DIST_TEST });
    const before = await it.values();
    it.write('dist/a.mjs', 'console.log(1);\n');
    it.add();
    expect(await it.values()).toEqual(before);
  });

  it('L27 an evidence file that is added changes no state, although the range is all files', async () => {
    const it = make({ ...CLI, 'test/a.test.ts': DIST_TEST });
    expect(await it.alters(['review/evidence/FR-1/note.yaml', '', 'a: 1\n'])).toBe('none');
    // positive control: another file that is added does
    expect(await it.alters(['templates/more.txt', '', 'more\n'])).toBe('both');
  });
});

// @verifies FINGERPRINT-7-02
describe('a block that is added to the range, or gone from it', () => {
  it('changes the state as a changed block does', async () => {
    const it = make({ ...TEST, 'src/a.ts': main('return check.run();', "import type { Check } from './checks';", 'main(check: Check)'), 'src/checks.ts': 'export interface Check { run(): number }\nexport class One implements Check { run() { return 1; } }\n' });
    expect(await it.alters(['src/more.ts', '', "import type { Check } from './checks';\nexport class Two implements Check { run() { return 2; } }\n"])).toBe('both');
    expect(await it.alters(['src/checks.ts', 'export class One implements Check { run() { return 1; } }\n', ''])).toBe('both');
  });
});

// @verifies FINGERPRINT-8-01
describe('code of another language', () => {
  it('rests on all files, also on a script of JavaScript that the settings do not name and for which typescript may not be there', async () => {
    const it = make({ 'src/a.go': 'package a\n\n// @implements FR-1\nfunc Main() int { return 1 }\n', 'tools/run.js': 'exports.run = () => 1;\n' }, { requirements: [requirement('FR-1', {}, 'inspection')], settings: { fragments: [{ sources: ['src/**'], tests: [] }] } });
    const { widened, unreadLanguages } = await it.states();
    expect([widened, unreadLanguages]).toEqual([[{ file: 'src/a.go', line: 1, to: 'all', by: 'no-reader' }], ['go']]);
    expect(await it.alters(['tools/run.js', '=> 1', '=> 2'])).toBe('both');
  });
});

// @verifies FINGERPRINT-8-02
describe('what TypeScript needs to tell the callees', () => {
  const files: Files = { ...TEST, 'src/a.ts': main('return new Box().open();', "import { Box } from './b';"), 'src/b.ts': FORM_FILES['src/b.ts']! };

  it('does not fail without tsconfig.json', async () => {
    const it = make(files);
    it.drop('tsconfig.json');
    expect((await it.states()).states.has('FR-1')).toBe(true);
  });

  it('fails when a package that is imported is not installed, as the callees would be told otherwise after the install', async () => {
    const it = make({ ...files, 'src/a.ts': main('return lib();', "import { lib } from 'lib';"), 'package-lock.json': lock({ 'node_modules/lib': { version: '1.0.0', integrity: 'sha512-lib' } }) });
    await expect(it.states()).rejects.toThrow('install the packages first');
  });
});
