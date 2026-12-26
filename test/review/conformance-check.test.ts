/**
 * The evidence and the state in the commands: `check`, `review --emit` and `review ingest` (src/cli/check.ts, src/cli/review.ts).
 *
 * Test design:
 *  - Question 1: do the results of a run count for the state in which it ran, by requirement, whether a test reaches the code or not? Source: FR-050-01, EVIDENCE-3. Method: a state file and a result file of an earlier
 *    state, then one change.
 *  - Question 2: does a change of the test data reach the audit? Source: FR-050-02.
 *  - Question 3: can the answers that `review` asks for be given as they are filled in? Source: EVIDENCE-2. Method: the form of the packet is written back with the result only.
 *  - Question 4: does no command change or remove an evidence file? Source: FR-050-05.
 *  - Question 5: does the output say which blocks changed, and by which way they are reached? Source: CONFORM-5. Method: the lines below the failure, after a change, an addition, a removal and a widening.
 *  - Question 6: does a level of `ssot.rigor` hold for the requirements that name it only, and is a level that is not there a failure of the one that names it? Source: FR-054.
 */
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parse, stringify } from 'yaml';
import { checkCommand, type CheckCommandOptions } from '../../src/cli/check.js';
import { lintCommand } from '../../src/cli/lint.js';
import { reviewCommand, reviewIngestCommand, reviewRebaselineCommand, type ReviewCommandOptions } from '../../src/cli/review.js';
import type { CheckReport } from '../../src/generated/types.js';
import { readEvidence, writeEvidence, evidenceState } from '../../src/review/evidence.js';
import { PremisesProject, requirement, type Files } from '../support/premises-project.js';

let project: PremisesProject;
const output: string[] = [];
afterEach(() => {
  vi.restoreAllMocks();
  process.exitCode = undefined;
  project.remove();
});

const FILES: Files = {
  'src/a.ts': "import { add } from './b';\n\n// @implements FR-1\nexport const total = (values: number[]) => values.reduce(add);\n",
  'src/b.ts': '// @implements FR-2\nexport const add = (a: number, b: number) => a + b;\n',
  'test/a.test.ts': "import { total } from '../src/a';\nimport cases from './cases.json';\n\n// @verifies FR-1-01\nit('sums', () => cases.forEach((values) => total(values)));\n",
  'test/b.test.ts': "// @verifies FR-2-01\nit('adds', () => {});\n",
  'test/cases.json': '[[1, 2]]\n',
};
const VERIFICATION = { level: 'recorded' };
const RESULTS = [{ file: 'build/results.json', tests: ['test/**/*.test.ts'], testedState: 'build/state.json' }];

/** Writes a project and commits it: an evidence names the commit, and which blocks changed since is told by its content */
function make(files: Files = FILES, { requirements, ssot = {} }: { requirements?: object[]; ssot?: object } = {}): void {
  project = new PremisesProject({ ...files, '.gitignore': 'node_modules/\ndist/\nbuild/\npackets/\n' }, { ...(requirements === undefined ? {} : { requirements }), settings: { verification: VERIFICATION, results: RESULTS, ...ssot } });
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-q', '-m', 'x'], { cwd: project.directory });
  vi.spyOn(process, 'cwd').mockReturnValue(project.directory);
  for (const method of ['log', 'error'] as const) vi.spyOn(console, method).mockImplementation((...args) => void output.push(args.join(' ')));
}
const edit = (path: string, from: string, to: string): void => {
  const content = project.read(path);
  if (content.split(from).length !== 2) throw new Error(`${path} does not hold once: ${from}`);
  project.write(path, content.replace(from, () => to));
};

