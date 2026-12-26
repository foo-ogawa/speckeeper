/**
 * Which code changed of what a requirement rests on, since an audit approved it: the evidence holds one value for all of it, so the content of the commit that the
 * evidence names is read again in the same way as that of now, and the two are compared. It decides nothing: whether a requirement lacks something is told by the
 * values alone (src/review/conformance.ts), and without the commit (a shallow clone, a squashed branch) the failure says only that the code changed.
 */
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, sep } from 'node:path';
import { compareStrings } from '../core/model.js';
import { checkSsotInventory } from '../core/ssot-inventory.js';
import { loadSsotSpecs } from '../core/ssot-specs.js';
import { loadConfig } from '../utils/config-loader.js';
import type { EvidenceState } from './evidence.js';
import { readStates, type ProjectStates, type StateSources, type WayStep } from './state.js';

/** A block of code that a requirement rests on and that differs between two states */
// @implements CONFORM-5
export interface ChangedBlock {
  /** `<file>#<name>` */
  unit: string;
  change: 'changed' | 'added' | 'removed';
  from: string | null;
  to: string | null;
  /** The way from the block to the requirement, of now or, for a block that is gone, of the approved state */
  way: WayStep[];
}

// @implements CONFORM-5
export interface ChangedCode {
  changes: ChangedBlock[];
  /** The versions of typescript of the lock file, when they differ: another version may tell other callees of the same code */
  typescript?: { from: string; to: string };
}

/** A requirement of now, with the approved state that it is compared with */
// @implements CONFORM-5
interface Compared {
  id: string;
  sources: StateSources;
  approved: { commit?: string | undefined; state: EvidenceState };
}

// @implements CONFORM-5
interface At {
  rootDir: string;
  /** The absolute path of the file of the settings */
  configFile: string | undefined;
}

/**
 * The changed code of each requirement, by its ID. A requirement is left out when nothing tells it: the evidence names no commit, the commit is not there, or it holds another content than
 * what was approved (the evidence was written before its commit)
 */
// @implements CONFORM-5
export async function changedCode(requirements: readonly Compared[], at: At): Promise<Map<string, ChangedCode>> {
  const found = new Map<string, ChangedCode>();
  const byCommit = new Map<string, Compared[]>();
  for (const each of requirements) if (each.approved.commit !== undefined) byCommit.set(each.approved.commit, [...(byCommit.get(each.approved.commit) ?? []), each]);
  for (const [commit, compared] of byCommit) {
    const past = await statesAt(commit, at);
    if (past === undefined) continue;
    const now = typescriptIn(at.rootDir);
    const typescript = past.typescript !== undefined && now !== undefined && past.typescript !== now ? { from: past.typescript, to: now } : undefined;
    for (const { id, sources, approved } of compared) {
      const before = past.states.sources.get(id);
      // with another version of typescript the code of the approved state may be told otherwise today
      if (before === undefined || (typescript === undefined && past.states.states.get(id)!.premises.code !== (approved.state.premises.code ?? null))) continue;
      found.set(id, { changes: differences(before, sources), ...(typescript === undefined ? {} : { typescript }) });
    }
  }
  return found;
}

/** The blocks that differ: first those that are reached without a widened place, then by the length of the way */
// @implements CONFORM-5
function differences(before: StateSources, now: StateSources): ChangedBlock[] {
  const [old, current] = [before.code.units(), now.code.units()];
  const changes = [...new Set([...old.keys(), ...current.keys()])].flatMap((unit): ChangedBlock[] => {
    const [from, to] = [old.get(unit) ?? null, current.get(unit) ?? null];
    if (from === to) return [];
    return [{ unit, change: from === null ? 'added' : to === null ? 'removed' : 'changed', from, to, way: (to === null ? before : now).code.way(unit) }];
  });
  const widened = ({ way }: ChangedBlock): number => (way.some((step) => step.widened !== undefined) ? 1 : 0);
  return changes.sort((a, b) => widened(a) - widened(b) || a.way.length - b.way.length || compareStrings(a.unit, b.unit));
}

/** The line of a changed block for a message: `src/b.ts:4 add (DS-2) (changed) <- src/a.ts:4 total (DS-1) <- FR-1` */
// @implements CONFORM-5
export function describeWay({ change, way }: ChangedBlock, id: string): string {
  const said = ({ place, name }: WayStep): string => (name === undefined ? place : `${place} ${name}`);
  const steps = way.map((step, index) => {
    if (index === 0) return `${said(step)} (${change})`;
    return step.widened === undefined ? said(step) : `widened: ${step.widened.by}, ${said({ ...step, place: `${step.widened.file}:${step.widened.line}` })}`;
  });
  return [...steps, id].join(' <- ');
}

