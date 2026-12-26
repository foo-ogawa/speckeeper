/**
 * The inventory of the sources for `check`, by the fields `fragments`, `files`, `generated`, `vendored`, `testSupport` and `testData` of `ssot`: each file that git tracks
 * is in one role, each fragment names the IDs it implements or verifies, and each ID that a fragment or a setting names is one of the SSOT.
 * A fragment is tied to the SSOT in two ways only: by its annotations, and by the `items` of the line of a role of files that selects its
 * file (every fragment of the file belongs to them). A test, of `fragments` or of `testSupport`, names what it verifies with `@verifies`.
 *
 * It reads the list of the files once (`git ls-files` in the folder of the speckeeper config) and each file at most once. It does not read the
 * test results and does not count the coverage.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { basename, extname, join, posix, resolve } from 'node:path';
import { normalizeLineEndings } from '../utils/canonical.js';
import { globMatcher } from '../utils/glob.js';
import {
  annotationsIn,
  codeOf,
  detectLanguage,
  fragmentScanners,
  hasGeneratedMark,
  idsOfAnnotations,
  prepareFragmentScanners,
  scanFile,
  wholeFileFingerprint,
  UnreadableSyntaxError,
  type AnnotatedFragment,
  type Annotation,
  type FileFragments,
  type FragmentLanguage,
  type ImportedName,
} from './fragments/index.js';
import { DECISION_CONTRACT, DESIGN_CONTRACT, idsOf, projectPath, REQUIREMENT_CONTRACTS, ssotRootOf } from './ssot-names.js';
import { reporterOf, type SsotIssueCode } from './ssot-issues.js';
import type { SsotConfigFields, SsotIssue, SsotSettings, SsotSpecs } from './ssot-specs.js';

// @implements TRACE-11
type SsotEngine = typeof import('ssot-contracts');

// @implements TRACE-15
export interface SsotInventory {
  issues: SsotIssue[];
  /**
   * The numbers of what reaches no requirement, by its role: the helpers of a file of testSupport and a generated file count as one each, and
   * so does a line of vendored or testData with all its files
   */
  unreached: Record<TracedRole, number>;
  /** The files of no role that nothing tells to be source code (the SSOT itself and the documents of `docs` aside), when `fragments` is set: they fail nothing */
  unchecked: string[];
  /** The files that git tracks (`trackedFiles`), absent when they cannot be listed: for the coverage, which lists them no second time */
  tracked?: ReadonlySet<string>;
  /** The IDs that the annotations name and no Instance has, with their places (`<file>:<line>`) */
  unknown: { id: string; location: string }[];
  /** The lines of the counts, for the summary of `check` */
  summary: string[];
  /** The files that were read fragment by fragment, with their fragments: for the coverage (`ssot-coverage.ts`), which reads no source again */
  scanned: ScannedSource[];
  /** The generated files, with the IDs of the `items` of their lines and their language: for the coverage */
  generated: GeneratedSource[];
  /**
   * The files of `files` (each one fragment), with the IDs of the `items` of their lines and of the `@implements` at their heads: for the
   * coverage and the values (`ssot-rules.ts`)
   */
  wholeFiles: WholeFile[];
  /** The other files that are not read fragment by fragment, with the IDs of the `items` of their lines: for the states of the requirements */
  itemFiles: ItemFile[];
  /** Whether a file is one of the SSOT itself: an Instance, a Contract, a setting or the evidence of the verification */
  isSsotFile: (path: string) => boolean;
}

/** The roles that have to reach a requirement (`requireRequirementTrace`): each but `docs` */
// @implements TRACE-10
export type TracedRole = Exclude<Role, 'docs'>;

// @implements TRACE-15
export interface ScannedSource {
  path: string;
  /** The language of the file */
  language: FragmentLanguage;
  /** A test file (of `tests` or `testSupport`): its fragments that are no test are the helpers of its tests, whose `verifies` are the IDs they belong to */
  test: boolean;
  /** The `targets` of the globs of `fragments` that select the file, when one has them: the languages that its fragments count for */
  targets?: FragmentLanguage[];
  fragments: AnnotatedFragment[];
  /** The number of the places of its code that the values of its fragments do not tell a change of (`FileFragments.unseen`) */
  unseen: () => number;
  /** The text of the file, whose lines `line` to `endLine` are a fragment: for the values and the review, which read no source again */
  content: string;
  /** Gives the hash of what the file holds besides its declarations and tests (`FileFragments.fileFingerprint`) */
  rest: () => string;
}

// @implements TRACE-12
export interface WholeFile {
  path: string;
  implements: string[];
  content: string;
}

/** A file of `generated`, `vendored` or `testData`, or one of `testSupport` in no fragment language */
// @implements FINGERPRINT-11
export interface ItemFile {
  path: string;
  role: 'generated' | 'vendored' | 'testData' | 'testSupport';
  items: string[];
  /** Reads the file, once, and gives its hash: that of a whole file of `files`, or of its bytes when they are no text */
  fingerprint: () => string;
}

/** A fragment of a source, or a whole file of `files`, that names IDs with an annotation (`implements` or `verifies`), with its text */
// @implements REVIEW-1214, VALUE-2, FINGERPRINT-1, FINGERPRINT-4
export interface TracedFragment {
  path: string;
  /** 1-based first and last lines of the text */
  line: number;
  endLine: number;
  /** The name of the fragment (`<file>` for a whole file) */
  name: string;
  /** The language that it is read by; a whole file has none */
  language?: FragmentLanguage;
  implements: string[];
  verifies: string[];
  text: string;
  /** Gives the hash of its content without what has no meaning (`Fragment.fingerprint`; of a whole file, `wholeFileFingerprint`) */
  fingerprint: () => string;
  /** Gives the imports whose names it holds (`Fragment.imports`); a whole file has none */
  imports: () => ImportedName[];
}

