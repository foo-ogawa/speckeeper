/**
 * What the test results of an entry of `results` are of: the commit, the artifact or the state of the requirements that a file beside them names, for `testedCommit`,
 * `testedArtifact` and `testedState` of the entry. Results of another commit, artifact or state, and results of which nothing tells it, count as no result.
 *
 * It tells whether the results are of what is checked. It does not tell whether the artifact was built from the sources, nor who wrote the file
 * beside the results: the job that ran the tests writes both.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { posix, resolve } from 'node:path';
import type { SsotIssueCode } from './ssot-issues.js';
import { projectPath } from './ssot-names.js';
import type { TestResultFiles } from './ssot-specs.js';

/** The commit that is checked out, and the changes that are not committed */
// @implements COVER-14
export interface WorkingTree {
  /** The full hash of HEAD; absent without a repository or a commit */
  head?: string;
  /** The paths of the changed, staged and new files (those that git ignores aside), relative to the root of the repository */
  changes: string[];
}

/**
 * The working tree of the repository of the folder. `except` are paths, relative to the folder, whose changes are none: the files that a run of the
 * tests writes.
 */
// @implements COVER-14
export function readWorkingTree(rootDir: string, except: readonly string[]): WorkingTree {
  const git = (...args: string[]): string => execFileSync('git', args, { cwd: rootDir, encoding: 'utf-8', maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'pipe'] });
  let status: string;
  try {
    // No setting of a user or of the repository hides a change: of a submodule (`diff.ignoreSubmodules`, `ignore` of .gitmodules), of a new file
    // (`status.showUntrackedFiles`) or by a monitor of the files (`core.fsmonitor`). `core.fileMode` is left: it says what the file system can hold.
    status = git('-c', 'core.fsmonitor=false', 'status', '--porcelain=v2', '--branch', '-z', '--untracked-files=all', '--ignore-submodules=none');
  } catch {
    return { changes: [] };
  }
  const tree: WorkingTree = { changes: [] };
  const entries = status.split('\0');
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i]!;
    const oid = /^# branch\.oid ([0-9a-f]+)$/.exec(entry)?.[1];
    if (oid !== undefined) tree.head = oid;
    // the number of the fields before the path: of a changed file (1), a moved one (2, with its old path in the next entry), one in conflict (u) and a new one (?)
    const fields = { 1: 8, 2: 9, u: 10, '?': 1 }[entry[0] ?? ''];
    if (fields === undefined) continue;
    tree.changes.push(entry.split(' ').slice(fields).join(' '));
    if (entry[0] === '2') i++;
  }
  if (tree.changes.length > 0) {
    // the paths of git are relative to the root of the repository, of which the folder may be a part
    const folder = git('rev-parse', '--show-prefix').replace(/\n$/, '');
    const written = new Set(except.map((path) => posix.join(folder, projectPath(rootDir, resolve(rootDir, path)))));
    tree.changes = tree.changes.filter((path) => !written.has(path));
  }
  return tree;
}

/** The states of the requirements when the tests of an entry ran, as `check --format json` wrote them */
// @implements EVIDENCE-3
export interface TestedState {
  file: string;
  /** The requirements whose state is now what it was then: the results count for these */
  current: ReadonlySet<string>;
  /** The blocks of a requirement then, with their hashes: only for the names of what changed since */
  blocks: (requirement: string) => Record<string, string> | undefined;
}

/** The part of the output of `check --format json` that holds the states */
// @implements EVIDENCE-3
interface WrittenStates {
  verification?: { blocks?: { block: string; hash: string }[]; requirements?: { id: string; state: { test: string } | null; blocks: number[] }[] };
}

