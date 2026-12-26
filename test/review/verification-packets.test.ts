/**
 * The way a record of the verification is made (src/review/verification-packets.ts): `review --emit`, the answer, and `review ingest`; and what is asked for a
 * change of a requirement.
 *
 * Test design:
 *  - Question 1: is there a packet for the requirements whose record is missing or stale, and for no other, with the text that a signature is over? Source: FR-020-01 (the
 *    record is made of the current text), VERIFY-8. Method: a project of three requirements; the index and the packets before and after a record, and the texts beside the answers. Negative
 *    controls: a second run after the records, `--force`, `--target`, `--check`.
 *  - Question 2: does an answer count for exactly what its packet was of? Source: VERIFY-8. Method: one change of each side between the packet and the answer; an answer with another
 *    hash, with a field that is not known.
 *  - Question 3: is a requirement that was changed, lost a criterion or was removed a failure until the reason and a basis other than the code are recorded, whether or not the code changed
 *    too? Source: CR-002-02, VERIFY-7. Method: each change, then answers without a reason, with a basis of code only, with both. Seeded fault: a requirement made weaker to fit its code.
 *  - Question 4: is a change of the code not settled by a new text of the requirement? Source: REVIEW-1216. Method: both changed; the answer without a reason of the code.
 *  - Question 5: does nothing judge, renew, prune or rewrite these records and the requirements, and is a project without the setting as it was? Method: `review` without --emit, a check of the
 *    same ID with and without the setting.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parse, stringify } from 'yaml';
import { checkCommand } from '../../src/cli/check.js';
import { lintCommand } from '../../src/cli/lint.js';
import { reviewCommand, reviewIngestCommand, reviewRebaselineCommand, type ReviewCommandOptions } from '../../src/cli/review.js';
import type { CheckReport } from '../../src/generated/types.js';
import { signedText, type VerificationRecord } from '../../src/review/record.js';
import { writeSsotProject } from '../support/ssot-project.js';

const criterion = (id: string) => ({ id, description: `${id} is so.`, verificationMethod: 'test' });
const requirement = (id: string, criteria: string[]) => ({ id, name: id, description: `At most 100 lines of ${id}.`, basis: [{ kind: 'decision', ref: 'r', note: 'n' }], acceptanceCriteria: criteria.map(criterion) });
const ITEMS = {
  requirement: [requirement('FR-1', ['FR-1-01', 'FR-1-02']), requirement('FR-2', ['FR-2-01']), requirement('FR-3', ['FR-3-01'])],
  design: [{ id: 'DS-1', title: 'DS-1', statement: 'The limit.', derivedFrom: 'requirement', satisfiesTargets: ['FR-1'], appliesTo: { languages: ['ts'] }, acceptanceCriteria: [criterion('DS-1-01')] }],
};
const FILES = {
  'src/a.ts': '// @implements DS-1\nexport const LIMIT = 100;\n',
  'src/b.ts': '// @implements FR-2\nexport const two = 2;\n\n// @implements FR-3\nexport const three = 3;\n',
  'test/a.test.ts': "// @verifies DS-1-01, FR-1-01, FR-1-02\nit('limits', () => {});\n\n// @verifies FR-2-01\nit('two', () => {});\n\n// @verifies FR-3-01\nit('three', () => {});\n",
  'docs/decisions.md': 'The limit is 200.\n',
};
const SSOT = { fragments: [{ sources: ['src/**'], tests: ['test/**'] }], verification: 'signed' };
const BASIS = { kind: 'decision', ref: 'docs/decisions.md', note: 'The limit is 200.' };
const AT = '2026-01-02T03:04:05.000Z';

interface Index { packets: { check: string; target: string; packetHash: string; packet: string; result: string }[]; verificationFormat?: string }

// @verifies VERIFY-7-01, VERIFY-7-02, VERIFY-8-01, VERIFY-8-02, REVIEW-1216-01, CR-002-01, CR-002-02
describe('the packets of the verification and their answers', { timeout: 60_000 }, () => {
  let directory: string;
  let stdout: string[];
  let stderr: string[];
  const at = (path: string) => join(directory, path);
  const printed = () => [...stdout, ...stderr].join('\n');
  const read = (path: string) => readFileSync(at(path), 'utf-8');
  const edit = (path: string, from: string, to: string): void => {
    const content = read(path);
    expect(content).toContain(from);
    writeFileSync(at(path), content.replace(from, to));
  };
  const configure = (config: object = { ssot: SSOT }): void => writeFileSync(at('speckeeper.config.yaml'), stringify(config));
  const environment = () => ({ cwd: directory, env: {}, loadRuntime: () => Promise.reject(new Error('the runtime is not to be loaded')), now: () => new Date(AT) });
  const review = (options: ReviewCommandOptions) => reviewCommand(options, environment());
  const emit = async (options: ReviewCommandOptions = {}): Promise<Index> => {
    expect(await review({ emit: 'packets', ...options }), printed()).toBe(0);
    return parse(read('packets/index.yaml')) as Index;
  };
  /** Writes the answer of each packet of the index, and takes them */
  const answer = async (index: Index, rest: Record<string, object> = {}): Promise<number> => {
    for (const { target, packetHash, result } of index.packets) writeFileSync(at(join('packets', result)), stringify({ packetHash, ...rest[target] }));
    return ingest();
  };
  const ingest = (): Promise<number> => {
    stdout.length = stderr.length = 0;
    return reviewIngestCommand('packets', {}, environment());
  };
  const recordAll = async (): Promise<void> => {
    expect(await answer(await emit()), printed()).toBe(0);
    for (const file of readdirSync(at('packets/verification'))) if (file.endsWith('.result.yaml')) rmSync(at(join('packets/verification', file)));
  };
  const record = (id: string) => parse(read(`review/verification/${id}.yaml`)) as VerificationRecord;
  const check = async (options: { format?: 'json' } = {}): Promise<string> => {
    execFileSync('git', ['add', '-A'], { cwd: directory });
    stdout.length = 0;
    await checkCommand(undefined, options);
    return stdout.join('\n');
  };
  const codes = async (): Promise<string[]> => [...(await check()).matchAll(/✗ (?:\[(\S+)\] )?((?:VERIFY|CHANGE)-\d+)/g)].map(([, id, code]) => `${id} ${code}`);
  const said = async (code: string): Promise<string> => (await check()).split('\n').find((line) => line.includes(code)) ?? '';

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'speckeeper-packets-'));
    writeSsotProject(directory, ITEMS, { ...FILES, '.gitignore': 'packets\n' });
    configure();
    stdout = [];
    stderr = [];
    vi.spyOn(process, 'cwd').mockReturnValue(directory);
    vi.spyOn(console, 'log').mockImplementation((...args) => void stdout.push(args.join(' ')));
    vi.spyOn(console, 'error').mockImplementation((...args) => void stderr.push(args.join(' ')));
  });
  afterEach(() => {
    vi.restoreAllMocks();
    process.exitCode = undefined;
    rmSync(directory, { recursive: true, force: true });
  });

  it('writes a packet for each requirement without a current record, with the text of the signature, and for no other', async () => {
    const index = await emit();
    expect(index.packets.map(({ check: id, target }) => `${id} ${target}`)).toEqual(['verification FR-1', 'verification FR-2', 'verification FR-3']);
    expect(index.verificationFormat).toContain('packetHash');
    const [first] = index.packets;
    expect(first).toMatchObject({ packet: 'verification/FR-1.packet.md', result: 'verification/FR-1.result.yaml' });
    expect(existsSync(at('packets/verification/FR-1.author.txt'))).toBe(false);
    const packet = read('packets/verification/FR-1.packet.md');
    for (const text of ['At most 100 lines of FR-1.', 'FR-1-02 is so.', 'The limit.', 'export const LIMIT = 100;', "it('limits'", 'There is no record yet.', `packetHash: ${first!.packetHash}`]) expect(packet).toContain(text);
    expect(packet).not.toContain('requirementChange:');
    expect(packet).not.toContain('export const two');

    expect(await answer(index)).toBe(0);
    expect(stdout.join('\n')).toContain('Recorded 3 result(s)');
    expect(stdout.join('\n')).toContain('3 of them are records of a verification without a signature: check fails for each until it is signed (VERIFY-004, or SIGNER-002 where roles sign)');
    expect(record('FR-1')).toMatchObject({ check: 'verification', target: 'FR-1', recordedAt: AT, signatures: [] });
    expect(record('FR-1').changes).toBeUndefined();
    // the text that the author signs is of the record that was written: one line of JSON, and nothing after it
    expect(read('packets/verification/FR-1.author.txt')).toBe(signedText(record('FR-1'), { role: 'author' }));
    expect(printed()).toContain('packets/verification/<ID>.author.txt');
    configure({ ssot: { ...SSOT, verification: 'recorded' } });
    expect(await ingest()).toBe(0);
    expect(printed()).toContain('3 of them are records of a verification without a signature, which the level recorded does not ask for: check counts them as unsigned');
    expect(await codes()).toEqual([]);
    configure();
    expect(await codes()).toEqual(['FR-1 VERIFY-004', 'FR-2 VERIFY-004', 'FR-3 VERIFY-004']);

    // nothing to do is no failure, in a folder that is not there yet
    expect(await review({ emit: 'none' }), printed()).toBe(0);
    expect((parse(read('none/index.yaml')) as Index).packets).toEqual([]);
    edit('src/a.ts', '100', '200');
    expect((await emit()).packets.map(({ target }) => target)).toEqual(['FR-1']);
    expect((await emit({ force: true })).packets).toHaveLength(3);
    expect((await emit({ force: true, target: ['FR-3'] })).packets.map(({ target }) => target)).toEqual(['FR-3']);
    expect((await emit({ force: true, maxTargets: '2', check: ['verification'] })).packets).toHaveLength(2);
  });

  it.each([
    ['the requirement', 'requirement.yaml', 'At most 100 lines of FR-1.', 'At most 200 lines of FR-1.'],
    ['the code', 'src/a.ts', '100', '200'],
    ['the test', 'test/a.test.ts', "it('limits', () => {}", "it('limits', () => { expect(1).toBe(1); }"],
  ])('refuses an answer when %s changed after its packet, and records the others', async (_what, path, from, to) => {
    const index = await emit();
    edit(path, from, to);
    expect(await answer(index)).toBe(1);
    expect(printed()).toMatch(/FR-1\.result\.yaml: answers packet sha256:\w+, the current packet is sha256:/);
    expect(existsSync(at('review/verification/FR-1.yaml'))).toBe(false);
    expect(record('FR-2').target).toBe('FR-2');
    // a comment is no change
    expect(await answer(await emit())).toBe(0);
  });

  it('lists the files that the record holds without their text, in the first packet and in later ones', async () => {
    const files = { 'gen/a.ts': '// Code generated by a tool. DO NOT EDIT.\n', 'vendor/a.js': 'vendored();\n', 'data/a.json': '"data"\n', 'support/a.sql': 'SELECT 1;\n', 'deploy/a.yaml': 'max: 1\n' };
    for (const [path, content] of Object.entries(files)) {
      mkdirSync(dirname(at(path)), { recursive: true });
      writeFileSync(at(path), content);
    }
    const line = (folder: string, items = ['DS-1']) => [{ files: [`${folder}/**`], items }];
    configure({ ssot: { ...SSOT, generated: line('gen'), vendored: line('vendor', ['DS-1', 'FR-2']), testData: line('data'), testSupport: line('support'), files: line('deploy') } });
    execFileSync('git', ['add', '-A'], { cwd: directory });
    const listed = (id: string) => /## Other files of the record\n.*\n((?:- .*\n)+)/.exec(read(`packets/verification/${id}.packet.md`))?.[1];
    await emit();
    const all = '- data/a.json (testData; DS-1)\n- gen/a.ts (generated; DS-1)\n- support/a.sql (testSupport; DS-1)\n- vendor/a.js (vendored; DS-1)\n';
    expect(listed('FR-1')).toBe(all);
    expect(listed('FR-2')).toBe('- vendor/a.js (vendored; FR-2)\n');
    expect(listed('FR-3')).toBeUndefined();
    const packet = read('packets/verification/FR-1.packet.md');
    for (const text of ['vendored();', '"data"', 'SELECT 1;']) expect(packet).not.toContain(text);
    // a file of `files` is in the context, with its text
    expect(packet).toContain('max: 1');
    await recordAll();
    edit('data/a.json', 'data', 'other');
    await emit();
    expect(read('packets/verification/FR-1.packet.md')).toContain('- changed data/a.json#<file> (DS-1) (data/a.json:1)');
    expect(listed('FR-1')).toBe(all);
  });

  it('refuses an answer that is no YAML with its path, and records the others', async () => {
    const index = await emit();
    await answer({ ...index, packets: index.packets.slice(1) });
    for (const broken of ['packetHash: [\n', 'a: 1\na: 2\n']) {
      writeFileSync(at('packets/verification/FR-1.result.yaml'), broken);
      expect(await ingest(), printed()).toBe(1);
      expect(printed()).toMatch(/✗ \S*packets\/verification\/FR-1\.result\.yaml: it is no YAML: \S/);
      expect(printed()).toContain('Recorded 2 result(s)');
    }
    expect(existsSync(at('review/verification/FR-1.yaml'))).toBe(false);
    expect([record('FR-2').target, record('FR-3').target]).toEqual(['FR-2', 'FR-3']);
  });

  it('refuses an answer with a field that is not known, and one of a record that was changed by hand', async () => {
    const index = await emit({ target: ['FR-2'] });
    expect(await answer(index, { 'FR-2': { verified: true } })).toBe(1);
    expect(printed()).toContain('verified');
    await recordAll();
    edit('review/verification/FR-2.yaml', 'signatures: []', 'signatures: [] # seen');
    edit('src/b.ts', 'two = 2', 'two = 4');
    expect((await emit()).packets).toEqual([]);
    expect(printed()).toContain('The record of FR-2 was changed by hand');
    expect(await answer(index)).toBe(1);
    expect(printed()).toContain('put the record back as speckeeper wrote it first');
    expect(read('review/verification/FR-2.yaml')).toContain('# seen');
  });

  it('asks for the reason and a basis of a requirement that was made weaker, whether its code changed or not', async () => {
    await recordAll();
    // seeded: the code does 200, and the requirement is rewritten to fit it
    edit('requirement.yaml', 'At most 100 lines of FR-1.', 'At most 200 lines of FR-1.');
    expect(await codes()).toEqual(['FR-1 VERIFY-002', 'FR-1 CHANGE-001', 'FR-2 VERIFY-004', 'FR-3 VERIFY-004']);
    expect(await said('VERIFY-002')).toContain('as the requirement changed since the record');
    expect(await said('To be read first')).toBe('  To be read first by an audit: requirements changed together with their code 0, changed without it 1 (FR-1), removed 0');

    const index = await emit();
    const packet = read('packets/verification/FR-1.packet.md');
    for (const text of ['- changed FR-1 statement', 'requirementChange:', 'a requirement is not rewritten to fit the code']) expect(packet).toContain(text);
    expect(packet).not.toContain('codeChange:');
    const refused: [object, string][] = [
      [{}, 'the requirement was changed since its record (changed FR-1 statement): requirementChange has to give the reason and the basis'],
      [{ requirementChange: { reason: 'r' } }, 'basis'],
      [{ requirementChange: { reason: ' ', basis: [BASIS] } }, 'reason'],
      [{ requirementChange: { reason: 'r', basis: [] } }, 'basis'],
      [{ requirementChange: { reason: 'r', basis: [{ kind: 'none', ref: 'r', note: 'n' }] } }, 'kind'],
      ...['src/a.ts', './src/a.ts:2', 'src/a.ts#LIMIT', 'test/a.test.ts:1-2'].map((ref): [object, string] => [
        { requirementChange: { reason: 'r', basis: [{ ...BASIS, ref }] } }, `the basis of the change is only code or tests of the project (${ref})`,
      ]),
      [{ requirementChange: { reason: 'r', basis: [BASIS] }, codeChange: { reason: 'c' } }, 'codeChange is given, and the code is what its record says'],
    ];
    const before = read('review/verification/FR-1.yaml');
    for (const [rest, problem] of refused) {
      expect(await answer(index, { 'FR-1': rest }), JSON.stringify(rest)).toBe(1);
      expect(printed()).toContain(problem);
      expect(read('review/verification/FR-1.yaml')).toBe(before);
    }

    // code beside the decision is no hindrance
    const basis = [BASIS, { kind: 'record', ref: 'src/a.ts', note: 'n' }];
    expect(await answer(index, { 'FR-1': { requirementChange: { reason: 'The limit was raised.', basis } } }), printed()).toBe(0);
    expect(record('FR-1').changes).toEqual([
      {
        side: 'requirement', from: expect.stringMatching(/^sha256:/), to: index.packets[0]!.packetHash,
        changedInputs: [{ input: 'commitments:FR-1 statement', from: expect.stringMatching(/^sha256:/), to: record('FR-1').units.commitments['FR-1 statement'] }],
        reason: 'The limit was raised.', basis, at: AT, gitHead: null, gitDirty: null,
      },
    ]);
    expect(read('packets/verification/FR-1.author.txt')).toContain('The limit was raised.');
    expect(await codes()).toEqual(['FR-1 VERIFY-004', 'FR-2 VERIFY-004', 'FR-3 VERIFY-004']);
    // it stays on the list: no audit read it
    expect(await said('To be read first')).toContain('changed without it 1 (FR-1)');
  });

  it('takes no basis that is only code of the project, in whatever way its path is written', async () => {
    const support = { testSupport: [{ files: ['support/**'], items: ['DS-1'] }], generated: [{ files: ['gen/**'], items: ['DS-1'] }] };
    configure({ ssot: { ...SSOT, ...support } });
    for (const [path, content] of [['support/a.sql', 'SELECT 1;\n'], ['gen/a.ts', '// Code generated by a tool. DO NOT EDIT.\n'], ['mixed/a.ts', '// @implements DS-1\nexport const m = 1;\n'], ['mixed/why.md', 'It is so.\n']] as const) {
      mkdirSync(dirname(at(path)), { recursive: true });
      writeFileSync(at(path), content);
    }
    configure({ ssot: { ...SSOT, ...support, fragments: [{ sources: ['src/**', 'mixed/*.ts'], tests: ['test/**'] }] } });
    execFileSync('git', ['add', '-A'], { cwd: directory });
    await recordAll();
    edit('requirement.yaml', 'At most 100 lines of FR-1.', 'At most 200 lines of FR-1.');
    const index = await emit();
    const code = [
      'src//a.ts', 'src/./a.ts', 'src/../src/a.ts', at('src/a.ts'), 'file:src/a.ts', `file://${at('src/a.ts')}`, 'src/a.ts:L2', 'src/a.ts:L1-L2', 'src/a.ts:2:1', 'src\\a.ts',
      'support/a.sql', 'gen/a.ts', 'src', './src/', at('src'), 'test',
    ];
    for (const ref of code) {
      expect(await answer(index, { 'FR-1': { requirementChange: { reason: 'r', basis: [{ ...BASIS, ref }] } } }), ref).toBe(1);
      expect(printed()).toContain(`the basis of the change is only code or tests of the project (${ref})`);
    }
    // a folder with other files and a path that is none of the code are a basis, and so is what is not read as a path (known limits): one among other
    // words, a glob, a list of lines, and one with a version
    for (const ref of ['mixed', 'src/none.ts', 'docs', 'https://example.com/src/a.ts', 'src/a.ts, as it was decided', 'src/*.ts', 'src/a.ts:3,5', 'src/a.ts@abc123']) {
      const before = read('review/verification/FR-1.yaml');
      expect(await answer(index, { 'FR-1': { requirementChange: { reason: 'r', basis: [{ ...BASIS, ref }] } } }), `${ref}: ${printed()}`).toBe(0);
      writeFileSync(at('review/verification/FR-1.yaml'), before);
    }
  });

  it('tells a change of the code from one of the requirement, and does not settle the one by the other', async () => {
    await recordAll();
    edit('src/a.ts', '100', '200');
    expect(await codes()).toEqual(['FR-1 VERIFY-002', 'FR-2 VERIFY-004', 'FR-3 VERIFY-004']);
    expect(await said('VERIFY-002')).toContain('as the code changed since the record');
    edit('requirement.yaml', 'At most 100 lines of FR-1.', 'At most 200 lines of FR-1.');
    expect(await said('VERIFY-002')).toContain('as the requirement and the code changed since the record');
    expect(await said('To be read first')).toContain('changed together with their code 1 (FR-1), changed without it 0');

    const index = await emit();
    const requirementChange = { reason: 'The limit was raised.', basis: [BASIS] };
    expect(await answer(index, { 'FR-1': { requirementChange } })).toBe(1);
    expect(printed()).toContain('codeChange has to give the reason of the change of the code');
    expect(await answer(index, { 'FR-1': { codeChange: { reason: 'It follows.' } } })).toBe(1);
    expect(await answer(index, { 'FR-1': { requirementChange, codeChange: { reason: 'It follows.' } } }), printed()).toBe(0);
    expect(record('FR-1').changes!.map(({ side, reason, basis, changedInputs }) => ({ side, reason, basis, inputs: changedInputs.map(({ input }) => input) }))).toEqual([
      { side: 'requirement', ...requirementChange, inputs: ['commitments:FR-1 statement'] },
      { side: 'code', reason: 'It follows.', basis: undefined, inputs: ['code:src/a.ts#LIMIT (DS-1)'] },
    ]);
    expect(await said('To be read first')).toContain('changed together with their code 1 (FR-1), changed without it 0');
    // the code alone needs no reason, and keeps what was recorded before
    edit('src/a.ts', '200', '150');
    expect(await answer(await emit()), printed()).toBe(0);
    expect(record('FR-1').changes).toHaveLength(2);
  });

  it('asks for no reason of a change of the design, and tells it from the requirement', async () => {
    await recordAll();
    edit('design.yaml', 'The limit.', 'The limit of the lines.');
    expect(await codes()).toEqual(['FR-1 VERIFY-002', 'FR-2 VERIFY-004', 'FR-3 VERIFY-004']);
    expect(await said('VERIFY-002')).toContain('as the design changed since the record');
    const index = await emit();
    expect(await answer(index, { 'FR-1': { requirementChange: { reason: 'r', basis: [BASIS] } } })).toBe(1);
    expect(printed()).toContain('requirementChange is given, and the requirement is what its record says');
    expect(await answer(index)).toBe(0);
  });

  it('fails for a criterion that is gone', async () => {
    await recordAll();
    const items = structuredClone(ITEMS.requirement);
    items[0]!.acceptanceCriteria.pop();
    writeFileSync(at('requirement.yaml'), items.map((item) => stringify(item)).join('---\n'));
    edit('test/a.test.ts', ', FR-1-02', '');
    expect(await codes()).toContain('FR-1 CHANGE-001');
    expect(await said('CHANGE-001')).toMatch(/the reason and the basis of the change are not recorded: removed FR-1 FR-1-02$/);
  });

  it('fails for a requirement that is gone, until the reason and the basis of its removal are recorded', async () => {
    await recordAll();
    writeFileSync(at('requirement.yaml'), ITEMS.requirement.slice(0, 2).map((item) => stringify(item)).join('---\n'));
    edit('src/b.ts', '// @implements FR-3\nexport const three = 3;\n', '');
    edit('test/a.test.ts', "// @verifies FR-3-01\nit('three', () => {});\n", '');
    expect(await codes()).toEqual(['FR-1 VERIFY-004', 'FR-2 VERIFY-004', 'FR-3 CHANGE-002']);
    expect(await said('CHANGE-002')).toContain('The requirement was removed since its record (review/verification/FR-3.yaml), and the reason and the basis of the removal are not recorded');
    expect((JSON.parse(await check({ format: 'json' })) as CheckReport).verification).toMatchObject({
      removed: [{ id: 'FR-3', file: 'review/verification/FR-3.yaml', recorded: false }], readFirst: { withCode: [], alone: [], removed: ['FR-3'] },
    });

    const index = await emit();
    expect(index.packets.map(({ target }) => target)).toEqual(['FR-3']);
    expect(read('packets/verification/FR-3.packet.md')).toContain('The requirement is not in the SSOT any more');
    expect(await answer(index)).toBe(1);
    expect(printed()).toContain('the requirement was removed since its record (removed FR-3 FR-3-01; removed FR-3 statement)');
    expect(await answer(index, { 'FR-3': { requirementChange: { reason: 'It is not needed.', basis: [BASIS] } } }), printed()).toBe(0);
    expect(record('FR-3')).toMatchObject({ units: { commitments: {}, code: {}, tests: {}, heads: {} }, changes: [{ side: 'requirement', to: null, reason: 'It is not needed.' }] });
    expect(await codes()).toEqual(['FR-1 VERIFY-004', 'FR-2 VERIFY-004']);
    expect(await said('To be read first')).toContain('removed 1 (FR-3)');
    expect((await emit({ force: true })).packets.map(({ target }) => target)).toEqual(['FR-1', 'FR-2']);

    // it comes back: a requirement again, and a change of it
    writeFileSync(at('requirement.yaml'), ITEMS.requirement.map((item) => stringify(item)).join('---\n'));
    expect(await codes()).toContain('FR-3 CHANGE-001');
  });

  it('judges no requirement, and leaves the records and the requirements alone in every other form of review', async () => {
    await recordAll();
    edit('requirement.yaml', 'At most 100 lines of FR-1.', 'At most 200 lines of FR-1.');
    const files = () => [...readdirSync(at('review/verification')).map((name) => `review/verification/${name}`), 'requirement.yaml', 'design.yaml', 'src/a.ts'].map(read);
    const before = files();
    for (const options of [{}, { force: true }, { dryRun: true }, { prune: true }]) expect(await review(options), printed()).toBe(0);
    expect(await reviewRebaselineCommand({ reason: 'wording' }, { cwd: directory })).toBe(0);
    expect(await review({ check: ['verification'] })).toBe(1);
    expect(printed()).toContain('The check "verification" is not judged: write its packets with --emit <dir>');
    await emit();
    expect(files()).toEqual(before);
  });

  it('takes the ID of its check with the setting only', async () => {
    const own = { id: 'verification', description: 'd', prompt: 'Judge.', select: 'requirement' };
    const config = (verification?: string) => `export default ${JSON.stringify({ models: [], ssot: { ...SSOT, verification }, review: { checks: [own] } }).replace('"requirement"}]', "() => [{ id: 'FR-1', specIds: ['FR-1'] }]}]")};\n`;
    rmSync(at('speckeeper.config.yaml'));
    writeFileSync(at('package.json'), '{ "type": "module" }\n');
    writeFileSync(at('speckeeper.config.js'), config());
    const { packets } = await emit();
    expect(packets.map(({ check: id, target }) => [id, target])).toEqual([['verification', 'FR-1']]);
    writeFileSync(at(join('packets', packets[0]!.result)), stringify({ packetHash: packets[0]!.packetHash, output: { findings: [] } }));
    expect(await ingest(), printed()).toBe(0);
    expect(read('review/verification/FR-1.yaml')).toContain('findings: []');
    expect(existsSync(at('packets/verification/FR-1.author.txt'))).toBe(false);
  });

  it.each(['check', 'lint', 'review'])('refuses a check of the same ID with the setting, in %s', async (command) => {
    rmSync(at('speckeeper.config.yaml'));
    writeFileSync(at('package.json'), '{ "type": "module" }\n');
    writeFileSync(at('speckeeper.config.js'), `export default { models: [], ssot: ${JSON.stringify(SSOT)}, review: { checks: [{ id: 'verification', description: 'd', prompt: 'p', select: () => [] }] } };\n`);
    process.exitCode = undefined;
    const exit = command === 'review' ? await review({ emit: 'packets' }) : (await (command === 'check' ? checkCommand(undefined, {}) : lintCommand({})), process.exitCode);
    expect(exit).toBe(1);
    expect([...stdout, ...stderr].join('\n')).toContain('the ID is that of the records of ssot.verification');
    expect(existsSync(at(dirname('packets/index.yaml')))).toBe(false);
  });
});