async function check(options: CheckCommandOptions = {}): Promise<string> {
  output.length = 0;
  project.add();
  await checkCommand(undefined, options);
  return output.join('\n');
}
const report = async (): Promise<CheckReport> => {
  const text = await check({ format: 'json' });
  return JSON.parse(text.slice(text.indexOf('{\n'))) as CheckReport;
};
/** What the output has of a requirement (INTERFACE.md); the generated types have it with the contract */
interface Judged { id: string; lacks: string[] }
const judged = (of: CheckReport): Judged[] => of.verification!.requirements as unknown as Judged[];
/** The lacks of each requirement */
const lacks = async (): Promise<Record<string, string[]>> => Object.fromEntries(judged(await report()).map(({ id, lacks: each }) => [id, [...each].sort()]));

/** Runs the tests as a job does: the state first, and then the results, which are written by hand here */
async function runTests(failed: string[] = []): Promise<void> {
  project.write('build/state.json', JSON.stringify(await report()));
  const files = ['test/a.test.ts', 'test/b.test.ts'].map((file) => {
    const title = file === 'test/a.test.ts' ? 'sums' : 'adds';
    return { name: join(project.directory, file), status: 'passed', assertionResults: [{ ancestorTitles: [], title, fullName: title, status: failed.includes(title) ? 'failed' : 'passed' }] };
  });
  project.write('build/results.json', JSON.stringify({ testResults: files }));
}
const environment = () => ({ cwd: project.directory, env: {}, loadRuntime: () => Promise.reject(new Error('no runtime')), now: () => new Date('2026-01-02T03:04:05.000Z') });
const review = (options: ReviewCommandOptions) => reviewCommand(options, environment());

interface Packet { kind: string; target: string; packet: string; result: string }
/** The packets of a kind, by the requirement */
async function emit(kind: string): Promise<Map<string, Packet & { text: string; form: Record<string, unknown> }>> {
  rmSync(join(project.directory, 'packets'), { recursive: true, force: true });
  project.add();
  expect(await review({ emit: 'packets' }), output.join('\n')).toBe(0);
  const { packets } = parse(project.read('packets/index.yaml')) as { packets: Packet[] };
  return new Map(packets.filter((packet) => packet.kind === kind).map((packet) => {
    const text = project.read(join('packets', packet.packet));
    return [packet.target, { ...packet, text, form: parse(/```yaml\n([\s\S]*?)```/.exec(text)![1]!) as Record<string, unknown> }];
  }));
}
/** Answers the packets of a kind by their forms, with the result */
async function answer(kind: string, rest: object, targets?: string[]): Promise<void> {
  for (const [target, { form, result }] of await emit(kind)) if (targets === undefined || targets.includes(target)) project.write(join('packets', result), stringify({ ...form, ...rest }));
  output.length = 0;
  expect(await reviewIngestCommand('packets', {}, environment()), output.join('\n')).toBe(0);
}
const dir = () => join(project.directory, 'review', 'evidence');
const files = (): Record<string, string> =>
  Object.fromEntries(readdirSync(dir(), { recursive: true, encoding: 'utf-8' }).filter((path) => path.endsWith('.yaml')).sort().map((path) => [path, readFileSync(join(dir(), path), 'utf-8')]));
/** Approves both requirements and runs their tests */
async function conform(): Promise<void> {
  await answer('audit', { result: 'approved' });
  await runTests();
  expect(await lacks()).toEqual({ 'FR-1': [], 'FR-2': [] });
}

