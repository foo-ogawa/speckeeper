/**
 * What `check` says of the verification of the requirements (src/review/state.ts, src/review/conformance-check.ts): which change of a project is one of a requirement, what the failure
 * names, and which settings are taken.
 *
 * Test design:
 *  - Question 1: does `check` fail for the requirement that is another than its approved state, name what changed and the side, and fail for no other requirement? Source: FR-012-02, FR-014-01,
 *    FR-015-01, FR-016-01, FR-016-02, FR-017-02, CR-002-02. Method: a project of two requirements, one through a design item and a decision, one that its code names itself, both approved; then one
 *    change at a time. Criterion: the codes, the requirement and the words of the change. Negative controls: a comment, the layout, a title.
 *  - Question 2: does a change of what a requirement rests on ask for a judgment of its impact, and one of what it does not rest on for nothing? Source: FINGERPRINT-11, CONFORM-4. Method: a file of `testData`,
 *    and an item at the end of each relation, also over another item. Negative controls: the relations that say nothing of what a change means, and the fields that explain an item.
 *  - Question 3: do the results of a run count by requirement? Source: EVIDENCE-3. Method: a test of an item that two requirements share, and results of which nothing tells the state.
 *  - Question 4: does the output say the policy, the level and the judgment of each requirement, in the text and in the form of the contract? Source: CONFORM-2.
 *  - Question 5: is a setting that would not be applied as it is written an error? Source: CONFIG-1. Method: one wrong setting each.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { schemas } from '../../src/generated/schemas.js';
import { requirement, type Files } from '../support/premises-project.js';
import { RESULTS, VerificationProject } from '../support/verification-project.js';

// the files that are read are counted
vi.mock('node:fs', async (original) => {
  const fs = await original<typeof import('node:fs')>();
  return { ...fs, readFileSync: vi.fn(fs.readFileSync) };
});

let project: VerificationProject;
afterEach(() => {
  vi.restoreAllMocks();
  process.exitCode = undefined;
  project.remove();
});

const criteria = (id: string) => [{ id: `${id}-01`, description: 'It is so.', verificationMethod: 'test' }];
const DESIGN = [
  { id: 'DS-1', title: 'DS-1', statement: 'The sum.', derivedFrom: 'requirement', satisfiesTargets: ['FR-1'], appliesTo: { languages: ['ts'] }, acceptanceCriteria: criteria('DS-1') },
  { id: 'DS-2', title: 'DS-2', statement: 'By a loop.', derivedFrom: 'requirement', satisfiesTargets: ['FR-1'], appliesTo: { languages: ['ts'] } },
];
const FILES: Files = {
  'src/a.ts': "import { add } from './b';\n\n// @implements DS-1\nexport const total = (a: number[]) => a.reduce(add);\n\n// @implements DS-2\nconst step = 1;\n",
  'src/b.ts': '// @implements FR-2\nexport const add = (a: number, b: number) => a + b;\n',
  'deploy/a.sql': 'SELECT 1;\n',
  'test/a.test.ts': "import { total } from '../src/a';\n\nconst ONE = [1];\n\n// @verifies DS-1-01, FR-1-01\nit('sums', () => total(ONE));\n",
  'test/b.test.ts': "// @verifies FR-2-01\nit('adds', () => {});\n",
};
const TITLES = { 'test/a.test.ts': ['sums'], 'test/b.test.ts': ['adds'] };
const SQL = { files: [{ files: ['deploy/**'], items: ['DS-1'] }] };

/** The project, approved and with its tests run */
async function conforming(files: Files = FILES, options: ConstructorParameters<typeof VerificationProject>[1] = {}): Promise<void> {
  project = new VerificationProject(files, { design: DESIGN, ...options, ssot: { ...SQL, ...options.ssot } });
  expect(await project.answer('audit', { result: 'approved' }), project.output.join('\n')).toBe(0);
  await project.runTests(TITLES);
  expect(await project.failures()).toEqual([]);
}
const approvalOf = (id: string): string => `review/evidence/${id}/${project.evidence(id)[0]!.name}`;
/** The two failures of a requirement that is another now: the tests and the audit */
const changed = (id: string, side: string, linked: string[], ...changes: string[]): string[] => [
  `${id} PROOF-001 The tests of the requirement have no passed result of what it is now, so they are to be run again: since the state in build/state.json, `,
  `${id} PROOF-002 The requirement awaits an audit, as ${side} changed since the approved state (${approvalOf(id)}): ${changes.join('; ')}${linked.length === 0 ? '' : `. Linked: ${linked.join('; ')}`}`,
];
/** The failures, with the changes that the one of the tests names cut off: they are those of the audit, without the promises */
const failures = async (): Promise<string[]> => (await project.failures()).map((line) => (line.includes(' PROOF-001 ') ? line.replace(/(state in build\/state\.json, ).*$/, '$1') : line));

