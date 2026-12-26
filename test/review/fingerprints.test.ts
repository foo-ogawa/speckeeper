/**
 * The records of `speckeeper review` as the fingerprints of the requirements, their code and their tests, with the context `ssot-trace`.
 *
 * Test design:
 *  - Question 1: does `lint` fail when a requirement, a block of code or a test that names it is not what the record was made of, and pass
 *    while nothing changed? Source: the acceptance criteria FR-014-01, FR-014-02, FR-015-01 and FR-017-02. Method: a git repository with two
 *    requirements and a file with a block for each; the records are made with `review --emit` and `review ingest`, without an LLM; then one
 *    character of the statement, the block or the test is changed. Criterion: the exit code of `lint`, and the target of its REVIEW-001;
 *    the packets written again have the hashes of the records. Negative control: the target of the other requirement is not named.
 *  - Question 2: does the failure end when the record is updated? Source: FR-016-03. Method: `review rebaseline` after the change.
 *  - Question 4: does the message tell a change of the requirement from one of the code and one of the test? Source: CR-002-02. Method: one of the three is
 *    changed. Criterion: the only reason of the stale record is the item (`spec:`) or the block of code or test (`file:`) that changed.
 *  - Question 3: does any command change the statement of a requirement while the code differs from the record? Source: CR-002-01. Method:
 *    every command of cli-contract.yaml runs in the project of the CLI baseline with such a difference. Criterion: the files that hold the
 *    requirements are the same, byte by byte, after each command. `init --force` runs last and replaces the TypeScript design of the example
 *    by its template, as asked, so after it the file of the SSOT is compared.
 *  - Question 5: does any command generate or change code, or a source that another tool owns (OpenAPI, DDL, CloudFormation, Terraform)? Source:
 *    SCOPE-003-01, SCOPE-004-01, SCOPE-004-02 and SCOPE-004-03. Method: the run of question 3, in a project that has each of them. Criterion: the folders
 *    that hold them have the same files with the same content after each command, `init --force` too.
 */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parse, stringify } from 'yaml';
import { repoRoot, runCli, temporaryBase, tree } from '../support/baseline.js';
import { replaceInFile } from '../support/ssot-project.js';

const requirement = (id: string, description: string) => ({
  id,
  level: 'L1',
  name: id,
  description,
  type: 'functional',
  priority: 'must',
  acceptanceCriteria: [{ id: `${id}-01`, description: 'd', verificationMethod: 'test' }],
  confirmation: 'confirmed',
  basis: [{ kind: 'decision', note: 'n', ref: 'https://example.com/decision/1' }],
});
const REQUIREMENTS = [requirement('FR-001', 'The order shows its total.'), requirement('FR-002', 'The currency is fixed.')].map((item) => stringify(item)).join('---\n');

const SOURCES: Record<string, string> = {
  'src/total.ts': '// @implements FR-001\nexport const total = (prices: number[]) => prices.reduce((sum, price) => sum + price, 0);\n\n// @implements FR-002\nexport const CURRENCY = "EUR";\n',
  'test/total.test.ts': "import { it } from 'vitest';\n\n// @verifies FR-001-01\nit('sums the prices', () => expect(total([1, 2])).toBe(3));\n\n// @verifies FR-002-01\nit('has one currency', () => {});\n",
};
const SETTINGS = "ssot: { root: '.', fragments: [{ sources: ['src/total.ts'], tests: ['test/total.test.ts'] }] }";
const CHECK = `{
  id: 'trace',
  description: 'The code and the tests keep the requirement.',
  select: () => ['FR-001', 'FR-002'].map((id) => ({ id, specIds: [id] })),
  context: 'ssot-trace',
  prompt: 'Judge whether the code and the tests keep the requirement.',
}`;

let base: string;
beforeAll(() => {
  base = temporaryBase();
});
afterAll(() => {
  rmSync(base, { recursive: true, force: true });
});

