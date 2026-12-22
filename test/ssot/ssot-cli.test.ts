/**
 * `speckeeper ssot <command>` and the library speckeeper/ssot give what ssot-contracts gives.
 *
 * Test design:
 *  - Question: with the same input and the same arguments, does `speckeeper ssot <command>` give the stdout, the stderr, the exit code and
 *    the written files of `ssot-contracts <command>`? Source: FR-1300-01 (the users of the ssot-contracts CLI move to speckeeper without a
 *    change of the output or the exit code).
 *  - Why the method answers it: both call the same ssot-contracts library, so a difference can only come from the layer of the CLI that
 *    speckeeper adds (the options handed over, the exit code, the format of the output, `--root`). The invocations cover every option of
 *    the original four commands and the generation and error paths of compile-behaviors.
 *  - Criterion: stdout, stderr and the exit code are equal byte for byte, and so are the trees of the files that `generate` writes.
 *  - The input: the design of this repository (ssot.config.yaml, ssot/) and copies of it with one change, run with the repository as the
 *    working directory and the copy as `--root` (test/support/ssot-project.ts). The bundle (dist/speckeeper.bundle.mjs) is the CLI.
 *  - For the original four commands, not compared: the wording of a usage error, which the two parsers of the command line word differently; its exit code is asserted.
 *  - Question 2: does speckeeper/ssot give the functions of the engine, with the sources and ResolveError of the same engine? Source:
 *    FR-1300-02. Method: each export is the export of the same name of ssot-contracts (the same object), and the entry exports exactly them.
 */
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { cpSync, mkdtempSync, rmSync, readdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseAllDocuments } from 'yaml';
import * as engine from 'ssot-contracts';
import * as library from '../../src/ssot/index.ts';
import { project, repoRoot, replaceInFile } from '../support/ssot-project.ts';

const bundle = join(repoRoot, 'dist', 'speckeeper.bundle.mjs');
const ssotContracts = join(repoRoot, 'node_modules', '.bin', 'ssot-contracts');

interface Run {
  status: number | null;
  stdout: string;
  stderr: string;
}

function run(command: string, args: string[]): Promise<Run> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: repoRoot });
    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];
    child.stdout.on('data', (chunk: Buffer) => stdout.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => stderr.push(chunk));
    child.on('error', reject);
    child.on('close', (status) => resolve({ status, stdout: Buffer.concat(stdout).toString('utf8'), stderr: Buffer.concat(stderr).toString('utf8') }));
  });
}

/** Runs `ssot-contracts <args> --root <root>` and `speckeeper ssot <args> --root <root>` at once (the roots may differ for a command that writes). */
async function both(args: string[], root: string = repoRoot, speckeeperRoot: string = root): Promise<{ ssotContracts: Run; speckeeper: Run }> {
  const [a, b] = await Promise.all([run(ssotContracts, [...args, '--root', root]), run(process.execPath, [bundle, 'ssot', ...args, '--root', speckeeperRoot])]);
  return { ssotContracts: a, speckeeper: b };
}

/** Asserts that both runs are the same and ended with `status`. */
async function same(args: string[], status: number, root?: string): Promise<void> {
  const { ssotContracts: expected, speckeeper: actual } = await both(args, root);
  expect(actual).toEqual(expected);
  expect(expected.status).toBe(status);
}

/** The files under `directory` (the node_modules link aside) with their content, by their path relative to it. */
function tree(directory: string): Record<string, string> {
  const files: Record<string, string> = {};
  const walk = (at: string): void => {
    for (const entry of readdirSync(at, { withFileTypes: true })) {
      if (entry.name === 'node_modules') continue;
      const path = join(at, entry.name);
      if (entry.isDirectory()) walk(path);
      else files[relative(directory, path)] = readFileSync(path, 'utf8');
    }
  };
  walk(directory);
  return files;
}

/** A copy of the design whose relation REL-A001 refers to itself (one violation of severity error). */
const violating = (): string => project((directory) => replaceInFile(directory, 'ssot/instances/relation.yaml', 'from: CONT-001\nto: CONT-004', 'from: CONT-001\nto: CONT-001'));

/** The location of the document that holds FR-100 (the file holds one functional requirement per document). */
function locationOfFR100(): string {
  const file = 'ssot/instances/functional-requirement.yaml';
  const documents = parseAllDocuments(readFileSync(join(repoRoot, file), 'utf8'));
  const index = documents.findIndex((document) => (document.toJSON() as { id?: string }).id === 'FR-100');
  return `${file}[${index}]`;
}

