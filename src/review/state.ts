/**
 * The state of each requirement: what it is made of now (the promises of the requirement and of the items that reach it, the code and the tests that are tied to them)
 * and what these rest on (its premises), each with a hash. Two values are made of a state, one for the results of the tests and one for an audit: evidence of
 * another value is evidence of another state.
 *
 * It reads the items and the inventory of the check, and the code that these use (src/core/premises). It judges nothing: what a change asks for is told by src/review/conformance.ts.
 *
 * What the premises are read from is `premisesOf`, one line for each kind. The kinds that are not read yet are null for every requirement: the packages, the generators, the
 * configuration, the risks and the environment.
 */
import { basename, extname } from 'node:path';
import { compareStrings } from '../core/model.js';
import { PremiseGraph, type Range } from '../core/premises/graph.js';
import { projectFiles, type ProjectFiles } from '../core/premises/project.js';
import { tsReader } from '../core/premises/ts.js';
import type { Undecided, Widened } from '../core/premises/types.js';
import { premiseFingerprints, itemFingerprints } from '../core/ssot-fingerprints.js';
import { reachingItems } from '../core/ssot-coverage.js';
import type { FragmentLanguage } from '../core/fragments/index.js';
import { tiedFragments, type ItemFile, type SsotInventory, type TiedFragment } from '../core/ssot-inventory.js';
import { REQUIREMENT_CONTRACTS } from '../core/ssot-names.js';
import type { SsotSettings, SsotSpecs } from '../core/ssot-specs.js';
import { canonicalJson, sha256 } from '../utils/canonical.js';

export { PremiseError, type Undecided, type Widened, type WidenedBy } from '../core/premises/types.js';

/** What a requirement rests on, by its kind. `risks` is no part of the value for the tests, and `environment` none of the one for an audit */
// @implements FINGERPRINT-11
export const PREMISE_KINDS = ['code', 'items', 'packages', 'generators', 'config', 'risks', 'data', 'environment'] as const;

// @implements FINGERPRINT-11
export type PremiseKind = (typeof PREMISE_KINDS)[number];

// @implements FINGERPRINT-11
export interface RequirementState {
  target: string;
  /** The number of the way of reading of `items`, of `graph` (what the code uses) and of each language that is of the requirement: a hash of another way of reading is of another content */
  reading: Record<string, number>;
  /** Unit -> hash: `FR-1 statement`, `FR-1 FR-1-01`, `DS-1 statement` */
  promises: Record<string, string>;
  /** Unit -> hash of each block, test and head of a file that is tied: `src/a.ts#total (DS-1)`, `src/a.ts#<head>` */
  blocks: Record<string, string>;
  /** One value for each kind; null when the requirement has none of the kind */
  premises: Record<PremiseKind, string | null>;
}

/** A tied block that is there now: `<file>:<line>`, its name, and the items of the requirement that it names */
// @implements FINGERPRINT-11
export interface TiedBlock {
  place: string;
  name: string;
  items: string[];
}

/** Where the parts of a state are, for the messages and the packets */
// @implements FINGERPRINT-11
export interface StateSources {
  /** By the unit of the block */
  blocks: ReadonlyMap<string, TiedBlock>;
  /** The IDs of the items that it rests on */
  items: string[];
  /** The paths of the files that its tests read */
  data: string[];
  code: CodePremises;
}

/** The code that a requirement rests on, and is not tied to */
// @implements FINGERPRINT-7, CONFORM-5
export interface CodePremises {
  /** Unit -> hash: `src/b.ts#add` */
  units: () => ReadonlyMap<string, string>;
  /** The way from a unit to a block that is tied to the requirement, with both */
  way: (unit: string) => WayStep[];
}

/** A block, or a file that is loaded, on the way to a requirement */
// @implements CONFORM-5
export interface WayStep {
  /** `<file>:<line>` of a block, `<file>` of a file that is loaded */
  place: string;
  /** The name of the block with the items that it names: `total (DS-1)` */
  name?: string;
  /** The place in this step by which the one before it is reached, when that is widened */
  widened?: Widened;
}

