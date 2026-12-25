/**
 * The requirements written as SSOT Instances (ssot.config.yaml), for `check` and `impact`: read them when the config has `ssot`, and compare
 * them with the annotations of the sources and with the test results.
 */
import { relative, resolve, sep } from 'node:path';
import { globSync } from '../utils/glob.js';
import { parseTestResults } from './dsl/test-verification.js';
import type { FragmentLanguage } from './fragments/types.js';
import type { GlobalScanResult } from './global-scanner.js';
import type { Relation, SpecEntry } from './model.js';
import type { SsotInventory } from './ssot-inventory.js';

/** Globs (relative to the folder of the speckeeper config) of the sources that are read fragment by fragment */
export interface FragmentGlobs {
  /** The files whose fragments are implementations: each fragment names what it implements with `@implements <ID>` */
  sources?: string[];
  /** The test files: each test names what it verifies with `@verifies <ID>` (Rust tells its tests by `#[test]` and `#[cfg(test)]`) */
  tests?: string[];
  /** The languages that the fragments of these globs count for (a project that generates the code of other languages); kept for the coverage */
  targets?: FragmentLanguage[];
}

/** Globs of files without declarations (YAML, plist, Dockerfile, CI workflows), each one fragment; its head comments name the IDs (`# @implements <ID>`) */
export interface WholeFileGlobs {
  files: string[];
}

/** Globs of files that are tied, file by file, to the ID of an SSOT Instance */
export interface BoundFileGlobs {
  files: string[];
  /** The ID of the Instance: the specification or decision that generates the files, or the external item that they were taken from */
  by: string;
}

/** A test result file with the test files that it covers */
export interface TestResultFiles {
  /** The result file: a path or glob relative to the folder of the speckeeper config */
  file: string;
  /** Globs of the test files whose results the file holds */
  tests: string[];
}

export interface SsotSettings {
  /** The folder of ssot.config.yaml, relative to the folder of the speckeeper config (default: that folder) */
  root?: string;
  /** Test result files (JUnit XML, or the JSON of Vitest and Jest): paths or globs relative to the folder of the speckeeper config */
  /**
   * Test result files (JUnit XML, or the JSON of Vitest and Jest): paths or globs relative to the folder of the speckeeper config. An entry may also
   * name the globs of the test files that its result file covers (`{ file, tests }`); its `file` is read as a path or glob of the string form.
   */
  results?: (string | TestResultFiles)[];
  /**
   * The sources read fragment by fragment (the language of a file by its extension or its `#!` line). With this field every file that git
   * tracks, of a fragment language or of a kind without declarations, has to be in a glob of `fragments`, `files`, `generated` or `vendored`
   * (the Instance files, ssot.config.yaml and the speckeeper config aside).
   */
  fragments?: FragmentGlobs[];
  /** Files without declarations counted as one fragment each (not files of a fragment language) */
  files?: WholeFileGlobs[];
  /**
   * Generated files: each has the mark of a generated file (`generated` and `do not edit` on one of its first 10 lines), is an output of
   * `generate` of ssot.config.yaml, or is listed with its sha256 in the registry of the output of `ssot-contracts compile-behaviors`
   */
  generated?: BoundFileGlobs[];
  /** Files taken from outside, tied to the ID of the external item */
  vendored?: BoundFileGlobs[];
  /**
   * An implementation fragment has to reach a requirement: the design item that its `@implements` names (or the design item that the decision it
   * names refines) is derived from a requirement. Without it, a fragment that reaches a design item derived from a record, a standard or the
   * implementation is counted, not failed.
   */
  requireRequirementTrace?: boolean;
  /**
   * The coverage by language (`ssot-coverage.ts`): each design item, decision and requirement has, in each language it applies to, an
   * implementation fragment and a test, and each acceptance criterion verified by test has a test. Without it, the coverage is not counted.
   */
  coverage?: CoverageSettings;
}

export interface CoverageSettings {
  /** `markers`: a test counts by its `@verifies`; `results`: only by its results in the files of `results`, each of which passed */
  mode: 'markers' | 'results';
  /**
   * The name of each language in the names of the child tests of a test that runs once for each language (a test of a glob of `fragments`
   * with `targets`): such a child counts for the language whose name is a word of its name (`{ ts: 'ts', go: 'go' }`)
   */
  languageNames?: Partial<Record<FragmentLanguage, string>>;
}

export interface SsotRequirement {
  id: string;
  /** IDs of the acceptance criteria; a match on one counts for the requirement */
  criteria: string[];
}

