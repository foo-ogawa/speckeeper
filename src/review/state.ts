/**
 * The state of each requirement: what it is made of now (the promises of the requirement and of the items that reach it, the code and the tests that are tied to them)
 * and what these rest on (its premises), each with a hash. Two values are made of a state, one for the results of the tests and one for an audit: evidence of
 * another value is evidence of another state.
 *
 * It reads the items and the inventory of the check, and no file again. It judges nothing: what a change asks for is told by src/review/conformance.ts.
 *
 * What the premises are read from is `premisesOf`, one line for each kind. The kinds that are not read yet are null for every requirement: the code that the tied
 * blocks call, the packages, the generators, the configuration, the risks and the environment.
 */
import { compareStrings } from '../core/model.js';
import { premiseFingerprints, itemFingerprints } from '../core/ssot-fingerprints.js';
import { reachingItems } from '../core/ssot-coverage.js';
import type { FragmentLanguage } from '../core/fragments/index.js';
import { tiedFragments, type ItemFile, type SsotInventory, type TiedFragment } from '../core/ssot-inventory.js';
import { REQUIREMENT_CONTRACTS } from '../core/ssot-names.js';
import type { SsotSettings, SsotSpecs } from '../core/ssot-specs.js';
import { canonicalJson, sha256 } from '../utils/canonical.js';

/** What a requirement rests on, by its kind. `risks` is no part of the value for the tests, and `environment` none of the one for an audit */
// @implements FINGERPRINT-11
export const PREMISE_KINDS = ['code', 'items', 'packages', 'generators', 'config', 'risks', 'data', 'environment'] as const;

// @implements FINGERPRINT-11
export type PremiseKind = (typeof PREMISE_KINDS)[number];

// @implements FINGERPRINT-11
export interface RequirementState {
  target: string;
  /** The number of the way of reading of `items` and of each language that is of the requirement: a hash of another way of reading is of another content */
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
}

// @implements FINGERPRINT-11
export interface ProjectStates {
  states: Map<string, RequirementState>;
  sources: ReadonlyMap<string, StateSources>;
}

/**
 * The number of the way in which the content of each language, of a whole file (`file`) and of the items of the SSOT is read. It is raised with a change of the
 * reading that gives the same content another hash, so that a change of a state by the tool alone is told from a change of the project.
 */
// @implements FINGERPRINT-10
const READING: Readonly<Record<FragmentLanguage | 'file' | 'items', number>> = { ts: 1, go: 1, rust: 1, shell: 1, python: 1, php: 1, swift: 1, c: 1, file: 1, items: 1 };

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
}

/** The value of what the requirement rests on of each kind that is read, and where it is; a kind that is added has its line here */
// @implements FINGERPRINT-11
function premisesOf({ specs, data }: Project, own: ReadonlySet<string>): { values: Partial<Record<PremiseKind, string>>; items: string[]; data: string[] } {
  const items = itemsRestedOn(specs, own);
  const files = data.filter((file) => file.items.some((id) => own.has(id)));
  // the list of all that was reached, and no value of a value: the relations may go in a circle
  const listed = (parts: [string, string][]): string | undefined => (parts.length === 0 ? undefined : sha256(canonicalJson(parts.sort(([a], [b]) => compareStrings(a, b)))));
  const promises = items.flatMap((id) => { const { contract, fields } = specs.items.get(id)!; return [...premiseFingerprints(contract, fields)].map(([unit, hash]): [string, string] => [`${id} ${unit}`, hash]); });
  const values = { items: listed(promises), data: listed(files.map(({ path, fingerprint }) => [path, fingerprint()])) };
  return { values, items, data: files.map(({ path }) => path) };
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
export async function readStates(specs: SsotSpecs, inventory: SsotInventory | undefined, _project: { rootDir: string; settings: SsotSettings }): Promise<ProjectStates> {
  const project = read(specs, inventory);
  const reaching = reachingItems(specs);
  const result: ProjectStates & { sources: Map<string, StateSources> } = { states: new Map(), sources: new Map() };
  for (const { id } of specs.requirements) {
    const own = new Set([id, ...(reaching.get(id) ?? [])]);
    const { values, items, data } = premisesOf(project, own);
    const { blocks, tied, languages } = blocksOf(project, own);
    const promises = Object.fromEntries([...own].flatMap((item) => [...project.units(item)].map(([unit, hash]) => [`${item} ${unit}`, hash])));
    const readings = [...new Set<keyof typeof READING>(['items', ...languages, ...(data.length > 0 ? (['file'] as const) : [])])].sort(compareStrings);
    result.states.set(id, {
      target: id, reading: Object.fromEntries(readings.map((language) => [language, READING[language]])), promises, blocks,
      premises: Object.fromEntries(PREMISE_KINDS.map((kind) => [kind, values[kind] ?? null])) as RequirementState['premises'],
    });
    result.sources.set(id, { blocks: tied, items, data });
  }
  return result;
}

// @implements FINGERPRINT-11
function read(specs: SsotSpecs, inventory: SsotInventory | undefined): Project {
  const fragments = inventory === undefined ? [] : tiedFragments(inventory);
  const named = fragments.map(({ implements: implemented, verifies }) => new Set([...implemented, ...verifies].map((id) => specs.criteria.get(id) ?? id)));
  const naming = new Map<string, number[]>();
  named.forEach((ids, index) => ids.forEach((id) => void (naming.get(id)?.push(index) ?? naming.set(id, [index]))));
  const units = new Map<string, ReadonlyMap<string, string>>();
  const heads: string[][] = [];
  return {
    specs, fragments, named, naming,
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