/** The fragments of the inventory that name an ID, each with its lines (a whole file with all of its lines), in the order of the inventory */
// @implements REVIEW-1214, VALUE-2, FINGERPRINT-1, FINGERPRINT-4
export function tracedFragments(inventory: SsotInventory): TracedFragment[] {
  const fragments: TracedFragment[] = [];
  for (const source of inventory.scanned) {
    const lines = source.content.split('\n');
    for (const { line, endLine, name, implements: implemented, verifies, fingerprint, imports } of source.fragments) {
      if (implemented.length + verifies.length === 0) continue;
      fragments.push({ path: source.path, line, endLine, name, language: source.language, implements: implemented, verifies, text: lines.slice(line - 1, endLine).join('\n'), fingerprint, imports });
    }
  }
  for (const file of inventory.wholeFiles) {
    if (file.implements.length === 0) continue;
    const text = file.content.replace(/\r?\n$/, '');
    const lines = { line: 1, endLine: text.split('\n').length };
    fragments.push({ path: file.path, ...lines, name: '<file>', implements: file.implements, verifies: [], text, fingerprint: () => wholeFileFingerprint(file.content), imports: () => [] });
  }
  return fragments;
}

/** A block that is tied to a requirement: a fragment without its text */
// @implements FINGERPRINT-11
export type TiedFragment = Omit<TracedFragment, 'text' | 'endLine'>;

/**
 * The blocks that are tied to the items: the fragments, and each of the other files that a line gives to items as one block, whose text no other check
 * reads. What is made or taken for the code implements the items of its line, and a helper of the tests belongs to their tests. The files that the tests read
 * (`testData`) are none: a requirement rests on them.
 */
// @implements FINGERPRINT-11
export function tiedFragments(inventory: SsotInventory): TiedFragment[] {
  const files = inventory.itemFiles.filter(({ role }) => role !== 'testData').map(({ path, role, items, fingerprint }): TiedFragment => {
    const ofTests = role === 'testSupport';
    return { path, line: 1, name: '<file>', implements: ofTests ? [] : items, verifies: ofTests ? items : [], fingerprint, imports: () => [] };
  });
  return [...tracedFragments(inventory), ...files];
}

// @implements TRACE-13, COVER-6
export interface GeneratedSource {
  path: string;
  /** The IDs of the `items` of the lines that select the file */
  items: string[];
  /** The fragment language of the file, when it is of one */
  language?: FragmentLanguage;
}

/** The settings ask for the inventory: one of its fields is there */
// @implements TRACE-11
export function takesInventory(settings: SsotSettings): boolean {
  return [settings.fragments, settings.files, settings.generated, settings.vendored, settings.testSupport, settings.testData].some((field) => field !== undefined);
}

/** The role of a file by a list of globs; `docs` is the list of the documents of `ssot-rules.ts`, which gives a file no role in the inventory */
// @implements TRACE-21
type Role = 'sources' | 'tests' | 'files' | 'generated' | 'vendored' | 'testSupport' | 'testData' | 'docs';

/** A line of a role of files (`ItemFileGlobs`), with what its globs selected */
// @implements TRACE-14
interface ItemLine {
  role: ItemRole;
  index: number;
  items: string[];
  files: number;
  fragments: number;
}

// @implements TRACE-14
type ItemRole = 'files' | 'generated' | 'vendored' | 'testSupport' | 'testData';
// @implements TRACE-14
const ITEM_ROLES: readonly ItemRole[] = ['files', 'generated', 'vendored', 'testSupport', 'testData'];
/** The IDs of the `items` of some lines, each once */
// @implements TRACE-14
const itemsOf = (lines: ItemLine[]): string[] => [...new Set(lines.flatMap((line) => line.items))];

// @implements TRACE-21
interface RoleGlob {
  role: Role;
  pattern: string;
  matches: (path: string) => boolean;
  /** The line of a role of files that the glob is of */
  line?: ItemLine;
  /** The `targets` of the entry of `fragments` */
  targets?: FragmentLanguage[];
  /** The files that the glob selects; for a pattern of `!`, the files of the other patterns of its list that it takes out */
  selected: number;
}

// @implements TRACE-15
interface LanguageCount {
  files: number;
  implementations: number;
  tests: number;
  /** The fragments of test files that are no test */
  helpers: number;
}

/**
 * Where the annotation `implements` of an implementation fragment reaches, from the nearest: a requirement (the requirement that it names, or the design
 * item that it names, or the decision that it names or the design item that the decision refines, satisfies a requirement; whatever the design
 * item is derived from), a design item that satisfies no requirement (by what the design item is derived from), or no design item (no ID, or
 * IDs of no requirement, design item or decision).
 */
// @implements TRACE-10, TRACE-15
export type Reach = { kind: 'requirement'; requirements: string[] } | { kind: 'design'; derivedFrom: string } | { kind: 'none' };

/** The code of what belongs to items or verifies them, and reaches no requirement, by its role */
// @implements TRACE-10, TRACE-24
const UNREACHED: Readonly<Record<Exclude<TracedRole, 'sources' | 'files'>, SsotIssueCode>> = {
  tests: 'REACH-003',
  testSupport: 'REACH-004',
  generated: 'REACH-005',
  vendored: 'REACH-006',
  testData: 'REACH-006',
};

/** The values of `derivedFrom` of a design item that satisfies no requirement, in the order of the summary */
// @implements TRACE-15
const DESIGN_ORIGINS = ['record', 'standard', 'implementation'] as const;
// @implements TRACE-15
const ORIGIN_LABELS: Record<string, string> = { requirement: 'a requirement', record: 'a record', standard: 'a standard', implementation: 'the implementation' };

/** Where one ID of the annotation `implements` reaches */
// @implements TRACE-10, TRACE-15
function reachOf(specs: SsotSpecs, id: string): Reach {
  const named = specs.items.get(id);
  if (REQUIREMENT_CONTRACTS.has(named?.contract ?? '')) return { kind: 'requirement', requirements: [id] };
  const design = named?.contract === DECISION_CONTRACT ? (named.refinesTargets[0] === undefined ? undefined : specs.items.get(named.refinesTargets[0])) : named;
  if (named?.contract !== DECISION_CONTRACT && named?.contract !== DESIGN_CONTRACT) return { kind: 'none' };
  const items = design?.contract === DESIGN_CONTRACT && design !== named ? [named, design] : [named];
  const requirements = items.flatMap((item) => item.satisfiesTargets).filter((target) => REQUIREMENT_CONTRACTS.has(specs.items.get(target)?.contract ?? ''));
  if (requirements.length > 0) return { kind: 'requirement', requirements };
  if (design?.contract !== DESIGN_CONTRACT) return { kind: 'none' };
  return { kind: 'design', derivedFrom: design.derivedFrom[0] ?? '' };
}