describe('FR-1300, FR-1300-01 speckeeper ssot resolve gives what ssot-contracts resolve gives', { timeout: 120_000 }, () => {
  it('FR-1300-01 resolve --contract prints the resolved Contract', () => same(['resolve', '--contract', 'speckeeper.functional-requirement@1.0.0'], 0));
  it('FR-1300-01 resolve --instance prints the composed documents of the Instance file', () => same(['resolve', '--instance', 'ssot/instances/relation.yaml'], 0));
  it('FR-1300-01 resolve of an unknown Contract ends with the resolution error (exit 2)', () => same(['resolve', '--contract', 'speckeeper.no-such-contract'], 2));
  it('FR-1300-01 resolve without --contract and --instance ends with the usage error (exit 2)', async () => {
    const { ssotContracts: expected, speckeeper: actual } = await both(['resolve']);
    expect([expected.status, actual.status]).toEqual([2, 2]);
  });
});

describe('FR-1300-01 speckeeper ssot validate gives what ssot-contracts validate gives', { timeout: 300_000 }, () => {
  it('FR-1300-01 validate reports the design of this repository', () => same(['validate'], 0));
  it('FR-1300-01 validate --strict fails the run for the violations of severity warning (exit 1)', () => same(['validate', '--strict'], 1));
  it('FR-1300-01 validate --contract validates the Instances of one Contract', () => same(['validate', '--contract', 'speckeeper.functional-requirement@1.0.0'], 0));
  it('FR-1300-01 validate --contract は未定義の Contract を拒否する', () => same(['validate', '--contract', 'speckeeper.no-such-contract'], 2));
  it('FR-1300-01 validate of a design with a violation of severity error fails the run (exit 1)', () => same(['validate'], 1, violating()));
  it('FR-1300-01 validate of an ssot.config.yaml of the wrong form ends with the input error (exit 2)', () =>
    same(['validate'], 2, project((directory) => writeFileSync(join(directory, 'ssot.config.yaml'), 'contracts: 5\n'))));
});

describe('FR-1300-01 事前生成した Behavior の選択と終了コード', { timeout: 120_000 }, () => {
  it('behaviors を省略すると従来どおり契約を実行する', () =>
    same(
      ['validate', '--contract', 'speckeeper.model-catalog'],
      0,
      project((directory) => replaceInFile(directory, 'ssot.config.yaml', 'behaviors: ssot/behaviors\n', '')),
    ));

  it.each([
    { command: 'validate', path: '../outside', code: 'path-outside-root' },
    { command: 'generate', path: 'missing', code: 'behaviors-unreadable' },
    { command: 'validate', path: 'ssot/behaviors', code: 'behaviors-stale' },
  ])('$command は $code を報告し、実行時に再生成しない', async ({ command, path, code }) => {
    const root = project((directory) => {
      if (code === 'behaviors-stale') {
        replaceInFile(directory, 'ssot/contracts/actor.contract.yaml', 'description must not be empty', 'description is empty');
      } else {
        replaceInFile(directory, 'ssot.config.yaml', 'behaviors: ssot/behaviors', `behaviors: ${path}`);
      }
    });
    const { ssotContracts: expected, speckeeper: actual } = await both(command === 'generate' ? [command, '--check'] : [command], root);
    expect(actual).toEqual(expected);
    expect(actual.status).toBe(2);
    expect(actual.stdout).toBe('');
    expect(JSON.parse(actual.stderr)).toMatchObject({ errors: [expect.objectContaining({ code })] });
  });
});

describe('FR-1300-01 speckeeper ssot generate gives what ssot-contracts generate gives', { timeout: 120_000 }, () => {
  it('FR-1300-01 generate writes the same files', async () => {
    // The roots are given without symbolic links (the temporary directory of macOS is reached through one): ssot-contracts judges
    // an output directory that does not exist yet outside a root whose path has one.
    const [expectedRoot, actualRoot] = [realpathSync(project()), realpathSync(project())];
    const { ssotContracts: expected, speckeeper: actual } = await both(['generate'], expectedRoot, actualRoot);
    expect(actual.status).toBe(expected.status);
    expect(expected.status).toBe(0);
    expect(actual.stderr).toBe(expected.stderr);
    expect(actual.stdout).toBe(expected.stdout);
    expect(tree(actualRoot)).toEqual(tree(expectedRoot));
  });
  it('FR-1300-01 generate --check reports no drift for the files of this repository', () => same(['generate', '--check'], 0));
  it('FR-1300-01 generate --check reports the drift of a changed generated file (exit 1)', () =>
    same(
      ['generate', '--check'],
      1,
      project((directory) => {
        for (const generated of ['docs', 'specs']) cpSync(join(repoRoot, generated), join(directory, generated), { recursive: true });
        writeFileSync(join(directory, 'specs', 'index.json'), '{}\n');
      }),
    ));
  it('FR-1300-01 generate --content returns the generated content', () => same(['generate', '--content'], 0));
  it('FR-1300-01 generate --renderer --check runs one Renderer Contract', () => same(['generate', '--renderer', 'actor-list-human', '--check'], 0));
});

