/**
 * The coverage by language for `check` (`coverage` of `ssot`): each design item, decision and requirement has, in each language it applies to,
 * an implementation fragment and a test (in the mode `results`, a test whose results all passed); a test of an acceptance criterion of an item
 * is a test of the item. A kind that no binding of ssot.config.yaml binds is counted as none and does not fail. Apart from the items, each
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
import { fragmentScanners, type AnnotatedFragment, type FragmentLanguage } from './fragments/index.js';
import { reachOfAll, type SsotInventory } from './ssot-inventory.js';
import type { SsotDocument } from './ssot-rules.js';
import {
  DECISION_CONTRACT,
  DESIGN_CONTRACT,
  projectPath,
  REQUIREMENT_CONTRACTS,
  type CoverageSettings,
  type ResultFile,
  type SsotIssue,
  type SsotItem,
  type SsotSettings,
  type SsotSpecs,
} from './ssot-specs.js';

export interface SsotCoverage {
  issues: SsotIssue[];
  /** The first line of the summary of the SSOT: the mode of the coverage */
  head: string;
  /** The lines of the counts, after the lines of the inventory */
  summary: string[];
}

/** A test fragment with the languages it counts for and the results tied to it */
interface TestUnit {
  path: string;
  language: FragmentLanguage;
  /** The languages of its glob: its `targets`, or else the language of the file (an ID of `@verifies(<language>)` counts for that language) */
  languages: FragmentLanguage[];
  /** The glob that selected the file has `targets`: its children may run once for each language */
  targeted: boolean;
  fragment: AnnotatedFragment;
  /** The results tied to the fragment, each with the part of its name below the fragment (`''` for the result of the fragment itself) */
  results: { passed: boolean; child: string }[];
}

const NO_LANGUAGE = 'without a language';
/** The values of `appliesTo.languages` that are no language of fragments: a file of files, a document of docs; they need no test */
const FILE = 'file';
const DOC = 'doc';
const WHOLE_LANGUAGES: readonly string[] = [FILE, DOC];
const IMPLEMENTATION_GAPS: Readonly<Record<string, string>> = { [FILE]: 'no file of files names it', [DOC]: 'no document of docs names it' };
const isFragmentLanguage = (language: string): boolean => Object.hasOwn(fragmentScanners, language);
const DATABASE_LINE = 'The coverage is counted by language, not by database (dialects).';

/** The settings ask for the coverage */
export function takesCoverage(settings: SsotSettings): boolean {
  return settings.coverage !== undefined;
}

