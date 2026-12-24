/**
 * Builds dist/ once per test run, before any test file starts. The tests run the bundle and import the package entries from dist/, so
 * no test writes there: replacing a file while another test file executes it makes that file fail.
 */
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const repoRoot = resolve(import.meta.dirname, '..', '..');

export default function setup(): void {
  // A test that runs vitest again (test/design/traceability.test.ts) passes this on: the run around it has built dist/ and is using it.
  if (process.env['SPECKEEPER_DIST_BUILT'] === '1') return;
  // The package entry has to exist for a config to import defineConfig from it. tsup cleans dist/, so it runs before the bundle.
  if (!existsSync(join(repoRoot, 'dist', 'index.js'))) {
    execSync('npm run build', { cwd: repoRoot, stdio: 'pipe' });
  }
  // Rebuilt from the current sources so the tests cannot pass against a stale bundle.
  execSync('node esbuild.bundle.mjs', { cwd: repoRoot, stdio: 'pipe' });
  process.env['SPECKEEPER_DIST_BUILT'] = '1';
}