// @implements FINGERPRINT-11
export interface ProjectStates {
  states: Map<string, RequirementState>;
  sources: ReadonlyMap<string, StateSources>;
  /**
   * By language: the blocks of the project, those that a requirement rests on besides the ones that are tied to it, those of them that are there for a requirement by a widened place
   * only, and the number of the widened places
   */
  precision: Record<string, { blocks: number; inRange: number; widened: number; places: number }>;
  /** Each place that is not decided and was widened, once */
  widened: Widened[];
  /** The languages of code that a requirement is tied to or rests on, and whose uses are not read; of one that is not read into fragments, the ending of its files */
  unreadLanguages: string[];
  /** The places that are not decided and not widened */
  undecided: Undecided[];
  /** The tracked files that no requirement is made of or rests on, without those that decide nothing of the code (src/core/premises/project.ts) and those of the SSOT */
  premiseOfNone: string[];
  /** Code of TypeScript or JavaScript is read, and no tsconfig.json is there */
  withoutTsconfig: boolean;
}

/**
 * The number of the way in which the content of each language, of a whole file (`file`) and of the items of the SSOT is read. It is raised with a change of the
 * reading that gives the same content another hash, so that a change of a state by the tool alone is told from a change of the project.
 */
// @implements FINGERPRINT-10
const READING: Readonly<Record<FragmentLanguage | 'file' | 'graph' | 'items', number>> = { ts: 2, go: 1, rust: 1, shell: 1, python: 1, php: 1, swift: 1, c: 1, file: 1, graph: 1, items: 1 };

/** The unit of what the head of a file says of its tied blocks: the imports whose names they hold, and the lines that are of the whole file */
// @implements FINGERPRINT-11
const headOf = (path: string): string => `${path}#<head>`;

/** The value of the promises and the blocks together. The name of an evidence file begins with it */
// @implements FINGERPRINT-11
export const subjectValue = ({ promises, blocks }: Pick<RequirementState, 'promises' | 'blocks'>): string => sha256(canonicalJson({ promises, blocks }));

/** The value of a state for the results of the tests, or for an audit */
// @implements FINGERPRINT-11
export function stateValue(state: RequirementState, use: 'test' | 'audit'): string {
  const without: PremiseKind = use === 'test' ? 'risks' : 'environment';
  const premises = Object.fromEntries(PREMISE_KINDS.filter((kind) => kind !== without).map((kind) => [kind, state.premises[kind]]));
  return sha256(canonicalJson({ reading: state.reading, subject: subjectValue(state), premises }));
}

/** What the states of a project are read from */
// @implements FINGERPRINT-11
interface Project {
  specs: SsotSpecs;
  fragments: TiedFragment[];
  /** The items that each fragment names, an acceptance criterion for the item that holds it */
  named: ReadonlySet<string>[];
  /** The indexes of the fragments that name an item */
  naming: ReadonlyMap<string, number[]>;
  data: ItemFile[];
  /** The units of an item, read once however many requirements it reaches */
  units: (id: string) => ReadonlyMap<string, string>;
  /** What the head of the file of a fragment says of it, each as one text */
  heads: (index: number) => string[];
  /** Undefined without an inventory */
  code: ProjectCode | undefined;
}

/** The value of what the requirement rests on of each kind that is read, and where it is; a kind that is added has its line here */
// @implements FINGERPRINT-11
function premisesOf({ specs, data, naming, code }: Project, own: ReadonlySet<string>): { values: Partial<Record<PremiseKind, string>>; items: string[]; data: string[]; code: CodeOf } {
  const items = itemsRestedOn(specs, own);
  const files = data.filter((file) => file.items.some((id) => own.has(id)));
  // the list of all that was reached, and no value of a value: the relations may go in a circle
  const listed = (parts: [string, string][]): string | undefined => (parts.length === 0 ? undefined : sha256(canonicalJson(parts.sort(([a], [b]) => compareStrings(a, b)))));
  const promises = items.flatMap((id) => { const { contract, fields } = specs.items.get(id)!; return [...premiseFingerprints(contract, fields)].map(([unit, hash]): [string, string] => [`${id} ${unit}`, hash]); });
  const paths = files.map(({ path }) => path);
  const used = code?.of([...new Set([...own].flatMap((id) => naming.get(id) ?? []))], paths) ?? NO_CODE;
  const values = { items: listed(promises), data: listed(files.map(({ path, fingerprint }) => [path, fingerprint()])), code: used.value };
  return { values, items, data: paths, code: used };
}

/** The relations by which an item rests on another one. What satisfies a requirement is a part of it, and `traces` and `relatedTo` say nothing of what a change means */
// @implements FINGERPRINT-11
const RESTS_ON = ['dependsOn', 'uses', 'refines', 'includes'] as const;

