/**
 * The way an evidence is made (src/review/evidence-packets.ts): `review --emit`, the answer, and `review ingest`.
 *
 * Test design:
 *  - Question 1: is there a packet for each evidence that a requirement lacks, with what is to be read for it, and for no other? Source: EVIDENCE-2. Method: a project of three requirements; the index and the
 *    packets before and after the answers. Negative controls: a second run after the answers, `--force`, `--target`, `--check`.
 *  - Question 2: does an answer count for exactly what its packet was of? Source: EVIDENCE-2. Method: one change of each side between the packet and the answer; an answer with a field that is not known, and one that
 *    names a file that is not there. An evidence stays for good, so none is written for these.
 *  - Question 3: is a change of an approved requirement refused without a reason and a basis other than the code? Source: CR-002-02, CONFORM-1. Method: answers without a reason, with a basis of code only,
 *    with both. Seeded fault: a requirement made weaker to fit its code.
 *  - Question 4: is one judgment of a changed premise shown once for the requirements that rest on it, and written for each? Source: CONFORM-4. Method: a file that the tests of two requirements read.
 *    May one answer be given for them, and only for those that it names? Source: EVIDENCE-2. Method: the list of the packet as it is, a part of it, an ID of another packet, a word for all, and an answer that was
 *    taken in part before.
 *  - Question 5: does each level ask the evidence for its signature? Source: FR-022-02, CONFORM-2. Method: no command checks a signature yet, so the one place that gives the checked ones
 *    (src/review/signatures.ts) is replaced here.
 *  - Question 6: does nothing judge the requirements, and is a project without the setting as it was? Method: `review` without --emit, a check of the same ID with and without the setting.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { parse, stringify } from 'yaml';
import { lintCommand } from '../../src/cli/lint.js';
import type { ImpactEvidence, NamedEvidence } from '../../src/review/evidence.js';
import { requirement, type Files } from '../support/premises-project.js';
import { AT, RESULTS, VerificationProject, type EmittedPacket } from '../support/verification-project.js';

/** The key of each kind of evidence, as if its signature was checked */
const keys = vi.hoisted(() => ({ of: {} as Record<string, string> }));
vi.mock('../../src/review/signatures.js', () => ({
  checkedSignatures: (evidence: NamedEvidence[]) =>
    new Map(evidence.flatMap(({ name, evidence: { kind, target } }) => (keys.of[kind] === undefined ? [] : [[name, { target, role: kind === 'authored' ? 'author' : 'audit', key: `SHA256:${keys.of[kind]!.repeat(43)}` }]]))),
}));

const criterion = (id: string) => ({ id, description: `${id} is so.`, verificationMethod: 'test' });
const DESIGN = [{ id: 'DS-1', title: 'DS-1', statement: 'The limit.', derivedFrom: 'requirement', satisfiesTargets: ['FR-1'], appliesTo: { languages: ['ts'] }, acceptanceCriteria: [criterion('DS-1-01')] }];
const FILES: Files = {
  'src/a.ts': '// @implements DS-1\nexport const LIMIT = 100;\n',
  'src/b.ts': '// @implements FR-2\nexport const two = 2;\n\n// @implements FR-3\nexport const three = 3;\n',
  'test/a.test.ts': "// @verifies DS-1-01, FR-1-01\nit('limits', () => {});\n\n// @verifies FR-2-01\nit('two', () => {});\n\n// @verifies FR-3-01\nit('three', () => {});\n",
  'docs/decisions.md': 'The limit is 200.\n',
};
const REQUIREMENTS = ['FR-1', 'FR-2', 'FR-3'].map((id) => requirement(id));
const TITLES = { 'test/a.test.ts': ['limits', 'two', 'three'] };
const BASIS = { kind: 'decision', ref: 'docs/decisions.md', note: 'The limit is 200.' };

let project: VerificationProject;
const printed = (): string => project.output.join('\n');
const kindsOf = (packets: EmittedPacket[]): string[] => packets.map(({ kind, target }) => `${kind} ${target}`);
beforeEach(() => {
  keys.of = {};
  project = new VerificationProject(FILES, { requirements: REQUIREMENTS, design: DESIGN });
});
afterEach(() => {
  vi.restoreAllMocks();
  process.exitCode = undefined;
  project.remove();
});
const approveAll = async (): Promise<void> => expect(await project.answer('audit', { result: 'approved' }), printed()).toBe(0);
/** Writes the answer to a packet as it was given before, and takes it */
const give = (packet: EmittedPacket, rest: object): Promise<number> => {
  project.write(join('packets', packet.result), stringify({ ...packet.form, ...rest }));
  return project.ingest();
};