/** An Instance as the trace of the sources sees it: its Contract and the fields that tie it to others */
export interface SsotItem {
  contract: string;
  /** What a design item (`speckeeper.design-item`) is derived from: `requirement`, `record`, `standard` or `implementation` */
  derivedFrom: string[];
  satisfiesTargets: string[];
  refinesTargets: string[];
  /** The kinds of the basis of a requirement (`decision`, `standard`, `none`) */
  basisKinds: string[];
  /** `confirmed` or `unconfirmed` (a requirement) */
  confirmation?: string;
  /** The languages of `appliesTo` (a design item and a decision) */
  languages: string[];
  /** The IDs of the acceptance criteria whose `verificationMethod` is `test` (a requirement and a design item) */
  testCriteria: string[];
}

export interface SsotSpecs {
  /** IDs of all Instances */
  ids: string[];
  requirements: SsotRequirement[];
  /** The Instances as spec entries, for the reference graph */
  entries: SpecEntry[];
  /** The files that hold the Instances, relative to the folder of the speckeeper config, with `/` as the separator */
  files: string[];
  /** The Instances by their IDs (the first Instance of an ID that two hold) */
  items: Map<string, SsotItem>;
  /** The IDs of the acceptance criteria of the requirements and the design items, with the ID of the Instance of each */
  criteria: Map<string, string>;
  /** Each ID of `ids` and of the acceptance criteria, with the Instances that hold it (more than one when two Instances share the ID) */
  owners: Map<string, IdOwner[]>;
}

/** An Instance that holds an ID: as its own ID, or as the ID of one of its acceptance criteria */
export interface IdOwner {
  contract: string;
  /** The document of the Instance, relative to the folder of ssot.config.yaml (`<file>[<n>]` for a file of several documents) */
  location: string;
  criterion: boolean;
}

export interface SsotIssue {
  severity: 'error' | 'warning';
  message: string;
  specId?: string;
}

export const REQUIREMENT_CONTRACTS: ReadonlySet<string> = new Set([
  'speckeeper.functional-requirement',
  'speckeeper.nonfunctional-requirement',
  'speckeeper.constraint',
]);
export const DESIGN_CONTRACT = 'speckeeper.design-item';
export const DECISION_CONTRACT = 'speckeeper.decision';
const RELATION_TYPES = ['implements', 'satisfies', 'refines', 'verifies', 'verifiedBy', 'dependsOn', 'uses', 'includes', 'traces', 'relatedTo'] as const;

/** The folder of ssot.config.yaml */
export function ssotRootOf(rootDir: string, settings: SsotSettings): string {
  return resolve(rootDir, settings.root ?? '.');
}

/** A path relative to the folder of the speckeeper config, with `/` as the separator */
export function projectPath(rootDir: string, path: string): string {
  return relative(rootDir, path).split(sep).join('/');
}

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : typeof value === 'string' ? [value] : [];

export async function loadSsotSpecs(rootDir: string, settings: SsotSettings): Promise<SsotSpecs> {
  const { directorySource, loadInstances } = await import('ssot-contracts');
  const ssotRoot = ssotRootOf(rootDir, settings);
  const instances = loadInstances(directorySource(ssotRoot));
  const specs: SsotSpecs = { ids: [], requirements: [], entries: [], files: [], items: new Map(), criteria: new Map(), owners: new Map() };
  const byModel = new Map<string, unknown[]>();
  const files = new Set<string>();
  const own = (id: string, owner: IdOwner): void => void specs.owners.set(id, [...(specs.owners.get(id) ?? []), owner]);

  for (const instance of instances) {
    files.add(instance.file);
    const value = instance.value as Record<string, unknown> | null;
    const id = value?.['id'];
    if (typeof id !== 'string') continue;
    const contract = instance.contract.id;
    specs.ids.push(id);
    own(id, { contract, location: instance.location, criterion: false });

    const relations: Relation[] = RELATION_TYPES.flatMap((type) =>
      ((value![`${type}Targets`] as string[] | undefined) ?? []).map((target) => ({ type, target })),
    );
    const model = contract.replace(/^speckeeper\./, '');
    const data = byModel.get(model) ?? [];
    data.push({ id, relations });
    byModel.set(model, data);

    if (!specs.items.has(id)) {
      specs.items.set(id, {
        contract,
        derivedFrom: strings(value!['derivedFrom']),
        satisfiesTargets: strings(value!['satisfiesTargets']),
        refinesTargets: strings(value!['refinesTargets']),
        basisKinds: ((value!['basis'] as { kind?: unknown }[] | undefined) ?? []).flatMap((basis) => strings(basis?.kind)),
        ...(typeof value!['confirmation'] === 'string' ? { confirmation: value!['confirmation'] } : {}),
        languages: strings((value!['appliesTo'] as { languages?: unknown } | undefined)?.languages),
        testCriteria: ((value!['acceptanceCriteria'] as { id: string; verificationMethod?: unknown }[] | undefined) ?? [])
          .filter((criterion) => criterion.verificationMethod === 'test')
          .map((criterion) => criterion.id),
      });
    }
    const requirement = REQUIREMENT_CONTRACTS.has(contract);
    if (requirement || contract === DESIGN_CONTRACT) {
      const criteria = (value!['acceptanceCriteria'] as { id: string }[] | undefined) ?? [];
      if (requirement) specs.requirements.push({ id, criteria: criteria.map((c) => c.id) });
      for (const criterion of criteria) {
        if (!specs.criteria.has(criterion.id)) specs.criteria.set(criterion.id, id);
        own(criterion.id, { contract, location: instance.location, criterion: true });
      }
    }
  }

  specs.files = [...files].map((file) => projectPath(rootDir, resolve(ssotRoot, file)));
  specs.entries = [...byModel].map(([id, data]) => ({ model: { id, register: () => {} }, data }));
  return specs;
}