/** The items that the requirement and the items that reach it rest on, directly or by others, without themselves, sorted. A requirement rests on its use cases too */
// @implements FINGERPRINT-11
function itemsRestedOn(specs: SsotSpecs, own: ReadonlySet<string>): string[] {
  const found = new Set(own);
  for (const id of found) {
    const { contract, fields } = specs.items.get(id)!;
    const relations = [...RESTS_ON, ...(REQUIREMENT_CONTRACTS.has(contract) ? (['satisfies'] as const) : [])];
    for (const target of relations.flatMap((type) => (fields[`${type}Targets`] as string[] | undefined) ?? [])) if (specs.items.has(target)) found.add(target);
  }
  return [...found].filter((id) => !own.has(id)).sort(compareStrings);
}

/** The state of each requirement, with where its parts are */
// @implements FINGERPRINT-11
export async function readStates(specs: SsotSpecs, inventory: SsotInventory | undefined, { reviewDir = 'review', ...at }: { rootDir: string; settings: SsotSettings; reviewDir?: string }): Promise<ProjectStates> {
  const files = inventory === undefined ? undefined : await projectFiles(inventory, { ...at, reviewDir });
  const project = read(specs, inventory, files);
  const reaching = reachingItems(specs);
  const states: ProjectStates['states'] = new Map();
  const sources = new Map<string, StateSources>();
  for (const { id } of specs.requirements) {
    const own = new Set([id, ...(reaching.get(id) ?? [])]);
    const { values, items, data, code } = premisesOf(project, own);
    const { blocks, tied, languages } = blocksOf(project, own);
    const promises = Object.fromEntries([...own].flatMap((item) => [...project.units(item)].map(([unit, hash]) => [`${item} ${unit}`, hash])));
    const readings = [...new Set<keyof typeof READING>(['items', ...languages, ...code.languages, ...(data.length > 0 ? (['file'] as const) : []), ...(code.value === undefined ? [] : (['graph'] as const))])].sort(compareStrings);
    states.set(id, {
      target: id, reading: Object.fromEntries(readings.map((language) => [language, READING[language]])), promises, blocks,
      premises: Object.fromEntries(PREMISE_KINDS.map((kind) => [kind, values[kind] ?? null])) as RequirementState['premises'],
    });
    sources.set(id, { blocks: tied, items, data, code });
  }
  return { states, sources, ...(project.code?.said() ?? { precision: {}, widened: [], unreadLanguages: [], undecided: [], premiseOfNone: [], withoutTsconfig: false }) };
}

// @implements FINGERPRINT-11
function read(specs: SsotSpecs, inventory: SsotInventory | undefined, files: ProjectFiles | undefined): Project {
  const fragments = inventory === undefined ? [] : tiedFragments(inventory);
  const named = fragments.map(({ implements: implemented, verifies }) => new Set([...implemented, ...verifies].map((id) => specs.criteria.get(id) ?? id)));
  const naming = new Map<string, number[]>();
  named.forEach((ids, index) => ids.forEach((id) => void (naming.get(id)?.push(index) ?? naming.set(id, [index]))));
  const units = new Map<string, ReadonlyMap<string, string>>();
  const heads: string[][] = [];
  return {
    specs, fragments, named, naming, code: files === undefined ? undefined : new ProjectCode(files, fragments, named),
    data: inventory?.itemFiles.filter(({ role }) => role === 'testData') ?? [],
    units: (id) => {
      const { contract, fields } = specs.items.get(id)!;
      if (!units.has(id)) units.set(id, itemFingerprints(contract, fields));
      return units.get(id)!;
    },
    heads: (index) => (heads[index] ??= fragments[index]!.imports().map(({ name, from }) => canonicalJson([name, from]))),
  };
}

/**
 * The tied blocks of a requirement by their units, `<file>#<name> (<IDs>)`. The IDs are those of the block that lead to the requirement, so that a block that is tied to another
 * item is another unit. The hash is of the content and of the IDs that lead to the requirement as they are written, so that a test of another acceptance criterion is another one
 */
