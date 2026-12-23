/**
 * The design of speckeeper is written in ssot-contracts (ssot/README.md): the Instances in ssot/instances are the source of truth, `validate` checks
 * them, and `generate` writes docs/design, docs/directory-entries.md, specs/ and the sections of the other documents.
 *
 * Test design (RULE-WORKER-16):
 *  - Question 1: does `ssot-contracts validate` fail the run for a violation that `speckeeper lint` failed it for? Source: the CI step that replaces
 *    `speckeeper lint`. Method: the design passes (exit code 0), and the same design with one error-severity violation (REL-A001 `to` equal to `from`,
 *    the check relation-from-to-different) fails (exit code 1) with a violation of the Behavior relationFromToDifferent for REL-A001.
 *  - Question 2: are the Instances, which are edited by hand, kept consistent? Sources: the aggregate Instance (the IDs of every model) is generated
 *    from the Instances; an Instance that it does not list makes the regenerated aggregate differ (CI compares them), and a relation held in two forms that disagree is a violation. Method: each is introduced
 *    into a copy of the design and the check that guards it fails; the unchanged copy passes.
 *  - Question 3: does the list of models that the documents show (ssot/models/model-summary.yaml, kept by hand) follow what the Contracts define?
 *    Method: derive the level and the kinds of checks of each model from its resolved Contract and compare. Negative control: a changed field is reported.
 *  - Question 4: are the files that `generate` writes up to date, and does every entity Instance have the file of its JSON Schema? Method:
 *    `generate --check` exits with 0; the bindings are compared with the entity Instances. Negative control: an entity Instance without a binding is reported.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { parse, parseAllDocuments, stringify } from 'yaml';
// @ts-expect-error ssot/aggregate.mjs is a script without type declarations.
import { aggregate } from '../../ssot/aggregate.mjs';
import { project, repoRoot, replaceInFile, ssot, validateReport } from '../support/ssot-project.ts';

const config = (): { instances: { files: string[]; contract: string }[]; generate: { renderer: string; input: { contract: string; operation?: string }; output: string }[] } =>
  parse(readFileSync(join(repoRoot, 'ssot.config.yaml'), 'utf8'));

const errorsOf = (report: { violations: { severity: string; behavior?: string; instance: string; kind: string }[] }) =>
  report.violations.filter((v) => v.severity === 'error').map((v) => `${v.kind}:${v.behavior ?? ''}:${v.instance}`);

describe('ssot-contracts validate gives the result of speckeeper lint, check and check --coverage', { timeout: 180_000 }, () => {
  it('the design of this repository passes (exit code 0, no schema, identity, relation violation, no error)', () => {
    const { status, report } = validateReport();
    expect(status).toBe(0);
    expect(report.valid).toBe(true);
    expect(report.summary.errors).toBe(0);
    expect(report.summary.schemaViolations + report.summary.identityViolations + report.summary.relationViolations).toBe(0);
    expect(report.summary.instances).toBeGreaterThan(250);
  });

  it('negative control: a relation whose to equals its from fails the run with the violation of relationFromToDifferent', () => {
    expect(validateReport(project()).status).toBe(0);
    const mutated = project((directory) => replaceInFile(directory, 'ssot/instances/relation.yaml', 'from: CONT-001\nto: CONT-004', 'from: CONT-001\nto: CONT-001'));
    const { status, report } = validateReport(mutated);
    expect(status).toBe(1);
    expect(errorsOf(report)).toEqual(['invariant:relationFromToDifferent:REL-A001']);
  });
});

describe('the Instances, edited by hand, are kept consistent', { timeout: 180_000 }, () => {
  it('the aggregate Instance is what the Instances of the models give, and no Instance of a model is left out of it', () => {
    expect(readFileSync(join(repoRoot, 'ssot', 'models', 'design.yaml'), 'utf8')).toBe(aggregate(repoRoot));
  });

  it('negative control: an Instance that the aggregate Instance does not list makes the regenerated aggregate differ', () => {
    const added = project((directory) => {
      const file = join(directory, 'ssot', 'instances', 'term.yaml');
      const terms = readFileSync(file, 'utf8');
      const first = parseAllDocuments(terms)[0]!.toJSON() as { id: string };
      const copy = stringify({ ...first, id: 'TERM-NEW' }, { lineWidth: 0 });
      // The Instance is appended after the existing ones.
      replaceInFile(directory, 'ssot/instances/term.yaml', terms, `${terms}${terms.endsWith('\n') ? '' : '\n'}---\n${copy}`);
    });
    expect(aggregate(added)).not.toBe(readFileSync(join(added, 'ssot', 'models', 'design.yaml'), 'utf8'));
  });

  it('negative control: a relation whose two forms disagree fails the run with the violation of relationNotesAgree', () => {
    const edited = project((directory) =>
      replaceInFile(directory, 'ssot/instances/functional-requirement.yaml', 'relationNotes:\n  - type: satisfies\n    target: UC-001', 'relationNotes:\n  - type: satisfies\n    target: UC-002'),
    );
    const { status, report } = validateReport(edited);
    expect(status).toBe(1);
    expect(errorsOf(report)).toEqual(['invariant:relationNotesAgree:FR-100']);
  });
});

/** What the resolved Contract of a model says about it, as the list of models shows it. */
interface Resolved {
  schema: { properties: { level: { const?: string } } };
  behaviors: { name: string; kind: string; definedIn: { id: string } }[];
}

