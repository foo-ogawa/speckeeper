/**
 * The records of the verification of the requirements (src/review/verification.ts, src/review/record.ts) and `check` with `ssot.verification`.
 *
 * Test design:
 *  - Question 1: does `check` fail for the requirement that is another than its record says, name what changed, and fail for no other requirement? Source: FR-012-02, FR-014-01,
 *    FR-015-01, FR-016-01, FR-016-02, FR-017-02. Method: a project of two requirements — one through a design item and a decision, one that its code names itself — with
 *    a record of each; then one change at a time (a statement, a criterion, a block, a helper of a test, a test, an import, an annotation, a block that is new or
 *    gone, a whole file). Criterion: the codes, the requirement and the words of the change. Negative controls: a comment, the layout, a title, a new version of the tool.
 *  - Question 2: is a record that was changed by hand a failure? Source: FR-022-01 (without the signature). Method: the order of two lines, a value, a value with
 *    another record's digest, a comment, a record of another requirement under the name, a file that is no record.
 *  - Question 3: which states fail, and does none count as verified without a checked signature? Source: VERIFY-2, VERIFY-4. Method: the state from the roles that are
 *    signed, one by one; a record that holds signatures, which nothing checks.
 *  - Question 4: is the text that a signature is over fixed, and other for another requirement, role or value? Method: the exact text.
 *  - Question 5: do `review rebaseline`, `review --prune` and `lint` leave the records and what they say alone? Method: each command after a change.
 *  - Question 6: can the records be in a folder outside the project? Does nothing change without the setting?
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stringify } from 'yaml';
import { z } from 'zod';
import { checkCommand } from '../../src/cli/check.js';
import { lintCommand } from '../../src/cli/lint.js';
import { reviewCommand, reviewRebaselineCommand } from '../../src/cli/review.js';
import { checkSsotInventory } from '../../src/core/ssot-inventory.js';
import { loadSsotSpecs } from '../../src/core/ssot-specs.js';
import { schemas } from '../../src/generated/schemas.js';
import type { CheckReport } from '../../src/generated/types.js';
import { formatRecord, recordPath, signedText, verificationDigest, VerificationRecordSchema, writeRecord, type SignatureRole, type VerificationRecord } from '../../src/review/record.js';
import type { CheckedSignature } from '../../src/review/signatures.js';
import { assessVerification, readVerification, recordDir, verificationRecord, verificationUnits, type CurrentUnits } from '../../src/review/verification.js';
import { loadConfig } from '../../src/utils/config-loader.js';
import { writeSsotProject } from '../support/ssot-project.js';

// the files that are read are counted
vi.mock('node:fs', async (original) => {
  const fs = await original<typeof import('node:fs')>();
  return { ...fs, readFileSync: vi.fn(fs.readFileSync) };
});

const criteria = (id: string) => [{ id: `${id}-01`, description: 'It is so.', verificationMethod: 'test' }];
const ITEMS = {
  requirement: ['FR-1', 'FR-2'].map((id) => ({ id, name: id, description: `The need of ${id}.`, basis: [{ kind: 'decision', ref: 'r', note: 'n' }], acceptanceCriteria: criteria(id) })),
  design: [{ id: 'DS-1', title: 'DS-1', statement: 'The sum.', derivedFrom: 'requirement', satisfiesTargets: ['FR-1'], appliesTo: { languages: ['ts'] }, acceptanceCriteria: criteria('DS-1') }],
  decision: [{ id: 'DC-1', title: 'DC-1', statement: 'By a loop.', appliesTo: { languages: ['ts'] }, refinesTargets: ['DS-1'] }],
};
const FILES = {
  'src/a.ts': "import { add } from './b';\n\n// @implements DS-1\nexport const total = (a: number[]) => a.reduce(add);\n\n// @implements DC-1\nconst step = 1;\n",
  'src/b.ts': '// @implements FR-2\nexport const add = (a: number, b: number) => a + b;\n',
  'deploy/a.sql': 'SELECT 1;\n',
  'test/a.test.ts': "import { total } from '../src/a';\n\nconst ONE = [1];\n\n// @verifies DS-1-01, FR-1-01\nit('sums', () => total(ONE));\n",
  'test/b.test.ts': "// @verifies FR-2-01\nit('adds', () => {});\n",
};
const SSOT = { fragments: [{ sources: ['src/**'], tests: ['test/**'] }], files: [{ files: ['deploy/**'], items: ['DS-1'] }] };
/** The record with the digest of what it says, as speckeeper writes it */
const sealed = (record: VerificationRecord): VerificationRecord => ({ ...record, digest: verificationDigest(record) });
const PRINTED = '-----BEGIN SSH SIGNATURE-----\nAAAA\n-----END SSH SIGNATURE-----\n';
const signature = (role: SignatureRole, letter = 'A') => ({ role, key: `SHA256:${letter.repeat(43)}`, signature: PRINTED });

