/**
 * COMMON-105: Project Initialization tests
 * 
 * Tests for the speckeeper init command that generates starter templates
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { join } from 'node:path';
import { mkdirSync, rmSync, existsSync, writeFileSync, readFileSync, copyFileSync, symlinkSync } from 'node:fs';
import { execSync, spawnSync } from 'node:child_process';

const testDir = join(process.cwd(), '.test-init');
// The CLI as published: the bundle package.json's bin points at
const speckeeperCmd = join(process.cwd(), 'dist', 'speckeeper.bundle.mjs');

/**
 * Install this repository's speckeeper into the generated project the way a
 * registry install behaves: a real copy whose own dependencies are resolved
 * into the generated project's tree.
 *
 * `npm install <dir>` symlinks instead. Module resolution inside a symlinked
 * package walks up from this repository's real path, so the generated project
 * ends up holding two nominally distinct copies of zod - the one it installed
 * itself, and `<repo>/node_modules/zod`. TypeScript then rejects every model
 * definition with `The types of '_zod.version.minor' are incompatible`, which
 * ties the generated project's typecheck to this repository's lockfile pinning
 * the exact zod release the registry currently serves as latest.
 * `--install-links` leaves the generated project resolving a single zod, which
 * is what a consumer installing from the registry gets.
 */
function installLocalSpeckeeper(): void {
  execSync(`npm install ${JSON.stringify(process.cwd())} --save --install-links`, {
    cwd: testDir,
    stdio: 'pipe',
  });
}