/** Where a fragment reaches by all the IDs of its annotation `implements`: the nearest of them, with the requirements of all that reach one */
// @implements TRACE-10, TRACE-15
export function reachOfAll(specs: SsotSpecs, ids: string[]): Reach {
  const reaches = ids.map((id) => reachOf(specs, id));
  const requirements = [...new Set(reaches.flatMap((reach) => (reach.kind === 'requirement' ? reach.requirements : [])))];
  if (requirements.length > 0) return { kind: 'requirement', requirements };
  const origins = reaches.flatMap((reach) => (reach.kind === 'design' ? [reach.derivedFrom] : []));
  if (origins.length === 0) return { kind: 'none' };
  return { kind: 'design', derivedFrom: DESIGN_ORIGINS.find((origin) => origins.includes(origin)) ?? origins[0]! };
}

/** The kinds of files without declarations: by the extension, by the name (`Dockerfile`, `Dockerfile.<x>`, `Containerfile`) or by the folder of the CI workflows */
// @implements TRACE-11
const WHOLE_FILE_EXTENSIONS = new Set(['.yaml', '.yml', '.plist', '.dockerfile', '.Dockerfile']);

// @implements TRACE-11
function isWholeFileKind(path: string): boolean {
  const name = basename(path);
  return WHOLE_FILE_EXTENSIONS.has(extname(path)) || /^(?:Docker|Container)file(?:\.|$)/.test(name) || path.startsWith('.github/workflows/');
}

/** The file modes of `git ls-files --stage` that are no file of the repository: a submodule and a symbolic link */
// @implements TRACE-11
const NOT_FILES = new Set(['160000', '120000']);

/** The mode of an executable file */
// @implements TRACE-11
const EXECUTABLE = '100755';

/**
 * The registry of the output of `ssot-contracts compile-behaviors` (its file name by the language of the output): a generated file that lists,
 * one line each, `<comment> ssot-contracts sha256 <hex> <dir>/<file>` for the files of its folder; the comment is `#` in Python, `//` elsewhere.
 */
// @implements TRACE-13
const REGISTRY_FILES: ReadonlyMap<string, string> = new Map([
  ['contracts.go', '//'],
  ['mod.rs', '//'],
  ['__init__.py', '#'],
  ['autoload.php', '//'],
]);
// @implements TRACE-13
const REGISTRY_RECORD = /^([a-f0-9]{64}) (\S+)$/;

/** A placeholder of an output path of `generate` (`{id}`, `{<name>}`); its value may hold `/` */
// @implements TRACE-13
const OUTPUT_PLACEHOLDER = /\{[^{}]*\}/g;

