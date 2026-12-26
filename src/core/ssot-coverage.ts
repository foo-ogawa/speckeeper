/**
 * The coverage by language for `check` (`coverage` of `ssot`): each design item, decision and requirement has, in each language it applies to,
 * an implementation fragment and a test (in the mode `results`, a test whose results all passed); a test of an acceptance criterion of an item
 * is a test of the item. An item whose acceptance criteria are all verified otherwise than by a test (`verifiedWithoutTest`) needs no test: it is
 * no item verified by a test, and is counted by whether each criterion has its record (`evidence`), whose lack does not fail. A kind that no binding of ssot.config.yaml binds is counted as none and does not fail. Apart from the items, each
 * acceptance criterion whose verification method is `test` has a test in each language of its item (the tests of the languages together):
 * `criteria: error` (the default) fails a criterion without one, `count` only counts them; with either, the items that are covered and still
 * have such criteria are counted with their IDs. A test counts for the languages of its glob, or for the language that its
 * `@verifies(<language>)` names. In the mode `results`, the results of the files of `results` are first tied to the test fragments. The
 * languages `file` (a file of files, by the IDs of its line and the `@implements` of its head) and `doc` (a document of docs, by its
 * `ssot_text` markers and its implementation marks) ask for an implementation and no test; they are counted on a line of their own.
 *
 * It reads no source, no document and no test result file again (the fragments are the ones of the inventory, the documents and the result
 * files the ones that the check read), and the `go.mod` of each folder of Go tests once. It does not count by database.
 */
import { readFileSync } from 'node:fs';
import { posix, resolve } from 'node:path';
import { globMatcher } from '../utils/glob.js';
import type { TestCaseResult } from './dsl/test-verification.js';
import { detectLanguage, fragmentScanners, type AnnotatedFragment, type FragmentLanguage } from './fragments/index.js';
import { reachOfAll, trackedFiles, type ScannedSource, type SsotInventory } from './ssot-inventory.js';
import type { SsotDocument } from './ssot-rules.js';
import { DECISION_CONTRACT, DESIGN_CONTRACT, projectPath, REQUIREMENT_CONTRACTS } from './ssot-names.js';
import { reporterOf, type Report } from './ssot-issues.js';
import { percentOf, type CoverageCount, type KindCount, type RequirementCoverage, type VerificationIds } from './ssot-report.js';
import type { CoverageSettings, ResultFile, SsotCriterion, SsotIssue, SsotItem, SsotSettings, SsotSpecs, SsotWay } from './ssot-specs.js';

// @implements COVER-8
export interface SsotCoverage {
  issues: SsotIssue[];
  /** The first line of the summary of the SSOT: the mode of the coverage */
  head: string;
  /** The lines of the counts, after the lines of the inventory */
  summary: string[];
  /**
   * The requirements of which an error of the coverage says that an implementation is missing, that a test is (also of an acceptance criterion),
   * or that a test or a passed result is in one of their languages; one that applies to no language is in each
   */
  requirementGaps?: { implementation: Set<string>; test: Set<string>; result: Set<string> };
  /** The counts of the summary as data, the verdict of each requirement and how each acceptance criterion is verified, for the output as JSON */
  counts?: CoverageCount;
  requirements?: ReadonlyMap<string, RequirementCoverage>;
  criteria?: ReadonlyMap<string, SsotVerification>;
}

/** The test fragments, and the languages in which each ID has one (`tieSsotTests`) */
// @implements COVER-5
export interface SsotTests {
  units: TestUnit[];
  verified: LanguagesOfIds;
  /**
   * The languages in which a test of the ID has results that all passed, and in which one has a result that did not (empty without `results`). Each
   * ID of `failed` is one of a test that an error of `issues` names, so no other error says it again
   */
  passed: LanguagesOfIds;
  failed: LanguagesOfIds;
  issues: SsotIssue[];
  /** The line of the counts of the ties */
  summary: string[];
}

/** The languages of each ID */
// @implements COVER-1
type LanguagesOfIds = Map<string, Set<string>>;

/** A result of a test fragment: a failed one ran and did not pass, a skipped one did neither */
// @implements COVER-5
interface TiedResult {
  passed: boolean;
  failed: boolean;
  child: string;
  /** What tells that it is of what is there now (`ResultFile`) */
  of?: ResultFile['of'];
}

/** A test fragment with the languages it counts for and the results tied to it */
// @implements COVER-5
interface TestUnit {
  path: string;
  language: FragmentLanguage;
  /** The languages of its glob: its `targets`, or else the language of the file (an ID of `@verifies(<language>)` counts for that language) */
  languages: FragmentLanguage[];
  /** The glob that selected the file has `targets`: its children may run once for each language */
  targeted: boolean;
  fragment: AnnotatedFragment;
  /** The results tied to the fragment, each with the part of its name below the fragment (`''` for the result of the fragment itself) */
  results: TiedResult[];
}

// @implements COVER-8
const NO_LANGUAGE = 'without a language';
/** The values of `appliesTo.languages` that are no language of fragments: a file of files, a document of docs; they need no test */
// @implements COVER-1
const FILE = 'file';
// @implements COVER-1
const DOC = 'doc';
// @implements COVER-1
export const WHOLE_LANGUAGES: readonly string[] = [FILE, DOC];
// @implements COVER-1
const IMPLEMENTATION_GAPS: Readonly<Record<string, string>> = { [FILE]: 'no file of files names it', [DOC]: 'no document of docs names it' };
/** What an item lacks of a test, in the errors */
// @implements COVER-1
const NO_TEST = 'no test';
// @implements COVER-4
const NO_PASSING_TEST = 'no passing test';
// @implements COVER-1
const TEST_GAPS: readonly string[] = [NO_TEST, NO_PASSING_TEST];
// @implements COVER-1
const isFragmentLanguage = (language: string): boolean => Object.hasOwn(fragmentScanners, language);
// @implements COVER-8
const DATABASE_LINE = 'The coverage is counted by language, not by database (dialects).';

/** The verification methods by which a criterion is verified without a test (`acceptance-criterion.schema.yaml`) */
// @implements COVER-3
const OTHER_METHODS: ReadonlySet<string | undefined> = new Set(['review', 'demo', 'inspection', 'analysis']);

/** The ways of a criterion that ask for a record, and not for a test */
// @implements COVER-3, COVER-15
const otherWays = (criterion: SsotCriterion): SsotWay[] => criterion.ways.filter((way) => OTHER_METHODS.has(way.method));

/** Whether a criterion has the records that it asks for, each of which is there (`recordedCriteria`); asked only where a record stands for a test */
// @implements COVER-15
export type IsRecorded = (criterion: string) => boolean;

/**
 * True when a criterion needs a test: a way of it names `test`, no method or an unknown one. Where one way is enough, a record of another way that is
 * there stands for the test.
 */
// @implements COVER-3, COVER-15
const needsTest = (criterion: SsotCriterion, isRecorded: IsRecorded): boolean => {
  const others = otherWays(criterion).length;
  return others < criterion.ways.length && !(criterion.any && others > 0 && isRecorded(criterion.id));
};

/** True for a criterion that needs a test and names the method `test` */
// @implements COVER-3, COVER-15
const verifiedByTest = (criterion: SsotCriterion, isRecorded: IsRecorded): boolean => needsTest(criterion, isRecorded) && criterion.ways.some((way) => way.method === 'test');

/** The methods of the records that a criterion lacks, where no test stands for them: each without one, or all of them where one is enough and none is there */
// @implements COVER-15
function missingRecords(criterion: SsotCriterion, isRecorded: IsRecorded): string[] {
  const others = otherWays(criterion);
  const missing = others.filter((way) => way.evidence.length === 0);
  return (criterion.any ? missing.length === others.length && !needsTest(criterion, isRecorded) : missing.length > 0) ? missing.map((way) => way.method!) : [];
}

/**
 * True when what holds these acceptance criteria (an item, or one criterion for itself) is verified otherwise than by a test, and so is asked for
 * none: it has criteria, and none needs a test. Without a criterion, or with one that names `test`, no method or an unknown one, it is not.
 */
// @implements COVER-1, COVER-3, COVER-15
export const verifiedWithoutTest = (criteria: readonly SsotCriterion[], isRecorded: IsRecorded): boolean =>
  criteria.length > 0 && !criteria.some((criterion) => needsTest(criterion, isRecorded));

/** The settings ask for the coverage */
// @implements COVER-1
export function takesCoverage(settings: SsotSettings): boolean {
  return settings.coverage !== undefined;
}

/**
 * The test fragments of the inventory with the results that tie to them: with `fragments` and `results`, for the results of the requirements in any
 * mode, and for the coverage in the mode `results`. A test counts for an ID in the languages that its annotation names for the ID, or
 * else in the languages of its glob. A test of an acceptance criterion is a test of the item that holds the criterion too.
 */