// @verifies EVIDENCE-3-01, EVIDENCE-3-02
describe('the results of a run', { timeout: 60_000 }, () => {
  it('J1 count no more for a requirement whose code changed, although its test does not reach the code', async () => {
    make();
    await conform();
    // test/b.test.ts names nothing of src/b.ts
    edit('src/b.ts', 'a + b', 'b + a');
    expect(await lacks()).toEqual({ 'FR-1': ['impact', 'test'], 'FR-2': ['audit', 'test'] });
    await runTests();
    expect(await lacks()).toEqual({ 'FR-1': ['impact'], 'FR-2': ['audit'] });
  });

  it('count in another commit for a requirement whose state is the same', async () => {
    make();
    await conform();
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-q', '-m', 'x'], { cwd: project.directory });
    project.write('CHANGELOG.md', 'x\n');
    edit('src/a.ts', 'reduce(add)', 'reduce(add, 0)');
    expect(await lacks()).toEqual({ 'FR-1': ['audit', 'test'], 'FR-2': [] });
  });

  it('J11 test data that is emptied asks for the tests and for a judgment of the impact', async () => {
    make();
    await conform();
    edit('test/cases.json', '[[1, 2]]', '[]');
    expect(await lacks()).toEqual({ 'FR-1': ['impact', 'test'], 'FR-2': [] });
  });

  it('are not taken when one of them failed, whatever the audit says', async () => {
    make();
    await conform();
    await runTests(['adds']);
    expect((await lacks())['FR-2']).toEqual(['test']);
  });
});

// @verifies EVIDENCE-2-02, CR-002-02
describe('the forms of the answers', { timeout: 60_000 }, () => {
  it('J20 an approval answers the bad results with the names that its packet filled in', async () => {
    make();
    await conform();
    edit('src/b.ts', 'a + b', 'b + a');
    await runTests();
    await answer('impact', { result: 'reaudit' }, ['FR-1']);
    expect((await lacks())['FR-1']).toEqual(['returned']);
    const packet = (await emit('audit')).get('FR-1')!;
    const [bad] = readEvidence(dir(), 'FR-1').evidence.filter(({ evidence }) => evidence.kind === 'impact');
    expect(packet.form['answers']).toEqual([bad!.name]);
    expect(packet.text).toContain('reaudit');
    await answer('audit', { result: 'approved' });
    expect(await lacks()).toEqual({ 'FR-1': [], 'FR-2': [] });
  });

  it('an evidence of who made it names those before it that no other one names', async () => {
    make(FILES, { ssot: { verification: { level: 'audited' } } });
    const states = (await project.states()).states;
    const name = writeEvidence(dir(), { kind: 'authored', target: 'FR-1', state: evidenceState(states.get('FR-1')!), from: [], tool: '1.0.0', recordedAt: '2026-01-01T00:00:00.000Z' });
    edit('src/a.ts', 'reduce(add)', 'reduce(add, 0)');
    const forms = await emit('authored');
    expect(forms.get('FR-1')!.form['from']).toEqual([name]);
    expect(forms.get('FR-2')!.form['from']).toEqual([]);
  });

  it('the judgments of one change are shown in one packet, and written for each requirement', async () => {
    make({ ...FILES, 'src/c.ts': "import { add } from './b';\n\n// @implements FR-3\nexport const twice = (a: number) => add(a, a);\n" }, { requirements: ['FR-1', 'FR-2', 'FR-3'].map((id) => requirement(id, {}, id === 'FR-3' ? 'inspection' : 'test')) });
    await answer('audit', { result: 'approved' });
    await runTests();
    edit('src/b.ts', 'a + b', 'b + a');
    await runTests();
    const packets = await emit('impact');
    expect(packets.get('FR-1')!.packet).toBe(packets.get('FR-3')!.packet);
    for (const text of ['src/a.ts:4 total (FR-1)', 'src/c.ts:4 twice (FR-3)']) expect(packets.get('FR-1')!.text).toContain(text);
    await answer('impact', { result: 'unaffected' });
    expect(['FR-1', 'FR-3'].map((id) => readEvidence(dir(), id).evidence.filter(({ evidence }) => evidence.kind === 'impact').length)).toEqual([1, 1]);
    expect(await lacks()).toEqual({ 'FR-1': [], 'FR-2': ['audit'], 'FR-3': [] });
  });

  it('J13 J19 an answer without the reason of a changed or a removed requirement is refused, and one with it is taken', async () => {
    make();
    await conform();
    edit('requirement.yaml', 'The need of FR-1.', 'Another need of FR-1.');
    expect((await lacks())['FR-1']).toEqual(['audit', 'change-reason', 'test']);
    const REASON = { reason: 'The need changed.', basis: [{ kind: 'decision', ref: 'docs/seen.md', note: 'n' }] };
    await answer('authored', REASON, ['FR-1']);
    expect((await lacks())['FR-1']).toEqual(['audit', 'test']);

    const second = project.read('requirement.yaml').split('---\n')[1]!;
    project.write('requirement.yaml', second);
    edit('src/a.ts', '// @implements FR-1\n', '// @implements FR-2\n');
    edit('test/a.test.ts', '// @verifies FR-1-01\n', '// @verifies FR-2-01\n');
    expect((await lacks())['FR-1']).toEqual(['removal-reason']);
    await answer('authored', REASON, ['FR-1']);
    expect((await lacks())['FR-1'] ?? []).toEqual([]);
  });
});

