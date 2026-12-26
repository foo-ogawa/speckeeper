/**
 * The step of .github/workflows/npm-audit-remediate.yml that updates the lockfiles, with .github/scripts/npm-audit-advisories.mjs.
 *
 * Test design:
 *  - Question: does the step compare the advisories of every lockfile of the repository before and after the update, by the ID and the
 *    lockfile, fail for one that the update brought in, and list the ones that remain? Source: the design item DEPLOYABILITY-013. Method: the
 *    script of the step, read from the workflow, runs in a git repository with a lockfile at the root and one in a folder; `npm` is replaced
 *    by a script that reports the advisories written in the lockfile, and whose `audit fix` puts the prepared lockfile in its place.
 *    Criterion: the exit code, the advisory that the output names, and the list of the remaining ones.
 *  - Negative control: the same advisory that only moves to the other lockfile fails too, so that the ID alone is not what is compared.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { repoRoot } from './design-data.ts';

interface Workflow {
  jobs: Record<string, { steps: { name?: string; run?: string }[] }>;
}

const workflow = parse(readFileSync(join(repoRoot, '.github', 'workflows', 'npm-audit-remediate.yml'), 'utf8')) as Workflow;
const update = Object.values(workflow.jobs).flatMap((job) => job.steps).find((step) => step.run?.includes('npm-audit-advisories.mjs'))!.run!;

/** `npm audit` reports the lockfile, which holds the report here; `npm audit fix` puts the prepared lockfile in its place */
const NPM = `#!/bin/sh
case "$*" in
  "audit fix"*) [ ! -f fixed.json ] || mv fixed.json package-lock.json ;;
  *) cat package-lock.json ;;
esac
exit 1
`;

/** The report of \`npm audit\` with an advisory for each ID */
const report = (...ids: number[]) =>
  JSON.stringify({
    vulnerabilities: Object.fromEntries(
      ids.map((source) => [`package-${source}`, { via: [{ source, severity: 'high', url: `https://example.com/${source}`, title: `Finding ${source}` }] }]),
    ),
  });

// @verifies DEPLOYABILITY-013, NFR-005-02
describe('the update of the lockfiles for npm audit', () => {
  const folders: string[] = [];
  afterEach(() => folders.splice(0).forEach((folder) => rmSync(folder, { recursive: true, force: true })));

  /** Runs the step on two lockfiles, each given as the advisories before and after the update */
  function run(lockfiles: Record<'.' | 'tools', [before: number[], after: number[]]>) {
    const folder = mkdtempSync(join(tmpdir(), 'speckeeper-audit-'));
    folders.push(folder);
    const [bin, temp, repository] = ['bin', 'temp', 'repository'].map((name) => join(folder, name)) as [string, string, string];
    for (const path of [bin, temp, join(repository, '.github'), join(repository, 'tools')]) mkdirSync(path, { recursive: true });
    writeFileSync(join(bin, 'npm'), NPM);
    chmodSync(join(bin, 'npm'), 0o755);
    cpSync(join(repoRoot, '.github', 'scripts'), join(repository, '.github', 'scripts'), { recursive: true });
    for (const [tree, [before, after]] of Object.entries(lockfiles)) {
      writeFileSync(join(repository, tree, 'package-lock.json'), report(...before));
      writeFileSync(join(repository, tree, 'fixed.json'), report(...after));
    }
    execFileSync('git', ['init', '-q'], { cwd: repository });
    execFileSync('git', ['add', '-A'], { cwd: repository });

    const { status, stdout, stderr } = spawnSync('bash', ['-eo', 'pipefail', '-c', update], {
      cwd: repository,
      encoding: 'utf8',
      env: { PATH: `${bin}:${process.env['PATH']}`, HOME: folder, RUNNER_TEMP: temp },
    });
    const residual = join(temp, 'residual.md');
    return { status, output: stdout + stderr, remaining: existsSync(residual) ? readFileSync(residual, 'utf8') : '' };
  }

  it('passes when nothing came in, and lists what remains with its lockfile', () => {
    const { status, output, remaining } = run({ '.': [[1, 2], [2]], tools: [[3], [3]] });

    expect(status, output).toBe(0);
    expect(remaining.split('\n').filter((line) => line.includes('example.com'))).toEqual([
      '| https://example.com/2 | high | `.` | Finding 2 |',
      '| https://example.com/3 | high | `tools` | Finding 3 |',
    ]);
  });

  it('fails for an advisory that the update of the lockfile of a folder brought in, and names it', () => {
    const { status, output } = run({ '.': [[1], []], tools: [[3], [4]] });

    expect(status).toBe(1);
    expect(output).toContain('4\ttools\thigh');
    expect(output).not.toContain('3\ttools');
  });

  it('negative control: fails for an advisory that was in the other lockfile only', () => {
    const { status, output } = run({ '.': [[1], []], tools: [[], [1]] });

    expect(status).toBe(1);
    expect(output).toContain('1\ttools\thigh');
  });
});
