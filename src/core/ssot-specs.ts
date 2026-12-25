/**
 * The requirements written as SSOT Instances (ssot.config.yaml), for `check` and `impact`: read them when the config has `ssot`, and compare
 * them with the annotations of the sources and with the test results.
 */
import { relative, resolve, sep } from 'node:path';
import { globSync } from '../utils/glob.js';
import { readTestReport, summarizeTestReport, type TestReport } from './dsl/test-verification.js';
import { fragmentScanners } from './fragments/index.js';
import type { FragmentLanguage } from './fragments/types.js';
import type { GlobalScanResult } from './global-scanner.js';
import type { Relation, SpecEntry } from './model.js';
import { reachOfAll, type SsotInventory } from './ssot-inventory.js';
import { checkSsotCoverage, takesCoverage } from './ssot-coverage.js';
import { checkSsotRules, readDocuments, takesRules } from './ssot-rules.js';

/** Globs (relative to the folder of the speckeeper config) of the sources that are read fragment by fragment */
export interface FragmentGlobs {
  /** The files whose fragments are implementations: each fragment names what it implements with `@implements <ID>` */
  sources?: string[];
  /** The test files: each test names what it verifies with `@verifies <ID>` (Rust tells its tests by `#[test]` and `#[cfg(test)]`) */
  tests?: string[];
  /** The languages that the fragments of these globs count for (a project that generates the code of other languages); kept for the coverage */
  targets?: FragmentLanguage[];
}

/**
 * Globs of the files of a role: of `files`, files without declarations (YAML, plist, Dockerfile, CI workflows), each one fragment whose head
 * comments name the IDs (`# @implements <ID>`); of `testSupport` and `testData`, the files of those roles
 */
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

/** A result file of `results` as the check read it */
export interface ResultFile {
  /** The path relative to the folder of the speckeeper config */
  file: string;
  /** The globs of the test files of its entry (`tests` of the form `{ file, tests }`); absent for the string form */
  tests?: string[];
  /** The report; absent when the file cannot be read or is no report */
  report?: TestReport;
}

export interface SsotSettings {
  /** The folder of ssot.config.yaml, relative to the folder of the speckeeper config (default: that folder) */
  root?: string;
  /**
   * Test result files (JUnit XML, or the JSON of Vitest and Jest): paths or globs relative to the folder of the speckeeper config. An entry may also
   * name the globs of the test files that its result file covers (`{ file, tests }`); its `file` is read as a path or glob of the string form.
   */
  results?: (string | TestResultFiles)[];
  /**
   * The sources read fragment by fragment (the language of a file by its extension or its `#!` line). With this field every file that git
   * tracks, of a fragment language or of a kind without declarations, has to be in a glob of `fragments`, `files`, `generated`, `vendored`,
   * `testSupport` or `testData` (the files of the SSOT itself aside).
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
   * Test files that verify no requirement and no design item (a benchmark tool, a test of the environment): their tests are read fragment
   * by fragment and counted, and need no `@verifies`
   */
  testSupport?: WholeFileGlobs[];
  /** Files that the tests read (the expected outputs), which cannot hold an annotation at their heads: counted, and need no annotation */
  testData?: WholeFileGlobs[];
  /**
   * An implementation fragment has to reach a requirement: the design item that its `@implements` names (or the decision that it names, or the
   * design item that the decision refines) satisfies a requirement. Without it, a fragment that reaches a design item that satisfies no
   * requirement is counted, not failed.
   */
  requireRequirementTrace?: boolean;
  /**
   * The values of the design items and decisions (`values`, `ssot-rules.ts`): two values of one `subject` and `property` whose `language`
   * and `dialect` overlap (a field left out is every language or dialect) are the same value, and the name of an error (`property: error`) is
   * written in the text of a fragment whose `@implements` names the item
   */
  values?: boolean;
  /**
   * Globs (relative to the folder of the speckeeper config) of the Markdown documents whose text is written by embedoc only: a line outside
   * its marker blocks that is not a heading or blank fails (`ssot-rules.ts`). The generated files and the front matter are not read. A pattern
   * that begins with `!` takes the documents that it matches out, as in the globs of the other roles.
   */
  docs?: string[];
  /** Each requirement names a use case (`speckeeper.usecase`) in its `satisfiesTargets` */
  requireUsecase?: boolean;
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
   * The name, or the names, of each language in the names of the child tests of a test that runs once for each language (a test of a glob of
   * `fragments` with `targets`): such a child counts for the language one of whose names is a run of the words of its name
   * (`{ ts: ['ts', 'typescript-typed'], go: 'go', rust: ['cargo build'] }`; `ts` is not a word of `tsx`)
   */
  languageNames?: Partial<Record<FragmentLanguage, string | string[]>>;
}

