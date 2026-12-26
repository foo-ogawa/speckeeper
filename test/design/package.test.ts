/**
 * The npm package of speckeeper, and what it runs from its contracts.
 *
 * Test design:
 *  - Question: does the package that `npm pack` makes work where only its declared dependencies are installed? Source: the design items
 *    DEPLOYABILITY-010 and CHECK-1018. Method: the packed files in the node_modules of an empty folder, next to links to the packages of
 *    `dependencies` only; the bin and every entry of `exports` run there. Criterion: the version of the package, every entry loads, and DDL is
 *    parsed with the bundled parser (the scan gives no warning of the fallback), though node-sql-parser is not installed.
 *  - Question: does the product run the checks of `lint` and the templates of `scaffold` without their Contracts, and does the check of the
 *    generated files fail when a Contract is changed? Source: the design item BUILD-303. Method: `lint` and `scaffold` of the installed package
 *    without the folder `contracts` (`renderers/` is not in the package); scripts/compile-contracts.mjs --check on a copy of its inputs, as
 *    `npm run ssot:check` runs it. Criterion: the finding of `lint` and the written model; the exit code and the file with the difference.
 *  - Question: do the generated files that their tools write without the mark of a generated file have it, and is one without it found? Source: the design item
 *    TRACE-13. Method: the first line of a declaration and of the CLI reference is put back as the tool writes it. Criterion: the scripts write the
 *    files of this repository again, and no other file.
 *  - Question: does the package hold the machine-readable design? Source: the design item SSOT-1302. Method: the files of specs/ of the packed package.
 *    Criterion: each file of specs/ of this repository, with the same content.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { repoRoot } from './design-data.ts';

const manifest = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8')) as {
  version: string;
  scripts: Record<string, string>;
  exports: Record<string, unknown>;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
};

const base = mkdtempSync(join(tmpdir(), 'speckeeper-package-'));
/** A project in which the packed package and its dependencies are installed */
const folder = join(base, 'project');
afterAll(() => rmSync(base, { recursive: true, force: true }));