// @implements COVER-3, COVER-4, COVER-5, COVER-7
export function tieSsotTests(specs: SsotSpecs, rootDir: string, settings: SsotSettings, inventory: SsotInventory | undefined, resultFiles: ResultFile[]): SsotTests {
  const tests: SsotTests = { units: [], verified: new Map(), passed: new Map(), failed: new Map(), issues: [], summary: [] };
  for (const source of inventory?.scanned ?? []) {
    const languages = source.targets ?? [source.language];
    for (const fragment of source.fragments) {
      if (fragment.kind !== 'test') continue;
      tests.units.push({ path: source.path, language: source.language, languages, targeted: source.targets !== undefined, fragment, results: [] });
    }
  }
  const counted = settings.coverage?.mode === 'results';
  const tied = counted || takesRequirementResults(settings);
  const error = reporterOf(tests.issues);
  if (tied) tests.summary.push(tieResults(rootDir, resultFiles, tests.units, inventory?.scanned ?? [], counted, error));
  const runs = languageRuns(settings.coverage?.languageNames);
  const reaching = reachingItems(specs);
  // By the IDs of the items, the outcome of the results that count for one: all of them, but for those of a state, which count for the requirements that are in it still. An
  // item that reaches no requirement has no state, so all of them are its own
  const outcomesOf = (unit: TestUnit): ((item: string) => LanguageOutcomes) => {
    const ofAll = outcomeIn(unit, runs);
    if (!unit.results.some(({ of }) => typeof of === 'object')) return () => ofAll;
    return (item) => {
      const requirements = requirementsOfItem(specs, item);
      return outcomeIn({ ...unit, results: unit.results.filter(({ of }) => typeof of !== 'object' || requirements.length === 0 || requirements.some((id) => of.current.has(id))) }, runs);
    };
  };
  for (const unit of tests.units) {
    const outcomeOf = tied ? outcomesOf(unit) : () => NO_OUTCOME;
    let split = false;
    const failedIds = new Set<string>();
    const failedIn = new Set<FragmentLanguage>();
    for (const id of unit.fragment.verifies) {
      const item = specs.criteria.get(id) ?? id;
      const outcomes = outcomeOf(item);
      split ||= outcomes.split;
      const { named, passed, failed } = resultsFor(unit, id, outcomes, languagesOf(specs, reaching, item));
      for (const each of new Set([id, item])) {
        for (const language of named) add(tests.verified, each, language);
        for (const language of passed) add(tests.passed, each, language);
        for (const language of failed) {
          add(tests.failed, each, language);
          failedIds.add(id);
          failedIn.add(language);
        }
      }
    }
    // A test with a failed or skipped result fails the check once, whatever the items that it names are, and whatever else tests them
    if (failedIds.size === 0) continue;
    const { name, line } = unit.fragment;
    error('RESULT-003', `The test "${name}" failed or was skipped${split ? ` in ${[...failedIn].join(', ')}` : ''}: it verifies ${[...failedIds].join(', ')} (${unit.path}:${line})`);
  }
  return tests;
}

/** The languages that an item applies to: its own, or those of what reaches a requirement; none when it is not known */
// @implements COVER-6
const languagesOf = (specs: SsotSpecs, reaching: ReadonlyMap<string, string[]>, id: string): string[] => [id, ...(reaching.get(id) ?? [])].flatMap((each) => specs.items.get(each)?.languages ?? []);

/**
 * The languages of a test for an ID that it names (`named`: those of the annotation or the glob), and those of them in which its results passed. A failure is one in any language that the item
 * applies to, when the results are told apart by the language, and one in a language that it does not apply to is none of it
 */
// @implements COVER-4, COVER-6
function resultsFor(unit: TestUnit, id: string, { split, of }: LanguageOutcomes, languages: readonly string[]): Record<'named' | 'passed' | 'failed', FragmentLanguage[]> {
  const named = unit.fragment.verifiedIn.get(id) ?? unit.languages;
  const applies = split ? (languages.filter(isFragmentLanguage) as FragmentLanguage[]) : [];
  return { named, passed: named.filter((language) => of(language) === 'passed'), failed: (applies.length > 0 ? applies : named).filter((language) => of(language) === 'failed') };
}

/** The results of the requirements are those that tie to the tests of the fragments; without `fragments`, the names of the results tell them */
// @implements COVER-9
export function takesRequirementResults(settings: SsotSettings): boolean {
  return settings.fragments !== undefined && (settings.results ?? []).length > 0;
}

/** The requirements with a passed result, and with a failed or skipped one, of a test of them or of what reaches them (`reachingItems`) */
// @implements COVER-9
export function requirementResults(specs: SsotSpecs, tests: SsotTests): { passed: Set<string>; failed: Set<string> } {
  const reaching = reachingItems(specs);
  const having = (map: LanguagesOfIds): Set<string> =>
    new Set(specs.requirements.map(({ id }) => id).filter((id) => [id, ...(reaching.get(id) ?? [])].some((each) => map.has(each))));
  return { passed: having(tests.passed), failed: having(tests.failed) };
}

/** What the results say of the tests of a requirement in its state of now: all of its tests passed, one did not, or a test has no result of this state */
// @implements EVIDENCE-3
export type CurrentResult = 'passed' | 'failed' | 'none';

/**
 * What the results say of each requirement that were taken in its state of now: of the commit that is checked out (`testedCommit`), or of a state that is the same
 * (`testedState`). Results of which nothing tells it say nothing here. A result that failed or was skipped comes before one that passed in the same state. A requirement
 * without a test is not in the map.
 */
// @implements EVIDENCE-3
export function currentResults(specs: SsotSpecs, tests: SsotTests, settings: SsotSettings): Map<string, CurrentResult> {
  const runs = languageRuns(settings.coverage?.languageNames);
  const reaching = reachingItems(specs);
  const outcomes = new Map<string, CurrentResult>();
  for (const unit of tests.units) {
    for (const name of unit.fragment.verifies) {
      const item = specs.criteria.get(name) ?? name;
      for (const id of requirementsOfItem(specs, item)) {
        const own = outcomeIn({ ...unit, results: unit.results.filter(({ of }) => of === 'commit' || of?.current.has(id)) }, runs);
        const { passed, failed } = resultsFor(unit, name, own, languagesOf(specs, reaching, item));
        const both: CurrentResult[] = [outcomes.get(id) ?? 'passed', failed.length > 0 ? 'failed' : passed.length > 0 ? 'passed' : 'none'];
        outcomes.set(id, both.includes('failed') ? 'failed' : both.includes('none') ? 'none' : 'passed');
      }
    }
  }
  return outcomes;
}

/** The requirements that an item is, or reaches (`reachOfAll`) */
// @implements EVIDENCE-3
function requirementsOfItem(specs: SsotSpecs, item: string): string[] {
  const reach = reachOfAll(specs, [item]);
  return reach.kind === 'requirement' ? reach.requirements : [];
}

/**
 * True when an item that applies to these languages is asked for a test: not one that is verified otherwise (`verifiedWithoutTest`), nor one of
 * files and documents only, unless a criterion of it is verified by a test
 */
// @implements COVER-1, COVER-11
export function asksForTest(item: SsotItem, languages: readonly string[], isRecorded: IsRecorded): boolean {
  if (verifiedWithoutTest(item.criteria, isRecorded)) return false;
  return languages.length === 0 || languages.some(isFragmentLanguage) || item.criteria.some((criterion) => verifiedByTest(criterion, isRecorded));
}

/** The design items and decisions that reach each requirement by satisfiesTargets (`reachOfAll`, whatever a design item is derived from) */
// @implements COVER-2
export function reachingItems(specs: SsotSpecs): Map<string, string[]> {
  const reaching = new Map<string, string[]>();
  for (const contract of [DESIGN_CONTRACT, DECISION_CONTRACT]) {
    for (const [id, item] of specs.items) {
      const reach = item.contract === contract ? reachOfAll(specs, [id]) : undefined;
      if (reach?.kind !== 'requirement') continue;
      for (const requirement of reach.requirements) reaching.set(requirement, [...(reaching.get(requirement) ?? []), id]);
    }
  }
  return reaching;
}

