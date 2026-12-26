/**
 * Which code changed since the commit of an approved state (src/review/changed-code.ts), in a project of several packages.
 *
 * Test design: the way to a changed function is there when another package of the project has it and node_modules leads to that package by a link. Source: CONFORM-5. Method: the state of
 * a commit is approved, one function is changed, and the changed blocks are asked for; the same with a path in place of the name of the package is the control.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { changedCode, describeWay } from '../../src/review/changed-code.js';
import { evidenceState } from '../../src/review/evidence.js';
import { PremisesProject, requirement } from '../support/premises-project.js';

let project: PremisesProject;
afterEach(() => project.remove());

// @verifies CONFORM-5-01
describe('a change of another package of the project', () => {
  it.each([['the name of the package', '@sample/lib'], ['a path', '../../lib/src/index']])('is shown with its way when the code imports it by %s', async (_what, name) => {
    project = new PremisesProject({
      'packages/app/src/a.ts': `import { add } from '${name}';\n\n// @implements FR-1\nexport const main = () => add();\n`, 'packages/app/package.json': '{ "name": "@sample/app", "version": "1.0.0", "dependencies": { "@sample/lib": "*" } }\n',
      'packages/lib/src/index.ts': "export * from './b';\n", 'packages/lib/src/b.ts': 'export const add = () => 1;\n', 'packages/lib/package.json': '{ "name": "@sample/lib", "version": "1.0.0", "main": "src/index.ts" }\n',
    }, { requirements: [requirement('FR-1', {}, 'inspection')], settings: { fragments: [{ sources: ['packages/*/src/**'], tests: [] }] } });
    mkdirSync(join(project.directory, 'node_modules/@sample'), { recursive: true });
    symlinkSync('../../packages/lib', join(project.directory, 'node_modules/@sample/lib'));
    const git = (...args: string[]): string => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: project.directory, encoding: 'utf-8' }).trim();
    git('commit', '-q', '-m', 'x');
    const approved = { commit: git('rev-parse', 'HEAD'), state: evidenceState((await project.states()).states.get('FR-1')!) };
    project.write('packages/lib/src/b.ts', 'export const add = () => 2;\n');
    const { sources } = await project.states();
    const found = await changedCode([{ id: 'FR-1', sources: sources.get('FR-1')!, approved }], { rootDir: project.directory, configFile: undefined });
    expect(found.get('FR-1')?.changes.map((change) => describeWay(change, 'FR-1'))).toEqual(['packages/lib/src/b.ts:1 add (changed) <- packages/app/src/a.ts:4 main (FR-1) <- FR-1']);
  });
});