const write = (directory: string, path: string, content: string): void => {
  mkdirSync(dirname(join(directory, path)), { recursive: true });
  writeFileSync(join(directory, path), content);
};

/** Writes the requirements, the code and the tests into a folder, with the Contracts that the package ships */
function writeTrace(directory: string, contracts: string[], instances: object[] = []): void {
  write(directory, 'requirements.yaml', REQUIREMENTS);
  for (const [path, content] of Object.entries(SOURCES)) write(directory, path, content);
  mkdirSync(join(directory, 'node_modules'), { recursive: true });
  symlinkSync(repoRoot, join(directory, 'node_modules', 'speckeeper'));
  cpSync(join(repoRoot, 'ssot', 'standard'), join(directory, 'standard'), { recursive: true });
  replaceYaml(directory, 'ssot.config.yaml', { contracts: ['standard', ...contracts], instances: [{ files: ['requirements.yaml'], contract: 'speckeeper.functional-requirement@1.0.0' }, ...instances] });
}

function replaceYaml(directory: string, path: string, fields: object): void {
  const file = join(directory, path);
  let current = {};
  try {
    current = parse(readFileSync(file, 'utf8')) as object;
  } catch {
    // the project has no such file yet
  }
  writeFileSync(file, stringify({ ...current, ...fields }));
}

const git = (directory: string): void => {
  write(directory, '.gitignore', 'node_modules\n');
  execFileSync('git', ['init', '-q'], { cwd: directory });
  execFileSync('git', ['add', '-A'], { cwd: directory });
};

const run = (directory: string, line: string, stdin = '') => runCli(line.split(' '), { base, cwd: directory, stdin });

/** Runs a command that has to succeed; a failure shows its output */
async function succeeds(directory: string, line: string): Promise<void> {
  const { exit, stdout, stderr } = await run(directory, line);
  expect(exit, stdout + stderr).toBe(0);
}

/** Writes the packets of the check `trace` into a folder of the project, and returns the hash of each target */
async function emit(directory: string, folder: string): Promise<Record<string, string>> {
  await succeeds(directory, `review --check trace --emit ${folder} --force`);
  return answerPackets(directory, folder, { output: { findings: [] } });
}

/** Writes an answer to each packet of a folder of the project, and returns the hash of each target */
function answerPackets(directory: string, folder: string, answer: object): Record<string, string> {
  const { packets } = parse(readFileSync(join(directory, folder, 'index.yaml'), 'utf8')) as { packets: { target: string; packetHash: string; result: string }[] };
  for (const { packetHash, result } of packets) write(directory, join(folder, result), stringify({ packetHash, ...answer }));
  return Object.fromEntries(packets.map(({ target, packetHash }) => [target, packetHash]));
}

/** Records the current state of every target of the check `trace`, as after a judgment without a finding */
async function record(directory: string): Promise<Record<string, string>> {
  const hashes = await emit(directory, 'packets');
  await succeeds(directory, 'review ingest packets');
  return hashes;
}