/** `documents` are the documents of `docs` as the check read them, and `tests` the tests with their results (`tieSsotTests`) */
// @implements COVER-1, COVER-2, COVER-3, COVER-4, COVER-6, COVER-7, COVER-10, COVER-12, COVER-15
export function checkSsotCoverage(
  specs: SsotSpecs,
  rootDir: string,
  settings: SsotSettings,
  inventory: SsotInventory | undefined,
  documents: SsotDocument[] | undefined,
  tests: SsotTests,
): SsotCoverage {
  const coverage = settings.coverage!;
  const issues: SsotIssue[] = [];
  const error = reporterOf(issues);
  if (coverage.mode !== 'markers' && coverage.mode !== 'results') {
    error('COVERAGE-001', `ssot.coverage.mode is ${JSON.stringify(coverage.mode)}: write markers or results`);
    return { issues, head: `Coverage mode: ${String(coverage.mode)} (not counted)`, summary: [] };
  }
  const results = coverage.mode === 'results';
  const head = results ? 'Coverage mode: results (a test counts when its results all passed)' : 'Coverage mode: markers (a test counts by its @verifies)';
  // The inventory writes the line when it runs
  const summary: string[] = inventory === undefined ? [DATABASE_LINE] : [];

  const implemented = new Map<string, Set<string>>();
  let implementations = 0;
  for (const source of inventory?.scanned ?? []) {
    const languages = source.targets ?? [source.language];
    for (const fragment of source.fragments) {
      // a test, and a helper of the tests (a fragment of a test file that is no test), is no implementation
      if (fragment.kind === 'test' || source.test) continue;
      implementations++;
      for (const id of fragment.implements) for (const language of languages) add(implemented, id, language);
    }
  }
  for (const file of inventory?.generated ?? []) {
    if (file.language === undefined) continue;
    implementations++;
    for (const id of file.items) add(implemented, id, file.language);
  }
  // `file`: a file of files by the IDs of its line and the @implements of its head; `doc`: a document of docs by the Instances that its
  // ssot_text markers write and by its implementation marks (`readDocuments`)
  for (const file of inventory?.wholeFiles ?? []) {
    implementations++;
    for (const id of file.implements) add(implemented, id, FILE);
  }
  for (const document of documents ?? []) {
    if (document.content === undefined) continue;
    implementations++;
    for (const id of document.implements) add(implemented, id, DOC);
  }
  if (implementations === 0) error('COVERAGE-002', 'No implementation fragment was seen for the coverage');

  // The languages in which each ID has a test, a passing one, and one with a result that did not pass: in the mode markers, a test passes by its
  // annotation, and no result is read
  const { verified } = tests;
  const passing = results ? tests.passed : verified;
  const failing: LanguagesOfIds = results ? tests.failed : new Map();
  const has = (map: Map<string, Set<string>>, ids: string[], language: string): boolean => ids.some((id) => map.get(id)?.has(language));
  const testGap = (ids: string[], language: string): string[] =>
    has(passing, ids, language) ? [] : [has(verified, ids, language) ? NO_PASSING_TEST : NO_TEST];
  // What is missing of a test, but for a failure that the error of the test says (`tieSsotTests`)
  const unsaidGap = (ids: string[], language: string): string[] => testGap(ids, language).filter((gap) => gap !== NO_PASSING_TEST || !has(failing, ids, language));
  // Whether the IDs have a passing test in each of the languages of fragments (without one, in any language), and else what is in the way, the first
  // of: a result that did not pass, no test in one of the languages, no result of the tests
  const testState = (ids: string[], languages: string[]): SsotVerification => {
    const inFragments = languages.filter(isFragmentLanguage);
    const missing = inFragments.filter((language) => !has(passing, ids, language));
    const seen = (map: Map<string, Set<string>>): boolean[] => (inFragments.length > 0 ? missing.map((language) => has(map, ids, language)) : [ids.some((id) => map.has(id))]);
    if (inFragments.length > 0 ? missing.length === 0 : seen(passing)[0]) return 'tested';
    if (seen(failing).includes(true)) return 'failed';
    return seen(verified).includes(false) ? 'untested' : 'unresulted';
  };
  const implementationGap = (ids: string[], language: string): string[] => (has(implemented, ids, language) ? [] : [IMPLEMENTATION_GAPS[language] ?? 'no implementation fragment']);
  const items = [...specs.items];
  const recorded = recordedCriteria(specs, () => inventory?.tracked ?? trackedFiles(rootDir), error);
  const isRecorded: IsRecorded = (criterion) => recorded.has(criterion);
  // In a language of fragments, an implementation and a test; in `file` and `doc`, and of an item verified otherwise than by a test, an
  // implementation only (a test is not asked for)
  const entryOf = (id: string, item: SsotItem, languages: string[], ids: string[]): Entry => {
    const withoutTest = verifiedWithoutTest(item.criteria, isRecorded);
    const testCriteria = item.criteria.filter((criterion) => verifiedByTest(criterion, isRecorded)).map((criterion) => criterion.id);
    // The tests of what reaches a requirement are its tests, but not of one that is verified otherwise: only a test that names it is
    const named = withoutTest ? [id] : ids;
    const tested = (language: string): boolean => has(passing, named, language);
    const gaps = (language: string): string[] => [...implementationGap(ids, language), ...(isFragmentLanguage(language) && !withoutTest ? testGap(ids, language) : [])];
    const state = (): SsotVerification => {
      const byTest = testState(named, languages);
      if (byTest === 'tested' || byTest === 'failed') return byTest;
      if (withoutTest) return item.criteria.every((criterion) => recorded.has(criterion.id)) ? 'recorded' : 'unrecorded';
      return byTest === 'untested' && !asksForTest(item, languages, isRecorded) ? 'unasked' : byTest;
    };
    return {
      id,
      testCriteria,
      languages,
      untested: (language) => isFragmentLanguage(language) && withoutTest && !tested(language),
      state: state(),
      gaps,
      inLanguage: (language) => {
        const byTest = isFragmentLanguage(language) ? testState(named, [language]) : 'unasked';
        return { language, met: gaps(language).length === 0, implementation: has(implemented, ids, language), verification: withoutTest && byTest === 'untested' ? 'unasked' : byTest };
      },
      unsaid: (language) => [...implementationGap(ids, language), ...(isFragmentLanguage(language) && !withoutTest ? unsaidGap(ids, language) : [])],
    };
  };

  const designs = items.filter(([, item]) => item.contract === DESIGN_CONTRACT);
  const decisions = items.filter(([, item]) => item.contract === DECISION_CONTRACT);
  const requirements = items.filter(([, item]) => REQUIREMENT_CONTRACTS.has(item.contract));

  const reaching = reachingItems(specs);
  // A requirement applies to the languages of the design items and decisions that reach it and to the languages of the fragments that implement
  // it directly (`@implements` of the requirement), and is covered through them
  const requirementEntries: Entry[] = requirements.map(([id, item]) => {
    const implementing = reaching.get(id) ?? [];
    const languages = [...new Set([...implementing.flatMap((reached) => specs.items.get(reached)!.languages), ...(implemented.get(id) ?? [])])];
    return entryOf(id, item, languages, [id, ...implementing]);
  });
  const ownEntry = ([id, item]: [string, SsotItem]): Entry => entryOf(id, item, item.languages, [id]);

  // The acceptance criteria verified by test, each in the languages of fragments of its item: in each of them, a test that names it (the
  // tests of the languages together, not one test in all of them). An item of `file` and `doc` only asks for a test of any language. A check
  // apart from the coverage of the items: `criteria: count` counts them and fails none.
  const failsCriteria = (coverage.criteria ?? 'error') === 'error';
  const criterionError: Report = (...failure) => (failsCriteria ? error(...failure) : undefined);
  const criteria = [...requirementEntries, ...designs.map(ownEntry)].flatMap(({ testCriteria, languages }) => testCriteria.map((id) => ({ id, languages })));
  const unmetCriteria = new Set<string>();
  // Where one way is enough and a test is one of them, a record of another would do too
  const orRecord = new Map(items.flatMap(([, item]) => item.criteria.filter((criterion) => criterion.any).map((criterion) => [criterion.id, otherWays(criterion).map((way) => way.method).join(' or ')])));
  const orNoRecord = (id: string): string => (orRecord.get(id) ? `, and no record of its verification by ${orRecord.get(id)}` : '');
  for (const { id, languages } of criteria) {
    if (languages.length === 0) criterionError('COVERAGE-008', 'The acceptance criterion verified by test applies to no language (its item applies to none)', id);
    const inFragments = languages.filter(isFragmentLanguage);
    const gaps = inFragments.map((language) => ({ language, gaps: testGap([id], language) })).filter((gap) => gap.gaps.length > 0);
    for (const { language } of gaps) {
      const unsaid = unsaidGap([id], language);
      if (unsaid.length > 0) criterionError('COVERAGE-009', `The acceptance criterion verified by test is not covered in ${language}: ${unsaid.join(', ')}${orNoRecord(id)}`, id);
    }
    const anyGap = languages.length > 0 && inFragments.length === 0 && !passing.has(id) ? [verified.has(id) ? NO_PASSING_TEST : NO_TEST] : [];
    if (anyGap.length > 0 && !failing.has(id)) criterionError('COVERAGE-010', `The acceptance criterion verified by test has ${anyGap[0]}${orNoRecord(id)}`, id);
    if (languages.length === 0 || gaps.length > 0 || anyGap.length > 0) unmetCriteria.add(id);
  }

  // A kind of which no binding of ssot.config.yaml binds a Contract has no Instance to count; one that is bound and has none fails
  const boundContracts = new Set((specs.config.instances ?? []).flatMap((binding) => (typeof binding?.contract === 'string' ? [binding.contract.replace(/@[^@]*$/, '')] : [])));
  const kinds: Kind[] = [
    { label: 'design items', singular: 'design item', bound: boundContracts.has(DESIGN_CONTRACT), entries: designs.map(ownEntry) },
    { label: 'decisions', singular: 'decision', bound: boundContracts.has(DECISION_CONTRACT), entries: decisions.map(ownEntry) },
    { label: 'requirements', singular: 'requirement', bound: [...REQUIREMENT_CONTRACTS].some((contract) => boundContracts.has(contract)), entries: requirementEntries },
  ];
  // A coverage without a test, or without a criterion verified by one, is an error only when an item asks for a test
  const asked = kinds.some((kind) => kind.entries.some(({ id, languages }) => asksForTest(specs.items.get(id)!, languages, isRecorded)));
  if (tests.units.length === 0 && asked) error('COVERAGE-003', 'No test fragment was seen for the coverage');
  const kindCounts = kinds.map((kind) => countKind(kind, unmetCriteria, results, error));
  const lines = kindCounts.flatMap((kind) => kind.lines);
  const languagesOf = new Map(kinds.flatMap((kind) => kind.entries.map((entry) => [entry.id, entry.languages])));
  const traced = [...requirements, ...designs, ...decisions];
  for (const criterion of coverage.evidence === 'error' ? traced.flatMap(([, item]) => item.criteria) : []) {
    const missing = missingRecords(criterion, isRecorded);
    if (missing.length > 0) error('COVERAGE-014', `The acceptance criterion has no record (evidence) of its verification by ${missing.join(criterion.any ? ' or ' : ', ')}`, criterion.id);
  }
  const states = traced.flatMap(([itemId, item]) => item.criteria.map((criterion) => ({ criterion, itemId }))).map(({ criterion, itemId }): [string, SsotVerification] => {
    if (verifiedWithoutTest([criterion], isRecorded)) return [criterion.id, recorded.has(criterion.id) ? 'recorded' : 'unrecorded'];
    if (!verifiedByTest(criterion, isRecorded)) return [criterion.id, 'unnamed'];
    const state = testState([criterion.id], languagesOf.get(itemId) ?? []);
    // beside its test, it needs the records of its other methods
    return [criterion.id, state === 'tested' && !criterion.any && otherWays(criterion).length > 0 && !recorded.has(criterion.id) ? 'unrecorded' : state];
  });
  if (criteria.length === 0 && failsCriteria && asked) error('COVERAGE-004', 'No acceptance criterion verified by test was seen for the coverage');
  const unmet = [...unmetCriteria];
  lines.push(
    `Coverage of acceptance criteria verified by test${failsCriteria ? '' : ' (counted, not failed)'}: ${criteria.length === 0 ? 'none' : count(criteria.length - unmet.length, criteria.length, unmet)}`,
    verificationLine('acceptance criteria', states, results),
  );

  summary.push(...lines);
  const [designItems, decisionItems, requirementItems] = kindCounts.map((kind) => kind.count) as [KindCount, KindCount, KindCount];
  const met = criteria.length - unmet.length;
  const counts: CoverageCount = {
    designItems,
    decisions: decisionItems,
    requirements: requirementItems,
    acceptanceCriteria: { met, total: criteria.length, percent: percentOf(met, criteria.length), unmet, verification: idsByState(states) },
  };
  // An item is met as its counts are: in each of its languages, verified by what it asks for, and without a criterion that fails for want of a test or a record
  const stateOf = new Map(states);
  const verdicts = requirementEntries.map((entry): [string, RequirementCoverage] => {
    const languages = entry.languages.map(entry.inLanguage);
    const verified = entry.state === 'tested' || entry.state === 'recorded' || entry.state === 'unasked';
    const lacksCriterion = failsCriteria && entry.testCriteria.some((id) => unmetCriteria.has(id));
    const lacksRecord = coverage.evidence === 'error' && specs.items.get(entry.id)!.criteria.some((criterion) => stateOf.get(criterion.id) === 'unrecorded');
    return [entry.id, { met: languages.length > 0 && languages.every((language) => language.met) && verified && !lacksCriterion && !lacksRecord, verification: entry.state, languages }];
  });
  const requirementGaps = { implementation: new Set<string>(), test: new Set<string>(), result: new Set<string>() };
  for (const { id, languages, gaps, testCriteria } of requirementEntries) {
    const found = languages.flatMap(gaps);
    const ofTest = found.filter((gap) => TEST_GAPS.includes(gap));
    if (languages.length === 0 || found.length > ofTest.length) requirementGaps.implementation.add(id);
    if (languages.length === 0 || ofTest.length > 0) requirementGaps.result.add(id);
    if (requirementGaps.result.has(id) || (failsCriteria && testCriteria.some((criterion) => unmetCriteria.has(criterion)))) requirementGaps.test.add(id);
  }
  return { issues, head, summary, requirementGaps, counts, requirements: new Map(verdicts), criteria: stateOf };
}