/** `documents` are the documents of `docs` and `resultFiles` the files of `results`, as the check read them */
export function checkSsotCoverage(
  specs: SsotSpecs,
  rootDir: string,
  settings: SsotSettings,
  inventory: SsotInventory | undefined,
  documents: SsotDocument[] | undefined,
  resultFiles: ResultFile[],
): SsotCoverage {
  const coverage = settings.coverage!;
  const issues: SsotIssue[] = [];
  const error = (message: string, specId?: string): void => void issues.push({ severity: 'error', message, ...(specId ? { specId } : {}) });
  if (coverage.mode !== 'markers' && coverage.mode !== 'results') {
    error(`ssot.coverage.mode is ${JSON.stringify(coverage.mode)}: write markers or results`);
    return { issues, head: `Coverage mode: ${String(coverage.mode)} (not counted)`, summary: [] };
  }
  const results = coverage.mode === 'results';
  const head = results ? 'Coverage mode: results (a test counts when its results all passed)' : 'Coverage mode: markers (a test counts by its @verifies)';
  // The inventory writes the line when it runs
  const summary: string[] = inventory === undefined ? [DATABASE_LINE] : [];

  const implemented = new Map<string, Set<string>>();
  const units: TestUnit[] = [];
  let implementations = 0;
  for (const source of inventory?.scanned ?? []) {
    const languages = source.targets ?? [source.language];
    for (const fragment of source.fragments) {
      if (fragment.kind === 'test') {
        units.push({ path: source.path, language: source.language, languages, targeted: source.targets !== undefined, fragment, results: [] });
        continue;
      }
      // a helper of the tests (a fragment of a test file that is no test) is no implementation
      if (source.test) continue;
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
  if (implementations === 0) error('No implementation fragment was seen for the coverage');
  if (units.length === 0) error('No test fragment was seen for the coverage');

  if (results) summary.push(tieResults(rootDir, resultFiles, units, error));

  // The languages in which each ID has a test, and has a passing one (the same in the mode markers): a test counts for an ID in the languages
  // that its `@verifies(<language>)` names for the ID, or else in the languages of its glob. A test of an acceptance criterion is a test of
  // the item that holds the criterion too.
  const runs = languageRuns(coverage.languageNames);
  const verified = new Map<string, Set<string>>();
  const passing = new Map<string, Set<string>>();
  for (const unit of units) {
    const passes = results ? passesIn(unit, runs) : (): boolean => true;
    for (const id of unit.fragment.verifies) {
      const holder = specs.criteria.get(id);
      const named = holder === undefined ? [id] : [id, holder];
      for (const language of unit.fragment.verifiedIn.get(id) ?? unit.languages) {
        const passed = passes(language);
        for (const each of named) {
          add(verified, each, language);
          if (passed) add(passing, each, language);
        }
      }
    }
  }
  const has = (map: Map<string, Set<string>>, ids: string[], language: string): boolean => ids.some((id) => map.get(id)?.has(language));
  const testGap = (ids: string[], language: string): string[] =>
    has(passing, ids, language) ? [] : [has(verified, ids, language) ? 'no passing test' : 'no test'];
  const implementationGap = (ids: string[], language: string): string[] => (has(implemented, ids, language) ? [] : [IMPLEMENTATION_GAPS[language] ?? 'no implementation fragment']);
  // In a language of fragments, an implementation and a test; in `file` and `doc`, an implementation only (a test is not asked for)
  const itemGaps = (implementing: string[], tested: string[], language: string): string[] => [
    ...implementationGap(implementing, language),
    ...(isFragmentLanguage(language) ? testGap(tested, language) : []),
  ];

  const items = [...specs.items];
  const designs = items.filter(([, item]) => item.contract === DESIGN_CONTRACT);
  const decisions = items.filter(([, item]) => item.contract === DECISION_CONTRACT);
  const requirements = items.filter(([, item]) => REQUIREMENT_CONTRACTS.has(item.contract));

  // The design items and decisions that reach each requirement by satisfiesTargets (`reachOfAll`, whatever a design item is derived from)
  const reaching = new Map<string, string[]>();
  for (const [id] of [...designs, ...decisions]) {
    const reach = reachOfAll(specs, [id]);
    if (reach.kind !== 'requirement') continue;
    for (const requirement of reach.requirements) reaching.set(requirement, [...(reaching.get(requirement) ?? []), id]);
  }
  // A requirement applies to the languages of the design items and decisions that reach it and to the languages of the fragments that implement
  // it directly (`@implements` of the requirement), and is covered through them
  const requirementEntries: Entry[] = requirements.map(([id, item]) => {
    const implementing = reaching.get(id) ?? [];
    return {
      id,
      testCriteria: item.testCriteria,
      languages: [...new Set([...implementing.flatMap((reached) => specs.items.get(reached)!.languages), ...(implemented.get(id) ?? [])])],
      gaps: (l: string) => itemGaps([id, ...implementing], [id, ...implementing], l),
    };
  });
  const ownEntry = ([id, item]: [string, SsotItem]): Entry => ({ id, testCriteria: item.testCriteria, languages: item.languages, gaps: (l) => itemGaps([id], [id], l) });

  // The acceptance criteria verified by test, each in the languages of fragments of its item: in each of them, a test that names it (the
  // tests of the languages together, not one test in all of them). An item of `file` and `doc` only asks for a test of any language. A check
  // apart from the coverage of the items: `criteria: count` counts them and fails none.
  const failsCriteria = (coverage.criteria ?? 'error') === 'error';
  const criterionError = (message: string, specId: string): void => (failsCriteria ? error(message, specId) : undefined);
  const criteria = [...requirementEntries, ...designs.map(ownEntry)].flatMap(({ testCriteria, languages }) => testCriteria.map((id) => ({ id, languages })));
  const unmetCriteria = new Set<string>();
  for (const { id, languages } of criteria) {
    if (languages.length === 0) criterionError('The acceptance criterion verified by test applies to no language (its item applies to none)', id);
    const inFragments = languages.filter(isFragmentLanguage);
    const gaps = inFragments.map((language) => ({ language, gaps: testGap([id], language) })).filter((gap) => gap.gaps.length > 0);
    for (const gap of gaps) criterionError(`The acceptance criterion verified by test is not covered in ${gap.language}: ${gap.gaps.join(', ')}`, id);
    const anyGap = languages.length > 0 && inFragments.length === 0 && !passing.has(id) ? [verified.has(id) ? 'no passing test' : 'no test'] : [];
    if (anyGap.length > 0) criterionError(`The acceptance criterion verified by test has ${anyGap[0]}`, id);
    if (languages.length === 0 || gaps.length > 0 || anyGap.length > 0) unmetCriteria.add(id);
  }

  // A kind of which no binding of ssot.config.yaml binds a Contract has no Instance to count; one that is bound and has none fails
  const boundContracts = new Set((specs.config.instances ?? []).flatMap((binding) => (typeof binding?.contract === 'string' ? [binding.contract.replace(/@[^@]*$/, '')] : [])));
  const kinds: Kind[] = [
    { label: 'design items', singular: 'design item', bound: boundContracts.has(DESIGN_CONTRACT), entries: designs.map(ownEntry) },
    { label: 'decisions', singular: 'decision', bound: boundContracts.has(DECISION_CONTRACT), entries: decisions.map(ownEntry) },
    { label: 'requirements', singular: 'requirement', bound: [...REQUIREMENT_CONTRACTS].some((contract) => boundContracts.has(contract)), entries: requirementEntries },
  ];
  const lines = kinds.flatMap((kind) => countKind(kind, unmetCriteria, error));
  if (criteria.length === 0 && failsCriteria) error('No acceptance criterion verified by test was seen for the coverage');
  const unmet = [...unmetCriteria];
  lines.push(
    `Coverage of acceptance criteria verified by test${failsCriteria ? '' : ' (counted, not failed)'}: ${criteria.length === 0 ? 'none' : count(criteria.length - unmet.length, criteria.length, unmet)}`,
  );

  summary.push(...lines);
  return { issues, head, summary };
}

/** An item with the languages it applies to, what it lacks in a language, and its acceptance criteria verified by test */
interface Entry {
  id: string;
  testCriteria: string[];
  languages: string[];
  gaps: (language: string) => string[];
}

interface Kind {
  label: string;
  singular: string;
  /** A binding of ssot.config.yaml binds a Contract of the kind */
  bound: boolean;
  entries: Entry[];
}

/**
 * The lines of one kind: in each language, the items that are covered of the items that apply to it, and the IDs of the others; and the items
 * that are covered in all their languages and still have acceptance criteria without a test (`unmetCriteria`), with those criteria
 */
function countKind(kind: Kind, unmetCriteria: ReadonlySet<string>, error: (message: string, specId?: string) => void): string[] {
  if (kind.entries.length === 0) {
    if (!kind.bound) return [`Coverage of ${kind.label}: none (no instances)`];
    error(`No ${kind.singular} was seen for the coverage`);
    return [`Coverage of ${kind.label}: none`];
  }
  const byLanguage = new Map<string, { total: number; unmet: string[] }>();
  const tally = (language: string): { total: number; unmet: string[] } => {
    let entry = byLanguage.get(language);
    if (entry === undefined) byLanguage.set(language, (entry = { total: 0, unmet: [] }));
    return entry;
  };
  const coveredLeft: string[] = [];
  const criteriaLeft: string[] = [];
  for (const entry of kind.entries) {
    if (entry.languages.length === 0) {
      tally(NO_LANGUAGE).total++;
      tally(NO_LANGUAGE).unmet.push(entry.id);
      error(`The ${kind.singular} applies to no language${kind.singular === 'requirement' ? ' (no design item or decision satisfies it, and no fragment implements it)' : ''}`, entry.id);
      continue;
    }
    let covered = true;
    for (const language of entry.languages) {
      const t = tally(language);
      t.total++;
      const gaps = entry.gaps(language);
      if (gaps.length === 0) continue;
      covered = false;
      t.unmet.push(entry.id);
      error(`The ${kind.singular} is not covered in ${language}: ${gaps.join(', ')}`, entry.id);
    }
    const left = entry.testCriteria.filter((id) => unmetCriteria.has(id));
    if (covered && left.length > 0) {
      coveredLeft.push(entry.id);
      criteriaLeft.push(...left);
    }
  }
  const known = [...Object.keys(fragmentScanners), ...WHOLE_LANGUAGES];
  const order = [...byLanguage.keys()].sort((a, b) => rank(known, a) - rank(known, b) || a.localeCompare(b));
  const counted = (language: string): string => {
    const { total, unmet } = byLanguage.get(language)!;
    return `${language} ${count(total - unmet.length, total, unmet)}`;
  };
  // the languages of fragments on one line, `file` and `doc` (which need no test) on another, with the number of the counts without a test
  const whole = order.filter((language) => WHOLE_LANGUAGES.includes(language));
  const code = order.filter((language) => !WHOLE_LANGUAGES.includes(language));
  const untested = whole.reduce((sum, language) => sum + byLanguage.get(language)!.total, 0);
  const listed = (ids: string[]): string => (ids.length > 0 ? ` (${ids.join(', ')})` : '');
  const left = `covered with acceptance criteria without a test: items ${coveredLeft.length}${listed(coveredLeft)}, criteria ${criteriaLeft.length}${listed(criteriaLeft)}`;
  return [
    ...(code.length > 0 ? [`Coverage of ${kind.label}: ${code.map(counted).join(', ')}`] : []),
    ...(whole.length > 0 ? [`Coverage of ${kind.label} in files and documents: ${whole.map(counted).join(', ')} (no test asked for: ${untested})`] : []),
    `Coverage of ${kind.label}, ${left}`,
  ];
}

const rank = (known: string[], language: string): number => (language === NO_LANGUAGE ? known.length + 1 : known.includes(language) ? known.indexOf(language) : known.length);
const count = (met: number, total: number, unmet: string[]): string => `${met}/${total}${unmet.length > 0 ? ` (unmet: ${unmet.join(', ')})` : ''}`;

function add(map: Map<string, Set<string>>, id: string, language: string): void {
  let set = map.get(id);
  if (set === undefined) map.set(id, (set = new Set()));
  set.add(language);
}

/** Each language of `languageNames` with the words of each of its names */
type LanguageRuns = [FragmentLanguage, string[][]][];

/** The words of a name of a test or of a language (the runs of letters and digits) */
const wordsOf = (name: string): string[] => name.split(/[^A-Za-z0-9]+/).filter((word) => word !== '');

function languageRuns(names: CoverageSettings['languageNames']): LanguageRuns | undefined {
  if (names === undefined) return undefined;
  return (Object.entries(names) as [FragmentLanguage, string | string[]][]).map(([language, name]) => [language, (typeof name === 'string' ? [name] : name).map(wordsOf)]);
}

/**
 * The test passes in the language: it has results and each passed. A test of a glob with `targets` whose children name languages
 * (`languageNames`) runs once for each language: there it needs a child that names the language, and counts those children and the children
 * that name no language (not its own result, which sums up the children of all languages). A child that names only languages that the test
 * does not count for counts for none of them.
 */
function passesIn(unit: TestUnit, runs: LanguageRuns | undefined): (language: FragmentLanguage) => boolean {
  const named = unit.targeted && runs !== undefined ? unit.results.map((result) => ({ result, languages: languagesIn(result.child, runs) })) : [];
  const byLanguage = named.some((n) => n.languages.length > 0);
  const passes = new Map<FragmentLanguage, boolean>();
  return (language) => {
    let passed = passes.get(language);
    if (passed !== undefined) return passed;
    let counted = unit.results;
    if (byLanguage) {
      counted = named.some((n) => n.languages.includes(language))
        ? named.filter((n) => n.result.child !== '' && (n.languages.length === 0 || n.languages.includes(language))).map((n) => n.result)
        : [];
    }
    passed = counted.length > 0 && counted.every((result) => result.passed);
    passes.set(language, passed);
    return passed;
  };
}

/** The languages one of whose names is a run of the words of the name of a child test (`go build` in `emit go build`; not `ts` in `tsx`) */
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
 * to two fragments there is an error; a result that ties to none is counted. The result of a whole file (Vitest, Jest) is no result of a test.
 */
function tieResults(rootDir: string, resultFiles: ResultFile[], units: TestUnit[], error: (message: string) => void): string {
  const index = new Map<string, TestUnit[]>();
  const goPackages = new Map<string, string | undefined>();
  const context: TieContext = { rootDir, goPackages };
  for (const unit of units) {
    const key = unitKey(unit);
    index.set(key, [...(index.get(key) ?? []), unit]);
  }
  let files = 0;
  let cases = 0;
  let tied = 0;
  let untied = 0;
  const reported = new Set<string>();
  for (const { file, tests, report } of resultFiles) {
    if (report === undefined) continue; // reported by the check of the result files
    const inTests = tests?.map(globMatcher);
    files++;
    for (const result of report.cases) {
      if (result.name === undefined) continue;
      cases++;
      const path = result.file === undefined ? undefined : projectPath(rootDir, resolve(rootDir, result.file));
      const inScope = (unit: TestUnit): boolean => (path !== undefined ? unit.path === path : inTests === undefined || inTests.some((matches) => matches(unit.path)));
      const candidates = new Map<TestUnit, Tie>();
      for (const key of resultKeys(result.path!)) {
        for (const unit of index.get(key) ?? []) {
          if (candidates.has(unit) || !inScope(unit)) continue;
          const tie = tieOf(result, unit, context);
          if (tie !== undefined) candidates.set(unit, tie);
        }
      }
      if (candidates.size === 0) {
        untied++;
        continue;
      }
      // the fragment is the outermost suite or test: a fragment named by a suite inside it is not the one
      const outermost = Math.min(...[...candidates.values()].map((tie) => tie.depth));
      const found = new Map([...candidates].filter(([, tie]) => tie.depth === outermost).map(([unit, tie]) => [unit, tie.child]));
      if (found.size > 1) {
        const places = [...found.keys()].map((unit) => `${unit.path}:${unit.fragment.line} ${unit.fragment.name}`).join('; ');
        if (!reported.has(places)) error(`The test result "${result.name}" (${file}) ties to ${found.size} tests: ${places}`);
        reported.add(places);
        continue;
      }
      const [unit, child] = [...found][0]!;
      unit.results.push({ passed: result.passed, child });
      tied++;
    }
  }
  if (files === 0) error('The coverage of mode results has no test result file to read');
  else if (cases === 0) error('No test result was seen for the coverage');
  else if (tied === 0) error('No test result ties to a test fragment');
  return `Test results: ${files} file${files === 1 ? '' : 's'}, ${cases} result${cases === 1 ? '' : 's'}, tied to a test ${tied}, tied to none ${untied}`;
}

interface TieContext {
  rootDir: string;
  /** The import path of the Go package of each folder (undefined without a go.mod) */
  goPackages: Map<string, string | undefined>;
}

/** The key of a test fragment that a result of it is looked up by (`resultKeys`) */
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
function resultKeys(path: string[]): Set<string> {
  const keys = new Set<string>();
  for (const name of path) {
    for (const key of [name, name.split('/', 1)[0]!, name.split('[', 1)[0]!, name.split(' with data set', 1)[0]!]) keys.add(key);
    for (let space = name.indexOf(' '); space >= 0; space = name.indexOf(' ', space + 1)) keys.add(name.slice(0, space));
  }
  return keys;
}

/** A result of a fragment: the part of its name below the fragment, and the place in its path of the name that names the fragment */
interface Tie {
  child: string;
  depth: number;
}

/**
 * The tie of a result to a fragment, when the result is of the fragment (by the language of its file). TypeScript: a name of the path of the
 * result (the suites around it and its own) is the title of the fragment, or starts with it and ` > ` (JUnit of Vitest) or ` ` (a full name);
 * the names below it are the child. The other languages name their tests by the name of the result (`childOf`), the last of its path.
 */
function tieOf(result: TestCaseResult, unit: TestUnit, context: TieContext): Tie | undefined {
  const path = result.path!;
  if (unit.language !== 'ts') {
    const child = childOf(result, unit, context);
    return child === undefined ? undefined : { child, depth: path.length - 1 };
  }
  const fragment = unit.fragment.name;
  for (let depth = 0; depth < path.length; depth++) {
    const name = path[depth]!;
    const below = path.slice(depth + 1);
    if (name === fragment) return { child: below.join(' > '), depth };
    for (const separator of [' > ', ' ']) {
      if (name.startsWith(fragment + separator)) return { child: [name.slice(fragment.length + separator.length), ...below].join(' > '), depth };
    }
  }
  return undefined;
}

/**
 * The part of the name of a result below the fragment, when the result is of the fragment (by the language of its file):
 *  - Go: the name is `TestX` or `TestX/…`, and the package (`classname`, `Package`) is the one of the folder of the file
 *  - Rust: the name is the module path of the file and the fragment (`module::path::test_fn`)
 *  - Python: the name is the function (with parameters `[…]`); without a file, the `classname` is the module of the file (and the class)
 *  - PHP, Swift: the name is the method (with a data set of PHPUnit); the last part of the `classname` is the class
 *  - shell (bats), C: the name is the name of the fragment
 */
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
      if (result.file === undefined && result.suite !== undefined) {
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
function memberOf(name: string): { owner?: string; method: string } {
  const dot = name.lastIndexOf('.');
  return dot < 0 ? { method: name } : { owner: name.slice(0, dot), method: name.slice(dot + 1) };
}

/**
 * The path of a Rust test: the module path of its file in its crate and its name (`tests::adds`). The files of the crate are under `src/`
 * (`lib.rs` and `main.rs` are its root, `x/mod.rs` is `x`); a file of `src/bin/`, `tests/`, `benches/` and `examples/` is the root of its own crate.
 */
function rustPath(path: string, name: string): string {
  const parts = path.replace(/\.rs$/, '').split('/');
  const src = parts.lastIndexOf('src');
  let modules = src < 0 || parts[src + 1] === 'bin' ? [] : parts.slice(src + 1);
  if (modules.length === 1 && (modules[0] === 'lib' || modules[0] === 'main')) modules = [];
  if (modules.at(-1) === 'mod') modules = modules.slice(0, -1);
  return [...modules, name].join('::');
}

/** The dotted module of a Python file (`tests/test_x.py` → `tests.test_x`) */
function pythonModule(path: string): string {
  return path.replace(/\.py$/, '').split('/').join('.');
}

/** The import path of the Go package of the folder of a file: the `module` of the nearest `go.mod` above it and the path below that folder */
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