/** The behaviors that belong to the checks of external files (`check`), and the model whose coverage check each behavior is (`check --coverage`). */
const EXTERNAL_BEHAVIORS = new Set(['cmdSpecMatchesImplementation', 'testSourceHasNoError', 'testSourceHasNoWarning']);
const COVERAGE_OWNER: Record<string, string> = {
  functionalRequirementsImplementedByContainer: 'container',
  satisfiedByFunctionalRequirement: 'functional-requirement',
  documentedInArtifact: 'entity',
  testsCoverAcceptanceCriteria: 'test-ref',
};

/** The contract of each model of speckeeper, from the binding of its Instance file. */
function contractOfModels(): Map<string, string> {
  const models = new Map<string, string>();
  for (const binding of config().instances) {
    const match = /^ssot\/instances\/([a-z-]+)\.yaml$/.exec(binding.files[0] ?? '');
    if (match) models.set(match[1] as string, binding.contract.replace(/@.*$/, ''));
  }
  return models;
}

function resolve(contract: string): Resolved {
  return JSON.parse(ssot(['resolve', '--contract', contract]).stdout) as Resolved;
}

/** The fields of the list of models that the Contracts determine, compared with what the list says. */
function modelDrift(summaries: Record<string, unknown>[], contracts: Map<string, string>): string[] {
  const resolved = new Map([...contracts].map(([model, contract]) => [model, resolve(contract)]));
  const design = resolve('speckeeper.design');
  const owners = new Set<string>();
  for (const contract of [...resolved.values(), design]) {
    for (const behavior of contract.behaviors) if (COVERAGE_OWNER[behavior.name] !== undefined) owners.add(COVERAGE_OWNER[behavior.name] as string);
  }
  const differences: string[] = [];
  for (const summary of summaries) {
    const id = summary['id'] as string;
    const contract = resolved.get(id);
    if (contract === undefined) {
      differences.push(`${id}: no Contract is bound to the Instances of the model`);
      continue;
    }
    const own = contract.behaviors.filter((b) => b.kind === 'invariant' && b.definedIn.id !== 'speckeeper.element');
    const derived = {
      level: contract.schema.properties.level.const,
      hasLint: own.some((b) => !EXTERNAL_BEHAVIORS.has(b.name) && COVERAGE_OWNER[b.name] === undefined),
      hasExternalChecker: own.some((b) => EXTERNAL_BEHAVIORS.has(b.name)),
      hasCoverageChecker: owners.has(id),
    };
    for (const [key, value] of Object.entries(derived)) {
      if (summary[key] !== value) differences.push(`${id}: ${key} is ${String(summary[key])} in the list and ${String(value)} in the Contract`);
    }
  }
  return differences;
}

describe('the list of models in the documents follows the Contracts', { timeout: 180_000 }, () => {
  const summaries = (): Record<string, unknown>[] => parseAllDocuments(readFileSync(join(repoRoot, 'ssot', 'models', 'model-summary.yaml'), 'utf8')).map((d) => d.toJSON() as Record<string, unknown>);

  it('level and the kinds of checks of each model equal what its resolved Contract defines', () => {
    expect(modelDrift(summaries(), contractOfModels())).toEqual([]);
  });

  it('negative control: a changed field is reported', () => {
    const list = summaries();
    const changed = [{ ...list[0], hasLint: !list[0]?.['hasLint'] }, ...list.slice(1)];
    expect(modelDrift(changed, contractOfModels())).toEqual([`${String(list[0]?.['id'])}: hasLint is ${String(!list[0]?.['hasLint'])} in the list and ${String(list[0]?.['hasLint'])} in the Contract`]);
  });
});

describe('the files ssot-contracts generate writes are up to date', { timeout: 180_000 }, () => {
  it('generate --check reports no difference', () => {
    const result = ssot(['generate', '--check']);
    expect(result.status).toBe(0);
    const files = (JSON.parse(result.stdout) as { files: { path: string; status: string }[] }).files;
    expect(files).toHaveLength(config().generate.length);
    expect(files.filter((f) => f.status !== 'unchanged')).toEqual([]);
  });

  /** The entity IDs that have no binding writing specs/schemas/entities/<ID>.json (the bindings name the entities: one binding writes one file). */
  function entitiesWithoutBinding(entityIds: string[], outputs: string[]): string[] {
    return entityIds.filter((id) => !outputs.includes(`specs/schemas/entities/${id}.json`));
  }
  const entityIds = (): string[] => parseAllDocuments(readFileSync(join(repoRoot, 'ssot', 'instances', 'entity.yaml'), 'utf8')).map((d) => (d.toJSON() as { id: string }).id);

  it('every entity Instance has a binding that writes the file of its JSON Schema', () => {
    expect(entityIds().length).toBeGreaterThan(0);
    expect(entitiesWithoutBinding(entityIds(), config().generate.map((g) => g.output))).toEqual([]);
  });

  it('negative control: an entity Instance without a binding is reported', () => {
    expect(entitiesWithoutBinding([...entityIds(), 'E-999'], config().generate.map((g) => g.output))).toEqual(['E-999']);
  });
});