/** An item with the languages it applies to, what it lacks in a language, and its acceptance criteria verified by test */
// @implements COVER-1, COVER-2, COVER-3
interface Entry {
  id: string;
  testCriteria: string[];
  languages: string[];
  /** It is asked for no test (`verifiedWithoutTest`) and has none in the language of fragments */
  untested: (language: string) => boolean;
  state: SsotVerification;
  /** What the item lacks in the language, and what of it no error of a test says (a test that failed) */
  gaps: (language: string) => string[];
  /** Whether it is met in the language, and what it has there */
  inLanguage: (language: string) => RequirementCoverage['languages'][number];
  unsaid: (language: string) => string[];
}

/**
 * How an item or an acceptance criterion is verified: `tested`, by a test in each of its languages of fragments (an item that is verified otherwise
 * too, when a test names it); `recorded`, otherwise, with the record of each criterion; not yet: `untested`, without such a test, `failed`, with a result that did not pass, `unresulted`, with tests and without a
 * result of one (both only in the mode `results`), and `unrecorded`, without a record. No test is asked of an item of files and
 * documents only without a criterion verified by test (`unasked`), and a criterion may name no method that is known (`unnamed`).
 */
// @implements COVER-3, COVER-12
export type SsotVerification = 'tested' | 'recorded' | 'untested' | 'failed' | 'unresulted' | 'unrecorded' | 'unasked' | 'unnamed';

/** The IDs of the items or the criteria by how they are verified */
// @implements CHECK-609
function idsByState(states: [id: string, state: SsotVerification][]): VerificationIds {
  const ids: VerificationIds = {};
  for (const [id, state] of states) (ids[state] ??= []).push(id);
  return ids;
}

/** The line of the items or the criteria by how they are verified: the counts are of different things, so they are never added up */
// @implements COVER-8, COVER-12
function verificationLine(label: string, states: [id: string, state: SsotVerification][], results: boolean): string {
  const ids = idsByState(states);
  const of = (state: SsotVerification): string[] => ids[state] ?? [];
  const listed = (state: SsotVerification): string => `${of(state).length}${of(state).length > 0 ? ` (${of(state).join(', ')})` : ''}`;
  return [
    `Verification of ${label}: by a test ${results ? `with a passed result ${listed('tested')}` : of('tested').length}, otherwise with a record ${listed('recorded')}`,
    `not yet: ${results ? `with a failed or skipped result ${listed('failed')}, with a test and no result ${listed('unresulted')}, ` : ''}` +
      `without a test ${listed('untested')}, without a record ${listed('unrecorded')}`,
    ...(of('unasked').length > 0 ? [`no test asked for (files and documents) ${listed('unasked')}`] : []),
    ...(of('unnamed').length > 0 ? [`without a verificationMethod ${listed('unnamed')}`] : []),
  ].join('; ');
}

/**
 * The acceptance criteria that have a record of each of their ways that ask for one (of one of them where one is enough): each entry of the `evidence` (at least one) is a file that git tracks or the ID of an Instance. Another
 * entry is an error, whatever the method of its criterion, and so is one that names the item of the criterion or one of the criteria of the item. `tracked` is asked only when an entry is no ID.
 */
// @implements COVER-3, COVER-12, COVER-15
export function recordedCriteria(specs: SsotSpecs, tracked: () => ReadonlySet<string> | string[] | string, error: Report): Set<string> {
  const recorded = new Set<string>();
  let files: ReadonlySet<string> | undefined;
  const isTracked = (path: string): boolean => {
    if (files === undefined) {
      const listed = tracked();
      if (typeof listed === 'string') error('SOURCE-001', `The files that git tracks cannot be listed for the evidence of the acceptance criteria: ${listed}`);
      files = new Set(typeof listed === 'string' ? [] : listed);
    }
    return files.has(posix.normalize(path));
  };
  for (const [itemId, item] of specs.items) {
    const own = new Set([itemId, ...item.criteria.map((criterion) => criterion.id)]);
    for (const criterion of item.criteria) {
      const { id } = criterion;
      const evidence = criterion.ways.flatMap((way) => way.evidence);
      const itself = evidence.filter((entry) => own.has(entry));
      for (const entry of itself) {
        error('INSTANCE-002', `The evidence "${entry}" is the item of the acceptance criterion itself, or one of its acceptance criteria: name the record of its verification (${item.file})`, id);
      }
      const unknown = evidence.filter((entry) => !own.has(entry) && !specs.items.has(entry) && !isTracked(entry));
      for (const entry of unknown) error('INSTANCE-003', `The evidence "${entry}" is neither a file that git tracks nor the ID of an item of the SSOT (${item.file})`, id);
      const wrong = new Set([...itself, ...unknown]);
      const others = otherWays(criterion).map((way) => way.evidence.length > 0 && !way.evidence.some((entry) => wrong.has(entry)));
      if (criterion.any ? others.includes(true) : others.length > 0 && !others.includes(false)) recorded.add(id);
    }
  }
  return recorded;
}