// @verifies COMMON-105-01, COMMON-105-02, COMMON-105-03, COMMON-105-04, COMMON-105-05, COMMON-105-06, COMMON-105-07, COMMON-105-08
// @verifies COMMON-105-09, COMMON-105-10, DEPLOYABILITY-012, FR-035-01
describe('COMMON-105: Project Initialization', () => {
  beforeEach(() => {
    // Clean up test directory
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true });
    }
    mkdirSync(testDir, { recursive: true });
  });

  afterEach(() => {
    // Clean up test directory
    if (existsSync(testDir)) {
      rmSync(testDir, { recursive: true });
    }
  });

  describe('COMMON-105-01: speckeeper init creates design/ directory structure', () => {
    it('creates design/ directory', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      expect(existsSync(join(testDir, 'design'))).toBe(true);
    });

    it('creates design/_models/ directory', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      expect(existsSync(join(testDir, 'design/_models'))).toBe(true);
    });
  });

  describe('COMMON-105-02: speckeeper init generates speckeeper.config.ts', () => {
    it('creates speckeeper.config.ts file', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      expect(existsSync(join(testDir, 'speckeeper.config.ts'))).toBe(true);
    });

    it('speckeeper.config.ts imports from speckeeper', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      const content = readFileSync(join(testDir, 'speckeeper.config.ts'), 'utf-8');
      expect(content).toContain("import { defineConfig } from 'speckeeper'");
    });

    it('speckeeper.config.ts exports default config', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      const content = readFileSync(join(testDir, 'speckeeper.config.ts'), 'utf-8');
      expect(content).toContain('export default defineConfig');
    });
  });

  describe('COMMON-105-03: speckeeper init generates package.json', () => {
    it('creates package.json with type: module', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      const packageJson = JSON.parse(readFileSync(join(testDir, 'package.json'), 'utf-8'));
      expect(packageJson.type).toBe('module');
    });

    it('package.json includes speckeeper dependency', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      const packageJson = JSON.parse(readFileSync(join(testDir, 'package.json'), 'utf-8'));
      expect(packageJson.dependencies.speckeeper).toBeDefined();
    });

    it('package.json includes zod dependency', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      const packageJson = JSON.parse(readFileSync(join(testDir, 'package.json'), 'utf-8'));
      expect(packageJson.dependencies.zod).toBeDefined();
    });

    it('package.json includes typescript devDependency', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      const packageJson = JSON.parse(readFileSync(join(testDir, 'package.json'), 'utf-8'));
      expect(packageJson.devDependencies.typescript).toBeDefined();
    });
  });

  describe('COMMON-105-04: speckeeper init generates tsconfig.json', () => {
    it('creates tsconfig.json file', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      expect(existsSync(join(testDir, 'tsconfig.json'))).toBe(true);
    });

    it('tsconfig.json has proper module settings', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      const tsconfig = JSON.parse(readFileSync(join(testDir, 'tsconfig.json'), 'utf-8'));
      expect(tsconfig.compilerOptions.module).toBe('ESNext');
      expect(tsconfig.compilerOptions.moduleResolution).toBe('bundler');
    });

    it('tsconfig.json includes design/ in compilation', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      const tsconfig = JSON.parse(readFileSync(join(testDir, 'tsconfig.json'), 'utf-8'));
      expect(tsconfig.include).toContain('design/**/*');
    });
  });

  describe('COMMON-105-05: speckeeper init generates basic model definitions', () => {
    it('creates requirement.ts model', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      expect(existsSync(join(testDir, 'design/_models/requirement.ts'))).toBe(true);
    });

    it('creates usecase.ts model', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      expect(existsSync(join(testDir, 'design/_models/usecase.ts'))).toBe(true);
    });

    it('creates entity.ts model', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      expect(existsSync(join(testDir, 'design/_models/entity.ts'))).toBe(true);
    });

    it('creates component.ts model', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      expect(existsSync(join(testDir, 'design/_models/component.ts'))).toBe(true);
    });

    it('creates term.ts model', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      expect(existsSync(join(testDir, 'design/_models/term.ts'))).toBe(true);
    });

    it('creates index.ts that exports all models', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      const indexPath = join(testDir, 'design/_models/index.ts');
      expect(existsSync(indexPath)).toBe(true);
      
      const content = readFileSync(indexPath, 'utf-8');
      expect(content).toContain('RequirementModel');
      expect(content).toContain('allModels');
    });
  });

  describe('COMMON-105-06: speckeeper init generates sample specification files', () => {
    it('creates design/index.ts', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      expect(existsSync(join(testDir, 'design/index.ts'))).toBe(true);
    });

    it('creates design/requirements.ts with sample requirements', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      const reqPath = join(testDir, 'design/requirements.ts');
      expect(existsSync(reqPath)).toBe(true);
      
      const content = readFileSync(reqPath, 'utf-8');
      expect(content).toContain('Requirement');
    });
  });

  describe('COMMON-105-07: Generated project passes speckeeper lint', () => {
    it('speckeeper lint succeeds on generated project', { timeout: 120_000 }, () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      // Install dependencies (using local speckeeper package)
      installLocalSpeckeeper();
      
      // Run speckeeper lint
      const result = execSync(`node ${speckeeperCmd} lint`, { 
        cwd: testDir,
        encoding: 'utf-8',
      });
      
      expect(result).toContain('No issues found');
    });
  });

  describe('COMMON-105-08: Generated project passes typecheck', () => {
    it('tsc --noEmit succeeds on generated project', { timeout: 120_000 }, () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      installLocalSpeckeeper();
      
      // Run typecheck. The diagnostics are the assertion subject so a failure
      // reports what tsc rejected instead of "Command failed".
      const typecheck = spawnSync('npx', ['tsc', '--noEmit'], {
        cwd: testDir,
        encoding: 'utf-8',
      });
      expect(`${typecheck.stdout}${typecheck.stderr}`.trim()).toBe('');
      expect(typecheck.status).toBe(0);
    });
  });

  describe('COMMON-105-09: speckeeper init --force overwrites existing files', () => {
    it('overwrites speckeeper.config.ts with --force', () => {
      // First init
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      // Modify config
      const configPath = join(testDir, 'speckeeper.config.ts');
      writeFileSync(configPath, '// modified\n');
      
      // Second init with force
      execSync(`node ${speckeeperCmd} init --force`, { cwd: testDir });
      
      const content = readFileSync(configPath, 'utf-8');
      expect(content).not.toContain('// modified');
      expect(content).toContain('defineConfig');
    });

    it('overwrites design/_models/ files with --force', () => {
      // First init
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      // Modify a model file
      const modelPath = join(testDir, 'design/_models/requirement.ts');
      writeFileSync(modelPath, '// modified\n');
      
      // Second init with force
      execSync(`node ${speckeeperCmd} init --force`, { cwd: testDir });
      
      const content = readFileSync(modelPath, 'utf-8');
      expect(content).not.toContain('// modified');
      expect(content).toContain('RequirementModel');
    });
  });

  describe('COMMON-105-10: speckeeper init skips package.json if exists (without --force)', () => {
    it('does not overwrite existing package.json without --force', () => {
      // Create existing package.json
      const packagePath = join(testDir, 'package.json');
      writeFileSync(packagePath, JSON.stringify({ name: 'existing-project', version: '2.0.0' }));
      
      // Run init
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });
      
      // Check package.json is unchanged
      const packageJson = JSON.parse(readFileSync(packagePath, 'utf-8'));
      expect(packageJson.version).toBe('2.0.0');
      expect(packageJson.name).toBe('existing-project');
    });

    it('overwrites existing package.json with --force', () => {
      // Create existing package.json
      const packagePath = join(testDir, 'package.json');
      writeFileSync(packagePath, JSON.stringify({ name: 'existing-project', version: '2.0.0' }));
      
      // Run init with force
      execSync(`node ${speckeeperCmd} init --force`, { cwd: testDir });
      
      // Check package.json is overwritten
      const packageJson = JSON.parse(readFileSync(packagePath, 'utf-8'));
      expect(packageJson.type).toBe('module');
      expect(packageJson.dependencies).toBeDefined();
    });
  });

  describe('COMMON-105-03: the generated package.json asks for the version of this CLI', () => {
    it('COMMON-105-03 depends on the speckeeper that ran init', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });

      const { version } = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf-8'));
      const packageJson = JSON.parse(readFileSync(join(testDir, 'package.json'), 'utf-8'));
      expect(packageJson.dependencies.speckeeper).toBe(`^${version}`);
    });
  });

  describe('COMMON-105-07: a project generated with --format yaml', () => {
    it('COMMON-105-07 passes speckeeper lint', { timeout: 120_000 }, () => {
      execSync(`node ${speckeeperCmd} init --format yaml`, { cwd: testDir });
      expect(existsSync(join(testDir, 'design/requirements.ts'))).toBe(false);

      installLocalSpeckeeper();

      const result = execSync(`node ${speckeeperCmd} lint`, { cwd: testDir, encoding: 'utf-8' });
      expect(result).toContain('No issues found');
    });
  });

  describe('COMMON-105-09: speckeeper init exits 1 when it initializes nothing', () => {
    it('COMMON-105-09 exits 1 in an initialized folder without --force', () => {
      execSync(`node ${speckeeperCmd} init`, { cwd: testDir });

      const result = spawnSync(process.execPath, [speckeeperCmd, 'init'], { cwd: testDir, encoding: 'utf-8' });

      expect(result.status).toBe(1);
      expect(result.stderr).toContain('already initialized');
    });

    it('COMMON-105-09 exits 1 when the package has no templates', () => {
      // The published layout without dist/templates
      const packageDir = join(testDir, 'package');
      mkdirSync(join(packageDir, 'dist'), { recursive: true });
      copyFileSync(speckeeperCmd, join(packageDir, 'dist', 'speckeeper.bundle.mjs'));
      copyFileSync(join(process.cwd(), 'package.json'), join(packageDir, 'package.json'));
      symlinkSync(join(process.cwd(), 'node_modules'), join(packageDir, 'node_modules'), 'dir');

      const result = spawnSync(process.execPath, [join(packageDir, 'dist', 'speckeeper.bundle.mjs'), 'init'], { cwd: testDir, encoding: 'utf-8' });

      expect(result.status).toBe(1);
      expect(result.stderr).toContain('Templates directory not found');
    });
  });
});
