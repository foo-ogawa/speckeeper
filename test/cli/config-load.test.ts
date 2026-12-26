/**
 * CLI config loading
 *
 * Runs the published bin against a project whose package.json carries no "type"
 * field, the layout in which Node classifies a TypeScript config as CommonJS.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { spawnSync, type SpawnSyncReturns } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const bundlePath = join(repoRoot, 'dist', 'speckeeper.bundle.mjs');

// @verifies USABILITY-002-01, CONFIG-2-01, CONFIG-3-01, COMMON-104-07, EXTENSIBILITY-004-03, EXTENSIBILITY-005-01, COMPATIBILITY-009-01, FR-039-02, FR-040-01, FR-058-01
// @verifies LINT-403-01, CONFIG-4
describe('COMMON-104, EXTENSIBILITY-004, EXTENSIBILITY-005, COMPATIBILITY-009: speckeeper CLI config loading', () => {
  let projectDir: string;

  const run = (command: string, env: Record<string, string> = {}): SpawnSyncReturns<string> =>
    spawnSync(process.execPath, [bundlePath, command], {
      cwd: projectDir,
      encoding: 'utf8',
      timeout: 60_000,
      env: { ...process.env, ...env },
    });

  const runLint = (env: Record<string, string> = {}): SpawnSyncReturns<string> => run('lint', env);

  const writeConfig = (filename: string, content: string): void => {
    for (const entry of readdirSync(projectDir)) {
      if (entry.startsWith('speckeeper.config.')) unlinkSync(join(projectDir, entry));
    }
    writeFileSync(join(projectDir, filename), content);
  };

  beforeAll(() => {
    projectDir = mkdtempSync(join(tmpdir(), 'speckeeper-config-'));
    writeFileSync(
      join(projectDir, 'package.json'),
      JSON.stringify({ name: 'config-load-test', version: '1.0.0', private: true }),
    );
    mkdirSync(join(projectDir, 'node_modules'), { recursive: true });
    symlinkSync(repoRoot, join(projectDir, 'node_modules', 'speckeeper'), 'dir');
    // The scaffolded design modules declare their schemas with zod, which init
    // tells the user to install alongside speckeeper.
    symlinkSync(
      join(repoRoot, 'node_modules', 'zod'),
      join(projectDir, 'node_modules', 'zod'),
      'dir',
    );
  });

  afterAll(() => {
    if (projectDir) rmSync(projectDir, { recursive: true, force: true });
  });

  it.each([
    ['lint', 'No issues found'],
    ['build', 'No models registered'],
    ['drift', 'No drift detected'],
  ])('%s succeeds when no config file exists', (command, output) => {
    for (const entry of readdirSync(projectDir)) {
      if (entry.startsWith('speckeeper.config.')) unlinkSync(join(projectDir, entry));
    }

    const result = run(command);

    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout + result.stderr).toContain(output);
  }, 90_000);

  it('fails without a success line when the config has a syntax error', () => {
    writeConfig('speckeeper.config.ts', 'export default { designDir:\n');

    const result = runLint();

    expect(result.status).not.toBe(0);
    expect(result.stdout).not.toContain('No issues found');
    expect(result.stdout).not.toContain('✓');
    expect(result.stderr).toContain('Failed to load config');
  }, 90_000);

  it('fails on a broken config regardless of the unhandled-rejection mode', () => {
    writeConfig('speckeeper.config.ts', 'export default { designDir:\n');

    const result = runLint({ NODE_OPTIONS: '--unhandled-rejections=warn' });

    expect(result.status).not.toBe(0);
    expect(result.stdout).not.toContain('No issues found');
  }, 90_000);

  it('fails when the config imports a module that does not resolve', () => {
    writeConfig(
      'speckeeper.config.ts',
      "import { missing } from './nope.js';\nexport default { designDir: missing };\n",
    );

    const result = runLint();

    expect(result.status).not.toBe(0);
    expect(result.stdout).not.toContain('No issues found');
    expect(result.stderr).toContain('Failed to load config');
  }, 90_000);

  it('fails when the config yields no object', () => {
    writeConfig('speckeeper.config.yaml', '# nothing here\n');

    const result = runLint();

    expect(result.status).not.toBe(0);
    expect(result.stdout).not.toContain('No issues found');
    expect(result.stderr).toContain('must export an object');
  }, 90_000);

  it('applies a config written with defineConfig imported from the package entry', () => {
    writeConfig(
      'speckeeper.config.ts',
      "import { defineConfig } from 'speckeeper';\n" +
        "export default defineConfig({ projectName: 'config-load-test', designDir: 'custom-design' });\n",
    );

    const result = runLint();

    expect(result.stderr).not.toContain('Failed to load config');
    expect(result.status).toBe(0);
    expect(result.stderr).toContain('custom-design/');
  }, 90_000);

  it.each([
    ['an ES module', "export default { designDir: 'custom-design' };\n"],
    ['CommonJS', "module.exports = { designDir: 'custom-design' };\n"],
  ])('applies a JavaScript config written as %s, in a package without a type', (_form, content) => {
    writeConfig('speckeeper.config.js', content);

    const result = runLint();

    expect(result.status, result.stderr).toBe(0);
    expect(result.stderr).toContain('custom-design/');
  }, 90_000);

  it('loads a TypeScript config given to --config as a path relative to the working directory', () => {
    writeFileSync(
      join(projectDir, 'relative.config.ts'),
      "import { defineConfig } from 'speckeeper';\n" +
        "export default defineConfig({ projectName: 'config-load-test', designDir: 'relative-design' });\n",
    );

    for (const given of ['relative.config.ts', './relative.config.ts']) {
      const result = spawnSync(process.execPath, [bundlePath, 'lint', '--config', given], {
        cwd: projectDir,
        encoding: 'utf8',
        timeout: 60_000,
      });

      expect(result.stderr, given).not.toContain('Failed to load config');
      expect(result.stderr, given).toContain('relative-design/');
      expect(result.status, given).toBe(0);
    }
    unlinkSync(join(projectDir, 'relative.config.ts'));
  }, 120_000);

  it('loads the project scaffolded by init, whose config imports the design modules', () => {
    for (const entry of readdirSync(projectDir)) {
      if (entry.startsWith('speckeeper.config.')) unlinkSync(join(projectDir, entry));
    }

    const init = spawnSync(process.execPath, [bundlePath, 'init'], {
      cwd: projectDir,
      encoding: 'utf8',
      timeout: 60_000,
    });
    expect(init.status).toBe(0);

    const result = runLint();

    expect(result.stderr).not.toContain('Failed to load config');
    expect(result.status).toBe(0);
    expect(result.stderr).toContain('Loaded:');
  }, 120_000);

  it('COMMON-104-07 creates an element of a model the project scaffolded by init registers', () => {
    // Uses the project scaffolded by init in the test above, which declares REQ-001.
    const result = spawnSync(
      process.execPath,
      [bundlePath, 'new', 'requirement', '--name', 'User Login', '--dry-run'],
      { cwd: projectDir, encoding: 'utf8', timeout: 60_000 },
    );

    expect(result.stderr).not.toContain('Unknown model type');
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('id: "REQ-002"');
    expect(result.stdout).toContain('name: "User Login"');
  }, 90_000);

  it('writes the whole -f json report into a pipe when lint fails', () => {
    // Uses the models scaffolded by init in the test above. A report larger than
    // a pipe buffer loses its tail when the process ends before stdout drains.
    const requirements = Array.from({ length: 1000 }, (_, i) => {
      const id = `REQ-${String(i + 1).padStart(4, '0')}`;
      return `  { id: '${id}', name: 'R${i + 1}', type: 'functional', priority: 'must', description: 'd', acceptanceCriteria: [] },`;
    });
    writeFileSync(
      join(projectDir, 'failing-design.ts'),
      [
        "import { defineSpecs, mergeSpecs } from 'speckeeper';",
        "import type { Requirement } from './design/_models/requirement.ts';",
        "import { RequirementModel } from './design/_models/requirement.ts';",
        'const requirements: Requirement[] = [',
        ...requirements,
        '];',
        'export default mergeSpecs(defineSpecs([RequirementModel.instance, requirements]));',
        '',
      ].join('\n'),
    );
    writeConfig(
      'speckeeper.config.ts',
      "import { defineConfig } from 'speckeeper';\n" +
        "import design from './failing-design.ts';\n" +
        "export default defineConfig({ models: design.models, specs: design.specs });\n",
    );

    const result = spawnSync(process.execPath, [bundlePath, 'lint', '-f', 'json'], {
      cwd: projectDir,
      encoding: 'utf8',
      timeout: 60_000,
    });

    expect(result.status).toBe(1);
    expect(result.stdout.length).toBeGreaterThan(65_536);
    expect(JSON.parse(result.stdout).errors).toBeGreaterThan(0);
  }, 90_000);

  describe('COMMON-104: a command run in a folder below the config file', () => {
    let root: string;
    let sub: string;

    const run = (cwd: string, ...args: string[]): SpawnSyncReturns<string> =>
      spawnSync(process.execPath, [bundlePath, ...args], { cwd, encoding: 'utf8', timeout: 60_000 });
    const outcome = (cwd: string, ...args: string[]) => {
      const { status, stdout } = run(cwd, ...args);
      return { status, stdout };
    };

    beforeAll(() => {
      // Inside the project of the outer tests, whose node_modules it resolves
      root = join(projectDir, 'below');
      sub = join(root, 'sub');
      for (const dir of ['sub', 'tests', 'prompts', 'design']) mkdirSync(join(root, dir), { recursive: true });
      writeFileSync(join(root, 'tests', 'a.test.ts'), '// @verifies R-1\n');
      writeFileSync(join(root, 'legacy.txt'), 'R-1 R-2\n');
      writeFileSync(join(root, 'prompts', 'clear.md'), 'Report what is unclear.\n');
      writeFileSync(join(root, 'speckeeper.config.ts'), `
import { defineConfig, defineSpecs, mergeSpecs, Model } from 'speckeeper';
import { z } from 'zod';

class ReqModel extends Model {
  id = 'req';
  name = 'Req';
  idPrefix = 'R';
  description = 'd';
  schema = z.object({ id: z.string() });
  exporters = [{ format: 'markdown', single: s => '# ' + s.id, outputDir: 'requirements', filename: s => s.id }];
  externalChecker = {
    targetType: 'text',
    sourcePath: () => 'legacy.txt',
    check: (spec, data) => ({ success: data.includes(spec.id), errors: [], warnings: [] }),
  };
  reviewChecks = [{ id: 'clear', description: 'd', prompt: { file: 'prompts/clear.md' } }];
}

const model = new ReqModel();
export default defineConfig({
  models: [model],
  specs: mergeSpecs(defineSpecs([model, [{ id: 'R-1' }, { id: 'R-2' }]])).specs,
  sources: [{ type: 'annotation', paths: ['tests/**/*.ts'], relation: 'verifiedBy' }],
});
`);
    });

    it('COMMON-104 builds into the folder of the config file', () => {
      expect(run(sub, 'build').status).toBe(0);

      expect(existsSync(join(root, 'docs', 'requirements', 'R-1.md'))).toBe(true);
      expect(existsSync(join(sub, 'docs'))).toBe(false);
      expect(run(root, 'build').stdout).toContain('Unchanged: 3');
    }, 120_000);

    it.each([
      [['lint'], 'R-1'],
      [['check'], 'Spec ID "R-2" not found'],
      [['drift', '--fail-on-drift'], 'No drift detected'],
      [['review', '--dry-run'], 'clear / R-1'],
    ])('COMMON-104 %j gives the result it gives in the folder of the config file', (args, reported) => {
      const inRoot = outcome(root, ...args);

      expect(inRoot.stdout).toContain(reported);
      expect(outcome(sub, ...args)).toEqual(inRoot);
    }, 120_000);

    it('COMMON-104-07 creates an element in the design folder of the project', () => {
      expect(run(sub, 'new', 'req').status).toBe(0);

      expect(existsSync(join(root, 'design', 'req-R-3.ts'))).toBe(true);
    }, 90_000);

    it('COMMON-104 keeps --config and --output relative to the working directory', () => {
      expect(run(sub, 'build', '--output', 'out').status).toBe(0);
      expect(existsSync(join(sub, 'out', 'docs', 'requirements', 'R-1.md'))).toBe(true);

      expect(run(sub, 'build', '--config', '../speckeeper.config.ts').status).toBe(0);
      expect(existsSync(join(sub, 'docs', 'requirements', 'R-1.md'))).toBe(true);
    }, 90_000);
  });
});
