/**
 * The design of speckeeper is written in ssot-contracts (ssot/README.md): the Instances in ssot/instances are the source of truth, `validate` checks
 * them, and `generate` writes docs/design, docs/directory-entries.md, specs/ and the sections of the other documents.
 *
 * Test design:
 *  - Question 1: does `ssot-contracts validate` fail the run for a violation that `speckeeper lint` failed it for? Source: the CI step that replaces
 *    `speckeeper lint`. Method: the design passes (exit code 0), and the same design with one error-severity violation (REL-A001 `to` equal to `from`,
 *    the check relation-from-to-different) fails (exit code 1) with a violation of the Behavior relationFromToDifferent for REL-A001.
 *  - Question 2: are the Instances, which are edited by hand, kept consistent? Sources: the checks of the whole design take the Instances of the bound
 *    files (`all: true`), so an Instance file that no binding selects takes part in no check; a relation held in two forms that disagree is a violation.
 *    Method: the files of ssot/instances are compared with the bindings (negative control: an unbound file is reported), and the disagreement is introduced
 *    into a copy of the design.
 *  - Question 3: does the list of models that the documents show (ssot/models/model-summary.yaml, kept by hand) follow what the Contracts define?
 *    Method: derive the level and the kinds of checks of each model from its resolved Contract and compare. Negative control: a changed field is reported.
 *  - Question 4: are the files that `generate` writes up to date, and does every entity Instance have the file of its JSON Schema? Method:
 *    `generate --check` exits with 0; the files it reports are compared with the entity Instances. Negative control: an entity Instance without a file is reported.
 *  - Question 5: do the Contracts, and not the templates, decide the order and the groups of the items of the documents? Source: the design item DOCS-12.
 *    Method: each document takes the value of an operation; the expressions of each template are the values and the blocks each, if and unless of one value,
 *    and its text holds the ID of no item. Negative control: a comparison, a helper that selects and an ID are reported.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { parse, parseAllDocuments } from 'yaml';
import { project, repoRoot, replaceInFile, ssot, validateReport } from '../support/ssot-project.ts';

const config = (): { instances: { files: string[]; contract: string }[]; generate: { renderer: string; input: { contract: string; forEach?: string; operation?: string }; output: string }[] } =>
  parse(readFileSync(join(repoRoot, 'ssot.config.yaml'), 'utf8'));

const errorsOf = (report: { violations: { severity: string; behavior?: string; instance: string; kind: string }[] }) =>
  report.violations.filter((v) => v.severity === 'error').map((v) => `${v.kind}:${v.behavior ?? ''}:${v.instance}`);

// @verifies SSOT-1301-01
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

// @verifies SSOT-1301-01
describe('the Instances, edited by hand, are kept consistent', { timeout: 180_000 }, () => {
  /** The files of ssot/instances that no binding of the configuration selects. */
  function unboundInstanceFiles(files: string[]): string[] {
    const bound = config().instances.flatMap((binding) => binding.files);
    return files.map((file) => `ssot/instances/${file}`).filter((file) => !bound.includes(file));
  }
  const instanceFiles = (): string[] => readdirSync(join(repoRoot, 'ssot', 'instances'));

  it('every Instance file is bound, so that the checks of the whole design see it', () => {
    expect(instanceFiles().length).toBeGreaterThan(0);
    expect(unboundInstanceFiles(instanceFiles())).toEqual([]);
  });

  it('negative control: an Instance file that no binding selects is reported', () => {
    expect(unboundInstanceFiles([...instanceFiles(), 'stray.yaml'])).toEqual(['ssot/instances/stray.yaml']);
  });

  it('negative control: a relation whose two forms disagree fails the run with the violation of relationNotesAgree', () => {
    const edited = project((directory) =>
      replaceInFile(directory, 'ssot/instances/container.yaml', 'relationNotes:\n  - type: dependsOn\n    target: CONT-007', 'relationNotes:\n  - type: dependsOn\n    target: CONT-002'),
    );
    const { status, report } = validateReport(edited);
    expect(status).toBe(1);
    expect(errorsOf(report)).toEqual(['invariant:relationNotesAgree:CONT-006']);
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
  designItemsImplementedByContainer: 'container',
  satisfiedByFunctionalRequirement: 'functional-requirement',
  documentedInArtifact: 'entity',
  testsCoverAcceptanceCriteria: 'test-ref',
};

/**
 * The contract of each model of speckeeper: the Contract of the binding of its Instance file, or, for a model that this repository has no
 * Instance of, the shipped Contract of the same name (ssot/standard/<model>.contract.yaml is speckeeper.<model>).
 */
function contractOfModels(): Map<string, string> {
  const models = new Map<string, string>();
  for (const file of readdirSync(join(repoRoot, 'ssot', 'standard'))) {
    const match = /^([a-z-]+)\.contract\.yaml$/.exec(file);
    if (match) models.set(match[1] as string, `speckeeper.${match[1] as string}`);
  }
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

// @verifies SSOT-1301-01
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

// @verifies SSOT-1301-01, SSOT-1302-01
describe('the files ssot-contracts generate writes are up to date', { timeout: 180_000 }, () => {
  const entityIds = (): string[] => parseAllDocuments(readFileSync(join(repoRoot, 'ssot', 'instances', 'entity.yaml'), 'utf8')).map((d) => (d.toJSON() as { id: string }).id);
  /** A binding writes one file, and a binding with `forEach: instance` (the JSON Schemas of the entities) one for each entity. */
  const bindingFiles = (): number => config().generate.reduce((count, g) => count + (g.input.forEach === 'instance' ? entityIds().length : 1), 0);
  let written: { path: string; status: string }[] = [];

  it('generate --check reports no difference', () => {
    const result = ssot(['generate', '--check']);
    expect(result.status).toBe(0);
    written = (JSON.parse(result.stdout) as { files: { path: string; status: string }[] }).files;
    expect(written).toHaveLength(bindingFiles());
    expect(written.filter((f) => f.status !== 'unchanged')).toEqual([]);
  });

  /** The entity IDs for which `generate` has no file specs/schemas/entities/<ID>.json. */
  function entitiesWithoutFile(ids: string[], paths: string[]): string[] {
    return ids.filter((id) => !paths.includes(`specs/schemas/entities/${id}.json`));
  }

  it('every entity Instance has the file of its JSON Schema', () => {
    expect(entityIds().length).toBeGreaterThan(0);
    expect(entitiesWithoutFile(entityIds(), written.map((f) => f.path))).toEqual([]);
  });

  it('negative control: an entity Instance without a file is reported', () => {
    expect(entitiesWithoutFile([...entityIds(), 'E-999'], written.map((f) => f.path))).toEqual(['E-999']);
  });
});

// @verifies DOCS-12-01
describe('the templates of the documents hold no rule', () => {
  /** What a template may hold: a value of the input, and the blocks that repeat or leave out text by one value of it, without a value to compare it with */
  const EXPRESSION = /^\{\{(?:#(?:each|if|unless) @?[A-Za-z.]+|\/(?:each|if|unless)|else|@?[A-Za-z.]+)\}\}$|^\{\{\{json [A-Za-z]+\}\}\}$/;
  const instances = (file: string): { id?: string }[] => parseAllDocuments(readFileSync(join(repoRoot, file), 'utf8')).map((document) => document.toJSON() as { id?: string });
  const ids = (): string[] => config().instances.flatMap(({ files }) => files.filter((file) => file.startsWith('ssot/instances/')).flatMap(instances)).flatMap(({ id }) => (id === undefined ? [] : [id]));

  /** The expressions of a template that may hold a rule, and the IDs of items in its text */
  function rulesIn(template: string, itemIds: string[]): string[] {
    const expressions = template.match(/\{\{+[^}]*\}+/g) ?? [];
    return [...expressions.filter((expression) => !EXPRESSION.test(expression)), ...itemIds.filter((id) => new RegExp(`(?<![\\w-])${id}(?![\\w-])`).test(template))];
  }

  it('every generated document takes the value of an operation of a Contract', () => {
    const { generate } = config();
    expect(generate.length).toBeGreaterThan(0);
    expect(generate.filter(({ input }) => input.operation === undefined).map(({ output }) => output)).toEqual([]);
  });

  it('every template only writes the values of its input, in their order', () => {
    const templates = readdirSync(join(repoRoot, 'ssot', 'renderers')).filter((file) => file.endsWith('.hbs'));
    expect(templates.length).toBeGreaterThan(0);
    expect(ids().length).toBeGreaterThan(0);
    expect(templates.flatMap((file) => rulesIn(readFileSync(join(repoRoot, 'ssot', 'renderers', file), 'utf8'), ids()).map((rule) => `${file}: ${rule}`))).toEqual([]);
  });

  it.each([
    ['a value to compare with', '{{#if (eq phase "REQ")}}\n{{/if}}', '{{#if (eq phase "REQ")}}'],
    ['a helper that selects', '{{#each (sort specs "id")}}{{/each}}', '{{#each (sort specs "id")}}'],
    ['the ID of an item', '- UC-001 comes first\n', 'UC-001'],
  ])('negative control: %s is reported', (_, template, rule) => {
    expect(rulesIn(template, ids())).toEqual([rule]);
  });
});