/** The IDs an annotation or a test result may name */
export function idsOf(specs: SsotSpecs): string[] {
  return [...specs.ids, ...specs.criteria.keys()];
}

/**
 * Compare the requirements with the matches of the scan and with the test results. `scanned` are the IDs that the annotations of the sources name and
 * no spec has.
 * `inventory` is the result of `checkSsotInventory`, when the settings ask for it: its issues are added, and the IDs that the fragments
 * name and no Instance join `scanned`, once for each ID and place.
 */
export function checkSsotSpecs(
  specs: SsotSpecs,
  matches: GlobalScanResult,
  scanned: { id: string; location: string }[],
  rootDir: string,
  settings: SsotSettings,
  inventory?: SsotInventory,
): { issues: SsotIssue[]; summary: string } {
  const unknown = [...new Map([...scanned, ...(inventory?.unknown ?? [])].map((found) => [`${found.id} ${found.location}`, found])).values()];
  const issues: SsotIssue[] = unknown.map(({ id, location }) => ({
    severity: 'error' as const,
    message: `Annotation names the unknown ID "${id}" (${location})`,
    specId: id,
  }));
  issues.push(...(inventory?.issues ?? []));
  const { passed, failed } = readResults(specs, rootDir, (settings.results ?? []).map((entry) => (typeof entry === 'string' ? entry : entry.file)), issues);

  let implemented = 0;
  let tested = 0;
  let notImplemented = 0;
  let notTested = 0;
  let failing = 0;
  for (const requirement of specs.requirements) {
    const ids = [requirement.id, ...requirement.criteria];
    const relations = new Set(ids.flatMap((id) => matches.get(id) ?? []).map((m) => m.relation));
    if (relations.has('implements')) implemented++;
    else {
      notImplemented++;
      issues.push({ severity: 'warning', message: 'No implementation names the requirement', specId: requirement.id });
    }
    if (relations.has('verifiedBy')) tested++;
    else {
      notTested++;
      issues.push({ severity: 'warning', message: 'No test names the requirement', specId: requirement.id });
    }
    if (ids.some((id) => failed.has(id))) {
      failing++;
      issues.push({ severity: 'error', message: 'A test of the requirement failed or was skipped', specId: requirement.id });
    } else if ((settings.results ?? []).length > 0 && !ids.some((id) => passed.has(id))) {
      issues.push({ severity: 'warning', message: 'No test result names the requirement', specId: requirement.id });
    }
  }

  const discrepancies = unknown.length + notImplemented + notTested + failing;
  const summary =
    `Requirements: ${specs.requirements.length}, implemented: ${implemented}, tested: ${tested}, discrepancies: ${discrepancies} ` +
    `(unknown IDs ${unknown.length}, not implemented ${notImplemented}, not tested ${notTested}, failing ${failing}; a requirement can count twice)`;
  return { issues, summary: inventory === undefined ? summary : [summary, ...inventory.summary].join('\n  ') };
}

function readResults(specs: SsotSpecs, rootDir: string, patterns: string[], issues: SsotIssue[]): { passed: Set<string>; failed: Set<string> } {
  const passed = new Set<string>();
  const failed = new Set<string>();
  const ids = specs.requirements.flatMap((r) => [r.id, ...r.criteria]);
  for (const pattern of patterns) {
    const files = globSync(pattern, { cwd: rootDir });
    if (files.length === 0) issues.push({ severity: 'error', message: `No test result file matches: ${pattern}` });
    for (const file of files) {
      const results = parseTestResults(resolve(rootDir, file), ids);
      if (!results.found) issues.push({ severity: 'error', message: `Test result file not readable: ${file}` });
      for (const id of results.passed) passed.add(id);
      for (const id of results.failed) failed.add(id);
    }
  }
  return { passed, failed };
}