// @implements COVER-8
interface Kind {
  label: string;
  singular: string;
  /** A binding of ssot.config.yaml binds a Contract of the kind */
  bound: boolean;
  entries: Entry[];
}

/**
 * The lines and the counts of one kind: in each language, the items that are covered of the items that apply to it, and the IDs of the others; and the items
 * that are covered in all their languages and still have acceptance criteria without a test (`unmetCriteria`), with those criteria
 */
// @implements COVER-8, CHECK-609
function countKind(kind: Kind, unmetCriteria: ReadonlySet<string>, results: boolean, error: Report): { lines: string[]; count: KindCount } {
  if (kind.entries.length === 0) {
    if (!kind.bound) return { lines: [`Coverage of ${kind.label}: none (no instances)`], count: { bound: false, total: 0, languages: [], verification: {} } };
    error('COVERAGE-005', `No ${kind.singular} was seen for the coverage`);
    return { lines: [`Coverage of ${kind.label}: none`], count: { bound: true, total: 0, languages: [], verification: {} } };
  }
  // `others`: the items of the language that lack nothing there and are verified otherwise than by a test, which the ratio does not count as met
  type Tally = { total: number; unmet: string[]; others: string[] };
  const byLanguage = new Map<string, Tally>();
  const tally = (language: string): Tally => {
    let entry = byLanguage.get(language);
    if (entry === undefined) byLanguage.set(language, (entry = { total: 0, unmet: [], others: [] }));
    return entry;
  };
  const coveredLeft: string[] = [];
  const criteriaLeft: string[] = [];
  for (const entry of kind.entries) {
    if (entry.languages.length === 0) {
      tally(NO_LANGUAGE).total++;
      tally(NO_LANGUAGE).unmet.push(entry.id);
      error('COVERAGE-006', `The ${kind.singular} applies to no language${kind.singular === 'requirement' ? ' (no design item or decision satisfies it, and no fragment implements it)' : ''}`, entry.id);
      continue;
    }
    let covered = true;
    for (const language of entry.languages) {
      const t = tally(language);
      t.total++;
      const gaps = entry.gaps(language);
      if (gaps.length === 0) {
        if (entry.untested(language)) t.others.push(entry.id);
        continue;
      }
      covered = false;
      t.unmet.push(entry.id);
      const unsaid = entry.unsaid(language);
      if (unsaid.length > 0) error('COVERAGE-007', `The ${kind.singular} is not covered in ${language}: ${unsaid.join(', ')}`, entry.id);
    }
    const left = entry.testCriteria.filter((id) => unmetCriteria.has(id));
    if (covered && left.length > 0) {
      coveredLeft.push(entry.id);
      criteriaLeft.push(...left);
    }
  }
  const known = [...Object.keys(fragmentScanners), ...WHOLE_LANGUAGES];
  const order = [...byLanguage.keys()].sort((a, b) => rank(known, a) - rank(known, b) || a.localeCompare(b));
  const metIn = ({ total, unmet, others }: Tally): number => total - unmet.length - others.length;
  const counted = (language: string): string => {
    const of = byLanguage.get(language)!;
    return `${language} ${count(metIn(of), of.total, of.unmet, of.others)}`;
  };
  // the languages of fragments on one line, `file` and `doc` (which need no test) on another, with the number of the counts without a test
  const whole = order.filter((language) => WHOLE_LANGUAGES.includes(language));
  const code = order.filter((language) => !WHOLE_LANGUAGES.includes(language));
  const untested = whole.reduce((sum, language) => sum + byLanguage.get(language)!.total, 0);
  const listed = (ids: string[]): string => (ids.length > 0 ? ` (${ids.join(', ')})` : '');
  const left = `covered with acceptance criteria without a test: items ${coveredLeft.length}${listed(coveredLeft)}, criteria ${criteriaLeft.length}${listed(criteriaLeft)}`;
  const states = kind.entries.map((entry): [string, SsotVerification] => [entry.id, entry.state]);
  const lines = [
    ...(code.length > 0 ? [`Coverage of ${kind.label}: ${code.map(counted).join(', ')}`] : []),
    ...(whole.length > 0 ? [`Coverage of ${kind.label} in files and documents: ${whole.map(counted).join(', ')} (no test asked for: ${untested})`] : []),
    `Coverage of ${kind.label}, ${left}`,
    verificationLine(kind.label, states, results),
  ];
  const languages = order.map((language) => {
    const of = byLanguage.get(language)!;
    return { language, met: metIn(of), total: of.total, percent: percentOf(metIn(of), of.total), unmet: of.unmet, verifiedWithoutTest: of.others };
  });
  return { lines, count: { bound: true, total: kind.entries.length, languages, verification: idsByState(states) } };
}

// @implements COVER-8
const rank = (known: string[], language: string): number => (language === NO_LANGUAGE ? known.length + 1 : known.includes(language) ? known.indexOf(language) : known.length);
// @implements COVER-8
const count = (met: number, total: number, unmet: string[], others: string[] = []): string => {
  const rest = [...(unmet.length > 0 ? [`unmet: ${unmet.join(', ')}`] : []), ...(others.length > 0 ? [`verified without a test: ${others.join(', ')}`] : [])];
  return `${met}/${total}${rest.length > 0 ? ` (${rest.join('; ')})` : ''}`;
};

// @implements COVER-1
function add(map: Map<string, Set<string>>, id: string, language: string): void {
  let set = map.get(id);
  if (set === undefined) map.set(id, (set = new Set()));
  set.add(language);
}

/** Each language of `languageNames` with the words of each of its names */
// @implements COVER-6
type LanguageRuns = [FragmentLanguage, string[][]][];

/** The words of a name of a test or of a language (the runs of letters and digits) */
// @implements COVER-6
const wordsOf = (name: string): string[] => name.split(/[^A-Za-z0-9]+/).filter((word) => word !== '');

// @implements COVER-6
function languageRuns(names: CoverageSettings['languageNames']): LanguageRuns | undefined {
  if (names === undefined) return undefined;
  return (Object.entries(names) as [FragmentLanguage, string | string[]][]).map(([language, name]) => [language, (typeof name === 'string' ? [name] : name).map(wordsOf)]);
}

/** What the results of a test say in a language: each passed, one did not, or there is none */
// @implements COVER-4
type Outcome = 'passed' | 'failed' | 'none';

/** The outcome of a test in each language; `split` when its children name the languages, so that each language has the results of its own */
// @implements COVER-6
interface LanguageOutcomes {
  split: boolean;
  of: (language: FragmentLanguage) => Outcome;
}

/** The outcome of a test whose results are not read */
// @implements COVER-4
const NO_OUTCOME: LanguageOutcomes = { split: false, of: () => 'none' };

/**
 * The outcome of a test in a language: `passed` when it has results and each passed. A test of a glob with `targets` whose children name languages
 * (`languageNames`) runs once for each language: there it needs a child that names the language, and counts those children and the children
 * that name no language (not its own result, which sums up the children of all languages, unless it failed and none of them did). A child that names only languages that the test
 * does not count for counts for none of them.
 */
// @implements COVER-4, COVER-6
function outcomeIn(unit: TestUnit, runs: LanguageRuns | undefined): LanguageOutcomes {
  const named = unit.targeted && runs !== undefined ? unit.results.map((result) => ({ result, languages: languagesIn(result.child, runs) })) : [];
  const byLanguage = named.some((n) => n.languages.length > 0);
  // the test's own result sums up its children; a failure that no child has is its own, and one in each language
  const own = named.some((n) => n.result.child !== '' && n.result.failed) ? [] : named.filter((n) => n.result.child === '' && n.result.failed);
  const outcomes = new Map<FragmentLanguage, Outcome>();
  const of = (language: FragmentLanguage): Outcome => {
    let outcome = outcomes.get(language);
    if (outcome !== undefined) return outcome;
    let counted = unit.results;
    if (byLanguage) {
      counted = named.some((n) => n.languages.includes(language))
        ? [...own, ...named.filter((n) => n.result.child !== '' && (n.languages.length === 0 || n.languages.includes(language)))].map((n) => n.result)
        : [];
    }
    outcome = counted.length === 0 ? 'none' : counted.every((result) => result.passed) ? 'passed' : 'failed';
    outcomes.set(language, outcome);
    return outcome;
  };
  return { split: byLanguage, of };
}