/**
 * The form of a field of the settings, as the speckeeper config (YAML, JSON, TypeScript or JavaScript) holds it: a string, a boolean, a list,
 * one of some strings, one of some forms, or an object of known fields (`fields`, with those it has to have) or of known keys (`keys`, each
 * with the form `value`). A field whose value is `undefined` is not there.
 */
type SettingShape =
  | 'string'
  | 'boolean'
  | { list: SettingShape }
  | { in: readonly string[] }
  | { oneOf: readonly SettingShape[] }
  | { fields: Readonly<Record<string, SettingShape>>; required?: readonly string[] }
  | { keys: readonly string[]; value: SettingShape };

const FRAGMENT_LANGUAGES = Object.keys(fragmentScanners);
const GLOBS: SettingShape = { list: 'string' };
const FILES: SettingShape = { fields: { files: GLOBS } satisfies Record<keyof WholeFileGlobs, SettingShape>, required: ['files'] };
const BOUND_FILES: SettingShape ={ fields: { files: GLOBS, by: 'string' } satisfies Record<keyof BoundFileGlobs, SettingShape>, required: ['files', 'by'] };

/** The form of `ssot`: each field of `SsotSettings` */
const SETTINGS_SHAPE: SettingShape = {
  fields: {
    root: 'string',
    results: { list: { oneOf: ['string', { fields: { file: 'string', tests: GLOBS } satisfies Record<keyof TestResultFiles, SettingShape>, required: ['file', 'tests'] }] } },
    fragments: { list: { fields: { sources: GLOBS, tests: GLOBS, targets: { list: { in: FRAGMENT_LANGUAGES } } } satisfies Record<keyof FragmentGlobs, SettingShape> } },
    files: { list: FILES },
    generated: { list: BOUND_FILES },
    vendored: { list: BOUND_FILES },
    testSupport: { list: FILES },
    testData: { list: FILES },
    requireRequirementTrace: 'boolean',
    values: 'boolean',
    docs: GLOBS,
    requireUsecase: 'boolean',
    // the value of `mode` is checked by the coverage (`ssot-coverage.ts`)
    coverage: {
      fields: { mode: 'string', languageNames: { keys: FRAGMENT_LANGUAGES, value: { oneOf: ['string', { list: 'string' }] } } } satisfies Record<keyof CoverageSettings, SettingShape>,
      required: ['mode'],
    },
  } satisfies Record<keyof SsotSettings, SettingShape>,
};

/**
 * The errors of the settings `ssot` of the speckeeper config, each with the path of its field: a field that is not known, and a value of
 * another form than the field takes. The same for every kind of config file, as each is read into the same value.
 */
export function ssotSettingsErrors(settings: unknown): string[] {
  return shapeErrors(settings, SETTINGS_SHAPE, 'ssot');
}

/** The errors of `value` for the form `shape`, at the path `at` */
function shapeErrors(value: unknown, shape: SettingShape, at: string): string[] {
  const wrong = [`${at} is ${JSON.stringify(value) ?? String(value)}: write ${shapeLabel(shape)}`];
  if (shape === 'string' || shape === 'boolean') return typeof value === shape ? [] : wrong;
  if ('in' in shape) return typeof value === 'string' && shape.in.includes(value) ? [] : wrong;
  if ('oneOf' in shape) return shape.oneOf.some((form) => shapeErrors(value, form, at).length === 0) ? [] : wrong;
  if ('list' in shape) return Array.isArray(value) ? value.flatMap((item, index) => shapeErrors(item, shape.list, `${at}[${index}]`)) : wrong;
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return wrong;
  const fields = 'fields' in shape ? shape.fields : Object.fromEntries(shape.keys.map((key) => [key, shape.value]));
  const given = value as Record<string, unknown>;
  return [
    ...Object.entries(given).flatMap(([name, field]) => {
      if (!Object.hasOwn(fields, name)) return [`${at} has the field "${name}", which is not known (the fields: ${Object.keys(fields).join(', ')})`];
      return field === undefined ? [] : shapeErrors(field, fields[name]!, `${at}.${name}`);
    }),
    ...('fields' in shape ? (shape.required ?? []) : []).filter((name) => given[name] === undefined).map((name) => `${at} has no field "${name}"`),
  ];
}

