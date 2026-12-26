/**
 * What the baseline tests (test/cli-baseline.test.ts, test/ssot/ssot-baseline.test.ts) share: running the CLI (dist/speckeeper.bundle.mjs),
 * normalising what differs between machines and releases (absolute paths, times, the version, stack traces), and comparing with the records
 * under test/fixtures. The records are written only when UPDATE_BASELINE=1.
 */
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';

export const repoRoot = realpathSync(join(import.meta.dirname, '..', '..'));
export const bundle = join(repoRoot, 'dist', 'speckeeper.bundle.mjs');
export const updating = process.env['UPDATE_BASELINE'] === '1';

const version = (JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8')) as { version: string }).version;
const versionPattern = new RegExp(`(?<![\\d.])${version.replaceAll('.', '\\.')}(?!\\d)`, 'g');

/** A temporary directory without symbolic links in its path (that of macOS is reached through one), with an empty HOME inside. */
export function temporaryBase(): string {
  const base = realpathSync(mkdtempSync(join(tmpdir(), 'speckeeper-baseline-')));
  mkdirSync(join(base, 'home'));
  return base;
}

export interface Run {
  exit: number | null;
  stdout: string;
  stderr: string;
}

/**
 * Runs the CLI. The environment holds no credentials, and CI=1 makes `review` with the claude adapter skip judging instead of using a
 * local login, so no run reaches the network.
 */
export function runCli(args: string[], options: { base: string; cwd: string; stdin?: string; env?: Record<string, string>; bin?: string }): Promise<Run> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [options.bin ?? bundle, ...args], {
      cwd: options.cwd,
      env: {
        PATH: process.env['PATH'],
        HOME: join(options.base, 'home'),
        TMPDIR: options.base,
        FORCE_COLOR: '0',
        NODE_NO_WARNINGS: '1',
        CI: '1',
        ...options.env,
      },
      timeout: 60_000,
    });
    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];
    child.stdout.on('data', (chunk: Buffer) => stdout.push(chunk));
    child.stderr.on('data', (chunk: Buffer) => stderr.push(chunk));
    child.on('error', reject);
    child.on('close', (exit) => resolve({ exit, stdout: Buffer.concat(stdout).toString('utf8'), stderr: Buffer.concat(stderr).toString('utf8') }));
    child.stdin.on('error', () => {}); // a command that ends without reading its input
    child.stdin.end(options.stdin ?? '');
  });
}

/** Replaces the absolute paths (the longest first), the version of the package and the times. */
export function normalize(text: string, paths: [path: string, name: string][]): string {
  let result = text;
  for (const [path, name] of [...paths, [repoRoot, '<REPO>'] as const].sort((a, b) => b[0].length - a[0].length)) result = result.replaceAll(path, name);
  return result.replace(versionPattern, '<VERSION>').replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z/g, '<TIME>');
}

/** The frames of a stack trace name the built file and its lines, which differ with every build. */
export function withoutStack(text: string): string {
  return text.replace(/^\s+(at |\.\.\. \d+ lines matching cause stack trace).*\n/gm, '');
}

export const digest = (text: string): string => `sha256:${createHash('sha256').update(text).digest('hex')} (${text.split('\n').length} lines)`;

/** The lines of a text, or its digest when it is longer than `limit` characters. */
export function recorded(text: string, limit: number): string[] | string {
  if (text.length > limit) return digest(text);
  return text === '' ? [] : text.split('\n');
}

/** The files under `directory` (node_modules aside) with their content, by their path relative to it. */
export function tree(directory: string): Map<string, string> {
  const files = new Map<string, string>();
  const walk = (at: string): void => {
    for (const entry of readdirSync(at, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      if (entry.name === 'node_modules') continue;
      const path = join(at, entry.name);
      if (entry.isDirectory()) walk(path);
      else files.set(relative(directory, path), readFileSync(path, 'utf8'));
    }
  };
  walk(directory);
  return files;
}

/** The record of one JSON file: an object whose keys are the names of the cases. */
export function recordFile(path: string) {
  const stored: Record<string, unknown> = existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>) : {};
  const collected = new Map<string, unknown>();
  return {
    names: (): string[] => Object.keys(stored),
    /** What the record holds for the case; when updating, `actual` becomes the record. */
    expected(name: string, actual: unknown): unknown {
      if (!updating) return stored[name];
      collected.set(name, actual);
      return actual;
    },
    /** When updating, writes the cases of `names` in their order (a case that did not run keeps its record). */
    write(names: string[]): void {
      if (!updating) return;
      const next = Object.fromEntries(names.map((name) => [name, collected.get(name) ?? stored[name]]));
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, `${JSON.stringify(next, null, 2)}\n`);
    },
  };
}
