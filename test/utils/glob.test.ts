/**
 * The expansion of path patterns (src/utils/glob.ts).
 *
 * Test design:
 *  - Question: does each form of a pattern name the files and folders that its rule says, with names of a leading `.` left out unless the
 *    pattern begins with `.`, and are the forms that are not supported an error? Source: the design item PORTABILITY-004. Method: a folder
 *    with made-up files; one pattern for each form. Criterion: the exact list of paths; an error that names the pattern.
 *  - Question: is the rule one for the files on disk (`globSync`) and for a list of known paths (`globMatcher`)? Method: the same patterns
 *    over the same files. Criterion: the same files.
 *  - Question: is the case ignored on macOS and Windows only? Method: the module loaded with each `process.platform`.
 */
import { afterAll, describe, expect, it, vi } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { globMatcher, globSync } from '../../src/utils/glob.js';

const FILES = ['.hidden.ts', '.config/k.ts', 'a.ts', 'b.ts', 'c1.ts', 'src/.env.ts', 'src/x.ts', 'src/deep/y.ts', 'src/deep/z.go'];

const root = mkdtempSync(join(tmpdir(), 'speckeeper-glob-'));
for (const file of FILES) {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), '');
}
afterAll(() => rmSync(root, { recursive: true, force: true }));

// @verifies PORTABILITY-004
describe('the expansion of a path pattern', () => {
  it.each([
    ['*.ts', ['a.ts', 'b.ts', 'c1.ts']],
    ['?.ts', ['a.ts', 'b.ts']],
    ['[a-b].ts', ['a.ts', 'b.ts']],
    ['[!a].ts', ['b.ts']],
    ['src/*', ['src/deep', 'src/x.ts']],
    ['**/*.ts', ['a.ts', 'b.ts', 'c1.ts', 'src/deep/y.ts', 'src/x.ts']],
    ['src/**/*.{ts,go}', ['src/deep/y.ts', 'src/deep/z.go', 'src/x.ts']],
    ['{c1.ts,src/{x.ts,deep/z.go}}', ['c1.ts', 'src/deep/z.go', 'src/x.ts']],
    ['.*.ts', ['.hidden.ts']],
    ['**/.*.ts', ['.hidden.ts', 'src/.env.ts']],
    ['.config/*.ts', ['.config/k.ts']],
  ])('%s names %j, on disk and in a list of paths', (pattern, paths) => {
    expect(globSync(pattern, { cwd: root })).toEqual(paths);
    expect(FILES.filter(globMatcher(pattern)).sort()).toEqual(paths.filter((path) => FILES.includes(path)));
  });

  it.each([
    ['src/*', ['src/x.ts']],
    ['src/**', ['src/deep/y.ts', 'src/deep/z.go', 'src/x.ts']],
    ['src', []],
    ['*', ['a.ts', 'b.ts', 'c1.ts']],
  ])('%s names the files %j only, for a caller that reads them', (pattern, paths) => {
    expect(globSync(pattern, { cwd: root, filesOnly: true })).toEqual(paths);
  });

  it.each(['@(a|b).ts', '!(a).ts', '{1..3}.ts', 'a\\*.ts'])('%s is an error that names the pattern, not a pattern that matches nothing', (pattern) => {
    expect(() => globSync(pattern, { cwd: root })).toThrow(`Unsupported glob syntax in "${pattern}"`);
    expect(() => globMatcher(pattern)).toThrow(`Unsupported glob syntax in "${pattern}"`);
  });

  it.each([
    ['darwin', ['a.ts']],
    ['win32', ['a.ts']],
    ['linux', []],
  ])('A*.TS on %s names %j', async (platform, paths) => {
    vi.resetModules();
    vi.stubGlobal('process', Object.create(process, { platform: { value: platform } }));
    try {
      const glob = await import('../../src/utils/glob.js');
      expect(glob.globSync('A*.TS', { cwd: root })).toEqual(paths);
      expect(FILES.filter(glob.globMatcher('A.TS'))).toEqual(paths);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
