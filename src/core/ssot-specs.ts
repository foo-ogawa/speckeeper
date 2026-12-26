/**
 * The requirements written as SSOT Instances (ssot.config.yaml), for `check` and `impact`: read them when the config has `ssot`, and compare
 * them with the annotations of the sources and with the test results.
 */
import { resolve } from 'node:path';
import { globSync } from '../utils/glob.js';
import { settingErrors, type SettingShape } from '../utils/setting-shape.js';
import { readTestReport, summarizeTestReport, type TestReport } from './dsl/test-verification.js';
import { fragmentScanners } from './fragments/index.js';
import type { FragmentLanguage } from './fragments/types.js';
import type { GlobalScanResult } from './global-scanner.js';
import type { Relation, SpecEntry } from './model.js';
import { reachOfAll, trackedFiles, type SsotInventory } from './ssot-inventory.js';
import {
  asksForTest, checkSsotCoverage, currentResults, reachingItems, recordedCriteria, requirementResults, takesCoverage, takesRequirementResults, tieSsotTests, verifiedWithoutTest,
  type CurrentResult, type IsRecorded, type SsotCoverage,
} from './ssot-coverage.js';
import { checkContradictions, checkExclusions, checkRobustCriteria, checkSsotRules, readDocuments, takesRules, type SsotDocument } from './ssot-rules.js';
import { candidateLines, relationCandidates } from './relation-candidates.js';
import { readTestedState, readWorkingTree, targetProblem, type TestedState, type WorkingTree } from './result-target.js';
import { reporterOf, type SsotIssueCode } from './ssot-issues.js';
import { shareOf, type RequirementReport, type SsotReport } from './ssot-report.js';
import { DECISION_CONTRACT, DESIGN_CONTRACT, idsOf, projectPath, RELATION_FIELDS, RELATION_TYPES, REQUIREMENT_CONTRACTS, ssotRootOf } from './ssot-names.js';

/** Globs (relative to the folder of the speckeeper config) of the sources that are read fragment by fragment */
// @implements TRACE-8, TRACE-9, COVER-6
export interface FragmentGlobs {
  /** The files whose fragments are implementations: each fragment names what it implements with `@implements <ID>` */
  sources?: string[];
  /** The test files: each test names what it verifies with `@verifies <ID>` (Rust tells its tests by `#[test]` and `#[cfg(test)]`) */
  tests?: string[];
  /** The languages that the fragments of these globs count for (a project that generates the code of other languages); kept for the coverage */
  targets?: FragmentLanguage[];
}

/**
 * A line of a role of files (`files`, `generated`, `vendored`, `testSupport`, `testData`): the globs of its files and the IDs of the SSOT
 * Instances that they belong to. Every fragment of a file that the line selects belongs to its IDs: of `files`, files without declarations
 * (YAML, plist, Dockerfile, CI workflows), each one fragment, which the head comments may tie to more IDs (the annotation `implements`); of
 * `generated`, the specification or decision that generates the files; of `vendored`, the external item that they were taken from; of
 * `testSupport`, the item that its test tools serve (its tests name what they verify with the annotation `verifies`, as every test does); of `testData`,
 * the item whose tests read the files.
 */
// @implements TRACE-14
export interface ItemFileGlobs {
  /** The globs of the files of the line, relative to the folder of the speckeeper config */
  files: string[];
  /** The IDs of the Instances (at least one) */
  items: string[];
}

/** A test result file with the test files that it covers, and with what its results are of */
// @implements COVER-5, COVER-14
export interface TestResultFiles {
  /** The result file: a path or glob relative to the folder of the speckeeper config */
  file: string;
  /** Globs of the test files whose results the file holds */
  tests: string[];
  /**
   * The path of a file that the run of the tests wrote beside the results, with one line: the full hash of the commit (`git rev-parse HEAD`). The
   * results count only when that commit is HEAD and the working tree has no change that is not committed (the result files aside); else they
   * count as no result, and the check fails with the reason. Without the field, results of any commit count
   */
  testedCommit?: string;
  /**
   * As `testedCommit`, for tests that run against an artifact (a device, an image): `file` is the path of the artifact and `sha256` that of the
   * file beside the results with its hash, as `sha256sum` writes it. The results count only when the artifact that is there has that hash;
   * the commit and the working tree are not looked at
   */
  testedArtifact?: { sha256: string; file: string };
  /**
   * The path of a file with the output of `check --format json` that the job of the tests wrote before it ran them: the state of each requirement at that
   * time. The results then count for the requirements whose state is the same now, whatever the commit is, and for no other. It needs `verification`. An
   * entry has either `testedState` or `testedCommit`
   */
  testedState?: string;
}

/** A result file of `results` as the check read it */
// @implements COVER-5
export interface ResultFile {
  /** The path relative to the folder of the speckeeper config */
  file: string;
  /** The globs of the test files of its entry (`tests` of the form `{ file, tests }`); absent for the string form */
  tests?: string[];
  /** The report; absent when the file cannot be read, is no report, or is of something else than what is checked (`targetProblem`) */
  report?: TestReport;
  /** What tells that the results are of what is there now: the commit, which is of every requirement, or the states of a run; absent when nothing does */
  of?: 'commit' | TestedState;
}