// @verifies FR-050-05, CR-002-01
describe('the evidence that is there', { timeout: 60_000 }, () => {
  it('is changed and removed by no command', async () => {
    make(FILES, { ssot: {} });
    await conform();
    edit('src/b.ts', 'a + b', 'b + a');
    const before = files();
    expect(Object.keys(before)).toHaveLength(2);
    const kept = () => expect(files()).toMatchObject(before);
    await check();
    kept();
    await lintCommand({});
    kept();
    for (const options of [{}, { force: true }, { dryRun: true }, { prune: true }, { emit: 'packets', force: true }]) {
      await review(options);
      kept();
    }
    await reviewRebaselineCommand({ reason: 'wording' }, { cwd: project.directory });
    kept();
    await answer('audit', { result: 'returned', note: 'n' });
    kept();
    expect(Object.keys(files()).length).toBeGreaterThan(2);
  });

  it('is a failure when it was changed by hand, and is no evidence then', async () => {
    make();
    await conform();
    const [path, text] = Object.entries(files())[0]!;
    project.write(join('review/evidence', path), text.replace('approved', 'approved '));
    const found = await report();
    expect(found.issues.some(({ message }) => message.includes(path))).toBe(true);
    expect(judged(found)[0]!.lacks).toContain('audit');
  });
});

