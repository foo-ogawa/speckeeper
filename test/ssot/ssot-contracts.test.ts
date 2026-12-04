/**
 * The self-check of speckeeper by ssot-contracts (ssot/README.md).
 *
 * Test design (RULE-WORKER-16):
 *  - Question 1: do the committed Instances (ssot/instances) say what design/ says? Source: the Instances are generated from design/ by ssot/convert.mjs,
 *    and a hand edit or a forgotten conversion would let `validate` check a state that is not the design. Method: convert design/ now and compare every file
 *    with the committed one. Criterion: equal. Negative control: another design gives other Instances.
 *  - Question 2: does `ssot-contracts validate` fail the run for a violation that `speckeeper lint` failed it for? Source: issue 157 (the CI step replaces
 *    `speckeeper lint`). Method: the unchanged design passes (exit code 0), and the same design with one error-severity violation (REL-A001 `to` equal to `from`,
 *    the check relation-from-to-different) fails (exit code 1) with a violation of the Behavior relationFromToDifferent for REL-A001.
 *  - Question 3: does the list of models that the documents show (ssot/models/model-summary.yaml, kept by hand) follow the registered models? Source: the
 *    `models` embed read the registration (design/_models/index.ts) directly, and the list must not drift from it. Method: compare both. Negative control: a
 *    changed field is reported.
 *  - Question 4: are the files that `generate` writes (ssot/generated) what the Renderer Contracts produce now? Method: `generate --check` exits with 0.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { parseAllDocuments } from 'yaml';
// @ts-expect-error ssot/convert.mjs is a script without type declarations.
import { convertDesign } from '../../ssot/convert.mjs';
import { allModels } from '../../design/_models/index.ts';

const repoRoot = join(import.meta.dirname, '..', '..');
const bin = join(repoRoot, 'node_modules', '.bin', 'ssot-contracts');

interface Report {
  valid: boolean;
  summary: { errors: number; instances: number; schemaViolations: number; identityViolations: number; relationViolations: number };
  violations: { instance: string; behavior?: string; severity: string }[];
}

/** Runs ssot-contracts with the repository as the working directory (the Leaves read src/, test/ and cli-contract.yaml from it). */
function ssot(args: string[], root = repoRoot) {
  const result = spawnSync(bin, [...args, '--root', root], { cwd: repoRoot, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function validateReport(root = repoRoot): { status: number | null; report: Report } {
  const result = ssot(['validate'], root);
  return { status: result.status, report: JSON.parse(result.stdout) as Report };
}

/** A project directory with the Contracts, Leaves and configuration of the repository and the Instances converted from `design`. */
function project(design: (dir: string) => void): string {
  const dir = mkdtempSync(join(tmpdir(), 'speckeeper-ssot-'));
  for (const name of ['contracts', 'leaves', 'models', 'renderers']) cpSync(join(repoRoot, 'ssot', name), join(dir, 'ssot', name), { recursive: true });
  cpSync(join(repoRoot, 'ssot.config.yaml'), join(dir, 'ssot.config.yaml'));
  cpSync(join(repoRoot, 'design'), join(dir, 'design'), { recursive: true });
  symlinkSync(join(repoRoot, 'node_modules'), join(dir, 'node_modules'));
  design(dir);
  mkdirSync(join(dir, 'ssot', 'instances'), { recursive: true });
  for (const [path, text] of convertDesign(dir) as Map<string, string>) writeFileSync(join(dir, 'ssot', path), text);
  return dir;
}

const mutateRelation = (dir: string): void => {
  const file = join(dir, 'design', 'architecture.yaml');
  const text = readFileSync(file, 'utf8');
  const changed = text.replace('        from: CONT-001\n        to: CONT-004\n        label: calls\n        technology: function call', '        from: CONT-001\n        to: CONT-001\n        label: calls\n        technology: function call');
  expect(changed).not.toBe(text);
  writeFileSync(file, changed);
};

describe('the committed Instances are what design/ converts to', { timeout: 120_000 }, () => {
  it('every file of ssot/instances equals the conversion of design/, and no other file is there', () => {
    const fresh = convertDesign(repoRoot) as Map<string, string>;
    const committed = readdirSync(join(repoRoot, 'ssot', 'instances')).map((name) => `instances/${name}`).sort();
    expect(committed).toEqual([...fresh.keys()].sort());
    for (const [path, text] of fresh) expect(readFileSync(join(repoRoot, 'ssot', path), 'utf8'), path).toBe(text);
  });

  it('negative control: another design gives other Instances', () => {
    const dir = project(mutateRelation);
    const changed = convertDesign(dir) as Map<string, string>;
    const fresh = convertDesign(repoRoot) as Map<string, string>;
    expect(changed.get('instances/relation.yaml')).not.toBe(fresh.get('instances/relation.yaml'));
    expect(changed.get('instances/usecase.yaml')).toBe(fresh.get('instances/usecase.yaml'));
  });
});

describe('ssot-contracts validate gives the result of speckeeper lint, check and check --coverage', { timeout: 120_000 }, () => {
  it('the design of this repository passes (exit code 0, no schema, identity, relation violation, no error)', () => {
    const { status, report } = validateReport();
    expect(status).toBe(0);
    expect(report.valid).toBe(true);
    expect(report.summary.errors).toBe(0);
    expect(report.summary.schemaViolations + report.summary.identityViolations + report.summary.relationViolations).toBe(0);
    expect(report.summary.instances).toBeGreaterThan(250);
  });

  it('negative control: a relation whose to equals its from fails the run with the violation of relationFromToDifferent', () => {
    const dir = project(() => {});
    expect(validateReport(dir).status).toBe(0);
    const mutated = project(mutateRelation);
    const { status, report } = validateReport(mutated);
    expect(status).toBe(1);
    expect(report.violations.filter((v) => v.severity === 'error').map((v) => [v.instance, v.behavior])).toEqual([['REL-A001', 'relationFromToDifferent']]);
  });
});

/** The list of models as the documents show it, in the registered order. */
function registeredModels() {
  return allModels.map((model) => ({
    id: model.id,
    name: model.name,
    idPrefix: model.idPrefix,
    ...(model.level === undefined ? {} : { level: model.level }),
    description: model.description || '',
    externalSsotType: model.externalSsotType || '',
    hasLint: (model as any).lintRules?.length > 0,
    hasExporter: (model as any).exporters?.length > 0,
    hasExternalChecker: !!(model as any).externalChecker,
    hasCoverageChecker: !!(model as any).coverageChecker,
  }));
}

function summaries(): Record<string, unknown>[] {
  return parseAllDocuments(readFileSync(join(repoRoot, 'ssot', 'models', 'model-summary.yaml'), 'utf8')).map((d) => d.toJSON() as Record<string, unknown>);
}

/** The fields in which the list differs from the registration, as `<model>.<field>`. */
function drift(list: Record<string, unknown>[], registered: Record<string, unknown>[]): string[] {
  const differences: string[] = [];
  if (list.length !== registered.length) differences.push(`count ${list.length} / ${registered.length}`);
  registered.forEach((model, index) => {
    for (const key of new Set([...Object.keys(model), ...Object.keys(list[index] ?? {})])) {
      if (model[key] !== list[index]?.[key]) differences.push(`${String(model['id'])}.${key}`);
    }
  });
  return differences;
}

describe('the list of models in the documents follows the registered models', () => {
  it('ssot/models/model-summary.yaml equals the registration of design/_models', () => {
    expect(drift(summaries(), registeredModels())).toEqual([]);
  });

  it('negative control: a changed field, a missing model and a different order are reported', () => {
    const list = summaries();
    expect(drift([{ ...list[0], hasLint: !list[0]?.['hasLint'] }, ...list.slice(1)], registeredModels())).toEqual(['functional-requirement.hasLint']);
    expect(drift(list.slice(1), registeredModels()).length).toBeGreaterThan(0);
    expect(drift([list[1] ?? {}, list[0] ?? {}, ...list.slice(2)], registeredModels()).length).toBeGreaterThan(0);
  });
});

describe('the files ssot-contracts generate writes are up to date', { timeout: 120_000 }, () => {
  it('generate --check reports no difference', () => {
    const result = ssot(['generate', '--check']);
    expect(result.status).toBe(0);
    const files = (JSON.parse(result.stdout) as { files: { path: string; status: string }[] }).files;
    expect(files).toHaveLength(9);
    expect(files.map((f) => f.status)).toEqual(Array(9).fill('unchanged'));
  });
});