// @verifies FR-014-01, FR-014-02, FR-015-01, FR-016-03, FR-017-02, CR-002-02, REVIEW-1212, REVIEW-1215
describe.concurrent('lint compares the requirements, their code and their tests with the records', { timeout: 120_000 }, () => {
  let count = 0;
  async function recorded(): Promise<{ directory: string; hashes: Record<string, string> }> {
    const directory = join(base, `trace-${++count}`);
    mkdirSync(directory);
    writeTrace(directory, []);
    write(directory, 'package.json', '{ "type": "module" }\n');
    write(directory, 'speckeeper.config.js', `export default { ${SETTINGS}, review: { checks: [${CHECK}] } };\n`);
    git(directory);
    return { directory, hashes: await record(directory) };
  }
  const staleTargets = (output: string) => [...output.matchAll(/review check "trace", target (\S+): the record is stale/g)].map((match) => match[1]);

  it('passes while nothing changed: the fingerprints are the same each time', async () => {
    const { directory, hashes } = await recorded();

    expect(Object.keys(hashes)).toEqual(['FR-001', 'FR-002']);
    expect(await emit(directory, 'again')).toEqual(hashes);
    expect(await emit(directory, 'once-more')).toEqual(hashes);
    await succeeds(directory, 'lint');
  });

  it.each([
    ['one character of the statement', 'requirements.yaml', 'shows its total.', 'shows its total!'],
    ['the block of code', 'src/total.ts', 'price, 0', 'price, 1'],
    ['the block of the test', 'test/total.test.ts', 'toBe(3)', 'toBe(4)'],
  ])('fails after a change of %s of a requirement, until the record is updated', async (_, path, before, after) => {
    const { directory, hashes } = await recorded();

    replaceInFile(directory, path, before, after);
    const changed = await run(directory, 'lint');
    expect(changed.exit).toBe(1);
    expect(staleTargets(changed.stdout)).toEqual(['FR-001']);
    const current = await emit(directory, 'current');
    expect(current['FR-001']).not.toBe(hashes['FR-001']);
    expect(current['FR-002']).toBe(hashes['FR-002']);

    await succeeds(directory, 'review rebaseline --reason reviewed');
    await succeeds(directory, 'lint');
  });

  it.each([
    ['the requirement', 'requirements.yaml', 'shows its total.', 'shows its total!', 'spec:FR-001 changed'],
    ['the code', 'src/total.ts', 'price, 0', 'price, 1', 'file:src/total.ts#total (implements FR-001) changed'],
    ['the test', 'test/total.test.ts', 'toBe(3)', 'toBe(4)', 'file:test/total.test.ts#sums the prices (verifies FR-001) changed'],
  ])('names the side that changed, after a change of %s only', async (_, path, before, after, reason) => {
    const { directory } = await recorded();

    replaceInFile(directory, path, before, after);
    const { exit, stdout } = await run(directory, 'lint');
    expect(exit).toBe(1);
    expect([...stdout.matchAll(/target (\S+): the record is stale \((.*)\); run/g)].map((match) => [match[1], match[2]])).toEqual([['FR-001', reason]]);
  });
});

const fixtures = join(repoRoot, 'test', 'fixtures', 'cli-baseline');

/** Every command of cli-contract.yaml; `init --force` replaces the design of the example, so it is the last */
const COMMANDS: [command: string, line: string, stdin?: string][] = [
  ['build', 'build'],
  ['lint', 'lint --strict'],
  ['drift', 'drift --update'],
  ['check', 'check --coverage'],
  ['new', 'new requirement --name Audit'],
  ['impact', 'impact FR-001'],
  ['insights', 'insights'],
  ['scaffold', 'scaffold --source flow.md --output scaffolded --force'],
  ['convert', 'convert design/usecases.ts --output usecases.yaml'],
  ['audit-requirements', 'audit-requirements --adapter mock'],
  ['propose-trace-links', 'propose-trace-links --adapter mock'],
  ['explain-impact', 'explain-impact --adapter mock', '{"target":"FR-001","impactedNodes":[]}'],
  ['propose-acceptance-criteria', 'propose-acceptance-criteria --adapter mock'],
  ['review', 'review --adapter mock --force --max-targets 1 --model m'],
  ['review', 'review --emit verification-packets --check verification'],
  ['review.ingest', 'review ingest packets'],
  ['review.ingest', 'review ingest verification-packets'],
  ['check', 'check'],
  ['agents', 'agents'],
  ['ssot.resolve', 'ssot resolve --contract speckeeper.functional-requirement'],
  ['ssot.validate', 'ssot validate'],
  ['ssot.generate', 'ssot generate'],
  ['ssot.impact', 'ssot impact --target speckeeper.functional-requirement:FR-001'],
  ['review.rebaseline', 'review rebaseline --reason reviewed'],
  ['init', 'init --force'],
];