describe('FR-1300-01 speckeeper ssot impact gives what ssot-contracts impact gives', { timeout: 120_000 }, () => {
  it('FR-1300-01 impact --target lists the affected Instances', () => same(['impact', '--target', 'speckeeper.functional-requirement:FR-100'], 0));
  it('FR-1300-01 impact --relation は指定された Relation をたどる', async () => {
    const { ssotContracts: expected, speckeeper: actual } = await both(['impact', '--target', 'speckeeper.usecase:UC-001', '--relation', 'satisfiesTargets']);
    expect(actual).toEqual(expected);
    expect(actual.status).toBe(0);
    expect(JSON.parse(actual.stdout).impacted.length).toBeGreaterThan(0);
  });
  it('FR-1300-01 impact --relation は未定義の Relation を拒否する', () =>
    same(['impact', '--target', 'speckeeper.functional-requirement:FR-100', '--relation', 'satisfies'], 2));
  it('FR-1300-01 impact --file names the document that holds the target', () => same(['impact', '--target', 'speckeeper.functional-requirement:FR-100', '--file', locationOfFR100()], 0));
  it('FR-1300-01 impact without --target ends with the usage error (exit 2)', async () => {
    const { ssotContracts: expected, speckeeper: actual } = await both(['impact']);
    expect([expected.status, actual.status]).toEqual([2, 2]);
  });
});

describe('FR-1300-02 speckeeper/ssot is the library of the engine', () => {
  const exported = [
    'checkValue',
    'directorySource',
    'generate',
    'helperOperations',
    'impact',
    'loadInstances',
    'memorySource',
    'originOf',
    'ResolveError',
    'resolveInstance',
    'validate',
  ];

  it('FR-1300-02 exports the functions of the engine, its sources and ResolveError, and nothing else', () => {
    expect(Object.keys(library).sort()).toEqual([...exported].sort());
  });

  it('FR-1300-02 each export is the one of ssot-contracts, so a source or an error of the engine works with it', () => {
    for (const name of exported) expect(library[name as keyof typeof library]).toBe(engine[name as keyof typeof engine]);
  });
});

describe('FR-1300-01 speckeeper ssot compile-behaviors gives what ssot-contracts gives', { timeout: 60_000 }, () => {
  const root = join(repoRoot, 'test/fixtures/portable');
  it('reports usage and engine errors on stderr with exit 2', async () => {
    for (const args of [['--lang', 'unknown'], ['--bogus'], ['unexpected'], ['--lang', 'go', '--out', 'out']]) {
      await same(['compile-behaviors', ...args], 2, root);
    }
  });

  it('writes identical modules and reports drift before generation only', async () => {
    const temp = realpathSync(mkdtempSync(join(tmpdir(), 'portable-')));
    try {
      const expected = join(temp, 'engine');
      const actual = join(temp, 'cli');
      for (const dir of [expected, actual]) cpSync(root, dir, { recursive: true });
      const args = ['compile-behaviors', '--out', 'out', '--validators', '-c', 'demo.order'];
      await same([...args, '--check'], 1, actual);
      const result = await both(args, expected, actual);
      expect(result.speckeeper).toEqual(result.ssotContracts);
      expect(result.speckeeper.status).toBe(0);
      expect(tree(join(actual, 'out'))).toEqual(tree(join(expected, 'out')));
      await same([...args, '--check'], 0, actual);
      // 出力だけを契約ディレクトリから移して、利用側に YAML も speckeeper も要らないことを確かめる。
      const standalone = join(temp, 'standalone');
      renameSync(join(actual, 'out'), standalone);
      const url = pathToFileURL(join(standalone, 'demo.order@1.0.0.js'));
      const probe = await run(process.execPath, ['--input-type=module', '-e',
        `import { validate } from ${JSON.stringify(url.href)};
         console.log(JSON.stringify([{count: 2}, {count: 0}, {}].map(value => validate(value))))`]);
      expect(probe.status, probe.stderr).toBe(0);
      expect(JSON.parse(probe.stdout)).toEqual([
        [],
        [{ kind: 'schema', keyword: 'minimum', severity: 'error', path: '/count', reason: '0 is less than 1.' }],
        [{ kind: 'schema', keyword: 'required', severity: 'error', path: '', reason: 'Instance does not have required property "count".' }],
      ]);
    } finally {
      rmSync(temp, { recursive: true, force: true });
    }
  });
});