// @verifies VERIFY-1-01, VERIFY-2-01, VERIFY-3-01, VERIFY-4-01, VERIFY-4-02, VERIFY-5-01, VERIFY-6-01, FR-012-02, FR-014-01, FR-015-01, FR-016-01, FR-016-02, FR-017-02
describe('the records of the verification of the requirements', { timeout: 60_000 }, () => {
  let directory: string;
  let stdout: string[];
  const at = (path: string) => join(directory, path);
  const write = (path: string, content: string): void => {
    mkdirSync(dirname(at(path)), { recursive: true });
    writeFileSync(at(path), content);
  };
  const edit = (path: string, from: string, to: string): void => {
    const content = readFileSync(at(path), 'utf-8');
    expect(content).toContain(from);
    writeFileSync(at(path), content.replace(from, to));
  };
  const configure = (rest: object = {}, ssot: object = { verification: 'signed' }): void => write('speckeeper.config.yaml', stringify({ ssot: { ...SSOT, ...ssot }, ...rest }));
  const current = async (): Promise<Map<string, CurrentUnits>> => {
    const config = await loadConfig(undefined, directory);
    const ssot = await loadSsotSpecs(directory, config.ssot!);
    return verificationUnits(ssot, await checkSsotInventory(ssot, directory, config.ssot!, config.configFile));
  };
  const recordOf = (id: string, dir = at('review')) => recordPath(dir, 'verification', id);
  /** Records every requirement as it is, with the signatures */
  const record = async (dir?: string, signatures: VerificationRecord['signatures'] = []): Promise<void> => {
    execFileSync('git', ['add', '-A'], { cwd: directory });
    for (const [id, units] of await current()) writeRecord(recordOf(id, dir), { ...verificationRecord(id, units, '2026-01-02T03:04:05.000Z'), signatures });
  };
  const run = async (command: () => Promise<unknown>): Promise<string> => {
    stdout.length = 0;
    process.exitCode = undefined;
    await command();
    return stdout.join('\n');
  };
  /** The failures of the records: `<requirement> <code> <text after the path of the record>` */
  const failures = async (): Promise<string[]> => {
    execFileSync('git', ['add', '-A'], { cwd: directory });
    const text = await run(() => checkCommand(undefined, {}));
    return text.split('\n').flatMap((line) => /✗ (?:\[(\S+)\] )?((?:VERIFY|CHANGE)-\d+) (.*)$/.exec(line)?.slice(1, 4).filter((part) => part !== undefined).join(' ') ?? []);
  };
  const UNSIGNED = ['FR-1', 'FR-2'].map((id) => `${id} VERIFY-004 The record of the verification has no signature that is checked (review/verification/${id}.yaml)`);
  const staleBy = (side: string) => (id: string, ...changes: string[]) =>
    `${id} VERIFY-002 The requirement awaits review, as the ${side} changed since the record (review/verification/${id}.yaml): ${changes.join('; ')}`;
  const stale = staleBy('code');

  /** The blocks of FR-1 */
  const LINKED = ['src/a.ts:4 total (DS-1)', 'src/a.ts:7 step (DC-1)', 'test/a.test.ts:3 ONE (DS-1, FR-1)', 'test/a.test.ts:6 sums (DS-1, FR-1)', 'deploy/a.sql:1 <file> (DS-1)'];

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-verification-'));
    writeSsotProject(directory, ITEMS, FILES);
    configure();
    stdout = [];
    vi.spyOn(process, 'cwd').mockReturnValue(directory);
    vi.spyOn(console, 'log').mockImplementation((...args) => void stdout.push(args.join(' ')));
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(directory, { recursive: true, force: true });
  });

  it('holds the promises, the blocks, the tests with their helpers, and the imports of a requirement and of what reaches it', async () => {
    await record();
    const { units } = (await current()).get('FR-1')!;
    expect(Object.fromEntries(Object.entries(units).map(([kind, hashes]) => [kind, Object.keys(hashes)]))).toEqual({
      commitments: ['FR-1 statement', 'FR-1 FR-1-01', 'DS-1 statement', 'DS-1 DS-1-01', 'DS-1 appliesTo', 'DC-1 statement', 'DC-1 appliesTo'],
      code: ['src/a.ts#total (DS-1)', 'src/a.ts#step (DC-1)', 'deploy/a.sql#<file> (DS-1)'],
      tests: ['test/a.test.ts#ONE (DS-1, FR-1)', 'test/a.test.ts#sums (DS-1, FR-1)'],
      heads: ['src/a.ts', 'test/a.test.ts'],
    });
    const lines = readFileSync(recordOf('FR-1'), 'utf-8').split('\n');
    expect(lines.slice(0, 7).map((line) => line.split(':', 1)[0])).toEqual(['check', 'target', 'tool', 'recordedAt', 'digest', 'units', '  commitments']);
    expect(lines.slice(7, 9).map((line) => line.split(':', 1)[0])).toEqual(['    DC-1 appliesTo', '    DC-1 statement']);
    expect(lines.slice(-2)).toEqual(['signatures: []', '']);
  });

  it('fails for a requirement without a record, and for one without a signature, and passes neither as verified', async () => {
    expect(await failures()).toEqual(['FR-1', 'FR-2'].map((id) => `${id} VERIFY-001 The requirement has no record of its verification (review/verification/${id}.yaml)`));
    expect(process.exitCode).toBe(1);
    await record();
    expect(await failures()).toEqual(UNSIGNED);
    // the records are committed, and are asked for no role
    expect(execFileSync('git', ['ls-files', 'review'], { cwd: directory, encoding: 'utf-8' })).toContain('review/verification/FR-1.yaml');
    expect(stdout.join('\n')).not.toContain('SOURCE-003');
    expect(stdout.join('\n')).toContain('Verification: requirements 2; verified 0, not verified yet (no audit, no passed test or no basis) 0, without a signature 2, awaiting review 0, changed by hand 0, without a record 0\n  Code that no record tells a change of (outside the blocks, and imports that no name ties to one): 0 places in 0 files\n  To be read first by an audit: requirements changed together with their code 0, changed without it 0, removed 0');
    // signatures that nothing checks are none
    await record(undefined, [signature('author'), signature('audit', 'B')]);
    expect(await failures()).toEqual(UNSIGNED);
  });

  it.each<[string, string, string, string, string[]]>([
    ['the description of a requirement', 'requirement.yaml', 'The need of FR-1.', 'The needs of FR-1.', [`${staleBy('requirement')('FR-1', 'changed FR-1 statement')}. Linked: ${LINKED.join('; ')}`, 'FR-1 CHANGE-001 The requirement was changed since its record (review/verification/FR-1.yaml), and the reason and the basis of the change are not recorded: changed FR-1 statement', UNSIGNED[1]!]],
    ['an acceptance criterion', 'design.yaml', 'It is so.', 'It is not so.', [`${staleBy('design')('FR-1', 'changed DS-1 DS-1-01')}. Linked: ${LINKED.filter((block) => block.includes('DS-1')).join('; ')}`, UNSIGNED[1]!]],
    ['the statement of a decision', 'decision.yaml', 'By a loop.', 'By a sum.', [`${staleBy('design')('FR-1', 'changed DC-1 statement')}. Linked: src/a.ts:7 step (DC-1)`, UNSIGNED[1]!]],
    ['a block of code', 'src/a.ts', 'step = 1', 'step = 2', [stale('FR-1', 'changed src/a.ts#step (DC-1) (src/a.ts:7)'), UNSIGNED[1]!]],
    ['a block that a requirement is named by itself', 'src/b.ts', 'a + b', 'a - b', [UNSIGNED[0]!, stale('FR-2', 'changed src/b.ts#add (FR-2) (src/b.ts:2)')]],
    ['a helper of a test', 'test/a.test.ts', '[1]', '[2]', [stale('FR-1', 'changed test/a.test.ts#ONE (DS-1, FR-1) (test/a.test.ts:3)'), UNSIGNED[1]!]],
    ['a file that is one block', 'deploy/a.sql', '1', '2', [stale('FR-1', 'changed deploy/a.sql#<file> (DS-1) (deploy/a.sql:1)'), UNSIGNED[1]!]],
    ['the module of an import that a block uses', 'src/a.ts', "'./b'", "'./c'", [stale('FR-1', 'changed the head (imports) of src/a.ts'), UNSIGNED[1]!]],
    ['the item that a block names', 'src/a.ts', '@implements DC-1', '@implements DS-1', [stale('FR-1', 'removed src/a.ts#step (DC-1)', 'added src/a.ts#step (DS-1) (src/a.ts:7)'), UNSIGNED[1]!]],
    ['a block that is new', 'src/b.ts', 'a + b;\n', 'a + b;\n\n// @implements DS-1\nconst more = 1;\n', [stale('FR-1', 'added src/b.ts#more (DS-1) (src/b.ts:5)'), UNSIGNED[1]!]],
    ['a test that is gone', 'test/b.test.ts', "// @verifies FR-2-01\nit('adds', () => {});", '', [UNSIGNED[0]!, stale('FR-2', 'removed test/b.test.ts#adds (FR-2)')]],
  ])('fails for the requirement whose record is another after a change of %s, and names it', async (_what, path, from, to, expected) => {
    await record();
    edit(path, from, to);
    expect(await failures()).toEqual(expected);
  });

  it('fails for a requirement that says no more that it takes an input from outside', async () => {
    edit('requirement.yaml', 'name: FR-1\n', 'name: FR-1\nacceptsInput: true\n');
    await record();
    expect(await failures()).toEqual(UNSIGNED);
    edit('requirement.yaml', 'acceptsInput: true\n', '');
    expect(await failures()).toEqual([
      `${staleBy('requirement')('FR-1', 'removed FR-1 acceptsInput')}. Linked: ${LINKED.join('; ')}`,
      'FR-1 CHANGE-001 The requirement was changed since its record (review/verification/FR-1.yaml), and the reason and the basis of the change are not recorded: removed FR-1 acceptsInput',
      UNSIGNED[1]!,
    ]);
  });

  it('tells the blocks of one name in one file apart: a change of the first of them, and of the second', async () => {
    const twice = "// @verifies FR-2-01\nit('adds', () => {});\n\n// @verifies FR-2-01\nit('adds', () => { expect(1).toBe(1); });\n";
    write('test/b.test.ts', twice);
    await record();
    expect(await failures()).toEqual(UNSIGNED);
    edit('test/b.test.ts', '() => {}', '() => { expect(2).toBe(2); }');
    expect(await failures()).toEqual([UNSIGNED[0]!, stale('FR-2', 'changed test/b.test.ts#adds (FR-2) (test/b.test.ts:2)')]);
    write('test/b.test.ts', twice.replace('expect(1)', 'expect(3)'));
    expect(await failures()).toEqual([UNSIGNED[0]!, stale('FR-2', 'changed test/b.test.ts#adds [2] (FR-2) (test/b.test.ts:5)')]);
  });

  it.each([
    ['generated', 'gen/a.ts', '// Code generated by a tool. DO NOT EDIT.\nexport const g = 1;\n'],
    ['vendored', 'vendor/a.js', 'export const v = 1;\n'],
    ['testData', 'data/a.json', '{ "a": 1 }\n'],
    ['testSupport', 'support/a.sql', 'SELECT 1;\n'],
  ])('fails for the requirement of the items of a file of %s that changed, is new or is gone, and names the file', async (role, path, content) => {
    configure({}, { verification: 'signed', [role]: [{ files: [`${dirname(path)}/**`], items: ['DS-1'] }] });
    write(path, content);
    await record();
    expect(await failures()).toEqual(UNSIGNED);
    write(path, content.replaceAll('\n', '\r\n'));
    expect(await failures()).toEqual(UNSIGNED);
    write(path, content.replace('1', '2'));
    expect(await failures()).toEqual([stale('FR-1', `changed ${path}#<file> (DS-1) (${path}:1)`), UNSIGNED[1]!]);
    write(path, content);
    const second = path.replace('/a.', '/b.');
    write(second, content);
    expect(await failures()).toEqual([stale('FR-1', `added ${second}#<file> (DS-1) (${second}:1)`), UNSIGNED[1]!]);
    rmSync(at(path));
    expect(await failures()).toEqual([stale('FR-1', `removed ${path}#<file> (DS-1)`, `added ${second}#<file> (DS-1) (${second}:1)`), UNSIGNED[1]!]);
  });

  it('reads a file once, however many requirements its items belong to', async () => {
    configure({}, { verification: 'signed', testData: [{ files: ['data/**'], items: ['DS-1', 'FR-1', 'FR-2'] }] });
    write('data/a.json', '1\n');
    execFileSync('git', ['add', '-A'], { cwd: directory });
    vi.mocked(readFileSync).mockClear();
    const units = [...(await current()).values()].map(({ units: { tests } }) => Object.keys(tests).filter((unit) => unit.startsWith('data/')));
    expect(units).toEqual([['data/a.json#<file> (DS-1, FR-1)'], ['data/a.json#<file> (FR-2)']]);
    expect(vi.mocked(readFileSync).mock.calls.filter(([path]) => path === at('data/a.json'))).toHaveLength(1);
  });

  it('tells a change of a file whose bytes are no text, and passes over one that git tracks and the folder lacks', async () => {
    configure({}, { verification: 'signed', testData: [{ files: ['data/**'], items: ['DS-1'] }] });
    mkdirSync(at('data'));
    writeFileSync(at('data/a.bin'), Buffer.from([0xff, 0x00, 0x80]));
    write('data/b.bin', 'b');
    await record();
    expect(await failures()).toEqual(UNSIGNED);
    // both are read as the same text
    writeFileSync(at('data/a.bin'), Buffer.from([0xff, 0x00, 0x81]));
    expect(await failures()).toEqual([stale('FR-1', 'changed data/a.bin#<file> (DS-1) (data/a.bin:1)'), UNSIGNED[1]!]);
    rmSync(at('data/b.bin'));
    const text = await run(() => checkCommand(undefined, {}));
    expect(text).toContain('removed data/b.bin#<file> (DS-1)');
  });

  it('counts the documents that implement an item by a mark, whose changes no record tells', async () => {
    const line = (text: string) => text.split('\n').find((each) => each.includes('Code that no record tells a change of'));
    configure({}, { verification: 'signed', docs: ['docs/**'] });
    write('docs/a.md', '<!-- @implements DS-1 -->\n');
    write('docs/b.md', '# B\n');
    await record();
    expect(await failures()).toEqual(UNSIGNED);
    expect(line(stdout.join('\n'))).toMatch(/: 0 places in 0 files; documents that implement an item by a mark: 1$/);
    write('docs/a.md', '# B\n');
    await failures();
    expect(line(stdout.join('\n'))).toMatch(/: 0 places in 0 files$/);
  });

  it.each([
    ['a comment', 'src/a.ts', 'const step', '/* a step */ const step'],
    ['the layout', 'src/a.ts', 'const step = 1;', '\n\nconst   step =\n  1;'.trimStart()],
    ['the title of a design item', 'design.yaml', 'title: DS-1', 'title: Sum'],
    ['the way the YAML is written', 'decision.yaml', 'By a loop.', '"By a loop."'],
    ['an import that no block uses', 'src/a.ts', "import { add } from './b';", "import { add } from './b';\nimport { other } from './other';"],
  ])('takes a record as current after a change of %s', async (_what, path, from, to) => {
    await record();
    edit(path, from, to);
    expect(await failures()).toEqual(UNSIGNED);
  });

  it('is not stale by the version of the tool and the time, and lists ten changes with the number of all', async () => {
    await record();
    const now = (await current()).get('FR-1')!;
    writeRecord(recordOf('FR-1'), sealed({ ...verificationRecord('FR-1', now, '2020-01-01T00:00:00.000Z'), tool: '0.0.1' }));
    expect(await failures()).toEqual(UNSIGNED);
    const none = { commitments: {}, code: {}, tests: {}, heads: {} };
    writeRecord(recordOf('FR-1'), verificationRecord('FR-1', { units: none }, 't'));
    const [first] = await failures();
    expect(first).toContain('as the requirement and the design and the code changed since the record');
    expect(first).toMatch(/; and 4 more\. Linked: /);
  });

  it('fails for a record that was changed by hand: its order, its values, its layout, its target', async () => {
    await record();
    const text = readFileSync(recordOf('FR-1'), 'utf-8');
    const lines = text.split('\n');
    const other = readFileSync(recordOf('FR-2'), 'utf-8');
    const [, hash] = /DS-1 statement: (sha256:\w+)/.exec(text)!;
    const digest = (of: string) => /digest: (\S+)/.exec(of)![1]!;
    const swapped = [...lines];
    [swapped[7], swapped[8]] = [lines[8]!, lines[7]!];
    const cases: [string, string][] = [
      [swapped.join('\n'), 'it is not written as speckeeper writes it'],
      [`# seen\n${text}`, 'it is not written as speckeeper writes it'],
      [text.replace(/recordedAt: .*/, 'recordedAt: 2030-01-01T00:00:00.000Z'), 'its values are not those of its digest'],
      [text.replace(hash!, `sha256:${'0'.repeat(64)}`), 'its values are not those of its digest'],
      [text.replace(digest(text), digest(other)), 'its values are not those of its digest'],
      [other, 'it is the record of FR-2'],
      ['check: verification\n', 'it is no record of a verification'],
      ['a: b: c', 'it is no YAML'],
    ];
    for (const [content, problem] of cases) {
      writeFileSync(recordOf('FR-1'), content);
      const [first, second] = await failures();
      expect(first).toContain(`FR-1 VERIFY-003 The record of the verification was changed by hand: ${problem}`);
      expect(second).toBe(UNSIGNED[1]);
    }
    // also the record of a requirement that is there no more
    writeFileSync(recordOf('FR-1'), text);
    writeFileSync(recordOf('FR-9'), `# seen\n${text}`);
    expect(await failures()).toEqual([...UNSIGNED, 'FR-9 VERIFY-003 The record of the verification was changed by hand: it is not written as speckeeper writes it (review/verification/FR-9.yaml)']);
    rmSync(recordOf('FR-9'));
    // negative control: the line endings of a checkout are no change
    writeFileSync(recordOf('FR-1'), text.replace(/\n/g, '\r\n'));
    expect(await failures()).toEqual(UNSIGNED);
  });

  it('tells the state by the roles that are signed, and is verified with both, passed tests and a basis only', async () => {
    const now = (await current()).get('FR-1')!;
    const of = verificationRecord('FR-1', now, 't');
    /** Signatures as their check gives them, each as `<role> <letter of the key>`: only a test makes one by hand */
    const checked = (signed: string[], target = 'FR-1') => signed.map((entry) => ({ target, role: entry.split(' ')[0], key: `SHA256:${entry.split(' ')[1]!.repeat(43)}` }) as unknown as CheckedSignature);
    const state = (signed: string[], testsPassed = true, basis = true, units = now) => assessVerification(of, units, checked(signed), () => ({ testsPassed, basis })).state;
    expect([state([]), state(['audit B']), state(['author A']), state(['author A', 'change B']), state(['author A', 'audit B'])]).toEqual(['unsigned', 'unsigned', 'unverified', 'unverified', 'verified']);
    // the audit is of another key than every author's
    expect([state(['author A', 'audit A']), state(['author A', 'author B', 'audit B']), state(['author A', 'audit A', 'audit B'])]).toEqual(['unverified', 'unverified', 'verified']);
    // a signature of the record of another requirement is none of this one
    expect(assessVerification(of, now, checked(['author A', 'audit B'], 'FR-2'), () => ({ testsPassed: true, basis: true })).state).toBe('unsigned');
    // @ts-expect-error -- what a record says of its own signatures is no checked signature
    void (() => assessVerification(of, now, [{ target: 'FR-1', ...signature('author') }], () => ({ testsPassed: true, basis: true })));
    expect([state(['author A', 'audit B'], false), state(['author A', 'audit B'], true, false)]).toEqual(['unverified', 'unverified']);
    // a change comes before every signature
    const changed = { ...now, units: { ...now.units, code: {} } };
    expect(state(['author A', 'audit B'], true, true, changed)).toBe('stale');
  });

  it('gives a signature one text to be over, of the role and the whole record but its signatures', () => {
    const [a, b] = ['a', 'b'].map((digit) => `sha256:${digit.repeat(64)}`) as [string, string];
    const change = {
      side: 'requirement' as const, from: a, to: b, changedInputs: [{ input: 'commitments:FR-1 statement', from: a, to: b }], reason: 'r',
      basis: [{ kind: 'decision' as const, ref: 'docs/d.md', note: 'n' }], at: 't', gitHead: null, gitDirty: null,
    };
    const units = { commitments: { 'FR-1 statement': b }, code: { 'b.ts#b (FR-1)': b, 'a.ts#a (FR-1)': a }, tests: {}, heads: {} };
    const record: VerificationRecord = { check: 'verification', target: 'FR-1', tool: '1', recordedAt: 't', digest: a, units, changes: [change], signatures: [signature('author')] };
    const text = signedText(record, { role: 'author' });
    expect(text).toBe(
      `{"record":{"changes":[{"at":"t","basis":[{"kind":"decision","note":"n","ref":"docs/d.md"}],"changedInputs":[{"from":"${a}","input":"commitments:FR-1 statement","to":"${b}"}],` +
        `"from":"${a}","gitDirty":null,"gitHead":null,"reason":"r","side":"requirement","to":"${b}"}],"check":"verification","digest":"${a}","recordedAt":"t","target":"FR-1","tool":"1",` +
        `"units":{"code":{"a.ts#a (FR-1)":"${a}","b.ts#b (FR-1)":"${b}"},"commitments":{"FR-1 statement":"${b}"},"heads":{},"tests":{}}},"role":"author"}`,
    );
    // every field of the schema is in the record above, so that a new one has to be added here, and is in the text; the signatures alone are not
    const fields = Object.keys(VerificationRecordSchema.shape).sort();
    expect(Object.keys(record).sort()).toEqual(fields);
    for (const field of fields) expect(signedText({ ...record, [field]: 'another' }, { role: 'author' }) === text, field).toBe(field === 'signatures');
    // what an answer says of a change is in it too
    expect(signedText({ ...record, changes: [{ ...change, reason: 'another' }] }, { role: 'author' })).not.toBe(text);
    expect(signedText({ ...record, changes: [{ ...change, basis: [{ ...change.basis[0]!, note: 'another' }] }] }, { role: 'author' })).not.toBe(text);
    expect(signedText(record, { role: 'audit' })).not.toBe(text);
    // of a role of the SSOT, whose ID is in the text
    const ofRole = signedText(record, { role: 'author', roleId: 'ROLE-TEST' });
    expect(ofRole).toBe(text.replace(/"role":"author"\}$/, '"role":"author","roleId":"ROLE-TEST"}'));
    // it is the same from the file
    const written = sealed(record);
    writeRecord(recordOf('FR-1'), written);
    const read = readVerification(recordOf('FR-1'));
    expect(read !== undefined && 'record' in read && signedText(read.record, { role: 'author' })).toBe(signedText(written, { role: 'author' }));
  });

  it('writes the signatures in one order, and takes no name for a key', () => {
    const units = { commitments: {}, code: {}, tests: {}, heads: {} };
    const signed = sealed({ check: 'verification', target: 'FR-1', tool: 't', recordedAt: 't', digest: '', units, signatures: [signature('audit'), signature('author')] });
    const named = formatRecord({ ...signed, signatures: [{ ...signature('author'), roleId: 'ROLE-TEST' }, { ...signature('author', 'B'), roleId: 'ROLE-CODE' }] });
    expect(named.match(/^ {2}- role.*\n.*$/gm)).toEqual(['  - role: author\n    roleId: ROLE-CODE', '  - role: author\n    roleId: ROLE-TEST']);
    expect(formatRecord(signed).slice(formatRecord(signed).indexOf('signatures:'))).toBe(
      ['signatures:', ...['audit', 'author'].flatMap((role) => [`  - role: ${role}`, `    key: SHA256:${'A'.repeat(43)}`, '    signature: |', ...PRINTED.trimEnd().split('\n').map((line) => `      ${line}`)]), ''].join('\n'),
    );
    expect(() => formatRecord({ ...signed, signatures: [{ ...signature('audit'), key: 'a name' }] })).toThrow();
  });

  it('is left alone by rebaseline, by prune and by lint', async () => {
    configure({ review: { checks: [] } });
    await record();
    edit('src/a.ts', 'step = 1', 'step = 2');
    const before = readdirSync(at('review/verification')).map((name) => readFileSync(at(`review/verification/${name}`), 'utf-8'));
    const environment = { cwd: directory, env: {}, loadRuntime: () => Promise.reject(new Error('no runtime')) };
    expect(await reviewRebaselineCommand({ reason: 'wording' }, { cwd: directory })).toBe(0);
    expect(await reviewCommand({ prune: true }, environment)).toBe(0);
    expect(stdout.join('\n')).toContain('Removed 0 record(s)');
    const linted = await run(() => lintCommand({}));
    expect(linted).not.toContain('REVIEW-');
    expect(readdirSync(at('review/verification')).map((name) => readFileSync(at(`review/verification/${name}`), 'utf-8'))).toEqual(before);
    expect((await failures())[0]).toContain('FR-1 VERIFY-002');
  });

  it('reads the records in a folder outside the project, by an absolute path', async () => {
    const outside = mkdtempSync(join(tmpdir(), 'speckeeper-records-'));
    try {
      configure({ review: { dir: outside } });
      expect(recordDir(outside, directory)).toBe(outside);
      expect(recordDir(undefined, directory)).toBe(at('review'));
      await record(outside);
      expect(existsSync(at('review'))).toBe(false);
      edit('src/a.ts', 'step = 1', 'step = 2');
      expect((await failures()).map((line) => line.split(' ').slice(0, 2).join(' '))).toEqual(['FR-1 VERIFY-002', 'FR-2 VERIFY-004']);
    } finally {
      rmSync(outside, { recursive: true, force: true });
    }
  });

  it('fails without code to record, and says nothing without the setting', async () => {
    configure({}, { fragments: undefined, files: undefined, verification: 'signed' });
    expect((await failures())[0]).toContain('VERIFY-005 No code was read for the records of the verification');
    configure({}, {});
    expect(await failures()).toEqual([]);
    expect(stdout.join('\n')).not.toMatch(/Verification( level)?:/);
  });

  it('gives the state of each requirement in the JSON, in the form of the contract', async () => {
    await record();
    edit('src/a.ts', 'step = 1', 'step = 2');
    const text = await run(() => checkCommand(undefined, { format: 'json' }));
    const report = z.fromJSONSchema(schemas.CheckReport as unknown as Parameters<typeof z.fromJSONSchema>[0]).parse(JSON.parse(text)) as CheckReport;
    expect(report.verification).toEqual({
      level: 'signed',
      unsigned: 2,
      requirements: [
        { id: 'FR-1', file: 'review/verification/FR-1.yaml', state: 'stale', changes: [{ change: 'changed', kind: 'code', unit: 'src/a.ts#step (DC-1)', place: 'src/a.ts:7' }], sides: ['code'], linked: [] },
        { id: 'FR-2', file: 'review/verification/FR-2.yaml', state: 'unsigned', changes: [], sides: [], linked: [] },
      ],
      removed: [],
      readFirst: { withCode: [], alone: [], removed: [] },
      unseen: { places: 0, files: 0 },
    });
    expect(report.issues.filter((issue) => issue.code === 'VERIFY-002').map((issue) => [issue.specId, issue.locations])).toEqual([['FR-1', [{ file: 'review/verification/FR-1.yaml' }, { file: 'src/a.ts', line: 7 }]]]);
    configure({}, {});
    expect((JSON.parse(await run(() => checkCommand(undefined, { format: 'json' }))) as CheckReport).verification).toBeUndefined();
  });
});