/** The languages one of whose names is a run of the words of the name of a child test (`go build` in `emit go build`; not `ts` in `tsx`) */
// @implements COVER-6
function languagesIn(child: string, runs: LanguageRuns): FragmentLanguage[] {
  if (child === '') return [];
  const words = wordsOf(child);
  const holds = (run: string[]): boolean => {
    if (run.length === 0) return false;
    for (let at = 0; at + run.length <= words.length; at++) if (run.every((word, i) => words[at + i] === word)) return true;
    return false;
  };
  return runs.filter(([, names]) => names.some(holds)).map(([language]) => language);
}

/**
 * Tie each result of the files of `results` to a test fragment: in the test file of the result when it has one, or else in the test files of
 * the `tests` of the entry (all test files for the string form), by the outermost name of its path that names a fragment. A name that ties
 * to two fragments there is an error; a result that ties to none is counted, and a failed one is an error (`reportLeftovers`). The result of a whole file (Vitest, Jest) is no result of a test.
 * A test of `.each` is of the results whose names hold the texts of its title (`valuesInTitle`); a name that is the title of another test, or that
 * holds more text of the title of another, is of that one. A skipped result that ties to none is an error only where it may be of a test that
 * names an ID and has no title that is known. A file or a package that failed with no failed result is a failure of each of its tests, or ties to none
 * when no test is known there. A call of shared tests has no title: every result with its test file that ties to no other
 * test is a result of it, and of each other such call of the file; a test file that is one test is tied the same way. Beside a test whose title is not known (`titles`,
 * `unknownTests`), such a result may be of either: the call is an error and has no result.
 */
// @implements COVER-5
function tieResults(rootDir: string, resultFiles: ResultFile[], units: TestUnit[], scanned: ScannedSource[], counted: boolean, error: Report): string {
  const index = new Map<string, TestUnit[]>();
  const goPackages = new Map<string, string | undefined>();
  const context: TieContext = { rootDir, goPackages };
  // By the test file, the tests that are not looked up by a name: those of `.each` and the calls of shared tests. A test whose title is no string
  // is looked up by its text: the name of a class or a function that is given for a title is its title
  const repeated = new Map<string, TestUnit[]>();
  const shared = new Map<string, TestUnit[]>();
  const put = (map: Map<string, TestUnit[]>, key: string, unit: TestUnit): void => void map.set(key, [...(map.get(key) ?? []), unit]);
  for (const unit of units) {
    const { titles } = unit.fragment;
    if (titles === 'shared') put(shared, unit.path, unit);
    else if (titles === undefined || titles === 'unknown') put(index, unitKey(unit), unit);
    else put(repeated, unit.path, unit);
  }
  const testPaths = scanned.filter((source) => source.test).map((source) => source.path);
  // A call of shared tests, and a test of `.each` whose title is values only, take any title: beside each other, and beside tests whose titles are not
  // known, a result that is left may be of either, and they have no result in such a file
  // The files with such an error, which names the tests whose titles are not known
  const saidFiles = new Set<string>();
  for (const { path, fragments } of scanned) {
    const calls = fragments.filter((fragment) => fragment.titles === 'shared');
    const valuesOnly = fragments.filter(isValuesOnly);
    if (calls.length + valuesOnly.length === 0) continue;
    const unknown = fragments.flatMap((fragment) => (fragment.titles === 'unknown' ? [fragment] : (fragment.unknownTests ?? [])));
    const undecided = (kind: 'call' | 'test', of: AnnotatedFragment[], others: { name: string; line: number }[], advice: string): boolean => {
      if (of.length === 0 || others.length === 0) return false;
      const places = others.map(({ name, line }) => `${name} (line ${line})`).join(', ');
      for (const { name, line, verifies } of of) {
        // a test that names no ID covers nothing
        if (verifies.length === 0) continue;
        error(
          'RESULT-005',
          `The results of the ${kind} "${name}" cannot be told from those of other tests of the file whose titles are not known: ${places}; ` +
            `write each test of the file at the outermost level with a string as its title${advice}, or put the ${kind} in another file (${path}:${line})`,
        );
      }
      return true;
    };
    if (unknown.length > 0 && [...calls, ...valuesOnly].some((fragment) => fragment.verifies.length > 0)) saidFiles.add(path);
    if (undecided('call', calls, [...valuesOnly, ...unknown], '')) shared.delete(path);
    if (undecided('test', valuesOnly, [...calls, ...unknown], ', with a text besides the values')) {
      repeated.set(path, (repeated.get(path) ?? []).filter((unit) => !isValuesOnly(unit.fragment)));
    }
  }
  let files = 0;
  let cases = 0;
  let tied = 0;
  let untied = 0;
  const reported = new Set<string>();
  const leftovers: Leftover[] = [];
  for (const { file, tests, report, of: stated } of resultFiles) {
    if (report === undefined) continue; // reported by the check of the result files
    const of = stated === undefined ? {} : { of: stated };
    const inTests = tests?.map(globMatcher);
    const inEntry = (path: string): boolean => inTests === undefined || inTests.some((matches) => matches(path));
    const testFiles = testFilesOf(testPaths.filter(inEntry), rootDir);
    files++;
    // The files and the packages with a failure, and those of them of which a result failed: the failure of the others is outside their tests
    const failures = new Map<string, string | undefined>();
    const explained = new Set<string>();
    for (const result of report.cases) {
      const place = placeOf(result, testFiles);
      const failed = !result.passed && !result.skipped;
      const whole = place.path ?? (report.format === 'go' ? `package ${result.suite}` : undefined);
      if (result.name === undefined || place.titles.length === 0) {
        if (failed && whole !== undefined) failures.set(whole, result.reason);
        continue;
      }
      if (failed && whole !== undefined) explained.add(whole);
      cases++;
      const { path } = place;
      const inScope = (unit: { path: string }): boolean => (place.files !== undefined ? place.files.has(unit.path) : inEntry(unit.path));
      const candidates = new Map<TestUnit, Tie>();
      const named = [...resultKeys(place.titles)].map((key) => index.get(key) ?? []);
      for (const units of [...named, ...(path === undefined ? repeated.values() : [repeated.get(path) ?? []])]) {
        for (const unit of units) {
          if (candidates.has(unit) || !inScope(unit)) continue;
          const tie = tieOf(result, place.titles, unit, context, report.format === 'json');
          if (tie !== undefined) candidates.set(unit, tie);
        }
      }
      if (candidates.size === 0) {
        // a result of no other test of its file is one of each call of shared tests there
        const calls = path === undefined ? [] : (shared.get(path) ?? []);
        for (const unit of calls) unit.results.push({ passed: result.passed, failed, child: result.path!.join(' > '), ...of });
        if (calls.length > 0) {
          tied++;
          continue;
        }
        untied++;
        if (result.passed) continue;
        // by the outermost title, where the report has the titles each by itself
        const key = [path ?? '', ...(result.titled ? place.titles.slice(0, 1) : report.format === 'go' ? [result.suite, place.titles[0]!.split('/', 1)[0]] : place.titles)].join('\0');
        const named = path ?? (report.format === 'go' ? whole : undefined);
        leftovers.push({ file, key, failed, title: place.titles.join(' > '), ...(named === undefined ? {} : { place: named }), ...(result.reason === undefined ? {} : { reason: result.reason }), anyFile: place.files === undefined && inTests === undefined, inScope: report.format === 'go' ? () => false : inScope });
        continue;
      }
      // the fragment is the outermost suite or test: a fragment named by a suite inside it is not the one
      const outermost = Math.min(...[...candidates.values()].map((tie) => tie.depth));
      const ties = [...candidates].filter(([, tie]) => tie.depth === outermost);
      // and the one with the most text of its title in the name
      const most = Math.max(...ties.map(([, tie]) => tie.text));
      const found = new Map(ties.filter(([, tie]) => tie.text === most).map(([unit, tie]) => [unit, tie.child]));
      if (found.size > 1) {
        const places = [...found.keys()].map((unit) => `${unit.path}:${unit.fragment.line} ${unit.fragment.name}`).join('; ');
        if (!reported.has(places)) error('RESULT-004', `The test result "${result.name}" (${file}) ties to ${found.size} tests: ${places}`);
        reported.add(places);
        continue;
      }
      const [unit, child] = [...found][0]!;
      unit.results.push({ passed: result.passed, failed, child, ...of });
      tied++;
    }
    // A file or a package that failed outside its tests (a hook of the file, `TestMain`): none of its tests passed for sure
    for (const [whole, reason] of failures) {
      if (explained.has(whole)) continue;
      const within = units.filter((unit) => (report.format !== 'go' ? unit.path : unit.language === 'go' ? `package ${goPackageOf(unit.path, context)}` : undefined) === whole);
      for (const unit of within) unit.results.push({ passed: false, failed: true, child: '', ...of });
      // and one in which no test is known is a failure that ties to none
      if (within.length === 0) leftovers.push({ file, key: whole, failed: true, title: whole, ...(reason === undefined ? {} : { reason }), anyFile: false, inScope: (unit) => unit.path === whole });
    }
  }
  reportLeftovers(leftovers, unnamedTests(units, scanned), saidFiles, error);
  const tieLine = (): string =>
    `Test results: ${files} file${files === 1 ? '' : 's'}, ${cases} result${cases === 1 ? '' : 's'}, tied to a test ${tied}, tied to none ${untied}`;
  // the coverage needs results; for the requirements, one without a result is said by its warning
  if (!counted) return tieLine();
  if (files === 0) error('COVERAGE-011', 'The coverage of mode results has no test result file to read');
  else if (cases === 0) error('COVERAGE-012', 'No test result was seen for the coverage');
  else if (tied === 0) error('COVERAGE-013', 'No test result ties to a test fragment');
  return tieLine();
}

