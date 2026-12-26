/**
 * `speckeeper check` with the values that an item says its code holds (`inCode: true` of `values`).
 *
 * Test design:
 *  - Question 1: does the check find a value of the SSOT and one of the code that are no longer the same? Source: the requirement that a contradiction
 *    between the sources and the SSOT fails, and the design that a value of an item disagrees with its code. Method: a design item with a limit in
 *    TypeScript and Go; the value changed in the SSOT, and in the code of one language. Criterion: the error with the item, the value and the
 *    language; none before the change.
 *  - Question 2: is a value found in each form in which it may be written, and not where it is only a part of another, or in a comment? Method: the
 *    tokens of each form of numbers, texts and truth values, with negative controls.
 *  - Question 3: does nothing fail for an item that does not say so, for a value that the code computes and for a language without code? Source: the check may
 *    not fail a right use; `inCode` is left out where the code holds no literal. Method: the same projects without the field.
 *  - Question 4: can the check pass over a change? Known: another literal of the same value in the code of the item. The test holds this limit.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { stringify } from 'yaml';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkCommand } from '../../src/cli/check.ts';
import { tokenHolds } from '../../src/core/ssot-values.ts';

// @verifies VALUE-3-01, VALUE-3-02, FR-008-01
describe('the values that the code of an item holds', { timeout: 60_000 }, () => {
  let directory: string;
  let output: string[];
  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-code-values-'));
    output = [];
    vi.spyOn(process, 'cwd').mockReturnValue(directory);
    vi.spyOn(console, 'log').mockImplementation((...args) => void output.push(args.join(' ')));
    vi.spyOn(console, 'error').mockImplementation((...args) => void output.push(args.join(' ')));
  });
  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(directory, { recursive: true, force: true });
  });
  const write = (path: string, content: string) => {
    mkdirSync(dirname(join(directory, path)), { recursive: true });
    writeFileSync(join(directory, path), content);
  };
  const TS = '// @implements DS-1\nexport function query(n: number): boolean {\n  // at most 99\n  return n <= 10;\n}\n';
  const GO = 'package a\n\n// @implements DS-1\nconst Max = 10\n';
  const YAML = '# at most 99\nmax: 10\n';
  const LIMIT = { subject: 'query.limit', property: 'max', value: 10, inCode: true };
  const check = async (values: object[], { ts = TS, go = GO, yaml = YAML, languages = ['ts', 'go', 'file'], ssot = {} }: { ts?: string; go?: string; yaml?: string; languages?: string[]; ssot?: object } = {}) => {
    output.length = 0;
    process.exitCode = undefined;
    write('node_modules/local/design-item.contract.yaml', stringify({ id: 'speckeeper.design-item', version: '1.0.0', typeName: 'Item', schema: { type: 'object' } }));
    write('ssot.config.yaml', stringify({ contracts: ['node_modules/local'], instances: [{ files: ['design.yaml'], contract: 'speckeeper.design-item@1.0.0' }] }));
    write('.gitignore', 'node_modules\n');
    write('design.yaml', stringify({ id: 'DS-1', derivedFrom: 'record', appliesTo: { languages }, values }));
    write('src/a.ts', ts);
    write('src/a.go', go);
    write('deploy/a.yaml', yaml);
    write('speckeeper.config.yaml', stringify({ ssot: { fragments: [{ sources: ['src/**'] }], files: [{ files: ['deploy/**'], items: ['DS-1'] }], values: true, requireRequirementTrace: { enforce: false, reason: 'none here' }, ...ssot } }));
    execFileSync('git', ['init', '-q'], { cwd: directory });
    execFileSync('git', ['add', '-A'], { cwd: directory, stdio: 'ignore' });
    await checkCommand(undefined, {});
    const lines = output.join('\n').split('\n').map((line) => line.trim());
    return { errors: lines.filter((line) => /[✗⚠]|Check failed/.test(line)), summary: lines.find((line) => line.startsWith('Values:')) };
  };
  const failure = (value: unknown, languages: string) =>
    `✗ [DS-1] VALUES-004 The max of query.limit is ${JSON.stringify(value)} in DS-1 (design.yaml), and no code of ${languages} whose @implements names DS-1 holds that value`;

  it('passes a value that the code of each language holds, and counts it', async () => {
    expect(await check([LIMIT])).toEqual({ errors: [], summary: 'Values: 1 (conflicting pairs 0), error names: 0 (in no fragment 0), values that the code holds: 1 (missing 0)' });
  });

  it('fails after a change of the SSOT alone, and after one of the code of one language alone', async () => {
    expect(await check([{ ...LIMIT, value: 20 }])).toEqual({ errors: [failure(20, 'ts, go')], summary: expect.stringContaining('values that the code holds: 1 (missing 1)') });
    expect((await check([LIMIT], { go: GO.replace('10', '20') })).errors).toEqual([failure(10, 'go')]);
    // the files of `files` are not read for a value
    expect((await check([LIMIT], { yaml: YAML.replace('10', '20') })).errors).toEqual([]);
    expect((await check([LIMIT], { ts: TS.replace('10', '20') })).errors).toEqual([failure(10, 'ts')]);
  });

  it('does not take a value in a comment for one of the code', async () => {
    expect((await check([{ ...LIMIT, value: 99 }])).errors).toEqual([failure(99, 'ts, go')]);
  });

  it.each<[string, object, string[], string]>([
    ['a value of file', { language: 'file' }, ['ts', 'file'], 'file'],
    ['a value of an item of files only', {}, ['file'], 'file'],
    ['a value of an item of files and documents only', {}, ['file', 'doc'], 'file, doc'],
    ['a value of doc', { language: 'doc' }, ['ts', 'doc'], 'doc'],
  ])('fails for inCode of %s, as only the code of fragments is read, whatever the file holds', async (_what, more, languages, named) => {
    const wrong = `✗ [DS-1] VALUES-005 The max of query.limit in DS-1 (design.yaml) has inCode, which is checked in the code of fragments only, and it is a value of ${named}: leave inCode out, or give the value the language of the code that holds it`;
    // the value in a comment of the file, in a comment of another style, and as it is: none of them is a check
    for (const yaml of ['# at most 10\nmax: 20\n', '/* 10 */\nmax: 20\n', YAML]) {
      const { errors, summary } = await check([{ ...LIMIT, ...more }], { languages, yaml });
      expect(errors).toEqual([wrong]);
      expect(summary).toContain('values that the code holds: 1 (missing 1)');
    }
  });

  it('reads the code of the language of the value only, and none of a fragment of another item', async () => {
    expect((await check([{ ...LIMIT, language: 'go' }], { ts: TS.replace('10', '20') })).errors).toEqual([]);
    expect((await check([{ ...LIMIT, language: 'go' }], { go: GO.replace('10', '20') })).errors).toEqual([failure(10, 'go')]);
    const other = 'package a\n\n// @implements DS-1\nconst Min = 1\n\nconst Max = 10\n';
    expect((await check([LIMIT], { go: other, ssot: { requireRequirementTrace: { enforce: false, reason: 'none' } } })).errors).toContain(failure(10, 'go'));
  });

  it.each([
    ['shell', 'src/a.sh', '# @implements DS-1\ntries() {\n  for i in {1..N}; do try "$i"; done\n}\n'],
    ['swift', 'src/a.swift', '// @implements DS-1\nfunc tries() {\n  for i in 1...N { attempt(i) }\n}\n'],
    ['rust', 'src/a.rs', '// @implements DS-1\nfn tries() {\n    for i in 1..=N { attempt(i); }\n}\n'],
  ])('finds the end of a range in %s, and its change', async (language, path, code) => {
    write(path, code.replace('N', '5'));
    expect((await check([{ ...LIMIT, value: 5 }], { languages: [language] })).errors).toEqual([]);
    write(path, code.replace('N', '6'));
    expect((await check([{ ...LIMIT, value: 5 }], { languages: [language] })).errors).toEqual([failure(5, language)]);
  });

  it('fails nothing for a value without inCode, for one that is computed, and for a language without code', async () => {
    const { inCode: _inCode, ...plain } = LIMIT;
    expect(await check([{ ...plain, value: 20 }])).toEqual({ errors: [], summary: 'Values: 1 (conflicting pairs 0), error names: 0 (in no fragment 0)' });
    expect((await check([{ ...plain, value: 1024 }], { ts: TS.replace('10', '1 << 10') })).errors).toEqual([]);
    expect((await check([LIMIT], { languages: ['ts', 'rust'] })).errors).toEqual([]);
    expect((await check([{ ...LIMIT, value: 20 }], { ssot: { values: false } })).errors).toEqual([]);
  });

  it('does not take a value of a helper of the tests for one of the code', async () => {
    write('test/a.test.ts', "// @implements DS-1\nexport const LIMIT = 20;\n\n// @verifies DS-1\nit('a', () => {});\n");
    const fragments = [{ sources: ['src/**'], tests: ['test/**'] }];
    expect((await check([{ ...LIMIT, value: 20 }], { ssot: { fragments } })).errors).toEqual([failure(20, 'ts, go')]);
  });

  it('fails for a value of an item without any code', async () => {
    expect((await check([LIMIT], { languages: ['rust'] })).errors).toEqual([failure(10, 'rust')]);
  });

  it('known limit: another literal of the same value hides the change', async () => {
    expect((await check([LIMIT], { ts: TS.replace('n <= 10', 'n <= 20 && n !== 10') })).errors).toEqual([]);
  });

  it.each<[unknown, string[], string[]]>([
    [10, ['10', '1_0', '10.0', '1e1', '0xA', '0b1010', '0o12', '10n', '10usize', "'LIMIT 10'", '10;'], ['100', '110', '1.10', 'v10', '"10.5"', '0x10', 'ten']],
    [0.5, ['0.5', '.5', '5e-1'], ['5', '10.5']],
    [1.5, ['1.5', '"1.5"', "'1.5.'", '1.5f'], ['"1.5.2"', '"^1.5.10"', '"0.1.5"', '1.50.1']],
    [1, ['1', '1..5'], ['"1.2"', '"1.2.3"']],
    [5, ['{1..5}', '1...5', '1..5', '..5', '..<5'], ['1.5', '"1.5.2"', '"1.2.5"', '.5', 'v.5', '1..50', '1...5.2']],
    [0.5, ['.5', '1...5 .5'], ['1..5', '1...5']],
    [-1, ['1'], ['11']],
    [true, ['true', 'True', 'TRUE'], ['trueish', '"is true"']],
    ['BIGINT', ['BIGINT', "'BIGINT'", '"CAST(x AS BIGINT)"'], ['BIGINTS', 'MY_BIGINT', '"bigint"']],
    ['a-b', ['"a-b"', '"x a-b"'], ['"aa-b"', '"a-bc"']],
    ['?', ['"?"', '"id=?"'], ['"x"']],
    ['', [], ['""']],
  ])('finds %j as a literal of its value', (value, held, others) => {
    expect(held.filter((token) => !tokenHolds(token, value))).toEqual([]);
    expect(others.filter((token) => tokenHolds(token, value))).toEqual([]);
  });
});