// @implements FINGERPRINT-11
function blocksOf({ specs, fragments, named, naming, heads }: Project, own: ReadonlySet<string>): { blocks: Record<string, string>; tied: Map<string, TiedBlock>; languages: Set<FragmentLanguage | 'file'> } {
  const blocks: Record<string, string> = {};
  const tied = new Map<string, TiedBlock>();
  const languages = new Set<FragmentLanguage | 'file'>();
  const said = new Map<string, Set<string>>();
  const times = new Map<string, number>();
  for (const index of [...new Set([...own].flatMap((item) => naming.get(item) ?? []))].sort((a, b) => a - b)) {
    const fragment = fragments[index]!;
    languages.add(fragment.language ?? 'file');
    const items = [...named[index]!].filter((item) => own.has(item)).sort(compareStrings);
    const base = `${fragment.path}#${fragment.name}`;
    const ties = `(${items.join(', ')})`;
    const nth = (times.get(`${base} ${ties}`) ?? 0) + 1;
    times.set(`${base} ${ties}`, nth);
    // the place among the blocks of one name tells them apart: their lines change with every change above them
    const unit = `${base}${nth === 1 ? '' : ` [${nth}]`} ${ties}`;
    const ids = [...new Set([...fragment.implements, ...fragment.verifies])].filter((id) => own.has(specs.criteria.get(id) ?? id)).sort(compareStrings);
    blocks[unit] = sha256(canonicalJson({ content: fragment.fingerprint(), ids }));
    tied.set(unit, { place: `${fragment.path}:${fragment.line}`, name: `${fragment.name}${nth === 1 ? '' : ` [${nth}]`} ${ties}`, items });
    const names = said.get(fragment.path) ?? new Set();
    for (const head of heads(index)) names.add(head);
    if (names.size > 0) said.set(fragment.path, names);
  }
  for (const [path, all] of said) blocks[headOf(path)] = sha256(canonicalJson([...all].sort(compareStrings)));
  return { blocks, tied, languages };
}

/** What the code of a requirement uses, with the value of it; without one when it uses nothing besides itself */
// @implements FINGERPRINT-7, FINGERPRINT-11
interface CodeOf extends CodePremises {
  value: string | undefined;
  languages: ReadonlySet<FragmentLanguage | 'file'>;
}
// @implements FINGERPRINT-11
const NO_CODE: CodeOf = { value: undefined, languages: new Set(), units: () => new Map(), way: () => [] };

/** The code of the project with what it uses, and the count of what the requirements rest on of it */
// @implements FINGERPRINT-7, FINGERPRINT-8, FINGERPRINT-11, CONFORM-5
class ProjectCode {
  // @implements FINGERPRINT-7
  private readonly graph: PremiseGraph;
  // @implements FINGERPRINT-7
  private readonly reader: ReturnType<typeof tsReader> | undefined;
  /** The unit of each block, `<file>#<name>`, with its place among those of one name */
  // @implements FINGERPRINT-11
  private readonly units: readonly string[];
  /** The line of each block in the list of a value, with its hash */
  // @implements FINGERPRINT-11
  private readonly lines: { hash: string; line: string }[] = [];
  /** The blocks of each tied fragment, by its place in the list of these */
  // @implements FINGERPRINT-7
  private readonly blocksOf: readonly (readonly number[])[];
  /** The items that a block names */
  // @implements CONFORM-5
  private readonly items = new Map<number, string[]>();
  // @implements FINGERPRINT-8
  private readonly ranges = { rests: new Set<number>(), widened: new Set<number>(), used: new Set<string>(), places: new Map<string, Widened>(), undecided: new Map<string, Undecided>() };

  // @implements FINGERPRINT-7
  constructor(private readonly files: ProjectFiles, fragments: readonly TiedFragment[], named: readonly ReadonlySet<string>[]) {
    const { project, inAll, readsTypeScript } = files;
    this.reader = readsTypeScript ? tsReader(project) : undefined;
    this.graph = new PremiseGraph(project, this.reader === undefined ? {} : { ts: this.reader }, inAll);
    const times = new Map<string, number>();
    this.units = project.blocks.map(({ path, name }) => {
      const unit = `${path}#${name}`;
      const nth = (times.get(unit) ?? 0) + 1;
      times.set(unit, nth);
      return nth === 1 ? unit : `${unit} [${nth}]`;
    });
    // a fragment and its block have one function for the hash; a whole file that is tied has all of its blocks
    const byHash = new Map(project.blocks.flatMap(({ fingerprint, kind }, index) => (kind === 'rest' ? [] : [[fingerprint, index] as const])));
    this.blocksOf = fragments.map(({ path, fingerprint }, index) => {
      const block = byHash.get(fingerprint);
      const blocks = block === undefined ? (project.ofFile.get(path) ?? []) : [block];
      for (const each of blocks) this.items.set(each, [...named[index]!].sort(compareStrings));
      return blocks;
    });
  }

