/**
 * Runs ssot-contracts on the design of this repository (ssot.config.yaml, ssot/) or on a copy of it with one change, for the tests that check what
 * `validate` and `generate` report. The Leaves read src/ and test/ of the working directory, so every run has the repository as its working
 * directory and only the root (`--root`) of the Contracts and Instances differs. The root holds cli-contract.yaml, which the configuration binds.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const repoRoot = join(import.meta.dirname, '..', '..');
const bin = join(repoRoot, 'node_modules', '.bin', 'ssot-contracts');

export interface Violation {
  contract: string;
  instance: string;
  kind: string;
  severity: string;
  behavior?: string;
  reason: string;
}

export interface ValidateReport {
  valid: boolean;
  summary: { errors: number; instances: number; schemaViolations: number; identityViolations: number; relationViolations: number };
  violations: Violation[];
}

export function ssot(args: string[], root = repoRoot): { status: number | null; stdout: string; stderr: string } {
  const result = spawnSync(bin, [...args, '--root', root], { cwd: repoRoot, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

export function validateReport(root = repoRoot): { status: number | null; report: ValidateReport } {
  const result = ssot(['validate'], root);
  return { status: result.status, report: JSON.parse(result.stdout) as ValidateReport };
}

/** A project directory with the configuration, Contracts, Leaves, Renderer Contracts and Instances of the repository, changed by `change(directory)`. */
export function project(change: (directory: string) => void = () => {}): string {
  const directory = mkdtempSync(join(tmpdir(), 'speckeeper-ssot-'));
  cpSync(join(repoRoot, 'ssot'), join(directory, 'ssot'), { recursive: true });
  cpSync(join(repoRoot, 'ssot.config.yaml'), join(directory, 'ssot.config.yaml'));
  cpSync(join(repoRoot, 'cli-contract.yaml'), join(directory, 'cli-contract.yaml'));
  cpSync(join(repoRoot, 'test'), join(directory, 'test'), { recursive: true });
  symlinkSync(join(repoRoot, 'node_modules'), join(directory, 'node_modules'));
  change(directory);
  return directory;
}

/** Replaces the text `find` (which must occur) in a file of the project. */
export function replaceInFile(directory: string, path: string, find: string, replacement: string): void {
  const file = join(directory, path);
  const text = readFileSync(file, 'utf8');
  if (!text.includes(find)) throw new Error(`${path} does not contain: ${find}`);
  writeFileSync(file, text.replace(find, replacement));
}