function shapeLabel(shape: SettingShape): string {
  if (shape === 'string') return 'a string';
  if (shape === 'boolean') return 'true or false';
  if ('list' in shape) return 'a list';
  if ('in' in shape) return `one of ${shape.in.join(', ')}`;
  if ('oneOf' in shape) return shape.oneOf.map(shapeLabel).join(' or ');
  return 'an object';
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
  /** The file of the Instance, relative to the folder of the speckeeper config */
  file: string;
  /** The values to compare (`values` of a design item and a decision) */
  values: SsotValue[];
}

/** One value of `values`: `language` and `dialect` left out stand for every language and dialect */
export interface SsotValue {
  subject: string;
  property: string;
  value: unknown;
  language?: string;
  dialect?: string;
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
/** The fields of an Instance that hold its relations: `<type>Targets` of each type, and `relationNotes` */
const RELATION_FIELDS: ReadonlySet<string> = new Set([...RELATION_TYPES.map((type) => `${type}Targets`), 'relationNotes']);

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

/**
 * The Instances of ssot.config.yaml. Settings with an error (`ssotSettingsErrors`) throw before anything reads them, so no command runs on
 * settings that would not be applied as written.
 */
export async function loadSsotSpecs(rootDir: string, settings: SsotSettings): Promise<SsotSpecs> {
  const errors = ssotSettingsErrors(settings);
  if (errors.length > 0) throw new Error(`The settings of ssot are not valid:\n${errors.map((error) => `  - ${error}`).join('\n')}`);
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
    // The fields of the Instance, for the context of a review (`ssot-trace`), with the relations of the reference graph. A relation field
    // that holds nothing is left out: the Contract takes it as the same as a field left out (`element.contract.yaml`).
    const fields = Object.entries(value!).filter(([name, field]) => !(RELATION_FIELDS.has(name) && Array.isArray(field) && field.length === 0));
    data.push({ ...Object.fromEntries(fields), id, relations });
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
        file: projectPath(rootDir, resolve(ssotRoot, instance.file)),
        values: contract === DESIGN_CONTRACT || contract === DECISION_CONTRACT ? ((value!['values'] as SsotValue[] | undefined) ?? []) : [],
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

/** The specs of the models and the SSOT Instances, for `impact` and `review`. An ID that both have is one node with the relations of both. */
export function withSsotSpecs(specEntries: SpecEntry[] | undefined, ssot: SsotSpecs): SpecEntry[] {
  type Node = { id: string; relations?: Relation[] };
  const added = new Map(ssot.entries.flatMap((entry) => (entry.data as Node[]).map((spec) => [spec.id, spec.relations ?? []] as const)));
  const own = new Set((specEntries ?? []).flatMap((entry) => (entry.data as Node[]).map((spec) => spec.id)));
  return [
    ...(specEntries ?? []).map((entry) => ({
      ...entry,
      data: (entry.data as Node[]).map((spec) =>
        added.has(spec.id) ? { ...spec, relations: [...(spec.relations ?? []), ...added.get(spec.id)!] } : spec,
      ),
    })),
    ...ssot.entries.map((entry) => ({ ...entry, data: (entry.data as Node[]).filter((spec) => !own.has(spec.id)) })),
  ];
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
 * With `coverage` of the settings, the coverage by language (`checkSsotCoverage`) is added: its mode is the first line of the summary.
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
  const resultFiles = readResultFiles(rootDir, settings);
  // the documents of docs, read once for the check of the documents and the coverage
  const documents = settings.docs === undefined ? undefined : readDocuments(rootDir, settings);
  issues.push(...(documents?.issues ?? []));
  const coverage = takesCoverage(settings) ? checkSsotCoverage(specs, rootDir, settings, inventory, documents?.documents, resultFiles.files) : undefined;
  issues.push(...(coverage?.issues ?? []));
  const rules = takesRules(settings) ? checkSsotRules(specs, settings, inventory, documents?.documents) : undefined;
  issues.push(...(rules?.issues ?? []));
  issues.push(...resultFiles.issues);
  const { passed, failed } = readResults(specs, resultFiles.files);

  let implemented = 0;
  let tested = 0;
  let notImplemented = 0;
  let notTested = 0;
  let failing = 0;
  // With fragments, the fragments of the inventory implement and test a requirement through the design items that satisfy it
  const reached = settings.fragments !== undefined && inventory !== undefined ? requirementsReached(specs, inventory) : undefined;
  for (const requirement of specs.requirements) {
    const ids = [requirement.id, ...requirement.criteria];
    const relations = new Set(ids.flatMap((id) => matches.get(id) ?? []).map((m) => m.relation));
    if (relations.has('implements') || reached?.implemented.has(requirement.id)) implemented++;
    else {
      notImplemented++;
      issues.push({ severity: 'warning', message: 'No implementation names the requirement', specId: requirement.id });
    }
    if (relations.has('verifiedBy') || reached?.tested.has(requirement.id)) tested++;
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
  const lines = [...(coverage === undefined ? [] : [coverage.head]), summary, ...(inventory?.summary ?? []), ...(coverage?.summary ?? []), ...(rules?.summary ?? [])];
  return { issues, summary: lines.join('\n  ') };
}

/**
 * The requirements that the fragments of the inventory reach (`reachOfAll` of the inventory): an implementation fragment or a whole file by the
 * design items and decisions that its `@implements` names; a test by the requirements that its `@verifies` names, with their acceptance
 * criteria, and by the design items and decisions that it names, with their acceptance criteria.
 */
function requirementsReached(specs: SsotSpecs, inventory: SsotInventory): { implemented: Set<string>; tested: Set<string> } {
  const implemented = new Set<string>();
  const tested = new Set<string>();
  const reach = (into: Set<string>, ids: string[]): void => {
    const found = reachOfAll(specs, ids);
    if (found.kind === 'requirement') for (const id of found.requirements) into.add(id);
  };
  for (const source of inventory.scanned) {
    for (const fragment of source.fragments) {
      if (fragment.kind !== 'test') {
        reach(implemented, fragment.implements);
        continue;
      }
      // an acceptance criterion stands for the Instance that holds it
      const named = fragment.verifies.map((id) => specs.criteria.get(id) ?? id);
      for (const id of named) if (REQUIREMENT_CONTRACTS.has(specs.items.get(id)?.contract ?? '')) tested.add(id);
      reach(tested, named);
    }
  }
  for (const file of inventory.wholeFiles) reach(implemented, file.implements);
  return { implemented, tested };
}

/**
 * The result files of `results`, each read once (`readTestReport`) for the results of the requirements and for the coverage, with the
 * errors of a pattern that matches no file and of a file that is no report
 */
function readResultFiles(rootDir: string, settings: SsotSettings): { files: ResultFile[]; issues: SsotIssue[] } {
  const files: ResultFile[] = [];
  const issues: SsotIssue[] = [];
  for (const entry of settings.results ?? []) {
    const pattern = typeof entry === 'string' ? entry : entry.file;
    const matched = globSync(pattern, { cwd: rootDir });
    if (matched.length === 0) issues.push({ severity: 'error', message: `No test result file matches: ${pattern}` });
    for (const file of matched) {
      let report: TestReport | undefined;
      try {
        report = readTestReport(resolve(rootDir, file));
      } catch {
        issues.push({ severity: 'error', message: `Test result file not readable: ${file}` });
      }
      files.push({ file, ...(typeof entry === 'string' ? {} : { tests: entry.tests }), ...(report === undefined ? {} : { report }) });
    }
  }
  return { files, issues };
}

function readResults(specs: SsotSpecs, files: ResultFile[]): { passed: Set<string>; failed: Set<string> } {
  const passed = new Set<string>();
  const failed = new Set<string>();
  const ids = specs.requirements.flatMap((r) => [r.id, ...r.criteria]);
  for (const { report } of files) {
    if (report === undefined) continue;
    const results = summarizeTestReport(report, ids);
    for (const id of results.passed) passed.add(id);
    for (const id of results.failed) failed.add(id);
  }
  return { passed, failed };
}