  /** What the tied fragments use besides themselves, and besides the files of `data`, which have a value of their own */
  // @implements FINGERPRINT-7, FINGERPRINT-8, FINGERPRINT-11
  of(fragments: readonly number[], data: readonly string[]): CodeOf {
    const { ranges, files: { project } } = this;
    const own = new Set(fragments.flatMap((fragment) => this.blocksOf[fragment]!));
    if (own.size === 0) return NO_CODE;
    const isData = new Set(data);
    const range = this.graph.rangeOf([...own]);
    const reached = [...range.blocks.keys()].filter((block) => !own.has(block) && !isData.has(project.blocks[block]!.path));
    const languages = new Set(reached.map((block) => project.blocks[block]!.language ?? ('file' as const)));
    for (const block of [...own, ...reached]) ranges.used.add(project.blocks[block]!.path);
    for (const path of data) ranges.used.add(path);
    for (const block of reached) {
      ranges.rests.add(block);
      if (range.blocks.get(block)!) ranges.widened.add(block);
    }
    for (const place of range.widened) ranges.places.set(JSON.stringify([place.file, place.line, place.to, place.by]), place);
    for (const place of range.undecided) ranges.undecided.set(JSON.stringify([place.file, place.line, place.what]), place);
    return {
      value: reached.length === 0 ? undefined : sha256(reached.map((block) => this.lineOf(block).line).join('\n')), languages,
      units: () => new Map(reached.map((block) => [this.units[block]!, this.lineOf(block).hash])),
      way: (unit) => this.wayOf(range, this.units.indexOf(unit)),
    };
  }

  // @implements FINGERPRINT-11
  private lineOf(block: number): { hash: string; line: string } {
    const { fingerprint, imports } = this.files.project.blocks[block]!;
    return (this.lines[block] ??= (() => {
      const from = [...new Set(imports().map((each) => canonicalJson([each.name, each.from])))].sort(compareStrings);
      const hash = from.length === 0 ? fingerprint() : sha256(canonicalJson({ content: fingerprint(), imports: from }));
      return { hash, line: JSON.stringify([this.units[block], hash]) };
    })());
  }

  // @implements CONFORM-5
  private wayOf(range: Range, unit: number): WayStep[] {
    return range.way(unit).map((step): WayStep => {
      const widened = step.widened === undefined ? {} : { widened: step.widened };
      if ('file' in step) return { place: step.file, ...widened };
      const { path, line } = this.files.project.blocks[step.block]!;
      const items = this.items.get(step.block) ?? [];
      return { place: `${path}:${line}`, name: `${this.units[step.block]!.slice(path.length + 1)}${items.length === 0 ? '' : ` (${items.join(', ')})`}`, ...widened };
    });
  }

  /** What the summary says of all that was asked for */
  // @implements FINGERPRINT-8, CONFORM-5
  said(): Pick<ProjectStates, 'precision' | 'widened' | 'unreadLanguages' | 'undecided' | 'premiseOfNone' | 'withoutTsconfig'> {
    const { ranges, files: { project, inAll } } = this;
    const precision: ProjectStates['precision'] = {};
    project.blocks.forEach(({ language, kind }, block) => {
      if (language === undefined || kind === 'rest') return;
      const count = (precision[language] ??= { blocks: 0, inRange: 0, widened: 0, places: 0 });
      count.blocks++;
      if (ranges.rests.has(block)) count.inRange++;
      if (ranges.widened.has(block)) count.widened++;
    });
    for (const { file } of ranges.places.values()) if (project.sources.has(file)) precision[project.sources.get(file)!.language]!.places++;
    const byPlace = <T extends { file: string; line: number }>(places: Iterable<T>): T[] => [...places].sort((a, b) => compareStrings(a.file, b.file) || a.line - b.line);
    return {
      precision, widened: byPlace(ranges.places.values()), unreadLanguages: [...new Set([...ranges.places.values()].filter(({ by }) => by === 'no-reader').map(({ file }) => project.sources.get(file)?.language ?? (extname(file) || basename(file))))].sort(compareStrings), undecided: byPlace(ranges.undecided.values()),
      premiseOfNone: [...project.tracked].filter((path) => inAll(path) && !ranges.used.has(path)).sort(compareStrings), withoutTsconfig: this.reader?.withoutSettings ?? false,
    };
  }
}