// @implements TRACE-1, CONFIG-1
export interface SsotSettings {
  /** The folder of ssot.config.yaml, relative to the folder of the speckeeper config (default: that folder) */
  root?: string;
  /**
   * Test result files (JUnit XML, the JSON of Vitest and Jest, or the output of `go test -json`): paths or globs relative to the folder of the
   * speckeeper config. An entry may also name the globs of the test files that its result file covers (`{ file, tests }`); its `file` is read as a path or glob of the string form.
   */
  results?: (string | TestResultFiles)[];
  /**
   * The sources read fragment by fragment (the language of a file by its extension, or without one by its `#!` line). With this field every file that git
   * tracks, of source code (also of a language that is not read) or of a kind without declarations, has to be in a glob of
   * `fragments`, `files`, `generated`, `vendored`, `testSupport` or `testData` (the files of the SSOT itself aside). The other files are counted in
   * the summary of `check` (`Not checked`).
   */
  fragments?: FragmentGlobs[];
  /** Files without declarations counted as one fragment each (not files of a fragment language) */
  files?: ItemFileGlobs[];
  /**
   * Generated files: each has the mark of a generated file (`generated` and `do not edit` on one of its first 10 lines), is an output of
   * `generate` of ssot.config.yaml, or is listed with its sha256 in the registry of the output of `ssot-contracts compile-behaviors`
   */
  generated?: ItemFileGlobs[];
  /** Files taken from outside */
  vendored?: ItemFileGlobs[];
  /**
   * Test files of the test tools (a benchmark tool, a test of the environment): their tests are read fragment by fragment and need `@verifies`
   * as the tests of `fragments` do; what is no test unit (a function or a preparation of the tools, or a whole file of a language that is not read)
   * belongs to the IDs of the line.
   * A file that the globs of `tests` select too is a file of `testSupport`
   */
  testSupport?: ItemFileGlobs[];
  /** Files that the tests read (the expected outputs), which cannot hold an annotation at their heads */
  testData?: ItemFileGlobs[];
  /**
   * An implementation fragment has to reach a requirement: the design item that its `@implements` names (or the decision that it names, or the
   * design item that the decision refines) satisfies a requirement. A fragment that reaches a design item that satisfies no requirement fails,
   * and so does a file of `files` whose items reach none (an external item, an explanation), a test whose `@verifies` reach none, a file of
   * `testSupport` with helpers and a generated file whose items reach none, and a line of `vendored` or `testData` whose items reach none (once for
   * all its files; an external item reaches none, so its line names a requirement or a design item too),
   * also without this field (`true` says the same). `{ enforce: false, reason }` only counts them: the first line of the summary then gives the
   * reason and their number.
   */
  requireRequirementTrace?: true | { enforce: false; reason: string };
  /**
   * The values of the design items and decisions (their field `values`): two values of one `subject` and `property` whose `language`
   * and `dialect` overlap (a field left out is every language or dialect) are the same value, the name of an error (`property: error`) is
   * written in the text of a fragment whose `@implements` names the item, and a value with `inCode: true` is a literal of such a fragment in each
   * language of the value or of its item
   */
  values?: boolean;
  /**
   * Globs (relative to the folder of the speckeeper config) of the Markdown documents whose text is written by embedoc only: a line outside
   * its marker blocks that is not a heading, blank or an implementation mark (`@implements` in an HTML comment) fails, and so does a block of
   * `ssot_text` whose text is not the one of the SSOT. The generated files and the
   * front matter are not read. A pattern that begins with `!` takes the documents that it matches out, as in the globs of the other roles.
   */
  docs?: string[];
  /** Each requirement names a use case (`speckeeper.usecase`) in its `satisfiesTargets`, or is `derived` and says why in its `derivedRationale` */
  requireUsecase?: boolean;
  /**
   * The coverage by language: each design item, decision and requirement has, in each language it applies to, an
   * implementation fragment and a test, and each acceptance criterion verified by test has a test. Without it, the coverage is not counted.
   */
  coverage?: CoverageSettings;
  /**
   * Each requirement conforms: there is evidence (`evidence` of `review.dir`) of an audit of what it is now, with its design, its code, its tests and what it rests on, and
   * its tests have passed in that state. `level` is what the signature of the evidence of an audit has to be, and `policy` what each kind of change asks for. speckeeper
   * checks no signature yet, so every requirement fails at `signed` and `audited` today. The ID `verification` is no ID of a check of `review` then. Without the field, no
   * evidence is read
   */
  verification?: VerificationSettings & { level: VerificationLevel };
  /** The levels of strictness that a requirement may name (`rigor`), by the names that the project gives them. It needs `verification` */
  rigor?: Record<string, RigorSettings>;
}

/** What the signature of the evidence of an audit has to be: `recorded`, none is asked for; `signed`, one that is checked; `audited`, one by a key of none who made what is audited */
// @implements CONFORM-2
export type VerificationLevel = 'recorded' | 'signed' | 'audited';

/** What a change asks for: a run of the tests, a new audit, or a judgment of its impact by an audit */
// @implements CONFORM-2
export type Asked = 'test' | 'audit' | 'impact';

/** What a change of each part of the state of a requirement asks for */
// @implements CONFORM-2
export interface VerificationPolicy {
  /** The requirement, its design, its code and its tests */
  subject: Asked[];
  /** What they rest on, but for the next two */
  premises: Asked[];
  /** The files that the tests read (`testData`) */
  data: Asked[];
  /** The environment of the tests, which no audit reads */
  environment: Asked[];
  /** The way in which speckeeper reads them */
  reading: Asked[];
}

// @implements CONFORM-2
export interface VerificationSettings {
  level?: VerificationLevel;
  policy?: Partial<VerificationPolicy>;
}