// @verifies FINGERPRINT-10-01, CONFORM-1-01, FR-012-02, FR-014-01, FR-015-01, FR-016-01, FR-016-02, FR-017-02, CR-002-02
describe('a change of a requirement, its design, its code or its tests', { timeout: 60_000 }, () => {
  /** The blocks of FR-1 */
  const LINKED = ['src/a.ts:4 total (DS-1)', 'src/a.ts:7 step (DS-2)', 'test/a.test.ts:3 ONE (DS-1, FR-1)', 'test/a.test.ts:6 sums (DS-1, FR-1)', 'deploy/a.sql:1 <file> (DS-1)'];

  /** What FR-1 lacks after a change of the function of FR-2 that its code calls: its tests are run again, and the impact is judged */
  const CALLS = [
    'FR-1 PROOF-001 The tests of the requirement have no passed result of what it is now, so they are to be run again: since the state in build/state.json, ',
    'FR-1 PROOF-003 The impact of a changed premise is to be judged: code changed since the approved state: write it with "speckeeper review --emit <dir>"',
  ];

  it('is told by the promises, the blocks, the tests with their helpers, and the heads of the files', async () => {
    project = new VerificationProject(FILES, { design: DESIGN, ssot: SQL });
    const { states } = await project.states();
    const { promises, blocks, premises, reading } = states.get('FR-1')!;
    expect(Object.keys(promises)).toEqual(['FR-1 statement', 'FR-1 FR-1-01', 'DS-1 statement', 'DS-1 DS-1-01', 'DS-1 appliesTo', 'DS-2 statement', 'DS-2 appliesTo']);
    expect(Object.keys(blocks)).toEqual([
      'src/a.ts#total (DS-1)', 'src/a.ts#step (DS-2)', 'test/a.test.ts#ONE (DS-1, FR-1)', 'test/a.test.ts#sums (DS-1, FR-1)', 'deploy/a.sql#<file> (DS-1)', 'src/a.ts#<head>', 'test/a.test.ts#<head>',
    ]);
    // it calls a function of FR-2, which calls nothing
    expect(reading).toEqual({ file: 1, graph: 1, items: 1, ts: 2 });
    expect(states.get('FR-2')!.reading).toEqual({ items: 1, ts: 2 });
    expect(Object.entries(premises).filter(([, value]) => value !== null).map(([kind]) => kind)).toEqual(['code']);
    expect(new Set(Object.values(states.get('FR-2')!.premises))).toEqual(new Set([null]));
  });

  it.each<[string, string, string, string, () => string[]]>([
    ['the description of the requirement', 'requirement.yaml', 'The need of FR-1.', 'The needs of FR-1.', () => [
      'FR-1 PROOF-006 The requirement was changed after it was approved, and no evidence gives the reason and the basis of FR-1 statement: write it with "speckeeper review --emit <dir>" (the packet authored)',
      ...changed('FR-1', 'the requirement', LINKED, 'changed FR-1 statement'),
    ]],
    ['an acceptance criterion of the design', 'design.yaml', 'It is so.', 'It is not so.', () => changed('FR-1', 'the design', LINKED.filter((block) => block.includes('DS-1')), 'changed DS-1 DS-1-01')],
    ['a block of code', 'src/a.ts', 'step = 1', 'step = 2', () => changed('FR-1', 'the code', [], 'changed src/a.ts#step (DS-2) (src/a.ts:7)')],
    ['a block that names a requirement itself', 'src/b.ts', 'a + b', 'a - b', () => [...CALLS, ...changed('FR-2', 'the code', [], 'changed src/b.ts#add (FR-2) (src/b.ts:2)')]],
    ['a helper of a test', 'test/a.test.ts', '[1]', '[2]', () => changed('FR-1', 'the code', [], 'changed test/a.test.ts#ONE (DS-1, FR-1) (test/a.test.ts:3)')],
    ['a file that is one block', 'deploy/a.sql', '1', '2', () => changed('FR-1', 'the code', [], 'changed deploy/a.sql#<file> (DS-1) (deploy/a.sql:1)')],
    ['the module of an import that a block uses', 'src/a.ts', "'./b'", "'./c'", () => changed('FR-1', 'the code', [], 'changed the head (imports) of src/a.ts')],
    ['the item that a block names', 'src/a.ts', '@implements DS-2', '@implements DS-1', () => changed('FR-1', 'the code', [], 'added src/a.ts#step (DS-1) (src/a.ts:7)', 'removed src/a.ts#step (DS-2)')],
    ['a block that is new', 'src/b.ts', 'a + b;\n', 'a + b;\n\n// @implements DS-1\nconst more = 1;\n', () => changed('FR-1', 'the code', [], 'added src/b.ts#more (DS-1) (src/b.ts:5)')],
    ['the requirement and its code', 'src/b.ts', 'a + b', 'a - b', () => {
      project.edit('requirement.yaml', 'The need of FR-2.', 'x');
      return [...CALLS, expect.stringContaining('FR-2 PROOF-006') as string, ...changed('FR-2', 'the requirement and the code', ['src/b.ts:2 add (FR-2)', 'test/b.test.ts:2 adds (FR-2)'], 'changed FR-2 statement', 'changed src/b.ts#add (FR-2) (src/b.ts:2)')];
    }],
  ])('fails for the requirement alone after a change of %s, and names what changed', async (_what, path, from, to, expected) => {
    await conforming();
    project.edit(path, from, to);
    const all = expected();
    expect(await failures()).toEqual(all);
    expect(process.exitCode).toBe(1);
  });

  it('names the changed blocks since the run of the tests, apart from those since the audit', async () => {
    await conforming();
    project.edit('src/a.ts', 'step = 1', 'step = 2');
    await project.runTests(TITLES);
    project.edit('test/a.test.ts', '[1]', '[2]');
    const [tests, audit] = await project.failures();
    expect(tests).toMatch(/since the state in build\/state\.json, changed test\/a\.test\.ts#ONE \(DS-1, FR-1\) \(test\/a\.test\.ts:3\)$/);
    expect(audit).toContain('changed src/a.ts#step (DS-2) (src/a.ts:7); changed test/a.test.ts#ONE (DS-1, FR-1) (test/a.test.ts:3)');
  });

  it('is one of a requirement that says no more that it takes an input from outside, and of its level of strictness', async () => {
    await conforming(FILES, { requirements: [requirement('FR-1', { acceptsInput: true, rigor: 'strict' }), requirement('FR-2')], ssot: { rigor: { strict: {}, loose: {} } } });
    project.edit('requirement.yaml', 'acceptsInput: true\n', '');
    expect((await project.failures())[0]).toContain('the reason and the basis of FR-1 acceptsInput:');
    project.edit('requirement.yaml', 'rigor: strict', 'rigor: loose');
    expect((await project.failures())[0]).toContain('the reason and the basis of FR-1 acceptsInput, FR-1 rigor:');
  });

  it('is one of the acceptance criteria that a test names, also when the requirement and the test stay', async () => {
    const two = [{ ...requirement('FR-1'), acceptanceCriteria: [...criteria('FR-1'), { id: 'FR-1-02', description: 'And so.', verificationMethod: 'test' }] }, requirement('FR-2')];
    await conforming(FILES, { requirements: two });
    project.edit('test/a.test.ts', 'DS-1-01, FR-1-01', 'DS-1-01, FR-1-02');
    expect(await project.lacks()).toEqual({ 'FR-1': ['audit', 'test'], 'FR-2': [] });
    expect((await project.failures())[1]).toContain('changed test/a.test.ts#sums (DS-1, FR-1) (test/a.test.ts:6)');
    // one more criterion by the mark alone
    project.edit('test/a.test.ts', 'DS-1-01, FR-1-02', 'DS-1-01, FR-1-01, FR-1-02');
    expect(await project.lacks()).toEqual({ 'FR-1': ['audit', 'test'], 'FR-2': [] });
    // the order says nothing
    project.edit('test/a.test.ts', 'DS-1-01, FR-1-01, FR-1-02', 'FR-1-01, DS-1-01');
    expect(await project.lacks()).toEqual({ 'FR-1': [], 'FR-2': [] });
  });

  it('tells the blocks of one name in one file apart: a change of the first of them, and of the second', async () => {
    const twice = "// @verifies FR-2-01\nit('adds', () => {});\n\n// @verifies FR-2-01\nit('adds', () => { expect(1).toBe(1); });\n";
    project = new VerificationProject({ ...FILES, 'test/b.test.ts': twice }, { design: DESIGN, ssot: SQL });
    await project.answer('audit', { result: 'approved' });
    const audit = async () => (await project.failures()).find((line) => line.startsWith('FR-2 PROOF-002'));
    expect(await audit()).toBeUndefined();
    project.edit('test/b.test.ts', '() => {}', '() => { expect(2).toBe(2); }');
    expect(await audit()).toMatch(/: changed test\/b\.test\.ts#adds \(FR-2\) \(test\/b\.test\.ts:2\)$/);
    project.write('test/b.test.ts', twice.replace('expect(1)', 'expect(3)'));
    expect(await audit()).toMatch(/: changed test\/b\.test\.ts#adds \[2\] \(FR-2\) \(test\/b\.test\.ts:5\)$/);
  });

  it.each([
    ['a comment', 'src/a.ts', 'const step', '/* a step */ const step'],
    ['the layout', 'src/a.ts', 'const step = 1;', 'const   step =\n  1;'],
    ['the title of a design item', 'design.yaml', 'title: DS-1', 'title: Sum'],
    ['the way the YAML is written', 'design.yaml', 'By a loop.', '"By a loop."'],
    ['an import that no block uses', 'src/a.ts', "import { add } from './b';", "import { add } from './b';\nimport { join } from 'node:path';"],
    ['the notes of the requirement', 'requirement.yaml', 'name: FR-1\n', 'name: FR-1\nnotes: seen\n'],
  ])('is none after a change of %s', async (_what, path, from, to) => {
    await conforming();
    project.edit(path, from, to);
    expect(await project.failures()).toEqual([]);
  });

  it.each([
    ['generated', 'gen/a.ts', '// Code generated by a tool. DO NOT EDIT.\nexport const g = 1;\n'],
    ['vendored', 'vendor/a.js', 'export const v = 1;\n'],
    ['testSupport', 'support/a.sql', 'SELECT 1;\n'],
  ])('is one of a file of %s that changed, is new or is gone, by the items of its line', async (role, path, content) => {
    await conforming({ ...FILES, [path]: content }, { ssot: { [role]: [{ files: [`${dirname(path)}/**`], items: ['DS-1'] }] } });
    project.write(path, content.replaceAll('\n', '\r\n'));
    expect(await project.failures()).toEqual([]);
    project.write(path, content.replace('1', '2'));
    expect(await failures()).toEqual(changed('FR-1', 'the code', [], `changed ${path}#<file> (DS-1) (${path}:1)`));
    project.write(path, content);
    const second = path.replace('/a.', '/b.');
    project.write(second, content);
    expect(await failures()).toEqual(changed('FR-1', 'the code', [], `added ${second}#<file> (DS-1) (${second}:1)`));
    project.drop(path);
    expect(await failures()).toEqual(changed('FR-1', 'the code', [], `removed ${path}#<file> (DS-1)`, `added ${second}#<file> (DS-1) (${second}:1)`));
  });

  it('lists ten changes with the number of all, from the approved state that differs least', async () => {
    const many = (count: number, value: number) => Array.from({ length: count }, (_, k) => `// @implements FR-2\nexport const n${k} = ${value};\n`).join('\n');
    await conforming({ ...FILES, 'src/many.ts': many(12, 1) });
    project.write('src/many.ts', many(12, 2));
    expect((await project.failures())[1]).toMatch(/: changed src\/many\.ts#n0 .*; and 2 more$/);
    await project.answer('audit', { result: 'approved' });
    project.write('src/many.ts', many(11, 2));
    expect((await project.failures())[1]).toMatch(/: removed src\/many\.ts#n11 \(FR-2\)$/);
  });
});

// @verifies FINGERPRINT-11-02, CONFORM-4-02
describe('a change of what a requirement rests on', { timeout: 60_000 }, () => {
  const DATA = { testData: [{ files: ['data/**'], items: ['DS-1'] }] };

  it('asks for the tests and a judgment of the impact after a change of a file of testData, a new one and one that is gone, and for no audit', async () => {
    await conforming({ ...FILES, 'data/a.json': '[1]\n' }, { ssot: DATA });
    const expected = { 'FR-1': ['impact', 'test'], 'FR-2': [] };
    project.write('data/a.json', '[1]\r\n');
    expect(await project.lacks()).toEqual({ 'FR-1': [], 'FR-2': [] });
    project.write('data/a.json', '[]\n');
    expect(await project.lacks()).toEqual(expected);
    expect(await project.failures()).toEqual([
      'FR-1 PROOF-001 The tests of the requirement have no passed result of what it is now, so they are to be run again: since the state in build/state.json, what it promises or what it rests on changed',
      'FR-1 PROOF-003 The impact of a changed premise is to be judged: data changed since the approved state: write it with "speckeeper review --emit <dir>"',
    ]);
    project.write('data/a.json', '[1]\n');
    project.write('data/b.json', '1\n');
    expect(await project.lacks()).toEqual(expected);
    project.drop('data/b.json');
    expect(await project.lacks()).toEqual({ 'FR-1': [], 'FR-2': [] });
    // git tracks it still
    rmSync(join(project.directory, 'data/a.json'));
    vi.spyOn(project, 'add').mockImplementation(() => {});
    expect(await project.lacks()).toEqual(expected);
  });

  it('tells a change of a file whose bytes are no text, and reads a file once however many requirements it belongs to', async () => {
    await conforming(FILES);
    project.configure(({ ssot }) => { ssot['testData'] = [{ files: ['data/**'], items: ['DS-1', 'FR-2'] }]; });
    mkdirSync(join(project.directory, 'data'));
    const path = join(project.directory, 'data/a.bin');
    writeFileSync(path, Buffer.from([0xff, 0x00, 0x80]));
    project.add();
    vi.mocked(readFileSync).mockClear();
    const before = (await project.states()).states;
    expect(vi.mocked(readFileSync).mock.calls.filter(([read]) => read === path)).toHaveLength(1);
    // both are read as the same text
    writeFileSync(path, Buffer.from([0xff, 0x00, 0x81]));
    const after = (await project.states()).states;
    for (const id of ['FR-1', 'FR-2']) expect(after.get(id)!.premises.data).not.toBe(before.get(id)!.premises.data);
  });

  const item = (id: string, rest: object = {}) => ({ id, title: id, statement: `${id} is so.`, derivedFrom: 'record', ...rest });
  it.each<[string, object[], string]>([
    ['dependsOn of the requirement', [item('DS-8')], 'both'],
    ['uses of a design item that reaches it', [item('DS-8')], 'both'],
    ['refines of a design item that reaches it', [item('DS-8')], 'both'],
    ['includes of a design item that reaches it', [item('DS-8')], 'both'],
    ['traces of the requirement', [item('DS-8')], 'none'],
    ['relatedTo of the requirement', [item('DS-8')], 'none'],
    ['dependsOn of an item that it depends on, in a circle', [item('DS-8', { statement: 'x' }), item('DS-9', { dependsOnTargets: ['DS-8'] })], 'both'],
  ])('is one at the end of %s: %#', async (relation, others, expected) => {
    const [type, , of] = relation.split(' ') as [string, string, string];
    const end = others.at(-1) as { id: string };
    if (others.length > 1) Object.assign(others[0]!, { dependsOnTargets: ['DS-9'] });
    const link = { [`${type}Targets`]: [end.id] };
    const ofDesign = relation.includes('of a design item') && of !== undefined;
    project = new VerificationProject(FILES, {
      requirements: [requirement('FR-1', ofDesign ? {} : link), requirement('FR-2')], design: [ofDesign ? { ...DESIGN[0]!, ...link } : DESIGN[0]!, DESIGN[1]!, ...others], ssot: SQL,
    });
    const first = others[0] as { statement: string };
    expect(await project.alters(['design.yaml', `statement: ${first.statement}`, 'statement: Another.'])).toBe(expected);
    // what explains an item is no part of what others rest on
    expect(await project.alters(['design.yaml', 'title: DS-8', 'title: Another'])).toBe('none');
  });

  it('is one of the use case of the requirement: its fields but those that explain it and its relations', async () => {
    project = new VerificationProject(FILES, { requirements: [requirement('FR-1', { satisfiesTargets: ['UC-1'] }), requirement('FR-2')], design: DESIGN, ssot: SQL });
    project.write('contracts/usecase.contract.yaml', 'id: speckeeper.usecase\nversion: 1.0.0\ntypeName: Item\nschema: { type: object }\n');
    project.write('usecase.yaml', 'id: UC-1\nname: Order\nnotes: seen\ntracesTargets: []\n');
    project.write('ssot.config.yaml', `${project.read('ssot.config.yaml')}  - files: [usecase.yaml]\n    contract: speckeeper.usecase@1.0.0\n`);
    project.add();
    expect(await project.alters(['usecase.yaml', 'name: Order', 'name: Orders'])).toBe('both');
    expect(await project.alters(['usecase.yaml', 'name: Order', 'name: Orders'], 'FR-2')).toBe('none');
    expect(await project.alters(['usecase.yaml', 'notes: seen', 'notes: read'])).toBe('none');
    expect(await project.alters(['usecase.yaml', 'tracesTargets: []', 'tracesTargets: [DS-1]'])).toBe('none');
  });
});

// @verifies EVIDENCE-3-03
describe('the results of the tests', { timeout: 60_000 }, () => {
  const SHARED = [{ ...DESIGN[0]!, satisfiesTargets: ['FR-1', 'FR-2'] }, DESIGN[1]!];

  it('count for the requirement whose state is the same, of a test of an item that two requirements share', async () => {
    await conforming(FILES, { design: SHARED });
    project.edit('test/b.test.ts', '() => {}', '() => { 1; }');
    expect(await project.lacks()).toEqual({ 'FR-1': [], 'FR-2': ['audit', 'test'] });
    const { requirements } = (await project.report()).ssot!;
    expect(requirements.map(({ id, result }) => [id, result])).toEqual([['FR-1', 'passed'], ['FR-2', 'none']]);
  });

  it('count for the coverage of the mode results by the same rule, and a failure of an earlier state is not listed', async () => {
    await conforming(FILES, { ssot: { coverage: { mode: 'results' } } });
    const uncovered = async () => [...(await project.check()).matchAll(/✗ \[(\S+)\] (COVERAGE-009|RESULT-003)/g)].map(([, id, code]) => `${id} ${code}`);
    expect(await uncovered()).toEqual([]);
    project.edit('test/b.test.ts', '() => {}', '() => { 1; }');
    expect(await uncovered()).toEqual(['FR-2-01 COVERAGE-009']);
    await project.runTests(TITLES, ['adds']);
    expect(await project.check()).toContain('RESULT-003 The test "adds" failed');
    project.edit('test/b.test.ts', '() => { 1; }', '() => {}');
    expect(await project.check()).not.toContain('RESULT-003');
  });

  it('of an item that reaches no requirement count in every state, and a failure of it is one', async () => {
    const files = { ...FILES, 'src/c.ts': '// @implements DS-9\nexport const c = 1;\n', 'test/c.test.ts': "// @verifies DS-9\nit('stands alone', () => {});\n" };
    const alone = { id: 'DS-9', title: 'DS-9', statement: 'Alone.', derivedFrom: 'record', appliesTo: { languages: ['ts'] } };
    const titles = { ...TITLES, 'test/c.test.ts': ['stands alone'] };
    for (const coverage of [{}, { coverage: { mode: 'results' } }]) {
      await conforming(files, { design: [...DESIGN, alone], ssot: { requireRequirementTrace: { enforce: false, reason: 'to be traced' }, ...coverage } });
      await project.runTests(titles);
      expect(await project.check()).not.toContain('[DS-9] COVERAGE-007');
      await project.runTests(titles, ['stands alone']);
      expect(await project.check()).toContain('RESULT-003 The test "stands alone" failed or was skipped: it verifies DS-9');
      expect(process.exitCode).toBe(1);
      project.remove();
    }
    project = new VerificationProject(FILES);
  });

  it.each<[string, object]>([
    ['by a look', { verificationMethod: 'inspection', evidence: ['docs/seen.md'] }],
    ['by a test or a look that is recorded', { verificationMethods: { any: [{ method: 'test' }, { method: 'inspection', evidence: ['docs/seen.md'] }] } }],
  ])('are asked for of a requirement that is verified %s only when a test is tied to it', async (_what, how) => {
    const seen = (id: string) => ({ ...requirement(id), acceptanceCriteria: [{ id: `${id}-01`, description: 'It is so.', ...how }] });
    // the test of DS-1 is one of FR-1, and FR-2 has none
    const { 'test/b.test.ts': _test, ...files } = { ...FILES, 'test/a.test.ts': FILES['test/a.test.ts']!.replace('DS-1-01, FR-1-01', 'DS-1-01') };
    project = new VerificationProject(files, { requirements: [seen('FR-1'), seen('FR-2')], design: DESIGN, ssot: SQL });
    await project.answer('audit', { result: 'approved' });
    await project.runTests({ 'test/a.test.ts': ['sums'] });
    expect(await project.lacks()).toEqual({ 'FR-1': [], 'FR-2': [] });
    project.edit('src/a.ts', 'step = 1', 'step = 2');
    project.edit('src/b.ts', 'a + b', 'b + a');
    await project.answer('audit', { result: 'approved' });
    expect(await project.lacks()).toEqual({ 'FR-1': ['test'], 'FR-2': [] });
    expect((await project.failures()).map((line) => line.split(' ').slice(0, 2).join(' '))).toEqual(['FR-1 PROOF-001']);
    await project.runTests({ 'test/a.test.ts': ['sums'] });
    expect(await project.lacks()).toEqual({ 'FR-1': [], 'FR-2': [] });
  });

  it('are told apart by the language as in the failures, so that one of a language that the requirement does not apply to is none of it', async () => {
    const fragments = [{ sources: ['src/**'], tests: ['test/**/*.test.ts'], targets: ['ts', 'go'] }];
    const design = [...DESIGN, { id: 'DS-3', title: 'DS-3', statement: 'The sum of two.', derivedFrom: 'requirement', satisfiesTargets: ['FR-2'], appliesTo: { languages: ['ts'] } }];
    project = new VerificationProject(FILES, { design, ssot: { ...SQL, fragments, coverage: { mode: 'markers', languageNames: { ts: 'ts', go: 'go' } } } });
    await project.answer('audit', { result: 'approved' });
    const run = async (ts: string, go: string) => {
      await project.runTests({ 'test/b.test.ts': ['adds'] });
      const results = JSON.parse(project.read('build/results.json')) as { testResults: object[] };
      const child = (title: string, status: string) => ({ ancestorTitles: ['sums'], title, fullName: `sums ${title}`, status });
      results.testResults.push({ name: join(project.directory, 'test/a.test.ts'), status: 'passed', assertionResults: [child('ts', ts), child('go', go)] });
      project.write('build/results.json', JSON.stringify(results));
      return [(await project.lacks())['FR-1'], (await project.check()).includes('RESULT-003')];
    };
    expect(await run('passed', 'passed')).toEqual([[], false]);
    expect(await run('passed', 'failed')).toEqual([[], false]);
    expect(await run('failed', 'passed')).toEqual([['test'], true]);
  });

  it('are none while one test of the requirement has none, and failed when one of two of the same state did', async () => {
    await conforming();
    await project.runTests({ 'test/a.test.ts': [], 'test/b.test.ts': ['adds'] });
    expect(await project.lacks()).toEqual({ 'FR-1': ['test'], 'FR-2': [] });
    await project.runTests({ 'test/a.test.ts': ['sums'], 'test/b.test.ts': ['adds'] });
    project.write('build/again.json', project.read('build/results.json').replace('"title":"sums","fullName":"sums","status":"passed"', '"title":"sums","fullName":"sums","status":"failed"'));
    project.configure(({ ssot }) => { ssot['results'] = [...RESULTS, { ...RESULTS[0]!, file: 'build/again.json' }]; });
    expect(await project.lacks()).toEqual({ 'FR-1': ['test'], 'FR-2': [] });
    // the failure of the test itself says it
    expect(await project.failures()).toEqual([]);
    expect(project.output.join('\n')).toContain('RESULT-003 The test "sums" failed or was skipped');
  });

  it('are counted of the state of two runs, each for the requirements that are in it still', async () => {
    await conforming();
    project.write('build/first.json', project.read('build/state.json'));
    project.write('build/first-results.json', project.read('build/results.json'));
    project.edit('src/a.ts', 'step = 1', 'step = 2');
    await project.runTests({ 'test/a.test.ts': ['sums'] });
    expect((await project.lacks())['FR-2']).toEqual(['test']);
    project.configure(({ ssot }) => { ssot['results'] = [...RESULTS, { ...RESULTS[0]!, file: 'build/first-results.json', testedState: 'build/first.json' }]; });
    expect(await project.lacks()).toEqual({ 'FR-1': ['audit'], 'FR-2': [] });
  });

  it('say nothing of what a requirement is now when nothing tells of what they are, and all of it when they are of the commit', async () => {
    await conforming();
    project.configure(({ ssot }) => { ssot['results'] = ['build/results.json']; });
    expect(await project.failures()).toEqual(['FR-1', 'FR-2'].map((id) => `${id} PROOF-001 The tests of the requirement have no passed result of what it is now, so they are to be run again (testedState or testedCommit of results tells what a result is of)`));
    project.configure(({ ssot }) => { ssot['results'] = [{ file: 'build/results.json', tests: ['test/**/*.test.ts'], testedCommit: 'build/commit' }]; });
    project.add();
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-q', '-m', 'x'], { cwd: project.directory });
    project.write('build/commit', execFileSync('git', ['rev-parse', 'HEAD'], { cwd: project.directory, encoding: 'utf-8' }));
    expect(await project.failures()).toEqual([]);
  });

  it.each([
    ['is not there', undefined, 'build/state.json cannot be read as the output of check --format json'],
    ['is no JSON', 'x', 'build/state.json cannot be read as the output of check --format json'],
    ['holds no requirement', '{}', 'build/state.json holds the state of no requirement'],
  ])('are none when the file of the state %s', async (_what, content, reason) => {
    await conforming();
    if (content === undefined) rmSync(join(project.directory, 'build/state.json'));
    else project.write('build/state.json', content);
    expect(await project.lacks()).toEqual({ 'FR-1': ['test'], 'FR-2': ['test'] });
    expect(await project.check()).toContain(`RESULT-009 Nothing tells what the results of build/results.json are of (${reason}): they count as no result`);
  });
});

// @verifies CONFORM-2-01, CONFORM-2-02, EVIDENCE-1-03, FR-054-01, FR-054-02, FR-054-03
describe('the settings and the output of the verification', { timeout: 60_000 }, () => {
  it('gives the judgment of each requirement in the JSON in the form of the contract, with the values of the policy and each block once', async () => {
    await conforming(FILES, { ssot: { rigor: { strict: { verification: { policy: { data: ['test', 'audit'] } } } } }, requirements: [requirement('FR-1'), requirement('FR-2', { rigor: 'strict' })] });
    project.edit('src/a.ts', 'step = 1', 'step = 2');
    const report = await project.report();
    z.fromJSONSchema(schemas.CheckReport as unknown as Parameters<typeof z.fromJSONSchema>[0]).parse(report);
    const { level, policy, unsigned, blocks, requirements, unseen } = report.verification!;
    const defaults = { subject: ['test', 'audit'], premises: ['test', 'impact'], data: ['test', 'impact'], environment: ['test'], reading: ['test', 'impact'] };
    expect({ level, policy, unsigned, unseen }).toEqual({ level: 'recorded', policy: defaults, unsigned: 2, unseen: { places: 0, files: 0 } });
    expect(requirements.map(({ id, conforms, lacks, rigor }) => ({ id, conforms, lacks, rigor }))).toEqual([
      { id: 'FR-1', conforms: false, lacks: ['test', 'audit'], rigor: undefined },
      { id: 'FR-2', conforms: true, lacks: [], rigor: { name: 'strict', level: 'recorded', policy: { ...defaults, data: ['test', 'audit'] } } },
    ]);
    const { states } = await project.states();
    for (const { id, blocks: own } of requirements) expect(Object.fromEntries(own.map((index) => [blocks[index]!.block, blocks[index]!.hash]))).toEqual(states.get(id)!.blocks);
    expect(new Set(blocks.map(({ block }) => block)).size).toBe(blocks.length);
    // the places of a failure are those that it names
    expect(report.issues.filter(({ code }) => code === 'PROOF-002').map(({ specId, locations }) => [specId, locations])).toEqual([['FR-1', [{ file: approvalOf('FR-1') }, { file: 'src/a.ts', line: 7 }]]]);
  });

  it('says the level, what it asks for and the policy in the text, and counts the audits without a signature at every level', async () => {
    await conforming({ ...FILES, 'docs/a.md': '<!-- @implements DS-1 -->\n' }, { ssot: { docs: ['docs/**'] } });
    const lines = async () => (await project.check()).split('\n').filter((line) => /^ {2,4}(Verification|Policy|Code that no state)/.test(line)).map((line) => line.trim());
    expect(await lines()).toEqual([
      'Verification level: recorded (no signature is asked for; audits and judgments without one: 2)',
      'Verification: requirements 2; conforming 2, lacking a passed test of what they are now 0, an audit 0, a judgment of the impact of a change 0, an answer to a bad result 0, the evidence of who made or changed them 0',
      'Policy: subject test and audit, premises test and impact, data test and impact, environment test, reading test and impact',
      'Code that no state tells a change of (outside the blocks, and imports that no name ties to one): 0 places in 0 files; documents that implement an item by a mark: 1',
    ]);
    project.configure(({ ssot }) => { ssot['verification'] = { level: 'audited' }; ssot['rigor'] = { loose: { verification: { level: 'recorded' } } }; });
    expect((await lines())[0]).toBe('Verification level: audited (a checked signature of each audit is asked for, by a key of none who made what it read; audits and judgments without one: 2); requirements at the levels of rigor: loose 0');
    // what is written of a signature is none that was checked: no requirement conforms at signed and audited today
    expect(await project.lacks()).toEqual({ 'FR-1': ['audit', 'authored'], 'FR-2': ['audit', 'authored'] });
  });

  it('fails the requirement of the strict level alone, of two that lack the same', async () => {
    const levels = { rigor: { strict: { verification: { policy: { data: ['test', 'audit'] } } }, loose: { verification: { policy: { data: ['test'] } } } }, testData: [{ files: ['data/**'], items: ['FR-1', 'FR-2'] }] };
    const judged = async (first: object, second: object, ssot: object): Promise<Record<string, string[]>> => {
      await conforming({ ...FILES, 'data/a.json': '1\n' }, { requirements: [requirement('FR-1', first), requirement('FR-2', second)], ssot });
      project.write('data/a.json', '2\n');
      await project.runTests(TITLES);
      const lacks = await project.lacks();
      project.remove();
      return lacks;
    };
    expect(await judged({ rigor: 'strict' }, { rigor: 'loose' }, levels)).toEqual({ 'FR-1': ['audit'], 'FR-2': [] });
    // one that names no level is judged as without the levels
    expect(await judged({}, { rigor: 'loose' }, levels)).toEqual({ 'FR-1': ['impact'], 'FR-2': [] });
    expect(await judged({}, {}, { testData: levels.testData })).toEqual({ 'FR-1': ['impact'], 'FR-2': ['impact'] });
  });

  it('is another judgment of the same evidence after a change of the policy', async () => {
    await conforming({ ...FILES, 'data/a.json': '1\n' }, { ssot: { testData: [{ files: ['data/**'], items: ['DS-1'] }] } });
    project.write('data/a.json', '2\n');
    await project.runTests(TITLES);
    await project.answer('impact', { result: 'unaffected' });
    const before = project.files();
    expect(Object.keys(before)).toHaveLength(3);
    for (const [data, expected] of [[['test', 'impact'], []], [['test', 'audit'], ['audit']], [['test'], []]] as const) {
      project.configure(({ ssot }) => { ssot['verification'] = { level: 'recorded', policy: { data } }; });
      expect((await project.lacks())['FR-1']).toEqual(expected);
    }
    expect(project.files()).toEqual(before);
  });

  it.each<[string, (ssot: Record<string, unknown>) => void, string]>([
    ['the name of a level alone', (ssot) => { ssot['verification'] = 'recorded'; }, 'ssot.verification is a string: write { level: recorded }, or the level signed or audited'],
    ['true', (ssot) => { ssot['verification'] = true; }, 'ssot.verification is true: write { level: recorded }, or the level signed or audited'],
    ['another level', (ssot) => { ssot['verification'] = { level: 'audit' }; }, 'ssot.verification.level is not one of recorded, signed, audited'],
    ['a policy without the level', (ssot) => { ssot['verification'] = { policy: {} }; }, 'ssot.verification has no field "level"'],
    ['a part of the policy that asks for no test', (ssot) => { ssot['verification'] = { level: 'recorded', policy: { data: ['impact'] } }; }, 'ssot.verification.policy.data is a list: write a list with test'],
    ['a judgment of an impact for the subject', (ssot) => { ssot['verification'] = { level: 'recorded', policy: { subject: ['test', 'impact'] } }; }, 'ssot.verification.policy.subject[1] is not one of test, audit'],
    ['an audit for the environment', (ssot) => { ssot['verification'] = { level: 'recorded', policy: { environment: ['test', 'audit'] } }; }, 'ssot.verification.policy.environment[1] is not one of test'],
    ['an unknown field of a level of strictness', (ssot) => { ssot['rigor'] = { strict: { audits: 2 } }; }, 'ssot.rigor.strict has the field "audits", which is not known (the fields: verification)'],
    ['levels of strictness without the verification', (ssot) => { delete ssot['verification']; ssot['results'] = []; ssot['rigor'] = { strict: {} }; }, 'ssot.rigor is there without ssot.verification'],
    ['a state of the tests without the verification', (ssot) => { delete ssot['verification']; }, 'ssot.results[0] has testedState without ssot.verification'],
    ['a state and a commit of one run', (ssot) => { ssot['results'] = [{ ...RESULTS[0]!, testedCommit: 'c' }]; }, 'ssot.results[0] has testedCommit and testedState: write one of them'],
  ])('refuses %s', async (_what, change, message) => {
    project = new VerificationProject(FILES, { design: DESIGN, ssot: SQL });
    project.configure(({ ssot }) => change(ssot));
    await expect(project.check()).rejects.toThrow(message);
  });

  it('reads and writes the evidence in a folder outside the project, by an absolute path', async () => {
    const outside = mkdtempSync(join(tmpdir(), 'speckeeper-outside-'));
    try {
      project = new VerificationProject(FILES, { design: DESIGN, ssot: SQL });
      project.configure((config) => { config.review = { dir: outside }; });
      await project.answer('audit', { result: 'approved' });
      expect(existsSync(join(outside, 'evidence/FR-1'))).toBe(true);
      expect(existsSync(join(project.directory, 'review'))).toBe(false);
      project.edit('src/a.ts', 'step = 1', 'step = 2');
      expect((await project.lacks())['FR-1']).toEqual(['audit', 'test']);
    } finally {
      rmSync(outside, { recursive: true, force: true });
    }
  });

  it('asks for no role of the evidence in the inventory, and says nothing without the setting', async () => {
    await conforming();
    expect(execFileSync('git', ['ls-files', 'review'], { cwd: project.directory, encoding: 'utf-8' })).toContain(approvalOf('FR-1'));
    expect(await project.check()).not.toContain('SOURCE-003');
    project.configure(({ ssot }) => { delete ssot['verification']; ssot['results'] = []; });
    const text = await project.check();
    expect(text).not.toMatch(/PROOF|Verification( level)?:/);
    expect((await project.report()).verification).toBeUndefined();
  });
});
