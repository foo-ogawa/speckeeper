/**
 * TRANSPARENCY-007: the file and the line of a spec in the output of lint and check
 *
 * Test design:
 *  - Question: which line states a spec, and does looking up every spec of a file read each of its lines once? Source: the lines that lint and
 *    check write for a spec; a file of thousands of specs was read from its head for every spec. Method: files with the forms of an `id` line, and
 *    the calls of a regular expression while the specs of a file that is already read are looked up. Criterion: the first line that states exactly the
 *    ID; a few calls for each spec, however many lines the file has.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { specLocator } from '../../src/cli/spec-files.js';

let root: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'speckeeper-spec-files-'));
});

afterEach(() => {
  vi.restoreAllMocks();
  rmSync(root, { recursive: true, force: true });
});

/** The lookup of the places of these IDs, all held by one file of this text */
function locator(text: string, ids: string[]): ReturnType<typeof specLocator> {
  const file = join(root, 'specs.yaml');
  writeFileSync(file, text);
  return specLocator([{ data: ids.map((id) => ({ id, _sourceFile: file })) }] as never, root);
}

// @verifies TRANSPARENCY-007-02
describe('TRANSPARENCY-007: the line of a spec in its file', () => {
  it.each([
    ['id: A-1', 1], ['  - id: A-1', 1], ['-id: A-1', 1], ['\tid:A-1  ', 1], ['id: A-10\nid: A-1\nid: A-1', 2], ['x: 1\r\n- id: A-1\r\ny: 2\r\n', 2],
    ['id: "A-1"', undefined], ['# id: A-1', undefined], ['id: A-1 # first', undefined], ['uuid: A-1', undefined], ['- - id: A-1', undefined], ['', undefined],
  ])('TRANSPARENCY-007-02 of %j is %s', (text, line) => {
    expect(locator(text, ['A-1'])('A-1')).toEqual([{ file: 'specs.yaml', ...(line === undefined ? {} : { line }) }]);
  });

  it('TRANSPARENCY-007-02 takes the characters of an ID as they are', () => {
    expect(locator('id: AxB\nid: A.B\n', ['A.B'])('A.B')).toEqual([{ file: 'specs.yaml', line: 2 }]);
  });

  it('TRANSPARENCY-007-02 finds every spec of a large file without reading its lines again for each', () => {
    const ids = Array.from({ length: 1000 }, (_, n) => `NOTE-${n}`);
    const locate = locator(`specs:\n${ids.map((id) => `  - id: ${id}\n    body: text\n`).join('')}`, ids);

    locate(ids[0]); // reads the file
    const exec = vi.spyOn(RegExp.prototype, 'exec');
    const places = ids.map((id) => locate(id));
    const tests = exec.mock.calls.length;
    vi.restoreAllMocks();

    expect(places).toEqual(ids.map((_, n) => [{ file: 'specs.yaml', line: 2 + 2 * n }]));
    // a search of the lines for each spec tests about 1,000,000
    expect(tests).toBeLessThan(10 * ids.length);
  });
});