/** A level of strictness: what it says takes the place of the same value of `verification`, and what it does not say stays */
// @implements CONFORM-2
export interface RigorSettings {
  verification?: VerificationSettings;
}

// @implements COVER-4, COVER-6, COVER-10
export interface CoverageSettings {
  /** `markers`: a test counts by its `@verifies`; `results`: only by its results in the files of `results`, each of which passed */
  mode: 'markers' | 'results';
  /**
   * The name, or the names, of each language in the names of the child tests of a test that runs once for each language (a test of a glob of
   * `fragments` with `targets`): such a child counts for the language one of whose names is a run of the words of its name
   * (`{ ts: ['ts', 'typescript-typed'], go: 'go', rust: ['cargo build'] }`; `ts` is not a word of `tsx`)
   */
  languageNames?: Partial<Record<FragmentLanguage, string | string[]>>;
  /**
   * The coverage of the acceptance criteria verified by test, which is a check apart from the coverage of the items: `error` (the default)
   * fails a criterion without a test in a language of its item; `count` only counts them. With either, the line of each kind of item counts
   * the items that are covered and still have criteria without a test.
   */
  criteria?: 'error' | 'count';
  /**
   * The records of the acceptance criteria verified otherwise than by a test (review, demo, inspection, analysis): `error` fails a criterion
   * without the record (`evidence`) that its method, or each of its methods, asks for; `count` (the default) only counts them
   */
  evidence?: 'error' | 'count';
}

// @implements CONFIG-1
const FRAGMENT_LANGUAGES = Object.keys(fragmentScanners);
// @implements CONFIG-1
const GLOBS: SettingShape = { list: 'string' };
/** The one form of a line of the roles of files: its globs and the IDs that its files belong to */
// @implements CONFIG-1
const ITEM_FILES: SettingShape = { fields: { files: GLOBS, items: GLOBS } satisfies Record<keyof ItemFileGlobs, SettingShape>, required: ['files', 'items'] };

// @implements CONFIG-1, COVER-14
const RESULT_FILES: SettingShape = {
  fields: {
    file: 'string',
    tests: GLOBS,
    testedCommit: 'string',
    testedArtifact: { fields: { sha256: 'string', file: 'string' }, required: ['sha256', 'file'] },
    testedState: 'string',
  } satisfies Record<keyof TestResultFiles, SettingShape>,
  required: ['file', 'tests'],
};

/** What a part of the policy may ask for. Each asks for the tests: their results count for one state only, so none could be left out */
// @implements CONFIG-1, CONFORM-2
const asked = (...of: Asked[]): SettingShape => ({ list: { in: of }, holds: 'test' });
// @implements CONFIG-1, CONFORM-2
const VERIFICATION_FIELDS = {
  level: { in: ['recorded', 'signed', 'audited'] },
  policy: {
    fields: {
      // a change of what is audited itself is settled by no judgment of an impact, and the evidence of an audit does not hold the environment
      subject: asked('test', 'audit'), premises: asked('test', 'audit', 'impact'), data: asked('test', 'audit', 'impact'), environment: asked('test'), reading: asked('test', 'audit', 'impact'),
    } satisfies Record<keyof VerificationPolicy, SettingShape>,
  },
} satisfies Record<keyof VerificationSettings, SettingShape>;

/** The form of `ssot`: each field of `SsotSettings` */
// @implements CONFIG-1
const SETTINGS_SHAPE: SettingShape = {
  fields: {
    root: 'string',
    results: { list: { oneOf: ['string', RESULT_FILES] } },
    fragments: { list: { fields: { sources: GLOBS, tests: GLOBS, targets: { list: { in: FRAGMENT_LANGUAGES } } } satisfies Record<keyof FragmentGlobs, SettingShape> } },
    files: { list: ITEM_FILES },
    generated: { list: ITEM_FILES },
    vendored: { list: ITEM_FILES },
    testSupport: { list: ITEM_FILES },
    testData: { list: ITEM_FILES },
    requireRequirementTrace: { oneOf: [{ is: true }, { fields: { enforce: { is: false }, reason: 'text' }, required: ['enforce', 'reason'], label: "{ enforce: false, reason: '<why>' }" }] },
    values: 'boolean',
    verification: { fields: VERIFICATION_FIELDS, required: ['level'], label: '{ level: recorded }, or the level signed or audited' },
    rigor: { value: { fields: { verification: { fields: VERIFICATION_FIELDS } } satisfies Record<keyof RigorSettings, SettingShape> } },
    docs: GLOBS,
    requireUsecase: 'boolean',
    // the value of `mode` is checked by the coverage (`ssot-coverage.ts`)
    coverage: {
      fields: {
        mode: 'string',
        languageNames: { keys: FRAGMENT_LANGUAGES, value: { oneOf: ['string', { list: 'string' }] } },
        criteria: { in: ['error', 'count'] },
        evidence: { in: ['error', 'count'] },
      } satisfies Record<keyof CoverageSettings, SettingShape>,
      required: ['mode'],
    },
  } satisfies Record<keyof SsotSettings, SettingShape>,
};

/**
 * The errors of the settings `ssot` of the speckeeper config, each with the path of its field: a field that is not known, and a value of
 * another form than the field takes. The same for every kind of config file, as each is read into the same value.
 */