/** A failed or skipped result that ties to no test */
// @implements COVER-5
interface Leftover {
  /** The result file */
  file: string;
  /** What is said once: the file or the package of the result and its outermost title */
  key: string;
  /** It failed; else it was skipped */
  failed: boolean;
  title: string;
  /** The test file or the package that the result names */
  place?: string;
  reason?: string;
  /** The result names no test file and its entry no tests: only the setting can tell which files it may be of */
  anyFile: boolean;
  /** The result may be of a test of this file whose title is not known; one of Go is of none, as it has the name of its test function */
  inScope: (test: { path: string }) => boolean;
}

/** A test that names an ID and to which no result ties by a name, with the text that names it in an error */
// @implements COVER-5
interface UnnamedTest {
  path: string;
  line: number;
  name: string;
}

/**
 * The tests that name an ID and of which a result may be that ties to no test: those whose title is no string and that have no result of their own
 * (one that has is known by it, which the results of all files tell), and the outermost statements that hold tests (`holdsTests`)
 */
// @implements COVER-5
function unnamedTests(units: TestUnit[], scanned: ScannedSource[]): UnnamedTest[] {
  return [
    ...units
      .filter((unit) => unit.fragment.titles === 'unknown' && unit.fragment.verifies.length > 0 && unit.results.length === 0)
      .map(({ path, fragment }) => ({ path, line: fragment.line, name: fragment.name })),
    ...scanned.flatMap(({ path, fragments }) =>
      fragments.flatMap(({ holdsTests, line }) => (holdsTests === undefined ? [] : [{ path, line, name: holdsTests }])),
    ),
  ];
}

/** The most titles that one error lists; the number of the results is given in any case */
// @implements COVER-5
const LISTED_TITLES = 10;

/**
 * The errors of the results that tie to no test. A failure is one whatever the tests are, as results that hold a failed test are no success: one
 * error for each result file, with the number of its failures. A skip is one only where it may be of a test that names an ID
 * (`unnamedTests`); in the files of `saidFiles`, another error says already that the results cannot be told apart.
 */
// @implements COVER-5
function reportLeftovers(leftovers: Leftover[], unnamed: UnnamedTest[], saidFiles: ReadonlySet<string>, error: Report): void {
  const listed = (tests: UnnamedTest[]): string => tests.map(({ name, path, line }) => `${name} (${path}:${line})`).join(', ');
  const told = unnamed.filter((test) => !saidFiles.has(test.path));
  const failures = new Map<string, Leftover[]>();
  const skips = new Map<string, Leftover>();
  for (const each of leftovers) {
    if (each.failed) {
      const ofFile = failures.get(each.file);
      if (ofFile === undefined) failures.set(each.file, [each]);
      else ofFile.push(each);
    } else if (!skips.has(`${each.file}\0${each.key}`)) skips.set(`${each.file}\0${each.key}`, each);
  }
  for (const [file, failed] of failures) {
    const firsts = new Map<string, Leftover>();
    for (const each of failed) if (!firsts.has(each.key)) firsts.set(each.key, each);
    const titles = [...firsts.values()];
    const shown = titles.slice(0, LISTED_TITLES).map(({ title, place, reason }) => {
      const more = [place, reason?.slice(0, 120)].filter((part) => part !== undefined).join(': ');
      return `"${title}"${more === '' ? '' : ` (${more})`}`;
    });
    if (titles.length > shown.length) shown.push(`and ${titles.length - shown.length} more`);
    const owners = told.filter((test) => failed.some((each) => each.inScope(test)));
    error(
      'RESULT-007',
      `${failed.length} failed result${failed.length === 1 ? ' ties' : 's tie'} to no test (${file}): ${shown.join(', ')}` +
        (owners.length === 0 ? '' : `; of these, some may be of a test whose title is not known: ${listed(owners)}`),
    );
  }
  for (const { title, file, anyFile, inScope } of skips.values()) {
    const owners = told.filter(inScope);
    if (owners.length === 0) continue;
    error(
      'RESULT-006',
      `The skipped result "${title}" (${file}) ties to no test, and may be of a test whose title is not known: ${listed(owners)}; write the title of each as a string, in a test at the outermost level` +
        (anyFile ? ', or write the entry of the result file in results as { file, tests }, with the globs of the test files that it is of' : ''),
    );
  }
}

/** The fragment is a test of `.each` whose title has no text besides the values: any title is one of it */
// @implements COVER-5
function isValuesOnly(fragment: AnnotatedFragment): boolean {
  return Array.isArray(fragment.titles) && fragment.titles.join('').trim() === '';
}

// @implements COVER-5
interface TieContext {
  rootDir: string;
  /** The import path of the Go package of each folder (undefined without a go.mod) */
  goPackages: Map<string, string | undefined>;
}

/** Where a result is: its test file (`path`) or the files it may be of (`files`), when it names one, and the names of its path that are no file */
// @implements COVER-5
interface ResultPlace {
  path?: string;
  files?: ReadonlySet<string>;
  titles: string[];
}

/** The languages whose runners write the test file as the `classname` and the name of the `testsuite` of JUnit (Vitest, bats) */
// @implements COVER-5
const FILE_SUITES: ReadonlySet<FragmentLanguage | undefined> = new Set<FragmentLanguage>(['ts', 'shell']);

/** The files that a name of a suite may be, or undefined when it is no file: the test file of that path, or those whose path ends with it */
// @implements COVER-5
type TestFiles = { rootDir: string; of: (name: string) => ReadonlySet<string> | undefined };

// @implements COVER-5
function testFilesOf(paths: string[], rootDir: string): TestFiles {
  const all = new Set(paths);
  const found = new Map<string, ReadonlySet<string> | undefined>();
  const lookUp = (name: string): ReadonlySet<string> | undefined => {
    if (!FILE_SUITES.has(detectLanguage(name, ''))) return undefined;
    const path = projectPath(rootDir, resolve(rootDir, name));
    return new Set(all.has(path) ? [path] : paths.filter((each) => each.endsWith(`/${path}`)));
  };
  return {
    rootDir,
    of: (name) => {
      if (!found.has(name)) found.set(name, lookUp(name));
      return found.get(name);
    },
  };
}

/**
 * The place of a result: the test file that it names (`file`), or else the one of the suite around it that is its `classname` too (Vitest and bats
 * write the file as both; another suite, or a `classname` alone, is a title or a name of the runner). A result without titles is
 * the one of a whole file or package: Vitest writes a failure outside the tests of a file as a `testcase` named by the file.
 */
// @implements COVER-5
function placeOf(result: TestCaseResult, testFiles: TestFiles): ResultPlace {
  const names = result.path ?? [];
  if (result.titled) return { ...fileOf(result, testFiles), titles: names };
  const suites = names.slice(0, -1);
  const own = fileOf(result, testFiles);
  /** The files of a suite, when it is one: beside the attribute `file`, only that file */
  const filesOf = (name: string): ReadonlySet<string> | undefined => {
    const files = result.suite === undefined || result.suite === name ? testFiles.of(name) : undefined;
    return own.path === undefined || files?.has(own.path) ? files : undefined;
  };
  const titles = [...suites.filter((name) => filesOf(name) === undefined), ...names.slice(-1)];
  const files = suites.map(filesOf).find((each) => each !== undefined);
  const place = own.path !== undefined ? own : files === undefined ? {} : { files, ...(files.size === 1 ? { path: [...files][0]! } : {}) };
  const ofFile = place.path !== undefined && names.length > 0 && testFiles.of(names.at(-1)!)?.has(place.path) === true;
  return { ...place, titles: ofFile ? [] : titles };
}

// @implements COVER-5
function fileOf(result: TestCaseResult, { rootDir }: TestFiles): Pick<ResultPlace, 'path' | 'files'> {
  if (result.file === undefined) return {};
  const path = projectPath(rootDir, resolve(rootDir, result.file));
  return { path, files: new Set([path]) };
}

/**
 * The values that a name has in the places of the values of a title of `.each` with these texts around them, and what is below the title in the
 * name (`belowTitle`; with `whole`, the name is the title and nothing is below), or undefined when the name is not one of the title. The texts
 * are looked for in their order, so that a long name is read once.
 */