/** The states of the project as a commit has it, read in a folder of its own that is taken away again; undefined when the commit cannot be read */
// @implements CONFORM-5
async function statesAt(commit: string, { rootDir, configFile }: At): Promise<{ states: ProjectStates; typescript: string | undefined } | undefined> {
  const folder = realpathSync(mkdtempSync(join(tmpdir(), 'speckeeper-commit-')));
  try {
    if (!writeCommit(commit, rootDir, folder)) return undefined;
    const config = await loadConfig(configFile === undefined ? undefined : relative(rootDir, configFile), folder);
    const specs = await loadSsotSpecs(folder, config.ssot!);
    const states = await readStates(specs, await checkSsotInventory(specs, folder, config.ssot!, config.configFile), { rootDir: folder, settings: config.ssot! });
    return { states, typescript: typescriptIn(folder) };
  } catch {
    // a commit of before the settings, or one that this version of speckeeper does not read
    return undefined;
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** Writes the files of a commit below `rootDir` into a folder, as a repository of its own with the packages that are installed; false when the commit is not there */
// @implements CONFORM-5
function writeCommit(commit: string, rootDir: string, folder: string): boolean {
  const git = (cwd: string, args: string[], input?: string): Buffer =>
    execFileSync('git', ['-c', 'core.autocrlf=false', '-c', 'core.safecrlf=false', ...args], { cwd, maxBuffer: 1 << 30, stdio: ['pipe', 'pipe', 'ignore'], ...(input === undefined ? {} : { input }) });
  let listing: string;
  try {
    listing = git(rootDir, ['ls-tree', '-r', '-z', commit]).toString('utf-8');
  } catch {
    return false;
  }
  // `<mode> blob <object>\t<path>`, without the submodules and the symbolic links, which the check does not read either
  const files = listing.split('\0').flatMap((entry) => {
    const [, mode, object, path] = /^(100\d{3}) blob ([0-9a-f]+)\t(.+)$/s.exec(entry) ?? [];
    return path === undefined ? [] : [{ mode: mode!, object: object!, path }];
  });
  const contents = git(rootDir, ['cat-file', '--batch'], files.map(({ object }) => `${object}\n`).join(''));
  let at = 0;
  for (const { mode, path } of files) {
    // `<object> blob <size>\n<content>\n`
    const head = contents.indexOf(10, at);
    const size = Number(contents.toString('utf-8', at, head).split(' ')[2]);
    const target = join(folder, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, contents.subarray(head + 1, head + 1 + size));
    if (mode === '100755') chmodSync(target, 0o755);
    at = head + 1 + size + 1;
  }
  git(folder, ['init', '-q']);
  git(folder, ['add', '-A', '-f']);
  for (const { path } of files) {
    const packages = join(dirname(path), 'node_modules');
    if (basename(path) === 'package.json' && existsSync(join(rootDir, packages))) linkPackages(join(rootDir, packages), join(folder, packages), { from: realpathSync(rootDir), to: folder });
  }
  return true;
}

/**
 * Links the packages that are installed. One that is itself a link to a folder of the project (a workspace) is linked to that folder of the commit: the code of now would be read in its place, and no
 * change of it be found
 */
// @implements CONFORM-5
function linkPackages(source: string, target: string, project: { from: string; to: string }): void {
  mkdirSync(target, { recursive: true });
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const [from, to] = [join(source, entry.name), join(target, entry.name)];
    if (entry.name.startsWith('@') && entry.isDirectory()) {
      linkPackages(from, to, project);
      continue;
    }
    const real = entry.isSymbolicLink() && existsSync(from) ? realpathSync(from) : from;
    const own = relative(project.from, real);
    const isOwn = entry.isSymbolicLink() && !own.startsWith('..') && !own.split(sep).includes('node_modules');
    symlinkSync(isOwn ? join(project.to, own) : from, to);
  }
}

/** The version of typescript that the lock file of a project has */
// @implements CONFORM-5
function typescriptIn(rootDir: string): string | undefined {
  const path = join(rootDir, 'package-lock.json');
  if (!existsSync(path)) return undefined;
  return (JSON.parse(readFileSync(path, 'utf-8')) as { packages?: Record<string, { version?: string }> }).packages?.['node_modules/typescript']?.version;
}