// @verifies CONFORM-5-01, CONFORM-2-01
describe('the way to a changed premise', { timeout: 60_000 }, () => {
  /** The lines below the failure of FR-1 */
  const ways = async (): Promise<string[]> => {
    const lines = (await check()).split('\n');
    const from = lines.findIndex((line) => line.includes('✗ [FR-1]') && line.includes('impact'));
    expect(from).toBeGreaterThanOrEqual(0);
    const rest = lines.slice(from + 1);
    return rest.slice(0, rest.findIndex((line) => !line.startsWith('      '))).map((line) => line.trim());
  };
  const DEEP: Files = {
    ...FILES, 'src/b.ts': "import { carry } from './c';\n\n// @implements FR-2\nexport const add = (a: number, b: number) => carry(a) + b;\n",
    'src/c.ts': "import type { Rule } from './rule';\n\nexport const carry = (a: number, rule?: Rule) => (rule ? rule.apply(a) : a);\n", 'src/rule.ts': 'export interface Rule { apply(a: number): number }\nexport class One implements Rule { apply(a: number) { return a; } }\n',
  };

  it('leads from the changed block to the requirement, by each block between', async () => {
    make(DEEP);
    await conform();
    edit('src/c.ts', ': a);', ': a + 0);');
    expect(await ways()).toEqual(['src/c.ts:3 carry (changed) <- src/b.ts:4 add (FR-2) <- src/a.ts:4 total (FR-1) <- FR-1']);
  });

  it('is said of a block that was added, and of one that is gone', async () => {
    make(DEEP);
    await conform();
    project.write('src/two.ts', "import type { Rule } from './rule';\n\nexport class Two implements Rule { apply(a: number) { return a + 2; } }\n");
    edit('src/rule.ts', 'export class One implements Rule { apply(a: number) { return a; } }\n', '');
    const said = await ways();
    expect(said.some((line) => line.startsWith('src/two.ts:3 Two.apply (added) <- src/c.ts:3 carry'))).toBe(true);
    expect(said.some((line) => /^src\/rule\.ts.* One\.apply \(removed\) <- src\/c\.ts:3 carry/.test(line))).toBe(true);
  });

  it('says where the range was widened, and takes a way without it when there is one', async () => {
    make({ ...FILES, 'src/a.ts': "import { add } from './b';\n\n// @implements FR-1\nexport const total = (values: number[], name = '') => (name ? require(name) : values.reduce(add));\n", 'src/far.ts': '// @implements FR-2\nexport const far = 1;\n' });
    await conform();
    edit('src/far.ts', '= 1', '= 2');
    expect(await ways()).toEqual(['src/far.ts:2 far (FR-2) (changed) <- widened: import-unknown, src/a.ts:4 total (FR-1) <- FR-1']);
    edit('src/far.ts', '= 2', '= 1');
    edit('src/b.ts', 'a + b', 'b + a');
    expect(await ways()).toEqual(['src/b.ts:2 add (FR-2) (changed) <- src/a.ts:4 total (FR-1) <- FR-1']);
  });

  it('has a line of the version of typescript when that changed too', async () => {
    const lock = (version: string) => `${JSON.stringify({ name: 'sample', version: '1.0.0', lockfileVersion: 3, packages: { '': { name: 'sample', version: '1.0.0' }, 'node_modules/typescript': { version, dev: true, integrity: `sha512-${version}` } } })}\n`;
    make({ ...DEEP, 'package-lock.json': lock('5.9.3') });
    await conform();
    project.write('package-lock.json', lock('6.0.3'));
    edit('src/c.ts', ': a);', ': a + 0);');
    expect((await ways()).at(-1)).toBe('typescript 5.9.3 -> 6.0.3: the callees may be told otherwise');
  });

  it('is summed up by language: the blocks in the range, and those that are there by widening', async () => {
    make(DEEP);
    expect(await check()).toMatch(/Premises: ts \d+ of \d+ blocks, 0 of them widened/);
  });
});

// @verifies FR-054-01, FR-054-02, FR-054-03, CONFORM-2-02
describe('the levels of ssot.rigor', { timeout: 60_000 }, () => {
  const strict = { rigor: { strict: { verification: { policy: { premises: ['test', 'audit'] } } } } };
  const of = (rigor?: string) => [requirement('FR-1', rigor === undefined ? {} : { rigor }), requirement('FR-2')];

  it('ask more of the requirement that names one, and what they do not say stays', async () => {
    for (const [rigor, expected] of [[undefined, 'impact'], ['strict', 'audit']] as const) {
      make(FILES, { requirements: of(rigor), ssot: strict });
      await conform();
      edit('src/b.ts', 'a + b', 'b + a');
      const { 'FR-1': first } = await lacks();
      expect(first).toEqual([expected, 'test']);
      if (rigor === undefined) project.remove();
    }
  });

  it('fail the requirement that names one that is not there, and no other', async () => {
    make(FILES, { requirements: of('unheard'), ssot: strict });
    const found = await lacks();
    expect(found['FR-1']).toContain('rigor');
    expect(found['FR-2']).not.toContain('rigor');
    expect(await check()).toMatch(/\[FR-1\].*unheard.*strict/);
  });

  it('are changed without an evidence that changes, and only the judgment is another', async () => {
    make(FILES, { ssot: {} });
    await conform();
    edit('src/b.ts', 'a + b', 'b + a');
    await runTests();
    await answer('impact', { result: 'unaffected' }, ['FR-1']);
    const before = files();
    expect((await lacks())['FR-1']).toEqual([]);
    edit('speckeeper.config.yaml', 'level: recorded', 'level: recorded\n    policy:\n      premises: [test, audit]');
    expect((await lacks())['FR-1']).toEqual(['audit']);
    expect(files()).toEqual(before);
  });
});