// @implements CONFIG-1
export function ssotSettingsErrors(settings: unknown): string[] {
  const errors = settingErrors(settings, SETTINGS_SHAPE, 'ssot');
  if (errors.length > 0) return errors;
  const { results = [], rigor, verification } = settings as SsotSettings;
  // what the form of one field does not tell: a field that would do nothing without another one, or beside it
  if (rigor !== undefined && verification === undefined) errors.push('ssot.rigor is there without ssot.verification: write the level of the requirements that name none');
  results.forEach((entry, index) => {
    if (typeof entry === 'string' || entry.testedState === undefined) return;
    if (entry.testedCommit !== undefined) errors.push(`ssot.results[${index}] has testedCommit and testedState: write one of them`);
    if (verification === undefined) errors.push(`ssot.results[${index}] has testedState without ssot.verification, which gives the states`);
  });
  return errors;
}

// @implements TRACE-1
export interface SsotRequirement {
  id: string;
  /** IDs of the acceptance criteria; a match on one counts for the requirement */
  criteria: string[];
}

/** An acceptance criterion of an Instance */
// @implements COVER-3, COVER-15
export interface SsotCriterion {
  id: string;
  /** The ways of its verification (at least one): the one of `verificationMethod` and `evidence`, or those of `verificationMethods` */
  ways: SsotWay[];
  /** One of the ways is enough (`any` of `verificationMethods`); else each of them is needed */
  any: boolean;
  /** `kind` (`normal` or `robust`), when it has one */
  kind?: string;
}

/** One way of the verification of an acceptance criterion */
// @implements COVER-3, COVER-15
export interface SsotWay {
  /** `verificationMethod`, or `method` of an entry of `verificationMethods`, when it has one */
  method?: string;
  /** `evidence`: the paths and the IDs of its record */
  evidence: string[];
}

/** What a reader found of two requirements (`relation-finding.schema.yaml`) */
// @implements TRACE-26, TRACE-28
export interface SsotFinding {
  target: string;
  finding: 'contradiction' | 'none';
  note: string;
  /** How a contradiction was resolved; it stands without one */
  resolution?: string;
}

/** An Instance as the trace of the sources sees it: its Contract and the fields that tie it to others */
// @implements TRACE-1
export interface SsotItem {
  contract: string;
  /** What a design item (`speckeeper.design-item`) is derived from: `requirement`, `record`, `standard` or `implementation` */
  derivedFrom: string[];
  satisfiesTargets: string[];
  refinesTargets: string[];
  /** The kinds of the basis of a requirement (`decision`, `standard`, `none`) */
  basisKinds: string[];
  /** `derived` of a requirement that comes from no use case, with its `derivedRationale` */
  derived?: { rationale: string };
  /** `acceptsInput` of a requirement: it takes an input from outside */
  acceptsInput: boolean;
  /** `confirmed` or `unconfirmed` (a requirement) */
  confirmation?: string;
  /** The languages of `appliesTo` (a design item and a decision) */
  languages: string[];
  /** The databases of `appliesTo`; without any, the item is of each */
  dialects: string[];
  /** `excludesTargets`: the items of its kind that cannot be in force where it is */
  excludes: string[];
  /** `relationFindings` of a requirement: what a reader found of it and another one */
  findings: SsotFinding[];
  /** The acceptance criteria (`acceptanceCriteria`), with what the coverage reads of them */
  criteria: SsotCriterion[];
  /** The file of the Instance, relative to the folder of the speckeeper config */
  file: string;
  /** The values to compare (`values` of a design item and a decision) */
  values: SsotValue[];
  /** All fields of the Instance as they are written, for the texts that documents embed */
  fields: Readonly<Record<string, unknown>>;
}

/** One value of `values`: `language` and `dialect` left out stand for every language and dialect */
// @implements VALUE-1
export interface SsotValue {
  subject: string;
  property: string;
  value: unknown;
  language?: string;
  dialect?: string;
  /** The code that implements the item holds the value as a literal (`ssot-values.ts`) */
  inCode?: boolean;
}

// @implements TRACE-1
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
  /** The fields of ssot.config.yaml that the check reads besides the Instances, read once with them */
  config: SsotConfigFields;
}

/** The fields of ssot.config.yaml that the check reads: the folders of the Contracts, the outputs of generate and the bindings of the Instances */
// @implements TRACE-11, TRACE-13, COVER-8
export interface SsotConfigFields {
  contracts?: string[];
  generate?: { renderer: string; output: string }[];
  /** The Contract of each binding (`<id>@<version>`) */
  instances?: { contract?: string }[];
}

/** An Instance that holds an ID: as its own ID, or as the ID of one of its acceptance criteria */
// @implements TRACE-2
export interface IdOwner {
  contract: string;
  /** The document of the Instance, relative to the folder of ssot.config.yaml (`<file>[<n>]` for a file of several documents) */
  location: string;
  criterion: boolean;
}

// @implements TRACE-17, TRACE-24
export interface SsotIssue {
  /** The kind of the failure (`SSOT_ISSUES` of `ssot-issues.ts`), which `check` writes before the message */
  code: SsotIssueCode;
  severity: 'error' | 'warning';
  message: string;
  specId?: string;
}

// @implements TRACE-1
const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : typeof value === 'string' ? [value] : [];

/** The fields of an acceptance criterion as they are written (`acceptance-criterion.schema.yaml`) */
// @implements COVER-3, COVER-15
interface CriterionFields {
  id: string;
  kind?: unknown;
  verificationMethod?: unknown;
  evidence?: unknown;
  verificationMethods?: { all?: { method?: unknown; evidence?: unknown }[]; any?: { method?: unknown; evidence?: unknown }[] };
}