function run(cwd: string, command: string, ...args: string[]): { status: number | null; output: string } {
  const { status, stdout, stderr } = spawnSync(command, args, { cwd, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1' } });
  return { status, output: stdout + stderr };
}

beforeAll(() => {
  const packed = run(repoRoot, 'npm', 'pack', '--ignore-scripts', '--pack-destination', base);
  expect(packed.status, packed.output).toBe(0);
  const modules = join(folder, 'node_modules');
  mkdirSync(modules, { recursive: true });
  expect(run(base, 'tar', '-xf', `speckeeper-${manifest.version}.tgz`)).toMatchObject({ status: 0 });
  cpSync(join(base, 'package'), join(modules, 'speckeeper'), { recursive: true });
  for (const name of Object.keys(manifest.dependencies)) {
    mkdirSync(dirname(join(modules, name)), { recursive: true });
    symlinkSync(join(repoRoot, 'node_modules', name), join(modules, name));
  }
}, 120_000);

const bin = () => join(folder, 'node_modules', 'speckeeper', (JSON.parse(readFileSync(join(folder, 'node_modules', 'speckeeper', 'package.json'), 'utf8')) as { bin: { speckeeper: string } }).bin.speckeeper);

// @verifies DEPLOYABILITY-010, CHECK-1018, NFR-003-01
describe('the packed package with its declared dependencies', { timeout: 120_000 }, () => {
  it('runs its bin, and loads every entry of exports', () => {
    expect(run(folder, process.execPath, bin(), '--version')).toEqual({ status: 0, output: `${manifest.version}\n` });
    const help = run(folder, process.execPath, bin(), '--help');
    expect([help.status, help.output]).toEqual([0, expect.stringContaining('Usage: speckeeper')]);

    const entries = Object.keys(manifest.exports).map((entry) => `speckeeper${entry.slice(1)}`);
    expect(entries.length).toBeGreaterThan(1);
    const source = entries.map((entry) => `if (Object.keys(await import('${entry}')).length === 0) throw new Error('${entry}');`).join('\n');
    expect(run(folder, process.execPath, '--input-type=module', '-e', source)).toEqual({ status: 0, output: '' });
  });

  it('parses DDL with the parser that is bundled, not installed', () => {
    expect(manifest.dependencies).not.toHaveProperty('node-sql-parser');
    expect(manifest.devDependencies).toHaveProperty('node-sql-parser');

    writeFileSync(join(folder, 'schema.sql'), 'CREATE TABLE users (id INT, name VARCHAR(10));\n');
    const source = `
import { runGlobalScan } from 'speckeeper/dsl';
const { matches, ...rest } = runGlobalScan([{ type: 'ddl', paths: ['schema.sql'], relation: 'implements' }], ['users']);
console.log(JSON.stringify([[...matches.keys()], rest]));
`;
    const { status, output } = run(folder, process.execPath, '--input-type=module', '-e', source);
    expect(status, output).toBe(0);
    const [ids, rest] = JSON.parse(output) as [string[], Record<string, unknown>];
    expect(ids).toEqual(['users']);
    expect(JSON.stringify(rest)).not.toContain('schema.sql');
  });
});

// @verifies SSOT-1302-02
describe('the machine-readable design in the packed package', () => {
  it('is specs/ as this repository holds it: the graph of every item, and the JSON Schema of each entity', () => {
    const files = readdirSync(join(repoRoot, 'specs'), { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
      .map((entry) => relative(repoRoot, join(entry.parentPath, entry.name)));
    expect(files).toContain('specs/index.json');
    expect(files.filter((file) => file.startsWith('specs/schemas/entities/')).length).toBeGreaterThan(0);
    for (const file of files) expect(readFileSync(join(folder, 'node_modules', 'speckeeper', file), 'utf8'), file).toBe(readFileSync(join(repoRoot, file), 'utf8'));
  });
});

// @verifies BUILD-303, SSOT-1301, TESTABILITY-014
describe('the checks and the templates generated from the contracts', { timeout: 120_000 }, () => {
  it('run without the contracts', () => {
    rmSync(join(folder, 'node_modules', 'speckeeper', 'contracts'), { recursive: true });
    expect(existsSync(join(folder, 'node_modules', 'speckeeper', 'renderers'))).toBe(false);

    writeFileSync(join(folder, 'package.json'), '{ "type": "module" }\n');
    writeFileSync(
      join(folder, 'speckeeper.config.js'),
      "export default { specs: [{ model: { id: 'note', register() {} }, data: [{ id: 'N-1' }, { id: 'N-1' }] }] };\n",
    );
    const lint = run(folder, process.execPath, bin(), 'lint');
    expect(lint.output).toContain('N-1');
    expect(lint.status).toBe(1);

    writeFileSync(join(folder, 'flow.md'), '```mermaid\nflowchart TD\n  FR[Requirement]\n  class FR speckeeper\n```\n');
    const scaffold = run(folder, process.execPath, bin(), 'scaffold', '--source', 'flow.md', '--output', 'design');
    expect(scaffold.status, scaffold.output).toBe(0);
    expect(existsSync(join(folder, 'design', '_models', 'index.ts'))).toBe(true);
  });

  it('are checked against the contracts: no difference in this repository, and a failure for a changed contract', () => {
    const [, check] = manifest.scripts['ssot:check']!.split(' && ');
    expect(check).toBe('node scripts/compile-contracts.mjs --check');
    const copy = join(base, 'contracts');
    for (const path of ['contracts', 'renderers/scaffold', 'scripts', 'src/ssot/generated', 'src/scaffold/generated', 'ssot', 'ssot.config.yaml', 'package.json']) {
      cpSync(join(repoRoot, path), join(copy, path), { recursive: true });
    }
    symlinkSync(join(repoRoot, 'node_modules'), join(copy, 'node_modules'));
    const compile = () => run(copy, process.execPath, ...check!.split(' ').slice(1));
    // a declaration and a module with the first lines that their tool writes, without the mark of a generated file and with the command of the
    // tool: they are written again, and nothing else is
    const [declaration, module] = ['ssot/behaviors/speckeeper.term@1.0.0.d.ts', 'ssot/behaviors/speckeeper.term@1.0.0.js'];
    const committed = (path: string): string => readFileSync(join(repoRoot, path), 'utf8');
    for (const path of [declaration, module]) expect(committed(path).split('\n')[0]).toMatch(/generated.*do not edit; run `npm run ssot:generate`\.$/i);
    writeFileSync(join(copy, declaration), committed(declaration).replace(/^.*\n/, '// Generated by ssot-contracts\n'));
    writeFileSync(join(copy, module), committed(module).replace('run `npm run ssot:generate`', 'run `ssot-contracts compile-behaviors`'));
    const written = run(copy, process.execPath, 'scripts/compile-contracts.mjs');
    expect({ ...written, output: written.output.trim().split('\n').sort() }).toEqual({ status: 0, output: [`written: ${declaration}`, `written: ${module}`] });
    for (const path of [declaration, module]) expect(readFileSync(join(copy, path), 'utf8')).toBe(committed(path));
    expect(compile()).toEqual({ status: 0, output: '' });

    const contract = join(copy, 'contracts', 'speckeeper.spec.contract.yaml');
    writeFileSync(contract, readFileSync(contract, 'utf8').replace('version: 1.0.0', 'version: 1.0.1'));
    const drifted = compile();
    expect(drifted.output).toContain('drift: src/ssot/generated/');
    expect(drifted.output).not.toContain('src/scaffold/generated');
    expect(drifted.output).not.toContain('ssot/behaviors');
    expect(drifted.status).toBe(1);
  });

  it('the CLI reference has the mark of a generated file, which its tool leaves out', () => {
    const reference = 'docs/cli-reference.md';
    const committed = readFileSync(join(repoRoot, reference), 'utf8');
    expect(committed.split('\n')[0]).toMatch(/generated.*do not edit/i);
    const copy = join(base, 'reference');
    mkdirSync(join(copy, 'docs'), { recursive: true });
    writeFileSync(join(copy, reference), committed.slice(committed.indexOf('# speckeeper CLI')));
    // the second run leaves the mark as it is
    for (let i = 0; i < 2; i++) {
      expect(run(copy, process.execPath, join(repoRoot, 'scripts', 'mark-cli-reference.mjs'))).toEqual({ status: 0, output: '' });
      expect(readFileSync(join(copy, reference), 'utf8')).toBe(committed);
    }
    expect(manifest.scripts['contract:generate']).toMatch(/&& node scripts\/mark-cli-reference\.mjs$/);
  });
});