// @verifies CR-002-01, FR-050-05, SCOPE-003-01, SCOPE-004-01, SCOPE-004-02, SCOPE-004-03
describe('no command changes a requirement whose code differs from the record, the code or an external source', { timeout: 180_000 }, () => {
  it('runs every command of cli-contract.yaml', () => {
    const contract = parse(readFileSync(join(repoRoot, 'cli-contract.yaml'), 'utf8')) as { command_sets: Record<string, { commands: object }> };
    expect([...new Set(COMMANDS.map(([command]) => command))].sort()).toEqual(Object.values(contract.command_sets).flatMap((set) => Object.keys(set.commands)).sort());
  });

  it('leaves the files of the requirements, the code and the external sources as they are', async () => {
    const directory = join(base, 'commands');
    for (const part of ['app', 'ssot', 'scaffold']) cpSync(join(fixtures, part), directory, { recursive: true });
    writeTrace(directory, ['contracts'], [{ files: ['instances/items.yaml'], contract: 'baseline.item@1.0.0' }]);
    symlinkSync(join(repoRoot, 'node_modules', 'zod'), join(directory, 'node_modules', 'zod'));
    replaceInFile(directory, 'speckeeper.config.ts', "projectName: 'baseline',", `projectName: 'baseline',\n  ${SETTINGS.replace(/ }$/, ", verification: { level: 'recorded' } }")},`);
    replaceInFile(directory, 'speckeeper.config.ts', 'checks: [', `checks: [${CHECK}, `);
    write(directory, 'infra/template.yaml', 'AWSTemplateFormatVersion: "2010-09-09"\nResources:\n  Queue: { Type: AWS::SQS::Queue }\n');
    write(directory, 'infra/main.tf', 'resource "aws_sqs_queue" "queue" {}\n');
    git(directory);
    await record(directory);
    replaceInFile(directory, 'src/total.ts', 'price, 0', 'price, 1');

    const design = readdirSync(join(directory, 'design')).map((file) => join('design', file));
    const contents = (files: string[]) => Object.fromEntries(files.map((file) => [file, readFileSync(join(directory, file), 'utf8')]));
    const before = contents(['requirements.yaml', ...design]);
    expect(before['requirements.yaml']).toBe(REQUIREMENTS);
    const others = () => Object.fromEntries(['src', 'test', 'tests', 'api', 'db', 'infra'].map((folder) => [folder, Object.fromEntries(tree(join(directory, folder)))]));
    const owned = others();
    expect(Object.values(owned).flatMap(Object.keys)).toEqual(expect.arrayContaining(['total.ts', 'orders.yaml', 'schema.sql', 'template.yaml', 'main.tf']));

    // each evidence file that a command wrote stays as it is
    const evidence = () => (existsSync(join(directory, 'review/evidence')) ? Object.fromEntries(tree(join(directory, 'review/evidence'))) : {});
    let written = evidence();
    for (const [command, line, stdin] of COMMANDS) {
      if (line === 'review ingest verification-packets') answerPackets(directory, 'verification-packets', { result: 'returned', answers: [] });
      const { exit, stdout, stderr } = await run(directory, line, stdin);
      // the example has findings (exit 1) and the mock judge gives no valid answer; no command ends for a wrong invocation
      expect(stderr, `${command} (exit ${exit})\n${stdout}`).not.toMatch(/^error: |Failed to load|unknown/im);
      if (line === 'review ingest verification-packets') expect(stdout).toContain('Recorded 2 result(s)');
      if (command === 'review.rebaseline') expect(stdout).toContain('Rebaselined 1 record(s)');
      if (command === 'init') expect(contents(['requirements.yaml'])).toEqual({ 'requirements.yaml': REQUIREMENTS });
      else expect(contents(Object.keys(before)), command).toEqual(before);
      expect(others(), command).toEqual(owned);
      expect(evidence(), command).toMatchObject(written);
      written = evidence();
    }
    expect(Object.keys(written).length).toBeGreaterThan(0);
  });
});
