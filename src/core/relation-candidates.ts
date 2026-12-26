/**
 * The pairs of requirements that have something in common and of which nobody has decided whether they have a relation, for the summary of `check`: a
 * relation may have been forgotten. A pair stays until one of the two names the other, in a relation or in `relationFindings` (`none`: they have
 * none). They fail nothing. Each clue is counted by itself:
 * - `code`: a fragment of the code or a whole file reaches these two requirements and no other one. Tests, and code of more requirements, have too
 *   many in common to tell anything;
 * - `value`: the design items or decisions that satisfy them have a value of one `subject`;
 * - `term`: both name a term of the SSOT (`speckeeper.term`) in their name, description or acceptance criteria. A weak clue, which is only counted.
 */
import { reachOfAll, type SsotInventory } from './ssot-inventory.js';
import { REQUIREMENT_CONTRACTS } from './ssot-names.js';
import { RELATION_TYPES, type SsotItem, type SsotSpecs } from './ssot-specs.js';

// @implements TRACE-26
const TERM_CONTRACT = 'speckeeper.term';
/** What of a clue is listed for a pair: the first ones, with the number of the others */
// @implements TRACE-26
const LISTED = 2;

/** The pairs of one clue, each with what the two have in common */
// @implements TRACE-26
export interface RelationCandidates {
  clue: 'code' | 'value' | 'term';
  pairs: { ids: [string, string]; common: string[] }[];
}

// @implements TRACE-26
export function relationCandidates(specs: SsotSpecs, inventory: SsotInventory): RelationCandidates[] {
  const requirements = new Map([...specs.items].filter(([, item]) => REQUIREMENT_CONTRACTS.has(item.contract)));
  const decided = (a: string, b: string): boolean => targetsOf(requirements.get(a)!).has(b) || targetsOf(requirements.get(b)!).has(a);
  /** The pairs of what `groups` gives: the requirements that have one thing in common, by its name */
  const pairsOf = (groups: Iterable<[what: string, ids: string[]]>): RelationCandidates['pairs'] => {
    const pairs = new Map<string, { ids: [string, string]; common: string[] }>();
    for (const [what, ids] of groups) {
      const sorted = [...new Set(ids)].sort();
      for (let i = 0; i < sorted.length; i++) {
        for (let j = i + 1; j < sorted.length; j++) {
          const pair: [string, string] = [sorted[i]!, sorted[j]!];
          const key = pair.join('\0');
          const found = pairs.get(key);
          if (found !== undefined) found.common.push(what);
          else if (!decided(...pair)) pairs.set(key, { ids: pair, common: [what] });
        }
      }
    }
    return [...pairs.values()];
  };
  const reached = (ids: string[]): string[] => {
    const reach = reachOfAll(specs, ids.map((id) => specs.criteria.get(id) ?? id));
    return reach.kind === 'requirement' ? reach.requirements : [];
  };

  const code = [
    ...inventory.scanned.flatMap(({ path, test, fragments }) =>
      test ? [] : fragments.filter(({ kind }) => kind !== 'test').map((fragment): [string, string[]] => [`${path}:${fragment.line} ${fragment.name}`, reached(fragment.implements)]),
    ),
    ...inventory.wholeFiles.map((file): [string, string[]] => [`${file.path}:1 <file>`, reached(file.implements)]),
  ];

  const bySubject = new Map<string, string[]>();
  for (const [id, item] of specs.items) {
    const ids = item.values.length > 0 ? reached([id]) : [];
    for (const { subject } of item.values) bySubject.set(subject, [...(bySubject.get(subject) ?? []), ...ids]);
  }
  const texts = [...requirements].map(([id, item]) => [id, textOf(item)] as const);
  const terms = [...specs.items.values()].filter((item) => item.contract === TERM_CONTRACT);
  return [
    { clue: 'code', pairs: pairsOf(code.filter(([, ids]) => ids.length === 2)) },
    { clue: 'value', pairs: pairsOf(bySubject) },
    { clue: 'term', pairs: pairsOf(terms.map((term) => [String(term.fields['term']), texts.filter(([, text]) => namesOf(term).some((name) => holds(text, name))).map(([id]) => id)])) },
  ];
}

/** The number of the pairs of requirements that a reader found to have no relation */
// @implements TRACE-26
function pairsWithoutRelation(specs: SsotSpecs): number {
  return new Set([...specs.items].flatMap(([id, item]) => item.findings.filter(({ finding }) => finding === 'none').map(({ target }) => [id, target].sort().join('\0')))).size;
}

/** The line of the summary, and the lines of the pairs for `--verbose` */
// @implements TRACE-26
export function candidateLines(specs: SsotSpecs, candidates: RelationCandidates[]): { summary: string; details: string[] } {
  const labels = { code: 'by code of the two only', value: 'by the subject of a value', term: 'by a term' };
  const listed = candidates.filter(({ clue }) => clue !== 'term');
  const counted = (of: RelationCandidates[]): string => of.map(({ clue, pairs }) => `${labels[clue]} ${pairs.length}`).join(', ');
  return {
    summary:
      `Pairs of requirements with something in common whose relation is not decided: ${counted(listed)}${listed.some(({ pairs }) => pairs.length > 0) ? ' (listed with --verbose)' : ''}; ` +
      `${counted(candidates.filter(({ clue }) => clue === 'term'))} (only counted); decided to have none: ${pairsWithoutRelation(specs)}`,
    details: listed.flatMap(({ clue, pairs }) => [
      ...(pairs.length > 0 ? [`Pairs of requirements whose relation is not decided, ${labels[clue]}:`] : []),
      ...pairs.map(({ ids, common }) => `  ${ids.join(', ')}: ${common.slice(0, LISTED).join('; ')}${common.length > LISTED ? ` and ${common.length - LISTED} more` : ''}`),
    ]),
  };
}

/** The IDs that an Instance names in its relations (`<type>Targets`), in `excludesTargets` and in `relationFindings` */
// @implements TRACE-26
function targetsOf(item: SsotItem): Set<string> {
  return new Set([...item.excludes, ...item.findings.map(({ target }) => target), ...RELATION_TYPES.flatMap((type) => (item.fields[`${type}Targets`] as string[] | undefined) ?? [])]);
}

// @implements TRACE-26
function textOf(item: SsotItem): string {
  const criteria = (item.fields['acceptanceCriteria'] as { description?: unknown }[] | undefined) ?? [];
  return [item.fields['name'], item.fields['description'], ...criteria.map((criterion) => criterion.description)].filter((text) => typeof text === 'string').join('\n').toLowerCase();
}

/** The names of a term: `term`, `englishTerm`, `abbreviation` and its synonyms */
// @implements TRACE-26
function namesOf({ fields }: SsotItem): string[] {
  const synonyms = (fields['synonyms'] as { term?: unknown }[] | undefined) ?? [];
  return [fields['term'], fields['englishTerm'], fields['abbreviation'], ...synonyms.map((synonym) => synonym.term)].filter((name) => typeof name === 'string' && name !== '') as string[];
}

/** The text holds the name; one of ASCII letters is a word of its own (`API` is not in `rapid`) */
// @implements TRACE-26
function holds(text: string, name: string): boolean {
  const wanted = name.toLowerCase();
  for (let at = text.indexOf(wanted); at >= 0; at = text.indexOf(wanted, at + 1)) {
    if (!(/^[a-z0-9]/.test(wanted) && /[a-z0-9_]/.test(text[at - 1] ?? '')) && !(/[a-z0-9]$/.test(wanted) && /[a-z0-9_]/.test(text[at + wanted.length] ?? ''))) return true;
  }
  return false;
}