// @implements TRACE-4, TRACE-5, TRACE-6, TRACE-7, TRACE-8, TRACE-9, TRACE-10, TRACE-11, TRACE-12, TRACE-13, TRACE-14, TRACE-15, TRACE-16, TRACE-18, TRACE-19, TRACE-21, TRACE-27
export async function checkSsotInventory(specs: SsotSpecs, rootDir: string, settings: SsotSettings, configFile?: string, evidence?: string): Promise<SsotInventory> {
  const inventory: SsotInventory = { issues: [], unknown: [], unreached: { sources: 0, files: 0, tests: 0, testSupport: 0, generated: 0, vendored: 0, testData: 0 }, summary: [], scanned: [], generated: [], wholeFiles: [], itemFiles: [], unchecked: [], isSsotFile: () => false };
  const error = reporterOf(inventory.issues);
  const ssotRoot = ssotRootOf(rootDir, settings);

  const modes = trackedModes(rootDir);
  if (typeof modes === 'string') {
    error('SOURCE-001', `The files that git tracks cannot be listed in ${rootDir}: ${modes}`);
    return inventory;
  }
  const trackedSet = new Set(modes.keys());
  inventory.tracked = trackedSet;
  const contents = new Map<string, string | undefined>();
  const read = (path: string): string | undefined => {
    if (!contents.has(path)) {
      try {
        contents.set(path, readFileSync(join(rootDir, path), 'utf-8'));
      } catch (e) {
        contents.set(path, undefined);
        error('SOURCE-002', `The tracked file cannot be read (${path}:1): ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    return contents.get(path);
  };

  const known = new Set(idsOf(specs));
  const instanceIds = new Set(specs.ids);
  const seen = new Set<string>();
  const contractOf = (id: string): string | undefined => specs.items.get(id)?.contract;
  const annotations = (path: string, line: number, tag: 'implements' | 'verifies', ids: string[]): void => {
    for (const id of ids) {
      seen.add(id);
      if (!known.has(id)) {
        inventory.unknown.push({ id, location: `${path}:${line}` });
        continue;
      }
      const contract = contractOf(id);
      if (tag === 'implements' && contract !== DESIGN_CONTRACT && contract !== DECISION_CONTRACT && !REQUIREMENT_CONTRACTS.has(contract ?? '')) {
        error('ANNOTATION-003', `@implements names "${id}", ${contract === undefined ? 'an acceptance criterion' : `an item of ${contract}`}: name a design item, a decision or a requirement (${path}:${line})`, id);
      }
      if (tag === 'verifies' && contract !== undefined && contract !== DESIGN_CONTRACT && contract !== DECISION_CONTRACT && !REQUIREMENT_CONTRACTS.has(contract)) {
        error('ANNOTATION-004', `@verifies names "${id}", an item of ${contract}: name a design item, a decision, a requirement or an acceptance criterion (${path}:${line})`, id);
      }
    }
  };
  // The words of the list of an annotation that are no ID (`annotationsIn`)
  const notIds = (path: string, line: number, tag: 'implements' | 'verifies', words: string[]): void =>
    error('ANNOTATION-002', `@${tag} lists ${words.map((word) => JSON.stringify(word)).join(', ')}, which is no ID: write only IDs, separated by spaces or commas (${path}:${line})`);

  // Where each implementation fragment reaches: the design item that its @implements names, or the decision it names and the design item that it refines
  const reached = { requirement: [] as string[], unconfirmed: [] as string[], design: new Map<string, string[]>(), none: [] as string[] };
  const enforced = typeof settings.requireRequirementTrace !== 'object';
  // What belongs to items or verifies them, but implements none: it has to reach a requirement too. `named` are the IDs that are no error of
  // their own (an unknown ID, an item of a kind that the annotation may not name); an acceptance criterion reaches what its item reaches
  const reaches = (role: Exclude<TracedRole, 'sources' | 'files'>, ids: string[], named: (id: string) => boolean, what: string, at: string): void => {
    if (reachOfAll(specs, ids.map((id) => (specs.items.has(id) ? id : (specs.criteria.get(id) ?? id)))).kind === 'requirement') return;
    inventory.unreached[role]++;
    if (enforced && ids.some(named)) error(UNREACHED[role], `${what} items that reach no requirement (${ids.join(', ')})${at}`);
  };
  const isVerifiable = (id: string): boolean => {
    const contract = specs.items.get(specs.criteria.get(id) ?? id)?.contract ?? '';
    return contract === DESIGN_CONTRACT || contract === DECISION_CONTRACT || REQUIREMENT_CONTRACTS.has(contract);
  };
  const trace = (role: 'sources' | 'files', path: string, line: number, name: string, ids: string[]): Reach['kind'] => {
    const reach = reachOfAll(specs, ids);
    if (reach.kind !== 'requirement') inventory.unreached[role]++;
    const entry = `${path}:${line} ${name}`;
    if (reach.kind === 'requirement') {
      reached.requirement.push(entry);
      if (reach.requirements.every((id) => specs.items.get(id)?.confirmation === 'unconfirmed')) reached.unconfirmed.push(entry);
    } else if (reach.kind === 'design') {
      reached.design.set(reach.derivedFrom, [...(reached.design.get(reach.derivedFrom) ?? []), entry]);
      if (enforced) {
        error('REACH-001', `"${name}" reaches a design item that satisfies no requirement (derived from ${ORIGIN_LABELS[reach.derivedFrom] ?? reach.derivedFrom}) (${path}:${line})`);
      }
    } else reached.none.push(entry);
    return reach.kind;
  };

  const lists = roleGlobLists(settings);
  const globs = lists.flatMap((list) => list.globs);
  const exclusions = lists.flatMap((list) => list.exclusions);
  // Each line of a role of files names at least one ID, and each of its IDs is one of an Instance
  const lines = lists.flatMap((list) => (list.line === undefined ? [] : [list.line]));
  for (const line of lines) {
    const at = `${line.role}[${line.index}]`;
    if (line.items.length === 0) error('SOURCE-010', `${at} names no ID in items: name the SSOT items that its files belong to`);
    for (const id of line.items) if (!instanceIds.has(id)) error('SOURCE-011', `${at} names the ID "${id}" in items, which no Instance has`, id);
  }

  // A Contract or a schema file that a line of files names by its path, not by a glob, is a file of that line: what the Contract promises has the Contract for
  // its implementation. No line takes an Instance, which would be its own implementation, and no glob takes a Contract by chance.
  const namesContract = (glob: RoleGlob, path: string): boolean => glob.role === 'files' && glob.pattern === path && glob.matches(path);
  // The SSOT itself: the files that the bindings of instances select, ssot.config.yaml, the speckeeper config, the Contract and schema files and
  // the files of the renderers of generate
  const configPath = projectPath(rootDir, join(ssotRoot, 'ssot.config.yaml'));
  const ssotConfig = specs.config;
  const ssotFiles = new Set([...specs.files, configPath]);
  if (configFile !== undefined) ssotFiles.add(projectPath(rootDir, configFile));
  for (const binding of ssotConfig.generate ?? []) ssotFiles.add(projectPath(rootDir, resolve(ssotRoot, binding.renderer)));
  const contractFolders = (ssotConfig.contracts ?? ['.']).map((folder) => projectPath(rootDir, resolve(ssotRoot, folder)));
  const isContract = (path: string): boolean => contractFolders.some((folder) => isContractFile(folder, path));
  // The evidence of the verification is written by speckeeper, and compared with what it is of
  const isEvidence = (path: string): boolean => evidence !== undefined && path.startsWith(`${evidence}/`) && path.endsWith('.yaml');
  const isSsotFile = (inventory.isSsotFile = (path) => ssotFiles.has(path) || isContract(path) || isEvidence(path));
  // A file that a binding selects and that holds no Instance yet (a `select` that picks no value) is not in specs.files. Only ssot-contracts
  // resolves the bindings, and each question resolves them again, so it is asked only about a file that would otherwise be in no role.
  let engine: { resolveInstance: SsotEngine['resolveInstance']; ResolveError: SsotEngine['ResolveError']; source: ReturnType<SsotEngine['directorySource']> } | undefined;
  const isBound = async (path: string): Promise<boolean> => {
    const instance = projectPath(ssotRoot, join(rootDir, path));
    if (instance.startsWith('../')) return false;
    if (engine === undefined) {
      const { directorySource, resolveInstance, ResolveError } = await import('ssot-contracts');
      engine = { resolveInstance, ResolveError, source: directorySource(ssotRoot) };
    }
    try {
      engine.resolveInstance(engine.source, { instance });
      return true;
    } catch (e) {
      if (e instanceof engine.ResolveError && e.errors.some((entry) => entry.code === 'instance-not-bound')) return false;
      throw e;
    }
  };

  const isDocument = docsMatcher(settings);
  const outputOf = settings.generated === undefined ? undefined : generateOutputs(rootDir, ssotRoot, ssotConfig);
  const registries = new Map<string, Map<string, string>>();
  const fragmentFiles: { path: string; role: 'sources' | 'tests' | 'testSupport'; content: string; language: FragmentLanguage; targets?: FragmentLanguage[]; lines: ItemLine[] }[] = [];
  let wholeFiles = 0;
  let generatedFiles = 0;
  let vendoredFiles = 0;

  for (const [path, mode] of modes) {
    const contract = !ssotFiles.has(path) && isContract(path);
    const hits = globs.filter((glob) => (contract ? namesContract(glob, path) : glob.matches(path)));
    if (isSsotFile(path) && (!contract || hits.length === 0)) continue;
    for (const glob of hits) glob.selected++;
    for (const exclusion of exclusions) if (exclusion.matches(path)) exclusion.selected++;
    const given = new Set(hits.map((glob) => glob.role));
    // A file of the globs of both sources and tests is a test (`**/*_test.go` of tests over `**/*.go` of sources)
    if (given.has('sources') && given.has('tests')) given.delete('sources');
    // A file of the globs of both tests and testSupport is of testSupport: a line names some files of a wider glob of tests and the IDs of their helpers
    if (given.has('tests') && given.has('testSupport')) given.delete('tests');
    const roles = [...given];
    if (roles.length > 1) {
      error('SOURCE-004', `The file is in the globs of ${roles.join(' and ')}, which give it different roles (${path}:1)`);
      continue;
    }
    const role = roles[0];
    if (role === undefined) {
      if (settings.fragments === undefined) continue;
      const wholeFile = isWholeFileKind(path);
      const code = wholeFile ? undefined : codeOf(path, () => read(path) ?? '', mode === EXECUTABLE);
      const unread = code !== undefined && 'unread' in code ? code.unread : undefined;
      // `docs` reads its documents, of any kind that is not read here (Markdown, HTML)
      if (isDocument(path) && !wholeFile && (code === undefined || unread !== undefined)) continue;
      if (!wholeFile && code === undefined) {
        // no code by its name: it fails nothing, and is counted, as code of a kind that is not known may be among them
        inventory.unchecked.push(path);
      } else if (!(await isBound(path))) {
        const place = unread === undefined ? '' : `; ${unread} is of no fragment language: put it in files, vendored or another role of files`;
        error('SOURCE-003', `The file is in no glob of fragments, files, generated, vendored, testSupport or testData${place} (${path}:1)`);
      }
      continue;
    }
    // The lines of a role of files that select the file: each counts it, and its fragments belong to their IDs
    const fileLines = [...new Set(hits.flatMap((glob) => (glob.line === undefined ? [] : [glob.line])))];
    const items = itemsOf(fileLines);
    for (const line of fileLines) line.files++;
    // A file that is not read fragment by fragment is one fragment
    const oneFragment = (): void => fileLines.forEach((line) => line.fragments++);
    const itemFile = (role: ItemFile['role']): void => {
      // each requirement of its items asks for the hash
      let hash: string | undefined;
      inventory.itemFiles.push({ path, role, items, fingerprint: () => (hash ??= fileFingerprint(join(rootDir, path))) });
    };
    if (role === 'vendored' || role === 'testData') {
      if (role === 'vendored') vendoredFiles++;
      oneFragment();
      // it is read for the states of the requirements only; one that git tracks and the folder lacks is gone
      if (existsSync(join(rootDir, path))) itemFile(role);
      continue;
    }
    const content = read(path);
    if (content === undefined) continue;
    const language = detectLanguage(path, content);
    if (role === 'sources' || role === 'tests' || role === 'testSupport') {
      if (language === undefined && role === 'testSupport') {
        // a file that is not read is one helper of the tests, of the items of its line
        oneFragment();
        itemFile(role);
        reaches('testSupport', items, (id) => instanceIds.has(id), 'The file of testSupport belongs to', ` (${path}:1)`);
      } else if (language === undefined) error('SOURCE-005', `The file of ${role} is of no fragment language (${path}:1)`);
      else {
        // the targets of the globs of tests hold for a test file of testSupport too
        const targets = [...new Set(hits.filter((glob) => (glob.role === 'sources') === (role === 'sources')).flatMap((glob) => glob.targets ?? []))];
        fragmentFiles.push({ path, role, content, language, ...(targets.length > 0 ? { targets } : {}), lines: fileLines });
      }
    } else if (role === 'files') {
      wholeFiles++;
      oneFragment();
      if (language !== undefined) {
        error('SOURCE-006', `files takes a file without declarations, and this file is of the language ${language}: put it in fragments (${path}:1)`);
        continue;
      }
      // the IDs of its line, and those that the comments at its head name
      const head = headAnnotations(content);
      for (const { line, annotation: [, ids, invalid] } of head) {
        annotations(path, line, 'implements', ids);
        if (invalid.length > 0) notIds(path, line, 'implements', invalid);
      }
      const ids = [...new Set([...items, ...head.flatMap(({ annotation: [, ids] }) => ids)])];
      inventory.wholeFiles.push({ path, implements: ids, content });
      const line = head[0]?.line ?? 1;
      // its line names items that an Instance has, and none is a design item, a decision or a requirement (an external item, an explanation); an
      // ID that no Instance has is an error of the line
      if (trace('files', path, line, '<file>', ids) === 'none' && enforced && ids.some((id) => instanceIds.has(id))) {
        error('REACH-002', `"<file>" belongs to items that reach no requirement (${ids.join(', ')}) (${path}:${line})`);
      }
    } else {
      generatedFiles++;
      oneFragment();
      inventory.generated.push({ path, items, ...(language === undefined ? {} : { language }) });
      itemFile('generated');
      reaches('generated', items, (id) => instanceIds.has(id), 'The generated file belongs to', ` (${path}:1)`);
      const registered = registeredHash(path, trackedSet, registries, read);
      const hash = registered === undefined ? undefined : createHash('sha256').update(content).digest('hex');
      if (registered !== undefined && registered !== hash) {
        error('SOURCE-012', `The sha256 of the generated file differs from the one that the registry of ssot-contracts lists (${path}:1)`);
      } else if (registered === undefined && !hasGeneratedMark(content) && !outputOf?.(path)) {
        error(
          'SOURCE-013',
          `The generated file has no mark of a generated file (\`generated\` and \`do not edit\` on one of its first 10 lines) and is no output of ssot-contracts (${path}:1)`,
        );
      }
    }
  }

  await prepareFragmentScanners(new Set(fragmentFiles.map((file) => file.language)));
  const counts = new Map<FragmentLanguage, LanguageCount>();
  let annotated = 0;
  for (const { path, role, content, targets, lines: fileLines } of fragmentFiles) {
    let scanned: FileFragments;
    try {
      scanned = scanFile(path, content, { test: role !== 'sources' })!;
    } catch (e) {
      if (!(e instanceof UnreadableSyntaxError)) throw e;
      // its fragments are not known, so it counts none
      error('SOURCE-007', `${e.message} (${path}:${e.line})`);
      continue;
    }
    // The annotations of the comments before the fragments; those of the head of a test file are among them when they are right before the first
    const leading = new Set<number>();
    for (const comment of scanned.fragments.flatMap((fragment) => fragment.leadingComments)) {
      if (comment.style !== 'line') continue;
      leading.add(comment.line);
      for (const [tag, ids] of annotationsIn(comment)) annotations(path, comment.line, tag, ids);
    }
    const head = scanned.headComments.flatMap((comment) =>
      annotationsIn(comment).flatMap((annotation) => (annotation[0] === 'verifies' ? [{ line: comment.line, annotation }] : [])),
    );
    for (const { line, annotation: [, ids, invalid] } of head) {
      if (leading.has(line)) continue;
      annotations(path, line, 'verifies', ids);
      if (invalid.length > 0) notIds(path, line, 'verifies', invalid);
    }
    const units = scanned.fragments.filter((fragment) => fragment.kind === 'test');
    if (units.length > 0) {
      const named = new Set(units.flatMap((unit) => unit.leadingComments.map((comment) => comment.line)));
      for (const line of new Set(head.map((entry) => entry.line))) {
        if (!named.has(line)) error('ANNOTATION-006', `@verifies at the head of a test file is of the whole file only when the file has no test: write it right before a test (${path}:${line})`);
      }
    } else if (role !== 'sources' && (head.length > 0 || scanned.language === 'shell')) {
      // A test file without a test unit that names at its head what it verifies is one test: its statements are the test, and its declarations the
      // helpers. A shell test file is one test in any case, as it often has no functions, and fails without the annotation
      const endLine = content.replace(/\r?\n$/, '').split('\n').length;
      const ids = idsOfAnnotations(head.map(({ annotation }) => annotation));
      const { fragments } = scanned;
      scanned.fragments = [
        { line: 1, endLine, start: 0, end: normalizeLineEndings(content).length, kind: 'test', name: head.length > 0 ? path : '<file>', leadingComments: [], titles: 'shared', ...ids, fingerprint: scanned.fileFingerprint, imports: () => [], tokens: () => fragments.flatMap((fragment) => fragment.tokens()) },
        ...fragments.filter((fragment) => fragment.kind !== 'statement'),
      ];
    }
    for (const line of fileLines) line.fragments += scanned.fragments.length;
    const testFile = role !== 'sources';
    inventory.scanned.push({ path, language: scanned.language, test: testFile, ...(targets === undefined ? {} : { targets }), fragments: scanned.fragments, unseen: scanned.unseen, content, rest: scanned.fileFingerprint });
    const count = counts.get(scanned.language) ?? { files: 0, implementations: 0, tests: 0, helpers: 0 };
    counts.set(scanned.language, count);
    count.files++;
    // The helpers of a test file (its fragments that are no test) belong to the IDs that its tests verify, and of testSupport to the IDs of its
    // lines; they need no annotation of their own
    const owners =
      role === 'testSupport' ? itemsOf(fileLines) : [...new Set(scanned.fragments.flatMap((fragment) => (fragment.kind === 'test' ? fragment.verifies : [])))];
    if (role === 'testSupport' && scanned.fragments.some((fragment) => fragment.kind !== 'test')) {
      reaches('testSupport', owners, (id) => instanceIds.has(id), 'The helpers of the file of testSupport belong to', ` (${path}:1)`);
    }
    for (const fragment of scanned.fragments) {
      const test = fragment.kind === 'test';
      if (fragment.implements.length + fragment.verifies.length > 0) annotated++;
      if (test) {
        count.tests++;
        if (fragment.verifies.length === 0) error('ANNOTATION-008', `The test "${fragment.name}" has no @verifies (${path}:${fragment.line})`);
        reaches('tests', fragment.verifies, isVerifiable, `The test "${fragment.name}" verifies`, ` (${path}:${fragment.line})`);
      } else if (testFile) {
        count.helpers++;
        if (owners.length === 0) error('ANNOTATION-009', `The helper "${fragment.name}" of the tests belongs to no ID: no test of its file has @verifies (${path}:${fragment.line})`);
        fragment.verifies = [...new Set([...fragment.verifies, ...owners])];
      } else {
        count.implementations++;
        if (fragment.implements.length === 0) error('ANNOTATION-007', `The ${fragment.kind} "${fragment.name}" has no @implements (${path}:${fragment.line})`);
        // it names a decision that belongs to no design item that is there; an ID that no Instance has, or that an annotation may not name, is an error of its own
        if (trace('sources', path, fragment.line, fragment.name, fragment.implements) === 'none' && enforced && fragment.implements.some((id) => specs.items.has(id) && isVerifiable(id))) {
          error('REACH-007', `"${fragment.name}" implements items that reach no requirement (${fragment.implements.join(', ')}) (${path}:${fragment.line})`);
        }
      }
    }
    for (const misplaced of scanned.misplacedAnnotations) {
      error('ANNOTATION-005', `@${misplaced.tag} in a ${misplaced.style} comment is not read: write it in a line comment (${path}:${misplaced.line})`);
    }
    for (const invalid of scanned.invalidAnnotations) notIds(path, invalid.line, invalid.tag, invalid.words);
  }

  // The files that are not the code of the project (taken from outside, read by the tests) are asked for nothing each: their line has to reach one
  for (const { role, index, items, files } of lines) {
    if (files > 0 && (role === 'vendored' || role === 'testData')) reaches(role, items, (id) => instanceIds.has(id), `The line ${role}[${index}] names`, '');
  }

  for (const glob of globs) {
    if (glob.selected === 0) error('SOURCE-008', `No tracked file matches the glob of ${glob.role}: ${glob.pattern}`);
  }
  for (const exclusion of exclusions) {
    if (exclusion.selected === 0) error('SOURCE-009', `The glob of ${exclusion.role} ${exclusion.pattern} takes out no tracked file that the other globs of its list select`);
  }
  const total = [...counts.values()].reduce((sum, count) => ({ implementations: sum.implementations + count.implementations, tests: sum.tests + count.tests }), { implementations: 0, tests: 0 });
  const nothing = (code: SsotIssueCode, kind: string): void => error(code, `No ${kind} was seen`);
  if (globs.some((glob) => glob.role === 'sources') && total.implementations === 0) nothing('ANNOTATION-010', 'implementation fragment');
  if (globs.some((glob) => glob.role === 'tests') && total.tests === 0) nothing('ANNOTATION-011', 'test fragment');
  if (settings.fragments !== undefined) {
    if (annotated === 0) nothing('ANNOTATION-012', 'annotated fragment');
    if (seen.size === 0) nothing('ANNOTATION-013', 'ID in an annotation');
  }

  const languages = (Object.keys(fragmentScanners) as FragmentLanguage[]).filter((language) => counts.has(language));
  const perLanguage = languages.map((language) => {
    const count = counts.get(language)!;
    return `${language} ${count.files} file${count.files === 1 ? '' : 's'} (implementation ${count.implementations}, test ${count.tests}${count.helpers > 0 ? `, helper ${count.helpers}` : ''})`;
  });
  inventory.summary.push(
    `Fragments: ${perLanguage.length > 0 ? perLanguage.join(', ') : 'none'}`,
    `Annotated fragments: ${annotated}, IDs seen: ${seen.size}, files: ${wholeFiles}, generated: ${generatedFiles}, vendored: ${vendoredFiles}`,
  );
  const plural = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? '' : 's'}`;
  if (inventory.unchecked.length > 0) inventory.summary.push(`Not checked (no known source type): ${plural(inventory.unchecked.length, 'file')} — ${kindCounts(inventory.unchecked)}`);
  if (lines.length > 0) {
    inventory.summary.push(
      `Lines of the roles of files: ${lines.length}`,
      ...lines.map((line) => `  ${line.role}[${line.index}] ${line.items.join(', ') || '(no ID)'}: ${plural(line.files, 'file')}, ${plural(line.fragments, 'fragment')}`),
    );
  }
  const origins = [...DESIGN_ORIGINS, ...[...reached.design.keys()].filter((origin) => !(DESIGN_ORIGINS as readonly string[]).includes(origin))];
  const designCount = [...reached.design.values()].reduce((sum, entries) => sum + entries.length, 0);
  const byOrigin = origins.map((origin) => `${ORIGIN_LABELS[origin] ?? origin} ${reached.design.get(origin)?.length ?? 0}`).join(', ');
  inventory.summary.push(
    `Implementation fragments: reaching a requirement ${reached.requirement.length} (reaching only unconfirmed requirements ${reached.unconfirmed.length}), ` +
      `reaching a design item that satisfies no requirement ${designCount} (derived from ${byOrigin}), reaching no design item ${reached.none.length}`,
  );
  const list = (label: string, entries: string[]): void => {
    if (entries.length > 0) inventory.summary.push(`${label}:`, ...entries.map((entry) => `  ${entry}`));
  };
  list('reaching a requirement', reached.requirement);
  list('reaching only unconfirmed requirements', reached.unconfirmed);
  for (const origin of origins) list(`reaching a design item derived from ${ORIGIN_LABELS[origin] ?? origin}`, reached.design.get(origin) ?? []);
  list('reaching no design item', reached.none);
  const requirements = [...specs.items].filter(([, item]) => REQUIREMENT_CONTRACTS.has(item.contract));
  const designed = new Set([...specs.items.values()].filter((item) => item.contract === DESIGN_CONTRACT).flatMap((item) => item.satisfiesTargets));
  const listed = (label: string, ids: string[]): string => `${label} ${ids.length}${ids.length > 0 ? ` (${ids.join(', ')})` : ''}`;
  inventory.summary.push(
    `Requirement states: ${[
      listed('unconfirmed', requirements.filter(([, item]) => item.confirmation === 'unconfirmed').map(([id]) => id)),
      listed('without a basis of kind decision', requirements.filter(([, item]) => !item.basisKinds.includes('decision')).map(([id]) => id)),
      `satisfied by a design item ${requirements.filter(([id]) => designed.has(id)).length}`,
      listed('satisfied by no design item', requirements.filter(([id]) => !designed.has(id)).map(([id]) => id)),
    ].join(', ')}`,
    // apart: nothing is said of where the first come from, and of the second it was searched and not found
    `Requirement bases: ${[
      listed('without the field basis', requirements.filter(([, item]) => item.basisKinds.length === 0).map(([id]) => id)),
      listed('of the kind none only', requirements.filter(([, item]) => item.basisKinds.length > 0 && item.basisKinds.every((kind) => kind === 'none')).map(([id]) => id)),
    ].join(', ')}`,
    'The coverage is counted by language, not by database (dialects).',
  );
  return inventory;
}

/** The hash of a whole file: of its text (`wholeFileFingerprint`), or of its bytes when they are no text, as two of them may be read as one text */
// @implements FINGERPRINT-4, FINGERPRINT-11
export function fileFingerprint(path: string): string {
  const bytes = readFileSync(path);
  const text = bytes.toString('utf-8');
  return Buffer.from(text, 'utf-8').equals(bytes) ? wholeFileFingerprint(text) : `sha256:${createHash('sha256').update(bytes).digest('hex')}`;
}

/** The number of the files of each extension, or of each name without one: the most first, then by the name (`.json 7, .csv 2, .toml 2, LICENSE 1`) */
// @implements TRACE-23
function kindCounts(paths: string[]): string {
  const counts = new Map<string, number>();
  for (const path of paths) {
    const kind = extname(path) || basename(path);
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }
  return [...counts].sort(([a, m], [b, n]) => n - m || (a < b ? -1 : 1)).map(([kind, count]) => `${kind} ${count}`).join(', ');
}

/**
 * The globs of one list of a role (`sources` or `tests` of an entry of `fragments`, `files` of a line of a role of files). A pattern that
 * begins with `!` takes the files that it matches out of the role of its list: a file is in the list when one of the other patterns matches
 * it and no pattern of `!` does. A file taken out has no role by the list, so it has to be in another role. `exclusions` match the files that
 * they take out. `line` is the line of a role of files that the list is of.
 */
// @implements TRACE-21
function globList(
  role: Role,
  patterns: string[],
  options: { line?: ItemLine; targets?: FragmentLanguage[] } = {},
): { globs: RoleGlob[]; exclusions: RoleGlob[]; line?: ItemLine } {
  const glob = (pattern: string, matches: (path: string) => boolean): RoleGlob => ({ role, pattern, matches, selected: 0, ...options });
  const taken = patterns.filter((pattern) => pattern.startsWith('!')).map((pattern) => ({ pattern, test: globMatcher(pattern.slice(1)) }));
  const given = patterns.filter((pattern) => !pattern.startsWith('!')).map((pattern) => ({ pattern, test: globMatcher(pattern) }));
  const takenOut = (path: string): boolean => taken.some(({ test }) => test(path));
  return {
    globs: given.map(({ pattern, test }) => glob(pattern, (path) => test(path) && !takenOut(path))),
    exclusions: taken.map(({ pattern, test }) => glob(pattern, (path) => test(path) && given.some((g) => g.test(path)))),
    ...(options.line === undefined ? {} : { line: options.line }),
  };
}

/** The lists of globs of the roles of the settings */
// @implements TRACE-21
function roleGlobLists(settings: SsotSettings): { globs: RoleGlob[]; exclusions: RoleGlob[]; line?: ItemLine }[] {
  return [
    ...(settings.fragments ?? []).flatMap((entry) => [
      globList('sources', entry.sources ?? [], entry.targets === undefined ? {} : { targets: entry.targets }),
      globList('tests', entry.tests ?? [], entry.targets === undefined ? {} : { targets: entry.targets }),
    ]),
    ...ITEM_ROLES.flatMap((role) =>
      (settings[role] ?? []).map((entry, index) => globList(role, entry.files, { line: { role, index, items: entry.items, files: 0, fragments: 0 } })),
    ),
  ];
}

/** The test whether a path is in one of the lists of `generated`, by the rules of the inventory (the patterns of `!` included) */
// @implements DOCS-4
export function generatedMatcher(settings: SsotSettings): (path: string) => boolean {
  const globs = (settings.generated ?? []).flatMap((entry) => globList('generated', entry.files).globs);
  return (path) => globs.some((glob) => glob.matches(path));
}

/** The test whether a path is in the list of `docs`, by the rules of the inventory (the patterns of `!` included) */
// @implements DOCS-3, DOCS-4
export function docsMatcher(settings: SsotSettings): (path: string) => boolean {
  const { globs } = globList('docs', settings.docs ?? []);
  return (path) => globs.some((glob) => glob.matches(path));
}

/**
 * A Contract file of a folder of `contracts`, as ssot-contracts finds them (its `discover`, which the package does not export): a file named
 * `contract.yaml` or `<name>.contract.yaml` (`.yml` too) anywhere under the folder, outside folders whose names begin with `.` and the folders
 * `node_modules`, `dist` and `build`. A schema file that a Contract refers to with `$ref` (`<name>.schema.yaml`, `.yml` too) is a part of the
 * Contracts there.
 */
// @implements TRACE-11
const CONTRACT_FILE = /(^|\.)contract\.ya?ml$|\.schema\.ya?ml$/;
// @implements TRACE-11
const SKIPPED_CONTRACT_FOLDERS = new Set(['node_modules', 'dist', 'build']);

// @implements TRACE-11
function isContractFile(folder: string, path: string): boolean {
  const inside = folder === '' ? path : path.startsWith(`${folder}/`) ? path.slice(folder.length + 1) : undefined;
  if (inside === undefined) return false;
  const parts = inside.split('/');
  const name = parts.pop()!;
  return !name.startsWith('.') && CONTRACT_FILE.test(name) && parts.every((part) => !part.startsWith('.') && !SKIPPED_CONTRACT_FOLDERS.has(part));
}

/** The files that git tracks, relative to `rootDir` (submodules and symbolic links aside), or the message of the failure */
// @implements TRACE-11
export function trackedFiles(rootDir: string): string[] | string {
  const modes = trackedModes(rootDir);
  return typeof modes === 'string' ? modes : [...modes.keys()];
}

/** The mode in git of each file of `trackedFiles` (`100644`, `100755` of an executable file) */
// @implements TRACE-11
function trackedModes(rootDir: string): Map<string, string> | string {
  let listing: string;
  try {
    listing = execFileSync('git', ['ls-files', '-z', '--stage'], { cwd: rootDir, encoding: 'utf-8', maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
  const modes = new Map<string, string>();
  for (const entry of listing.split('\0')) {
    // `<mode> <object> <stage>\t<path>`
    const tab = entry.indexOf('\t');
    const mode = entry.slice(0, entry.indexOf(' '));
    if (tab < 0 || NOT_FILES.has(mode)) continue;
    modes.set(entry.slice(tab + 1), mode);
  }
  return modes;
}

/**
 * The annotation `implements` in the comments at the head of a file of no fragment language, which is one fragment: the lines before its first line of
 * content, each blank, a `#` comment (the `#!` line too) or a one-line `<!-- -->` comment; the XML declaration and the document type
 * (`<?xml`, `<!DOCTYPE`) come before the comments of an XML file (a plist), so they are passed over.
 */
// @implements TRACE-12
function headAnnotations(content: string): { line: number; annotation: Annotation }[] {
  const found: { line: number; annotation: Annotation }[] = [];
  let start = 0;
  for (let line = 1; start <= content.length; line++) {
    const end = content.indexOf('\n', start);
    const text = content.slice(start, end < 0 ? undefined : end).trim();
    start = end < 0 ? content.length + 1 : end + 1;
    let comment: string;
    if (text === '' || text.startsWith('<?xml') || text.startsWith('<!DOCTYPE')) continue;
    else if (text.startsWith('#')) comment = text.slice(1);
    else if (text.startsWith('<!--') && text.endsWith('-->')) comment = text.slice(4, -3);
    else break;
    for (const annotation of annotationsIn({ line, text: comment, style: 'line' })) {
      if (annotation[0] === 'implements') found.push({ line, annotation });
    }
  }
  return found;
}

/** The test whether a path is an output of `generate` of ssot.config.yaml: the output paths, a placeholder matching any value */
// @implements TRACE-13
function generateOutputs(rootDir: string, ssotRoot: string, config: SsotConfigFields): (path: string) => boolean {
  const outputs = (config.generate ?? []).map((binding) => {
    const full = projectPath(rootDir, resolve(ssotRoot, binding.output.replace(OUTPUT_PLACEHOLDER, '\0')));
    return new RegExp(`^${full.split('\0').map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+')}$`);
  });
  return (path) => outputs.some((output) => output.test(path));
}

/**
 * The sha256 that the registry of ssot-contracts lists for `path`, if one does: the registry is in the folder above the folder of the file
 * (the records are `<dir>/<file>`), and is itself a tracked, generated file.
 */
// @implements TRACE-13
function registeredHash(
  path: string,
  tracked: Set<string>,
  registries: Map<string, Map<string, string>>,
  read: (path: string) => string | undefined,
): string | undefined {
  const folder = posix.dirname(posix.dirname(path));
  const record = posix.relative(folder, path);
  for (const [name, comment] of REGISTRY_FILES) {
    const registry = folder === '.' ? name : `${folder}/${name}`;
    if (registry === path || !tracked.has(registry)) continue;
    let records = registries.get(registry);
    if (records === undefined) {
      records = new Map();
      const content = read(registry);
      if (content !== undefined && hasGeneratedMark(content)) {
        const prefix = `${comment} ssot-contracts sha256 `;
        for (const line of content.split('\n')) {
          const match = line.startsWith(prefix) ? REGISTRY_RECORD.exec(line.slice(prefix.length)) : null;
          if (match) records.set(match[2]!, match[1]!);
        }
      }
      registries.set(registry, records);
    }
    const hash = records.get(record);
    if (hash !== undefined) return hash;
  }
  return undefined;
}