/** The states in the file `testedState` of an entry, compared with those of now (`states`, the value for the tests of each requirement), or the failure of a file that holds none */
// @implements EVIDENCE-3
export function readTestedState(rootDir: string, file: string, results: string, states: ReadonlyMap<string, string>): TestedState | { code: SsotIssueCode; message: string } {
  const unknown = (reason: string) => ({ code: 'RESULT-009', message: `Nothing tells what the results of ${results} are of (${reason}): they count as no result` }) as const;
  let written: WrittenStates['verification'];
  try {
    written = (JSON.parse(readFileSync(resolve(rootDir, file), 'utf-8')) as WrittenStates).verification;
  } catch {
    return unknown(`${file} cannot be read as the output of check --format json`);
  }
  const requirements = new Map((written?.requirements ?? []).map((requirement) => [requirement.id, requirement]));
  if (requirements.size === 0) return unknown(`${file} holds the state of no requirement`);
  return {
    file,
    current: new Set([...states].filter(([id, state]) => requirements.get(id)?.state?.test === state).map(([id]) => id)),
    blocks: (id) => {
      const of = requirements.get(id);
      return of === undefined ? undefined : Object.fromEntries(of.blocks.flatMap((index) => { const at = written!.blocks?.[index]; return at === undefined ? [] : [[at.block, at.hash]]; }));
    },
  };
}

// @implements COVER-14
const COMMIT = /^([0-9a-f]{40}|[0-9a-f]{64})$/i;
/** A sha256, alone or as `sha256sum` writes it with the name of the file */
// @implements COVER-14
const SHA256 = /^([0-9a-f]{64})(?: [ *].+)?$/i;
// @implements COVER-14
const LISTED_CHANGES = 5;
// @implements COVER-14
const short = (hash: string): string => hash.slice(0, 12);

/** Why the results of an entry count as none: the code and the message of the failure, or undefined for results that are of what is checked */
// @implements COVER-14
export function targetProblem(rootDir: string, entry: TestResultFiles, tree: () => WorkingTree): { code: SsotIssueCode; message: string } | undefined {
  const results = `the results of ${entry.file}`;
  const other = (what: string) => ({ code: 'RESULT-008', message: `The results of ${entry.file} are of ${what}: they count as no result` }) as const;
  const unknown = (reason: string) => ({ code: 'RESULT-009', message: `Nothing tells what ${results} are of (${reason}): they count as no result` }) as const;
  const { testedCommit, testedArtifact } = entry;
  if (testedCommit !== undefined) {
    const named = readHash(rootDir, testedCommit, COMMIT, 'commit');
    if ('reason' in named) return unknown(named.reason);
    const { head, changes } = tree();
    if (head === undefined) return unknown('the repository has no commit');
    if (named.hash !== head) return other(`the commit ${short(named.hash)} (${testedCommit}), and HEAD is ${short(head)}`);
    if (changes.length > 0) {
      const listed = changes.slice(0, LISTED_CHANGES).join(', ') + (changes.length > LISTED_CHANGES ? ` and ${changes.length - LISTED_CHANGES} more` : '');
      return { code: 'RESULT-010', message: `The results of ${entry.file} are of no commit, as the working tree has changes that are not committed (${listed}): they count as no result` };
    }
  }
  if (testedArtifact !== undefined) {
    const named = readHash(rootDir, testedArtifact.sha256, SHA256, 'sha256');
    if ('reason' in named) return unknown(named.reason);
    let artifact: string;
    try {
      artifact = createHash('sha256').update(readFileSync(resolve(rootDir, testedArtifact.file))).digest('hex');
    } catch {
      return unknown(`${testedArtifact.file} cannot be read`);
    }
    if (named.hash !== artifact) return other(`an artifact with the sha256 ${short(named.hash)} (${testedArtifact.sha256}), and that of ${testedArtifact.file} is ${short(artifact)}`);
  }
  return undefined;
}

/** The hash of the one line of a file beside the results */
// @implements COVER-14
function readHash(rootDir: string, path: string, form: RegExp, what: string): { hash: string } | { reason: string } {
  let text: string;
  try {
    text = readFileSync(resolve(rootDir, path), 'utf-8');
  } catch {
    return { reason: `${path} cannot be read` };
  }
  const hash = form.exec(text.trim())?.[1];
  return hash === undefined ? { reason: `${path} holds no ${what}` } : { hash: hash.toLowerCase() };
}