// @verifies EVIDENCE-2-03, EVIDENCE-2-04, FR-012-02
describe('the packets of the verification and their answers', { timeout: 60_000 }, () => {
  it('are there for each evidence that a requirement lacks, with what is to be read for it, and for no other', async () => {
    const packets = await project.emit();
    expect(kindsOf(packets)).toEqual(['audit FR-1', 'audit FR-2', 'audit FR-3']);
    const [first] = packets as [EmittedPacket];
    expect(first).toMatchObject({ check: 'verification', packet: 'verification/FR-1.audit.packet.md', result: 'verification/FR-1.audit.result.yaml', form: { packetHash: first.packetHash, result: null, answers: [] } });
    for (const text of ['The need of FR-1.', 'DS-1-01 is so.', 'The limit.', 'export const LIMIT = 100;', "it('limits'", 'There is no approved state yet.', 'a requirement is not rewritten to fit the code']) expect(first.text).toContain(text);
    expect(first.text).not.toContain('export const two');
    expect(parse(project.read('packets/index.yaml'))).toMatchObject({ verificationFormat: expect.stringContaining('the YAML of the form at the end of its packet') as string });

    await approveAll();
    expect(printed()).toContain('Recorded 3 result(s)');
    expect(printed()).toContain('3 of them are evidence without a signature, which counts at the level recorded only');
    const [{ evidence }] = project.evidence('FR-1') as [NamedEvidence];
    expect(evidence).toMatchObject({ kind: 'audit', target: 'FR-1', result: 'approved', answers: [], recordedAt: AT, state: { value: first.packetHash } });
    expect(evidence.signature).toBeUndefined();

    // the same answers again are written no second time
    const files = project.files();
    expect(await project.ingest(), printed()).toBe(0);
    expect(printed()).toContain('3 answer(s) were taken before');
    expect(project.files()).toEqual(files);

    // nothing to do is no failure, in a folder that is not there yet
    expect(await project.emit()).toEqual([]);
    project.edit('src/a.ts', '100', '200');
    const [again] = (await project.emit()) as [EmittedPacket];
    expect(kindsOf([again])).toEqual(['audit FR-1']);
    expect(again.text).toContain('## Changed since the approved state\n- changed src/a.ts#LIMIT (DS-1) (src/a.ts:2)\n');
    expect(kindsOf(await project.emit({ force: true, target: ['FR-3'] }))).toEqual(['authored FR-3', 'audit FR-3']);
    expect(await project.emit({ force: true, maxTargets: '2', check: ['verification'] })).toHaveLength(2);
  });

  it.each([
    ['the requirement', 'requirement.yaml', 'The need of FR-1.', 'Another need of FR-1.'],
    ['the code', 'src/a.ts', '100', '200'],
    ['the test', 'test/a.test.ts', "it('limits', () => {}", "it('limits', () => { expect(1).toBe(1); }"],
  ])('refuses an answer when %s changed after its packet, and takes the others', async (_what, path, from, to) => {
    const packets = await project.emit();
    project.edit(path, from, to);
    for (const packet of packets) project.write(join('packets', packet.result), stringify({ ...packet.form, result: 'approved' }));
    expect(await project.ingest()).toBe(1);
    expect(printed()).toMatch(/FR-1\.audit\.result\.yaml: answers packet sha256:\w+, the current packet is sha256:/);
    expect(['FR-1', 'FR-2', 'FR-3'].map((id) => project.evidence(id).length)).toEqual([0, 1, 1]);
  });

  it.each<[string, object | string, string]>([
    ['a field that is not known', { result: 'approved', verified: true }, 'verified'],
    ['no result', {}, 'result'],
    ['a result of another kind', { result: 'unaffected' }, 'result'],
    ['a name of an evidence that is not there', { result: 'approved', answers: ['audit-0.yaml'] }, 'answers names audit-0.yaml, which is no evidence of FR-1'],
    ['a text that is no YAML', 'packetHash: [\n', 'it is no YAML: '],
  ])('refuses an answer with %s with its path, and writes nothing for it', async (_what, rest, problem) => {
    const [first, second] = (await project.emit()) as [EmittedPacket, EmittedPacket];
    project.write(join('packets', second.result), stringify({ ...second.form, result: 'approved' }));
    project.write(join('packets', first.result), typeof rest === 'string' ? rest : stringify({ ...first.form, ...rest }));
    expect(await project.ingest()).toBe(1);
    expect(printed()).toMatch(/✗ \S*packets\/verification\/FR-1\.audit\.result\.yaml: /);
    expect(printed()).toContain(problem);
    expect([project.evidence('FR-1').length, project.evidence('FR-2').length]).toEqual([0, 1]);
  });

  it('lists the other files of a requirement without their text, and what it rests on with it', async () => {
    const files = { 'gen/a.ts': '// Code generated by a tool. DO NOT EDIT.\n', 'vendor/a.js': 'vendored();\n', 'data/a.json': '"data"\n', 'support/a.sql': 'SELECT 1;\n', 'deploy/a.yaml': 'max: 1\n' };
    for (const [path, content] of Object.entries(files)) project.write(path, content);
    const line = (folder: string, items = ['DS-1']) => [{ files: [`${folder}/**`], items }];
    project.configure(({ ssot }) => Object.assign(ssot, { generated: line('gen'), vendored: line('vendor', ['DS-1', 'FR-2']), testData: line('data'), testSupport: line('support'), files: line('deploy') }));
    project.edit('design.yaml', 'satisfiesTargets:', 'dependsOnTargets: [DS-2]\nsatisfiesTargets:');
    project.write('design.yaml', `${project.read('design.yaml')}---\nid: DS-2\ntitle: DS-2\nstatement: A line is an item.\nderivedFrom: record\n`);
    const listed = (packets: EmittedPacket[], id: string) => /## Other files\n.*\n((?:- .*\n)+)/.exec(packets.find(({ target }) => target === id)!.text)?.[1];
    const packets = await project.emit();
    expect(listed(packets, 'FR-1')).toBe('- data/a.json (testData; DS-1)\n- gen/a.ts (generated; DS-1)\n- support/a.sql (testSupport; DS-1)\n- vendor/a.js (vendored; DS-1)\n');
    expect(listed(packets, 'FR-2')).toBe('- vendor/a.js (vendored; FR-2)\n');
    expect(listed(packets, 'FR-3')).toBeUndefined();
    const { text } = packets[0]!;
    for (const absent of ['vendored();', '"data"', 'SELECT 1;']) expect(text).not.toContain(absent);
    // a file of `files` is in the context, with its text
    expect(text).toContain('max: 1');
    expect(text).toMatch(/## What it rests on\n[\s\S]*statement: A line is an item\./);
  });
});

// @verifies CONFORM-1-02, CONFORM-1-03, REVIEW-1216-01, CR-002-02
describe('a change of an approved requirement', { timeout: 60_000 }, () => {
  it('needs a reason and a basis in the answer of who changed it, whoever approves the new text', async () => {
    await approveAll();
    await project.runTests(TITLES);
    // seeded: the code does 200, and the requirement is rewritten to fit it
    project.edit('requirement.yaml', 'The need of FR-1.', 'A weaker need of FR-1.');
    const packets = await project.emit();
    expect(kindsOf(packets)).toEqual(['authored FR-1', 'audit FR-1']);
    const [authored] = packets as [EmittedPacket];
    for (const text of ['These were changed after an approval, without a reason: FR-1 statement.', '- changed FR-1 statement', 'from: []']) expect(authored.text).toContain(text);
    const refused: [object, string][] = [
      [{ reason: null, basis: null }, 'reason'],
      [{ reason: undefined, basis: undefined }, 'the requirement was changed after it was approved (FR-1 statement): give the reason and the basis'],
      [{ reason: 'r', basis: undefined }, 'give the reason and the basis'],
      [{ reason: ' ', basis: [BASIS] }, 'reason'],
      [{ reason: 'r', basis: [] }, 'basis'],
      [{ reason: 'r', basis: [{ kind: 'none', ref: 'r', note: 'n' }] }, 'kind'],
      [{ reason: 'r', basis: [BASIS], from: ['authored-0.yaml'] }, 'from names authored-0.yaml, which is no evidence of FR-1'],
      ...['src/a.ts', './src/a.ts:2', 'src/a.ts#LIMIT', 'test/a.test.ts:1-2'].map((ref): [object, string] => [{ reason: 'r', basis: [{ ...BASIS, ref }] }, `the basis of the change is only code or tests of the project (${ref})`]),
    ];
    const before = project.files();
    for (const [rest, problem] of refused) {
      expect(await give(authored, rest), JSON.stringify(rest)).toBe(1);
      expect(printed()).toContain(problem);
    }
    expect(project.files()).toEqual(before);

    // code beside the decision is no hindrance
    const basis = [BASIS, { kind: 'record', ref: 'src/a.ts', note: 'n' }];
    expect(await give(authored, { reason: 'The limit was raised.', basis, requests: ['#12'] }), printed()).toBe(0);
    expect(project.evidence('FR-1').find(({ evidence }) => evidence.kind === 'authored')!.evidence).toMatchObject({ reason: 'The limit was raised.', basis, requests: ['#12'], from: [] });
    // the reason settles no audit
    expect((await project.lacks())['FR-1']).toEqual(['audit', 'test']);
  });

  it('takes no basis that is only code of the project, in whatever way its path is written', async () => {
    const support = { testSupport: [{ files: ['support/**'], items: ['DS-1'] }], generated: [{ files: ['gen/**'], items: ['DS-1'] }] };
    for (const [path, content] of [['support/a.sql', 'SELECT 1;\n'], ['gen/a.ts', '// Code generated by a tool. DO NOT EDIT.\n'], ['mixed/a.ts', '// @implements DS-1\nexport const m = 1;\n'], ['mixed/why.md', 'It is so.\n']] as const) project.write(path, content);
    project.configure(({ ssot }) => Object.assign(ssot, support, { fragments: [{ sources: ['src/**', 'mixed/*.ts'], tests: ['test/**'] }] }));
    await approveAll();
    project.edit('requirement.yaml', 'The need of FR-1.', 'A weaker need of FR-1.');
    const [authored] = (await project.emit()) as [EmittedPacket];
    const at = (path: string) => join(project.directory, path);
    const code = [
      'src//a.ts', 'src/./a.ts', 'src/../src/a.ts', at('src/a.ts'), 'file:src/a.ts', `file://${at('src/a.ts')}`, 'src/a.ts:L2', 'src/a.ts:L1-L2', 'src/a.ts:2:1', 'src\\a.ts',
      'support/a.sql', 'gen/a.ts', 'src', './src/', at('src'), 'test',
    ];
    for (const ref of code) {
      expect(await give(authored, { reason: 'r', basis: [{ ...BASIS, ref }] }), ref).toBe(1);
      expect(printed()).toContain(`the basis of the change is only code or tests of the project (${ref})`);
    }
    // a folder with other files and a path that is none of the code are a basis, and so is what is not read as a path (known limits): one among other
    // words, a glob, a list of lines, and one with a version
    for (const ref of ['mixed', 'src/none.ts', 'docs', 'https://example.com/src/a.ts', 'src/a.ts, as it was decided', 'src/*.ts', 'src/a.ts:3,5', 'src/a.ts@abc123']) {
      expect(await give(authored, { reason: 'r', basis: [{ ...BASIS, ref }] }), `${ref}: ${printed()}`).toBe(0);
      // the reason is asked for once: each of these is tried as the first one
      const { name } = project.evidence('FR-1').find(({ evidence }) => evidence.kind === 'authored')!;
      project.drop(join('review/evidence/FR-1', name));
    }
  });

  it('takes no reason where none is asked for, so that the first text is the one without', async () => {
    const NEEDLESS = 'no approved text of the requirement was changed without a reason: leave out the reason and the basis';
    const authored = async () => (await project.emit({ force: true })).find((packet) => packet.kind === 'authored' && packet.target === 'FR-1')!;
    const first = await authored();
    expect(first.text).not.toContain('reason:');
    for (const rest of [{ reason: 'The first text.', basis: [BASIS] }, { reason: 'The first text.' }, { basis: [BASIS] }]) {
      expect(await give(first, rest)).toBe(1);
      expect(printed()).toContain(NEEDLESS);
    }
    expect(project.evidence('FR-1')).toEqual([]);
    expect(await give(first, {}), printed()).toBe(0);
    await approveAll();

    const change = async (from: string, to: string, rest: object) => {
      project.edit('requirement.yaml', `description: ${from}`, `description: ${to}`);
      await project.answer('audit', { result: 'approved' }, ['FR-1']);
      return give(await authored(), rest);
    };
    expect(await change('The need of FR-1.', 'The second need.', { reason: 'r', basis: [BASIS] }), printed()).toBe(0);
    // back to the first text, which gave none, and on to a third one
    expect(await change('The second need.', 'The need of FR-1.', { reason: 'Back.', basis: [BASIS] })).toBe(1);
    expect(printed()).toContain(NEEDLESS);
    await change('The need of FR-1.', 'A weaker need.', {});
    expect((await project.lacks())['FR-1']).toContain('change-reason');
  });

  it('is told from a change of the code and of the design, and settles neither', async () => {
    await approveAll();
    await project.runTests(TITLES);
    const said = async () => /PROOF-002 The requirement awaits an audit, as (.*) changed since/.exec((await project.failures()).find((line) => line.startsWith('FR-1 PROOF-002')) ?? '')?.[1];
    project.edit('src/a.ts', '100', '200');
    expect(await said()).toBe('the code');
    project.edit('requirement.yaml', 'The need of FR-1.', 'A weaker need of FR-1.');
    expect(await said()).toBe('the requirement and the code');
    project.edit('design.yaml', 'The limit.', 'The limit of the lines.');
    expect(await said()).toBe('the requirement and the design and the code');
    // the new text with its reason leaves the audit of the code open
    await project.answer('authored', { reason: 'r', basis: [BASIS] });
    expect((await project.lacks())['FR-1']).toEqual(['audit', 'test']);
  });

  it('is refused without a reason when the requirement is gone, and is no more a lack with it', async () => {
    await approveAll();
    project.write('requirement.yaml', REQUIREMENTS.slice(0, 2).map((item) => stringify(item)).join('---\n'));
    project.edit('src/b.ts', '\n// @implements FR-3\nexport const three = 3;\n', '');
    project.edit('test/a.test.ts', "\n// @verifies FR-3-01\nit('three', () => {});\n", '');
    await project.runTests({ 'test/a.test.ts': ['limits', 'two'] });
    expect(await project.failures()).toEqual(['FR-3 PROOF-007 The requirement was removed, and no evidence gives the reason and the basis: write it with "speckeeper review --emit <dir>" (the packet authored; review/evidence/FR-3)']);
    const packets = await project.emit();
    expect(kindsOf(packets)).toEqual(['authored FR-3']);
    expect(packets[0]!.text).toContain('The requirement is not in the SSOT any more');
    expect(await give(packets[0]!, { reason: undefined, basis: undefined })).toBe(1);
    expect(printed()).toContain('the requirement was removed: give the reason and the basis');
    expect(await give(packets[0]!, { reason: 'It is not needed.', basis: [BASIS] }), printed()).toBe(0);
    expect(await project.failures()).toEqual([]);
    expect(project.output.join('\n')).toContain('Verification: requirements 2; conforming 2,');
    expect(await project.emit()).toEqual([]);
  });
});

// @verifies CONFORM-4-03, EVIDENCE-2-07, FR-050-06
describe('a judgment of the impact of a changed premise', { timeout: 60_000 }, () => {
  beforeEach(async () => {
    project.write('data/a.json', '1\n');
    project.write('data/b.json', '1\n');
    project.configure(({ ssot }) => { ssot['testData'] = [{ files: ['data/a.json'], items: ['FR-2', 'FR-3'] }, { files: ['data/b.json'], items: ['DS-1'] }]; });
    await approveAll();
    await project.runTests(TITLES);
    project.write('data/a.json', '2\n');
    project.write('data/b.json', '2\n');
    await project.runTests(TITLES);
  });

  it('is shown in one packet for the requirements with the same change, and written for each', async () => {
    const packets = await project.emit();
    expect(kindsOf(packets)).toEqual(['impact FR-1', 'impact FR-2', 'impact FR-3']);
    const [first, second, third] = packets as [EmittedPacket, EmittedPacket, EmittedPacket];
    expect(second.packet).toBe(third.packet);
    expect(first.packet).not.toBe(second.packet);
    expect(second.result).not.toBe(third.result);
    for (const text of ['## Requirement: FR-2', '## Requirement: FR-3', 'src/b.ts:2 two (FR-2)', 'src/b.ts:5 three (FR-3)', 'Its tests read: data/a.json', '- data: sha256:']) expect(second.text).toContain(text);
    expect(await project.answer('impact', { result: 'unaffected', note: 'Another number.' }), printed()).toBe(0);
    for (const id of ['FR-2', 'FR-3']) {
      const [approval, judgment] = ['audit', 'impact'].map((kind) => project.evidence(id).find(({ evidence }) => evidence.kind === kind)!.evidence);
      expect(judgment).toMatchObject({ target: id, from: approval!.state.value, result: 'unaffected', note: 'Another number.', changes: [{ input: 'data', from: approval!.state.premises.data, to: judgment!.state.premises.data }] });
    }
    expect(await project.failures()).toEqual([]);
  });

  /** The form for several requirements, which is the second one of the packet, and the path that the packet names for it */
  const formOfSeveral = (packet: EmittedPacket): { form: { requirements: string[] }; path: string } => {
    const several = packet.text.slice(packet.text.indexOf('## One answer for several requirements'));
    return { form: parse(/```yaml\n([\s\S]*?)```/.exec(several)![1]!) as { requirements: string[] }, path: /`(verification\/impact-[0-9a-f]{16}\.result\.yaml)`/.exec(several)![1]! };
  };
  const impactsOf = (id: string) => project.evidence(id).filter(({ evidence }) => evidence.kind === 'impact').map(({ evidence }) => evidence as ImpactEvidence);
  /** The packet of FR-2 and FR-3 with its form for both */
  const shared = async () => {
    const packet = (await project.emit()).find(({ target }) => target === 'FR-2')!;
    return { packet, ...formOfSeveral(packet) };
  };
  const giveSeveral = (path: string, answer: object): Promise<number> => {
    project.write(join('packets', path), stringify(answer));
    return project.ingest();
  };

  it('may have one answer for the requirements of its packet, which is written for each as an answer of its own is', async () => {
    const packets = await project.emit();
    const [alone, packet] = packets as [EmittedPacket, EmittedPacket];
    // a packet of one requirement has no form for several
    expect(alone.text).not.toContain('## One answer for several requirements');
    const { form, path } = formOfSeveral(packet);
    expect(form).toEqual({ packetHash: packet.packetHash, requirements: ['FR-2', 'FR-3'], result: null });
    expect(packet.text).toContain('requirements:      # each one that the answer is of, by its ID. Take out those that need another answer\n  - FR-2\n  - FR-3\n');
    // each look at the clock is a second later, so that one time for both tells one answer
    let looks = 0;
    Object.defineProperty(project, 'at', { get: () => new Date(Date.parse(AT) + 1000 * looks++).toISOString() });
    expect(await giveSeveral(path, { ...form, result: 'unaffected', note: 'Another number.' }), printed()).toBe(0);
    expect(printed()).toContain('Recorded 2 result(s)');
    const [second, third] = [impactsOf('FR-2'), impactsOf('FR-3')];
    expect([second.length, third.length]).toEqual([1, 1]);
    for (const [id, [judgment]] of [['FR-2', second], ['FR-3', third]] as const) {
      const approval = project.evidence(id).find(({ evidence }) => evidence.kind === 'audit')!.evidence;
      expect(judgment).toMatchObject({ target: id, from: approval.state.value, result: 'unaffected', note: 'Another number.' });
    }
    // what tells that they are of one answer: what is judged, what was found, and when it was taken
    const answerOf = ({ changes, result, note, recordedAt, commit }: ImpactEvidence) => ({ changes, result, note, recordedAt, commit });
    expect(answerOf(second[0]!)).toEqual(answerOf(third[0]!));
    expect(await project.lacks()).toEqual({ 'FR-1': ['impact'], 'FR-2': [], 'FR-3': [] });
  });

  it('is of the requirements that the answer names only, and the others are told and stay to be judged', async () => {
    const { form, path } = await shared();
    expect(await giveSeveral(path, { ...form, requirements: ['FR-3'], result: 'unaffected' }), printed()).toBe(0);
    expect(printed()).toContain('Recorded 1 result(s)');
    expect(printed()).toContain(`${path} names not all requirements of its packet, and these stay to be judged: FR-2`);
    expect([impactsOf('FR-2').length, impactsOf('FR-3').length]).toEqual([0, 1]);
    expect(await project.lacks()).toEqual({ 'FR-1': ['impact'], 'FR-2': ['impact'], 'FR-3': [] });

    // the same file with the rest of them: the one that was taken before is no hindrance, and is written no second time
    expect(await giveSeveral(path, { ...form, result: 'unaffected', note: 'Both.' }), printed()).toBe(0);
    expect(printed()).toContain('Recorded 1 result(s)');
    expect(printed()).toContain('1 answer(s) were taken before');
    expect(printed()).not.toContain('stay to be judged');
    expect([impactsOf('FR-2').length, impactsOf('FR-3').length]).toEqual([1, 1]);
    // and all of it once more
    const files = project.files();
    expect(await project.ingest(), printed()).toBe(0);
    expect(printed()).toContain('2 answer(s) were taken before');
    expect(project.files()).toEqual(files);
  });

  it('is told of no requirement that has an answer of its own beside the one for several', async () => {
    const { packet, form, path } = await shared();
    project.write(join('packets', packet.result), stringify({ ...packet.form, result: 'reaudit', note: 'The limit is another.' }));
    expect(await giveSeveral(path, { ...form, requirements: ['FR-3'], result: 'unaffected' }), printed()).toBe(0);
    expect(printed()).toContain('Recorded 2 result(s)');
    expect(printed()).not.toContain('stay to be judged');
    expect(await project.lacks()).toEqual({ 'FR-1': ['impact'], 'FR-2': ['returned'], 'FR-3': [] });
  });

  it('is written once for a requirement that has the same answer of its own too', async () => {
    const { packet, form, path } = await shared();
    project.write(join('packets', packet.result), stringify({ ...packet.form, result: 'unaffected' }));
    expect(await giveSeveral(path, { ...form, result: 'unaffected' }), printed()).toBe(0);
    expect(printed()).toContain('Recorded 2 result(s)');
    expect(printed()).toContain('1 answer(s) were taken before');
    expect([impactsOf('FR-2').length, impactsOf('FR-3').length]).toEqual([1, 1]);
  });

  it.each<[string, object, string]>([
    ['a requirement of another packet', { requirements: ['FR-2', 'FR-1'] }, 'FR-1 is not one of the requirements of this packet (FR-2, FR-3)'],
    ['a requirement that is not there', { requirements: ['FR-2', 'FR-3', 'FR-9'] }, 'FR-9 is not one of the requirements of this packet (FR-2, FR-3)'],
    ['a star', { requirements: ['*'] }, '* is not one of the requirements of this packet (FR-2, FR-3)'],
    ['a word for all', { requirements: 'all' }, 'requirements'],
    ['a range', { requirements: ['FR-2..FR-3'] }, 'FR-2..FR-3 is not one of the requirements of this packet (FR-2, FR-3)'],
    ['no requirement', { requirements: [] }, 'requirements'],
    ['no list of them', { requirements: undefined }, 'requirements'],
    ['a field that is not known', { verified: true }, 'verified'],
    ['the hash of a packet that nobody awaits', { packetHash: `sha256:${'0'.repeat(64)}` }, `answers packet sha256:${'0'.repeat(64)}, which no requirement awaits now`],
  ])('takes nothing of an answer for several with %s', async (_what, rest, problem) => {
    const { form, path } = await shared();
    const before = project.files();
    expect(await giveSeveral(path, { ...form, result: 'unaffected', ...rest })).toBe(1);
    expect(printed()).toContain(`${path}: `);
    expect(printed()).toContain(problem);
    expect(project.files()).toEqual(before);
  });

  it('is not turned around by an answer for several after it was taken', async () => {
    const { form, path } = await shared();
    expect(await giveSeveral(path, { ...form, requirements: ['FR-3'], result: 'unaffected' }), printed()).toBe(0);
    const before = project.files();
    expect(await giveSeveral(path, { ...form, result: 'reaudit' })).toBe(1);
    expect(printed()).toContain('FR-3 was judged as unaffected before: leave it out, as only an audit changes that (review --emit <dir> --force)');
    expect(project.files()).toEqual(before);
  });

  it('of one requirement that is given again counts as taken before, as one for several does', async () => {
    const { packet, form, path } = await shared();
    project.at = '2026-01-03T00:00:00.000Z';
    expect(await give(packet, { result: 'unaffected' }), printed()).toBe(0);
    const files = project.files();

    project.at = '2026-01-04T00:00:00.000Z';
    expect(await project.ingest(), printed()).toBe(0);
    expect(printed()).toContain('1 answer(s) were taken before');
    // it is of one requirement, so nothing is said of the other one of the packet
    expect(printed()).not.toContain('stay to be judged');
    // beside an answer for the rest of them
    expect(await giveSeveral(path, { ...form, requirements: ['FR-3'], result: 'unaffected' }), printed()).toBe(0);
    expect(printed()).toContain('1 answer(s) were taken before');
    expect(project.files()).toMatchObject(files);
    expect([impactsOf('FR-2').length, impactsOf('FR-3').length]).toEqual([1, 1]);
  });

  it.each<[string, () => void, object, string]>([
    ['with another result', () => {}, { result: 'reaudit' }, 'FR-2 was judged as unaffected before'],
    ['with a field that is not known', () => {}, { requirements: ['FR-2'] }, 'requirements'],
    ['after a change of the requirement', () => project.edit('src/b.ts', 'two = 2', 'two = 22'), {}, 'FR-2 is not one of the requirements of this packet (FR-3)'],
    ['for another packet', () => {}, { packetHash: `sha256:${'0'.repeat(64)}` }, 'which no requirement awaits now'],
  ])('of one requirement that is given again %s fails', async (_what, change, rest, problem) => {
    const { packet } = await shared();
    expect(await give(packet, { result: 'unaffected' }), printed()).toBe(0);
    change();
    const before = project.files();
    expect(await give(packet, { result: 'unaffected', ...rest })).toBe(1);
    expect(printed()).toMatch(/✗ \S*packets\/verification\/FR-2\.impact\.result\.yaml: /);
    expect(printed()).toContain(problem);
    expect(project.files()).toEqual(before);
  });

  it('of a requirement that is not there fails', async () => {
    const { packet } = await shared();
    expect(await give({ ...packet, result: packet.result.replace('FR-2', 'FR-9') }, { result: 'unaffected' })).toBe(1);
    expect(printed()).toContain('FR-9 is not one of the requirements of this packet (FR-2, FR-3)');
    expect(project.evidence('FR-9')).toEqual([]);
  });

  it('takes no requirement for judged that changed after its judgment', async () => {
    const { form, path } = await shared();
    expect(await giveSeveral(path, { ...form, requirements: ['FR-3'], result: 'unaffected' }), printed()).toBe(0);
    project.edit('src/b.ts', 'three = 3', 'three = 33');
    const before = project.files();
    expect(await giveSeveral(path, { ...form, result: 'unaffected' })).toBe(1);
    expect(printed()).toContain('FR-3 is not one of the requirements of this packet (FR-2)');
    expect(project.files()).toEqual(before);
  });

  it('is the only kind that has one answer for several', async () => {
    project.edit('src/b.ts', 'two = 2', 'two = 22');
    project.edit('src/b.ts', 'three = 3', 'three = 33');
    const audits = (await project.emit()).filter(({ kind }) => kind === 'audit');
    expect(kindsOf(audits)).toEqual(['audit FR-2', 'audit FR-3']);
    const [first] = audits as [EmittedPacket];
    expect(first.text).not.toContain('## One answer for several requirements');
    const before = project.files();
    expect(await give(first, { result: 'approved', requirements: ['FR-2', 'FR-3'] })).toBe(1);
    expect(printed()).toContain('requirements');
    expect(project.files()).toEqual(before);
  });

  it('that asks for a new audit is answered by the names that the packet of the audit filled in', async () => {
    await project.answer('impact', { result: 'reaudit', note: 'The limit is another.' }, ['FR-2']);
    expect((await project.lacks())['FR-2']).toEqual(['returned']);
    const [bad] = project.evidence('FR-2').filter(({ evidence }) => evidence.kind === 'impact');
    expect((await project.failures()).filter((line) => line.startsWith('FR-2'))).toEqual([`FR-2 PROOF-004 An audit returned the requirement, and no approval answers it: review/evidence/FR-2/${bad!.name}`]);
    const audit = (await project.emit()).find(({ kind, target }) => kind === 'audit' && target === 'FR-2')!;
    expect(audit.form['answers']).toEqual([bad!.name]);
    expect(audit.text).toContain(`- ${bad!.name}: reaudit. The limit is another.`);
    expect(await give(audit, { result: 'approved' }), printed()).toBe(0);
    expect((await project.lacks())['FR-2']).toEqual([]);
  });
});

// @verifies EVIDENCE-2-03, CONFORM-3-01
describe('a bad result that is found again', { timeout: 60_000 }, () => {
  it('is written once while it is open, and again after an approval answered the first one', async () => {
    await approveAll();
    await project.runTests(TITLES);
    const audit = async () => (await project.emit({ force: true })).find((each) => each.kind === 'audit' && each.target === 'FR-2')!;
    for (const [at, said] of [['2026-01-03T00:00:00.000Z', 'Recorded 1 result(s)'], ['2026-01-04T00:00:00.000Z', '1 answer(s) were taken before']] as const) {
      project.at = at;
      expect(await give({ ...(await audit()), form: { packetHash: (await audit()).packetHash, answers: [] } }, { result: 'returned' }), printed()).toBe(0);
      expect(printed()).toContain(said);
      expect((await project.lacks())['FR-2']).toEqual(['returned']);
    }
    project.at = '2026-01-05T00:00:00.000Z';
    expect(await project.answer('audit', { result: 'approved' }), printed()).toBe(0);
    expect((await project.lacks())['FR-2']).toEqual([]);

    project.at = '2026-01-06T00:00:00.000Z';
    expect(await give(await audit(), { result: 'returned' }), printed()).toBe(0);
    expect(printed()).toContain('Recorded 1 result(s)');
    expect((await project.lacks())['FR-2']).toEqual(['returned']);
  });
});

// @verifies CONFORM-2-03, FR-022-02
describe('the levels of ssot.verification', { timeout: 60_000 }, () => {
  it.each<[string, Record<string, string>, string[], string[], string[]]>([
    ['nobody signed', {}, [], ['audit'], ['audit', 'authored']],
    ['its maker signed', { authored: 'A' }, [], ['audit'], ['audit']],
    ['its maker audited', { authored: 'A', audit: 'A' }, [], [], ['audit']],
    ['another key audited', { authored: 'A', audit: 'B' }, [], [], []],
    ['another key audited, and its maker did not sign', { audit: 'B' }, [], [], ['authored']],
  ])('ask for the signatures that they name when %s', async (_what, of, recorded, signed, audited) => {
    expect(await project.answer('audit', { result: 'approved' })).toBe(0);
    for (const packet of await project.emit({ force: true })) if (packet.kind === 'authored') project.write(join('packets', packet.result), stringify(packet.form));
    expect(await project.ingest(), printed()).toBe(0);
    await project.runTests(TITLES);
    keys.of = of;
    const found: string[][] = [];
    for (const level of ['recorded', 'signed', 'audited']) {
      project.configure(({ ssot }) => { ssot['verification'] = { level }; });
      found.push((await project.lacks())['FR-1']!);
      expect(process.exitCode ?? 0).toBe(found.at(-1)!.length === 0 ? 0 : 1);
    }
    expect(found).toEqual([recorded, signed, audited]);
    if (of['audit'] === 'A') expect((await project.failures())[0]).toContain('the approval of what it is now has the signature of one who made it, and the level audited asks for that of another key');
  });
});

// @verifies EVIDENCE-2-05
describe('the check of the verification in the review', { timeout: 60_000 }, () => {
  it('is judged by no run', async () => {
    expect(await project.review({ check: ['verification'] })).toBe(1);
    expect(printed()).toContain('The check "verification" is not judged: write its packets with --emit <dir>');
    expect(await project.review({}), printed()).toBe(0);
    expect(project.files()).toEqual({});
  });

  const own = (ssot: object) =>
    `export default ${JSON.stringify({ models: [], ssot, review: { checks: [{ id: 'verification', description: 'd', prompt: 'Judge.', select: 'requirement' }] } }).replace('"requirement"}]', "() => [{ id: 'FR-1', specIds: ['FR-1'] }]}]")};\n`;
  const withConfig = (ssot: object): void => {
    project.drop('speckeeper.config.yaml');
    project.write('speckeeper.config.js', own(ssot));
  };
  const FRAGMENTS = [{ sources: ['src/**'], tests: ['test/**'] }];

  it('takes its ID with the setting only', async () => {
    withConfig({ fragments: FRAGMENTS });
    expect(await project.review({ emit: 'packets' }), printed()).toBe(0);
    const { packets } = parse(project.read('packets/index.yaml')) as { packets: EmittedPacket[] };
    expect(packets.map(({ check, target, kind }) => [check, target, kind])).toEqual([['verification', 'FR-1', undefined]]);
    project.write(join('packets', packets[0]!.result), stringify({ packetHash: packets[0]!.packetHash, output: { findings: [] } }));
    expect(await project.ingest(), printed()).toBe(0);
    expect(project.read('review/verification/FR-1.yaml')).toContain('findings: []');
  });

  it.each(['check', 'lint', 'review'])('refuses a check of the same ID with the setting, in %s', async (command) => {
    withConfig({ fragments: FRAGMENTS, verification: { level: 'recorded' }, results: RESULTS });
    process.exitCode = undefined;
    const exit = command === 'review' ? await project.review({ emit: 'packets' }) : (await (command === 'check' ? project.check() : lintCommand({})), process.exitCode);
    expect(exit).toBe(1);
    expect(printed()).toContain('the ID is that of the packets of ssot.verification');
    expect(existsSync(join(project.directory, 'packets'))).toBe(false);
  });
});