// @implements COVER-5
function valuesInTitle(texts: readonly string[], name: string, whole: boolean): { values: string[]; below: string } | undefined {
  const first = texts[0]!;
  if (!name.startsWith(first)) return undefined;
  const belowAt = (end: number): string | undefined => (whole ? (end === name.length ? '' : undefined) : belowTitle(name, end));
  let at = first.length;
  if (texts.length === 1) {
    const below = belowAt(at);
    return below === undefined ? undefined : { values: [], below };
  }
  const values: string[] = [];
  for (const text of texts.slice(1, -1)) {
    const next = name.indexOf(text, at);
    if (next < 0) return undefined;
    values.push(name.slice(at, next));
    at = next + text.length;
  }
  const last = texts.at(-1)!;
  // the last text ends the title: the first place of it after which the title may end
  const from = whole ? Math.max(at, name.length - last.length) : at;
  for (let start = name.indexOf(last, from); start >= 0; start = name.indexOf(last, start + 1)) {
    const below = belowAt(start + last.length);
    if (below !== undefined) return { values: [...values, name.slice(at, start)], below };
    if (start >= name.length) break;
  }
  return undefined;
}

/** What is below a title that ends at `end` of a name: nothing, or the titles after ` > ` (JUnit of Vitest) or a space (a full name) */
// @implements COVER-5
function belowTitle(name: string, end: number): string | undefined {
  if (end === name.length) return '';
  const separator = [' > ', ' '].find((each) => name.startsWith(each, end));
  return separator === undefined ? undefined : name.slice(end + separator.length);
}

/** The key of a test fragment that a result of it is looked up by (`resultKeys`) */
// @implements COVER-5
function unitKey(unit: TestUnit): string {
  const name = unit.fragment.name;
  switch (unit.language) {
    case 'rust':
      return rustPath(unit.path, name);
    case 'python':
    case 'php':
    case 'swift':
      return memberOf(name).method;
    default:
      return name;
  }
}

/**
 * The keys of the fragments that a result may tie to, for each name of its path (the suites around it and its own): the name, the part before
 * a subtest (`/`), parameters (`[`) or a data set of PHPUnit, and each part before a space (the titles of the outer `describe` that a name of
 * JUnit or a full name holds)
 */
// @implements COVER-5
function resultKeys(path: string[]): Set<string> {
  const keys = new Set<string>();
  for (const name of path) {
    for (const key of [name, name.split('/', 1)[0]!, name.split('[', 1)[0]!, name.split(' with data set', 1)[0]!]) keys.add(key);
    for (let space = name.indexOf(' '); space >= 0; space = name.indexOf(' ', space + 1)) keys.add(name.slice(0, space));
  }
  return keys;
}

/**
 * A result of a fragment: the part of its name below the fragment (of a test of `.each`, with the values in its title before it), the place in
 * its path of the name that names the fragment, and the length of the text of the title in that name (Infinity: the name is the title)
 */
// @implements COVER-5
interface Tie {
  child: string;
  depth: number;
  text: number;
}

/**
 * The tie of a result to a fragment, when the result is of the fragment (by the language of its file). TypeScript: a name of the titles of the
 * result (the suites around it and its own) is the title of the fragment, or starts with it and ends there or goes on below it (`belowTitle`); the
 * names below it are the child. In a report of Vitest or Jest (`outermost`) it is the first name, as the titles begin with the one of the
 * outermost suite, and the whole of it when the report has the titles each by itself (`titled`); JUnit may put suites of its own around it. The
 * other languages name their tests by the name of the result (`childOf`), the last of its path.
 */
// @implements COVER-5
function tieOf(result: TestCaseResult, titles: string[], unit: TestUnit, context: TieContext, outermost: boolean): Tie | undefined {
  if (unit.language !== 'ts') {
    const child = childOf(result, unit, context);
    return child === undefined ? undefined : { child, depth: titles.length - 1, text: Infinity };
  }
  const whole = result.titled === true;
  const { name: title } = unit.fragment;
  const texts = Array.isArray(unit.fragment.titles) ? (unit.fragment.titles as readonly string[]) : undefined;
  for (let depth = 0; depth < (outermost ? 1 : titles.length); depth++) {
    const name = titles[depth]!;
    const found = valuesInTitle(texts ?? [title], name, whole);
    if (found === undefined) continue;
    const child = [[...found.values, found.below].filter(Boolean).join(' '), ...titles.slice(depth + 1)].filter(Boolean).join(' > ');
    return { child, depth, text: texts === undefined && name === title ? Infinity : (texts ?? [title]).join('').length };
  }
  return undefined;
}

/**
 * The part of the name of a result below the fragment, when the result is of the fragment (by the language of its file):
 *  - Go: the name is `TestX` or `TestX/…`, and the package (`classname`, `Package`) is the one of the folder of the file
 *  - Rust: the name is the module path of the file and the fragment (`module::path::test_fn`)
 *  - Python: the name is the function (with parameters `[…]`), and the `classname` is the module of the file (and the class)
 *  - PHP, Swift: the name is the method (with a data set of PHPUnit); the last part of the `classname` is the class
 *  - shell (bats), C: the name is the name of the fragment
 */
// @implements COVER-5
function childOf(result: TestCaseResult, unit: TestUnit, context: TieContext): string | undefined {
  const name = result.name!;
  const fragment = unit.fragment.name;
  switch (unit.language) {
    case 'go': {
      const slash = name.indexOf('/');
      if ((slash < 0 ? name : name.slice(0, slash)) !== fragment) return undefined;
      if (result.suite !== undefined && result.suite !== goPackageOf(unit.path, context)) return undefined;
      return slash < 0 ? '' : name.slice(slash + 1);
    }
    case 'rust':
      return name === rustPath(unit.path, fragment) ? '' : undefined;
    case 'python': {
      const { owner, method } = memberOf(fragment);
      const bracket = name.indexOf('[');
      if ((bracket < 0 ? name : name.slice(0, bracket)) !== method) return undefined;
      if (result.suite !== undefined) {
        const expected = pythonModule(unit.path) + (owner === undefined ? '' : `.${owner}`);
        if (result.suite !== expected && !expected.endsWith(`.${result.suite}`)) return undefined;
      }
      return bracket < 0 ? '' : name.slice(bracket);
    }
    case 'php':
    case 'swift': {
      const { owner, method } = memberOf(fragment);
      const set = name.indexOf(' with data set');
      if ((set < 0 ? name : name.slice(0, set)) !== method) return undefined;
      if (owner !== undefined && result.suite !== undefined && result.suite.split(/[\\.]/).at(-1) !== owner) return undefined;
      return set < 0 ? '' : name.slice(set + 1);
    }
    default:
      return name === fragment ? '' : undefined;
  }
}

/** `Class.method` → the class and the method; a name without `.` is the method */
// @implements COVER-5
function memberOf(name: string): { owner?: string; method: string } {
  const dot = name.lastIndexOf('.');
  return dot < 0 ? { method: name } : { owner: name.slice(0, dot), method: name.slice(dot + 1) };
}

/**
 * The path of a Rust test: the module path of its file in its crate and its name (`tests::adds`). The files of the crate are under `src/`
 * (`lib.rs` and `main.rs` are its root, `x/mod.rs` is `x`); a file of `src/bin/`, `tests/`, `benches/` and `examples/` is the root of its own crate.
 */
// @implements COVER-5
function rustPath(path: string, name: string): string {
  const parts = path.replace(/\.rs$/, '').split('/');
  const src = parts.lastIndexOf('src');
  let modules = src < 0 || parts[src + 1] === 'bin' ? [] : parts.slice(src + 1);
  if (modules.length === 1 && (modules[0] === 'lib' || modules[0] === 'main')) modules = [];
  if (modules.at(-1) === 'mod') modules = modules.slice(0, -1);
  return [...modules, name].join('::');
}

/** The dotted module of a Python file (`tests/test_x.py` → `tests.test_x`) */
// @implements COVER-5
function pythonModule(path: string): string {
  return path.replace(/\.py$/, '').split('/').join('.');
}

/** The import path of the Go package of the folder of a file: the `module` of the nearest `go.mod` above it and the path below that folder */
// @implements COVER-5
function goPackageOf(path: string, context: TieContext): string | undefined {
  const folder = posix.dirname(path);
  if (context.goPackages.has(folder)) return context.goPackages.get(folder);
  let found: string | undefined;
  for (let dir = folder; ; dir = posix.dirname(dir)) {
    let text: string | undefined;
    try {
      text = readFileSync(resolve(context.rootDir, dir, 'go.mod'), 'utf-8');
    } catch {
      text = undefined;
    }
    const module = text === undefined ? undefined : /^module\s+"?([^"\s]+)"?/m.exec(text)?.[1];
    if (module !== undefined) {
      const below = posix.relative(dir, folder);
      found = below === '' ? module : `${module}/${below}`;
      break;
    }
    if (dir === '.' || dir === '/' || dir === '') break;
  }
  context.goPackages.set(folder, found);
  return found;
}