// @implements COVER-3, COVER-15
function readCriterion({ id, kind, verificationMethod, evidence, verificationMethods }: CriterionFields): SsotCriterion {
  const several = verificationMethods?.all ?? verificationMethods?.any;
  const ways = several ?? [{ method: verificationMethod, evidence }];
  return { id, kind: strings(kind)[0], any: verificationMethods?.any !== undefined, ways: ways.map((way) => ({ method: strings(way.method)[0], evidence: strings(way.evidence) })) };
}

/**
 * The Instances of ssot.config.yaml. Settings with an error (`ssotSettingsErrors`) throw before anything reads them, so no command runs on
 * settings that would not be applied as written.
 */
// @implements TRACE-1, TRACE-2, TYPE-6, CONFIG-1
export async function loadSsotSpecs(rootDir: string, settings: SsotSettings): Promise<SsotSpecs> {
  const errors = ssotSettingsErrors(settings);
  if (errors.length > 0) throw new Error(`The settings of ssot are not valid:\n${errors.map((error) => `  - ${error}`).join('\n')}`);
  const { directorySource, loadInstances } = await import('ssot-contracts');
  const ssotRoot = ssotRootOf(rootDir, settings);
  const source = directorySource(ssotRoot);
  const instances = loadInstances(source);
  // the configuration that loadInstances read: a valid one, or it threw
  const config = (source.readDocuments('ssot.config.yaml')[0] ?? {}) as SsotConfigFields;
  const specs: SsotSpecs = { ids: [], requirements: [], entries: [], files: [], items: new Map(), criteria: new Map(), owners: new Map(), config };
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
        ...(value!['derived'] === true ? { derived: { rationale: strings(value!['derivedRationale'])[0] ?? '' } } : {}),
        acceptsInput: value!['acceptsInput'] === true,
        ...(typeof value!['confirmation'] === 'string' ? { confirmation: value!['confirmation'] } : {}),
        languages: strings((value!['appliesTo'] as { languages?: unknown } | undefined)?.languages),
        dialects: strings((value!['appliesTo'] as { dialects?: unknown } | undefined)?.dialects),
        excludes: strings(value!['excludesTargets']),
        findings: (value!['relationFindings'] as SsotFinding[] | undefined) ?? [],
        fields: value!,
        criteria: ((value!['acceptanceCriteria'] as CriterionFields[] | undefined) ?? []).map(readCriterion),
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
// @implements IMPACT-705, REVIEW-1214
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

/**
 * Compare the requirements with the matches of the scan and with the test results. `scanned` are the IDs that the annotations of the sources name and
 * no spec has.
 * `inventory` is the result of `checkSsotInventory`, when the settings ask for it: its issues are added, and the IDs that the fragments
 * name and no Instance join `scanned`, once for each ID and place.
 * With `coverage` of the settings, the coverage by language (`checkSsotCoverage`) is added: its mode is the first line of the summary. `report` gives
 * what the summary counts, and the verdict of each requirement, as data. `states` are the values of the requirements for their tests (`verification`): `tested` then tells
 * of each requirement what the results say that were taken in this state.
 */
// @implements TRACE-2, TRACE-5, TRACE-22, COVER-9, SCOPE-005, CHECK-609, EVIDENCE-3
export function checkSsotSpecs(
  specs: SsotSpecs,
  matches: GlobalScanResult,
  scanned: { id: string; location: string }[],
  rootDir: string,
  settings: SsotSettings,
  inventory?: SsotInventory,
  states?: ReadonlyMap<string, string>,
): { issues: SsotIssue[]; summary: string; details: string[]; markedDocuments: number; report: () => SsotReport; tested: ReadonlyMap<string, TestedRequirement> } {
  // the documents of docs, read once for the check of the documents and the coverage; the IDs of their implementation marks are annotations
  const documents = settings.docs === undefined ? undefined : readDocuments(rootDir, settings, inventory?.tracked);
  const known = new Set(idsOf(specs));
  const marked = (documents?.documents ?? []).flatMap(({ path, marks }) =>
    marks.flatMap(({ line, ids }) => ids.filter((id) => !known.has(id)).map((id) => ({ id, location: `${path}:${line}` }))),
  );
  const unknown = [...new Map([...scanned, ...(inventory?.unknown ?? []), ...marked].map((found) => [`${found.id} ${found.location}`, found])).values()];
  const issues: SsotIssue[] = [];
  const error = reporterOf(issues);
  for (const { id, location } of unknown) error('ANNOTATION-001', `Annotation names the unknown ID "${id}" (${location})`, id);
  // The IDs that two Instances share, or an Instance and an acceptance criterion: a reference to the ID would name both
  const ssotRoot = ssotRootOf(rootDir, settings);
  for (const [id, owners] of specs.owners) {
    if (owners.length < 2) continue;
    const held = owners.map((o) => `${o.contract}${o.criterion ? ' (acceptance criterion)' : ''} in ${projectPath(rootDir, resolve(ssotRoot, o.location))}`);
    error('INSTANCE-001', `The ID "${id}" is held by ${owners.length} items: ${held.join('; ')}`, id);
  }
  checkRobustCriteria(specs, error);
  checkExclusions(specs, error);
  checkContradictions(specs, error);
  issues.push(...(inventory?.issues ?? []));
  const resultFiles = readResultFiles(rootDir, settings, states);
  issues.push(...(documents?.issues ?? []));
  const tests = tieSsotTests(specs, rootDir, settings, inventory, resultFiles.files);
  issues.push(...tests.issues);
  const coverage = takesCoverage(settings) ? checkSsotCoverage(specs, rootDir, settings, inventory, documents?.documents, tests) : undefined;
  issues.push(...(coverage?.issues ?? []));
  const rules = takesRules(settings) ? checkSsotRules(specs, rootDir, settings, inventory, documents?.documents) : undefined;
  issues.push(...(rules?.issues ?? []));
  issues.push(...resultFiles.issues);
  // With fragments, the results that tie to the tests tell the results of a requirement; without them, the IDs in the names of the results do
  const reaching = reachingItems(specs);
  const { passed, failed } = takesRequirementResults(settings) ? requirementResults(specs, tests) : readResults(specs, reaching, resultFiles.files);
  const outcomes = states === undefined ? undefined : currentResults(specs, tests);
  const tested = new Map<string, TestedRequirement>();

  let implemented = 0;
  let withTest = 0;
  // Of the requirements that are verified otherwise than by a test, those that no test names itself: a test of what satisfies one is none of it
  let otherwise = 0;
  let testedOtherwise = 0;
  let notImplemented = 0;
  let notTested = 0;
  let failing = 0;
  // What the annotations of the sources, the inventory and the documents name implements and tests a requirement through the design items that satisfy it
  const reached = requirementsReached(specs, matches, inventory, documents?.documents ?? []);
  // A requirement without an implementation, a test or (with results) a passed result fails. What an error of the coverage says of it is not said again
  const said = coverage?.requirementGaps;
  const facts: RequirementFacts[] = [];
  // the evidence that names no record is an error of the coverage, or none
  let records: ReadonlySet<string> | undefined;
  const recorded = (): ReadonlySet<string> => (records ??= recordedCriteria(specs, () => inventory?.tracked ?? trackedFiles(rootDir), () => {}));
  const isRecorded: IsRecorded = (criterion) => recorded().has(criterion);
  const saidByResults = (id: string): boolean => settings.coverage?.mode === 'results' && said?.result.has(id) === true;
  for (const requirement of specs.requirements) {
    const { id } = requirement;
    if (reached.implemented.has(id)) implemented++;
    else {
      notImplemented++;
      if (!said?.implementation.has(id)) error('REQUIREMENT-001', 'No implementation names the requirement', id);
    }
    const languages = (reaching.get(id) ?? []).flatMap((each) => specs.items.get(each)!.languages);
    const asks = asksForTest(specs.items.get(id)!, reached.inCode.has(id) ? [] : languages, isRecorded);
    const hasTest = reached.tested.has(id);
    const withoutTest = verifiedWithoutTest(specs.items.get(id)!.criteria, isRecorded) && !reached.testedItself.has(id);
    const readsResults = (settings.results ?? []).length > 0;
    const outcome = outcomes?.get(id) ?? 'none';
    const before = runsBefore(resultFiles.files, id);
    // a test of an item that two requirements share may have passed in the state of the other one only
    const none = !passed.has(id) || (before.length > 0 && outcome === 'none');
    facts.push({
      id, implementation: reached.implemented.has(id), test: hasTest && !withoutTest, testRequired: asks, withoutTest,
      result: !readsResults ? null : failed.has(id) ? 'failed' : none ? 'none' : 'passed',
    });
    if (withoutTest) {
      otherwise++;
      if (hasTest) testedOtherwise++;
    }
    // one that needs no test, or whose test a record stands for, lacks none
    tested.set(id, { outcome: outcome === 'none' && !asks ? 'passed' : outcome, said: outcome === 'failed' || !hasTest, before });
    if (hasTest) withTest++;
    else if (asks) {
      notTested++;
      if (!said?.test.has(id)) error('REQUIREMENT-002', 'No test names the requirement', id);
    }
    if (failed.has(id)) {
      failing++;
      // with fragments, the error of the test itself says it (`tieSsotTests`)
      if (!takesRequirementResults(settings)) error('REQUIREMENT-003', 'A test of the requirement failed or was skipped', id);
    } else if (readsResults && states === undefined && hasTest && asks && !passed.has(id) && !saidByResults(id)) {
      // with the states, the check of the verification says it
      error('REQUIREMENT-004', 'No test result names the requirement', id);
    }
  }

  const discrepancies = unknown.length + notImplemented + notTested + failing;
  const summary =
    `Requirements: ${specs.requirements.length}, implemented: ${implemented}, tested: ${withTest}, discrepancies: ${discrepancies} ` +
    `(unknown IDs ${unknown.length}, not implemented ${notImplemented}, not tested ${notTested}, failing ${failing}; a requirement can count twice)`;
  // the forgotten relations are looked for with the fragments, whose IDs tie the requirements
  const candidates = inventory === undefined || settings.fragments === undefined ? undefined : candidateLines(specs, relationCandidates(specs, inventory));
  const lines = [
    ...(typeof settings.requireRequirementTrace === 'object'
      ? [`Reaching a requirement is not enforced (fragments that reach none: ${unreachedCount(inventory)}): ${settings.requireRequirementTrace.reason}`]
      : []),
    ...(coverage === undefined ? [] : [coverage.head]),
    summary,
    ratioLine(specs.requirements.length, implemented, withTest - testedOtherwise, otherwise),
    ...(inventory?.summary ?? []),
    ...tests.summary,
    ...(coverage?.summary ?? []),
    ...(rules?.summary ?? []),
    ...(candidates === undefined ? [] : [candidates.summary]),
  ];
  const report = (): SsotReport => {
    const requirements = facts.map((fact) => requirementReport(specs, fact, recorded(), coverage));
    const all = requirements.length;
    const having = (verdict: RequirementReport['verdict']) => shareOf(requirements.filter((requirement) => requirement.verdict === verdict).length, all);
    const trace = settings.requireRequirementTrace;
    const roles = inventory?.unreached ?? {};
    return {
      mode: coverage?.counts === undefined ? 'none' : settings.coverage!.mode,
      criteria: coverage?.counts === undefined ? null : (settings.coverage!.criteria ?? 'error'),
      evidence: coverage?.counts === undefined ? null : (settings.coverage!.evidence ?? 'count'),
      requirementTrace: typeof trace === 'object' ? { enforced: false, reason: trace.reason, unreached: unreachedTotal(inventory), roles } : { enforced: true },
      counts: {
        requirements: all, implemented: shareOf(implemented, all), tested: shareOf(withTest - testedOtherwise, all), verifiedOtherwise: otherwise,
        met: having('met'), partial: having('partial'), none: having('none'),
      },
      ...(coverage?.counts === undefined ? {} : { coverage: coverage.counts }),
      requirements,
    };
  };
  return { issues, summary: lines.join('\n  '), details: candidates?.details ?? [], markedDocuments: (documents?.documents ?? []).filter(({ marks }) => marks.length > 0).length, report, tested };
}

/** What the results say of the tests of a requirement in its state of now */
// @implements EVIDENCE-3
export interface TestedRequirement {
  outcome: CurrentResult;
  /** Another failure says already that it has no test, or that a test failed */
  said: boolean;
  /** The runs of its tests in an earlier state */
  before: TestedState[];
}

// @implements EVIDENCE-3
const runsBefore = (files: readonly ResultFile[], id: string): TestedState[] => files.flatMap(({ of }) => (of === undefined || of === 'commit' || of.current.has(id) ? [] : [of]));

/** What the check found of a requirement, as its errors tell it */
// @implements CHECK-609
interface RequirementFacts {
  id: string;
  implementation: boolean;
  test: boolean;
  testRequired: boolean;
  /** It is verified otherwise than by a test, and no test names it */
  withoutTest: boolean;
  result: RequirementReport['result'];
}

/** The verdict of a requirement (`Verdict`) with what it is made of; the coverage judges it by its languages, and without it the annotations and the results do */
// @implements CHECK-609
function requirementReport(specs: SsotSpecs, facts: RequirementFacts, recorded: ReadonlySet<string>, coverage: SsotCoverage | undefined): RequirementReport {
  const { id, implementation, test, testRequired, withoutTest, result } = facts;
  const item = specs.items.get(id)!;
  const byLanguage = coverage?.requirements?.get(id);
  const criteria = item.criteria.map((criterion) => ({
    id: criterion.id, methods: criterion.ways.flatMap((way) => way.method ?? []), combination: criterion.any ? ('any' as const) : ('all' as const), record: recorded.has(criterion.id), verification: coverage?.criteria?.get(criterion.id) ?? null,
  }));
  const verified = withoutTest ? criteria.every((criterion) => criterion.record) : !testRequired || (test && (result === null || result === 'passed'));
  const met = implementation && result !== 'failed' && (byLanguage === undefined ? verified : byLanguage.met);
  const nothing = !implementation && !test && !criteria.some((criterion) => criterion.record);
  return {
    id, file: item.file, verdict: met ? 'met' : nothing ? 'none' : 'partial', implementation, test, testRequired, result,
    verification: byLanguage?.verification ?? null, languages: byLanguage?.languages ?? [], criteria,
  };
}

/** The numbers and the ratios of all requirements that have code, and that have a test */
// @implements COVER-13, FR-009
function ratioLine(all: number, withCode: number, withTest: number, otherwise: number): string {
  return (
    `Of all ${all} requirements, with code: ${withCode} (${percentage(withCode, all)}); with a test: ${withTest} (${percentage(withTest, all)}); ` +
    `verified otherwise than by a test (not counted as with a test): ${otherwise}`
  );
}

/** A ratio in tenths of a percent, rounded down: 100% is all and 0% is none, and some that round down to none are `<0.1%` */
// @implements COVER-13
function percentage(part: number, all: number): string {
  if (all === 0) return 'no ratio';
  const tenths = Math.floor((part * 1000) / all);
  return part > 0 && tenths === 0 ? '<0.1%' : `${tenths / 10}%`;
}

/**
 * The requirements that the annotations of the sources, the inventory and the documents reach (`reachOfAll` of the inventory), by what the coverage
 * counts as an implementation: a match of a source of the relation `implements`, an implementation fragment, a whole file or a document by the design items and decisions that its annotation `implements` names (a document also by the
 * items that it writes), and a generated file of a language by the items of its line; `inCode` and `testedItself` are those that a fragment or a generated file, and a
 * test, names itself; a test (a match of a source of the relation `verifiedBy`, or a test fragment) by the requirements that its annotation `verifies` names, with their acceptance
 * criteria, and by the design items and decisions that it names, with their acceptance criteria.
 */
// @implements COVER-9
function requirementsReached(
  specs: SsotSpecs,
  matches: GlobalScanResult,
  inventory: SsotInventory | undefined,
  documents: SsotDocument[],
): Record<'implemented' | 'inCode' | 'tested' | 'testedItself', Set<string>> {
  const implemented = new Set<string>();
  const inCode = new Set<string>();
  const tested = new Set<string>();
  const testedItself = new Set<string>();
  const isRequirement = (id: string): boolean => REQUIREMENT_CONTRACTS.has(specs.items.get(id)?.contract ?? '');
  const reach = (into: Set<string>, ids: string[]): void => {
    const found = reachOfAll(specs, ids);
    if (found.kind === 'requirement') for (const id of found.requirements) into.add(id);
  };
  const code = (ids: string[]): void => {
    reach(implemented, ids);
    for (const id of ids) if (isRequirement(id)) inCode.add(id);
  };
  // an acceptance criterion stands for the Instance that holds it
  const holder = (id: string): string => specs.criteria.get(id) ?? id;
  const test = (ids: string[]): void => {
    const named = ids.map(holder);
    for (const id of named) if (isRequirement(id)) testedItself.add(id);
    reach(tested, named);
  };
  for (const [id, found] of matches) {
    if (found.some((match) => match.relation === 'implements')) code([holder(id)]);
    if (found.some((match) => match.relation === 'verifiedBy')) test([id]);
  }
  for (const source of inventory?.scanned ?? []) {
    for (const fragment of source.fragments) {
      if (fragment.kind !== 'test') {
        // a helper of the tests implements nothing
        if (!source.test) code(fragment.implements);
        continue;
      }
      test(fragment.verifies);
    }
  }
  for (const file of inventory?.generated ?? []) if (file.language !== undefined) code(file.items);
  for (const file of inventory?.wholeFiles ?? []) reach(implemented, file.implements);
  for (const document of documents) reach(implemented, document.implements);
  for (const id of testedItself) tested.add(id);
  return { implemented, inCode, tested, testedItself };
}

/**
 * The result files of `results`, each read once (`readTestReport`) for the results of the requirements and for the coverage, with the
 * errors of a pattern that matches no file, of a file that is no report, and of an entry whose results are not of what is checked: its files are
 * not read, so neither a success nor a failure of them counts
 */
// @implements COVER-5, TRACE-22, COVER-14, EVIDENCE-3
function readResultFiles(rootDir: string, settings: SsotSettings, states?: ReadonlyMap<string, string>): { files: ResultFile[]; issues: SsotIssue[] } {
  const files: ResultFile[] = [];
  const issues: SsotIssue[] = [];
  const error = reporterOf(issues);
  const entries = (settings.results ?? []).map((entry) => {
    const pattern = typeof entry === 'string' ? entry : entry.file;
    return { entry, pattern, matched: globSync(pattern, { cwd: rootDir, filesOnly: true }) };
  });
  let read: WorkingTree | undefined;
  const written = (): string[] =>
    entries.flatMap(({ entry, matched }) => [...matched, ...(typeof entry === 'string' ? [] : [entry.testedCommit, entry.testedArtifact?.sha256, entry.testedArtifact?.file, entry.testedState].filter((path) => path !== undefined))]);
  const tree = (): WorkingTree => (read ??= readWorkingTree(rootDir, written()));
  for (const { entry, pattern, matched } of entries) {
    if (matched.length === 0) error('RESULT-001', `No test result file matches: ${pattern}`);
    const state = matched.length === 0 || typeof entry === 'string' || entry.testedState === undefined ? undefined : readTestedState(rootDir, entry.testedState, pattern, states ?? new Map());
    const stateProblem = state !== undefined && 'code' in state ? state : undefined;
    const problem = matched.length === 0 || typeof entry === 'string' ? undefined : (targetProblem(rootDir, entry, tree) ?? stateProblem);
    if (problem !== undefined) error(problem.code, problem.message);
    const of = state !== undefined && !('code' in state) ? state : typeof entry !== 'string' && entry.testedCommit !== undefined ? ('commit' as const) : undefined;
    for (const file of matched) {
      let report: TestReport | undefined;
      try {
        if (problem === undefined) report = readTestReport(resolve(rootDir, file));
      } catch {
        error('RESULT-002', `Test result file not readable: ${file}`);
      }
      files.push({ file, ...(typeof entry === 'string' ? {} : { tests: entry.tests }), ...(report === undefined ? {} : { report }), ...(of === undefined ? {} : { of }) });
    }
  }
  return { files, issues };
}

// @implements TRACE-22
function readResults(specs: SsotSpecs, reaching: ReadonlyMap<string, string[]>, files: ResultFile[]): { passed: Set<string>; failed: Set<string> } {
  const passed = new Set<string>();
  const failed = new Set<string>();
  const named = specs.requirements.map(({ id }) => ({
    id,
    ids: [id, ...(reaching.get(id) ?? [])].flatMap((each) => [each, ...specs.items.get(each)!.criteria.map((criterion) => criterion.id)]),
  }));
  const ids = [...new Set(named.flatMap((requirement) => requirement.ids))];
  for (const { report } of files) {
    if (report === undefined) continue;
    const results = summarizeTestReport(report, ids);
    for (const id of results.passed) passed.add(id);
    for (const id of results.failed) failed.add(id);
  }
  const having = (found: Set<string>): Set<string> => new Set(named.filter((requirement) => requirement.ids.some((id) => found.has(id))).map(({ id }) => id));
  return { passed: having(passed), failed: having(failed) };
}

// @implements TRACE-10
const unreachedTotal = (inventory: SsotInventory | undefined): number => Object.values(inventory?.unreached ?? {}).reduce((sum, count) => sum + count, 0);

/** The number of what reaches no requirement, and the number in each role */
// @implements TRACE-10
function unreachedCount(inventory: SsotInventory | undefined): string {
  const counts = Object.entries(inventory?.unreached ?? {});
  return [String(unreachedTotal(inventory)), counts.map(([role, count]) => `${role} ${count}`).join(', ')].filter(Boolean).join('; ');
}
