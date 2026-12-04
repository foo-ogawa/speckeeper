/**
 * Readers for the declared design and contract data, shared by the tests in this
 * directory. Every value is read from a declared source — the Instances of the
 * design (ssot/instances), cli-contract.yaml, artifact-contracts.yaml — so the tests never carry a second
 * copy of a fact that lives somewhere else.
 */
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse as parseYaml, parseAllDocuments } from 'yaml';
import { globSync } from '../../src/utils/glob.js';

export const repoRoot = join(import.meta.dirname, '..', '..');

export interface AcceptanceCriterion {
  id: string;
  description: string;
  verificationMethod?: string;
}

export interface RequirementSpec {
  id: string;
  description: string;
  acceptanceCriteria?: AcceptanceCriterion[];
}

/** The Instances of one model of the design: the documents of ssot/instances/<model>.yaml, in the order of the file. */
export function instancesOf<T>(model: string): T[] {
  const text = readFileSync(join(repoRoot, 'ssot', 'instances', `${model}.yaml`), 'utf-8');
  return parseAllDocuments(text).map((document) => document.toJSON() as T);
}

/** Every model that carries acceptance criteria */
const REQUIREMENT_MODEL_IDS = ['functional-requirement', 'nonfunctional-requirement', 'constraint'];

export function requirementSpecs(): RequirementSpec[] {
  return REQUIREMENT_MODEL_IDS.flatMap((modelId) => instancesOf<RequirementSpec>(modelId));
}

export function requirement(id: string): RequirementSpec {
  const found = requirementSpecs().find((spec) => spec.id === id);
  if (!found) throw new Error(`Requirement ${id} is not defined in ssot/instances/`);
  return found;
}

export function acceptanceCriterion(id: string): AcceptanceCriterion {
  for (const spec of requirementSpecs()) {
    const found = spec.acceptanceCriteria?.find((ac) => ac.id === id);
    if (found) return found;
  }
  throw new Error(`Acceptance criterion ${id} is not defined in ssot/instances/`);
}

/**
 * The comma-separated lists a requirement spells out in parentheses, in order.
 * `"... command (lint, check)"` yields `[['lint', 'check']]`.
 * Throws when the text carries no list, so a reworded requirement fails loudly
 * instead of silently narrowing what a test checks.
 */
export function parenthesisedLists(text: string): string[][] {
  const lists = [...text.matchAll(/\(([^)]*)\)/g)].map((match) =>
    match[1]
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  );
  if (lists.length === 0) throw new Error(`No parenthesised list in: ${text}`);
  return lists;
}

export function contractCommandNames(): string[] {
  const contract = parseYaml(readFileSync(join(repoRoot, 'cli-contract.yaml'), 'utf-8')) as {
    command_sets: Record<string, { commands: Record<string, unknown> }>;
  };
  return Object.values(contract.command_sets).flatMap((set) => Object.keys(set.commands));
}

export interface CommandSpec {
  id: string;
  name: string;
}

export interface TestRefSpec {
  id: string;
  source: { path: string };
  implementsCommand?: string;
}

export function cliCommandSpecs(): CommandSpec[] {
  return instancesOf<CommandSpec>('cli-command');
}

export function testRefSpecs(): TestRefSpec[] {
  return instancesOf<TestRefSpec>('test-ref');
}

/** Repo-relative paths of the files a declared artifact class covers. */
export function artifactFiles(artifactId: string): string[] {
  const contracts = parseYaml(readFileSync(join(repoRoot, 'artifact-contracts.yaml'), 'utf-8')) as {
    artifacts: Record<string, { path_patterns: string[]; exclude_patterns?: string[] }>;
  };
  const artifact = contracts.artifacts[artifactId];
  if (!artifact) throw new Error(`No artifact "${artifactId}" in artifact-contracts.yaml`);

  return repoFiles(artifact.path_patterns, artifact.exclude_patterns ?? []);
}

/** Repo-relative paths of the files (not directories) the patterns match. */
export function repoFiles(patterns: string[], ignore: string[]): string[] {
  const paths = new Set(patterns.flatMap(pattern => globSync(pattern, { cwd: repoRoot, ignore })));
  return [...paths].filter(path => statSync(join(repoRoot, path)).isFile()).sort();
}
