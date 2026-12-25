/**
 * Where a spec ID starts and ends in a text, for everything that looks for IDs:
 * the annotation scanner, the test verification and the places of specs. The
 * Contract of speckeeper's own test references (ssot/contracts/test-ref.contract.yaml)
 * writes the same boundaries without lookarounds, which its regular expressions
 * do not have.
 *
 * An ID is a run of ASCII letters, digits, `_` and `-`; a `.` joins such runs
 * into one ID (`FR-1.2`), and the period that ends a sentence is not part of it.
 */

/** Pattern source that reads one ID */
// @implements CHECK-606, TRACE-3
export const SPEC_ID_SOURCE = '[\\w-]+(?:\\.[\\w-]+)*';

/** Pattern sources of what may stand before and after an ID */
// @implements COMMON-107
interface Boundaries {
  before: string;
  after: string;
}

/** In a test title, where the ID is not part of a longer ID */
// @implements COMMON-107
const IN_TITLE: Boundaries = { before: '(?<![A-Za-z0-9-])', after: '(?![A-Za-z0-9-]|\\.\\d)' };

/**
 * In the name of a test file. `-` and `.` also join the ID to the words around
 * it there (`auth-FR-001.test.ts`, `FR-001-login.test.ts`), so only a number
 * after them makes it another ID.
 */
// @implements COMMON-107
const IN_FILE_NAME: Boundaries = { before: '(?<![A-Za-z0-9])', after: '(?![A-Za-z0-9]|[-.]\\d)' };

/** Pattern source matching `specId` in a test title */
// @implements COMMON-107
export function specIdInTitleSource(specId: string): string {
  return IN_TITLE.before + literal(specId) + IN_TITLE.after;
}

/** Reads which of `specIds` stand in a test title, as `specIdInTitleSource` matches each */
// @implements COMMON-107
export function specIdsInTitle(specIds: Iterable<string>): (title: string) => string[] {
  return specIdReader(specIds, IN_TITLE);
}

/** Reads which of `specIds` stand in the name of a test file */
// @implements COMMON-107
export function specIdsInFileName(specIds: Iterable<string>): (name: string) => string[] {
  return specIdReader(specIds, IN_FILE_NAME);
}

/**
 * Reads a text once and looks up what stands in it, so that the time does not
 * grow with the number of the IDs: at each place where an ID may begin, a text
 * of each length that the IDs beginning with that character have.
 */
// @implements COMMON-107
function specIdReader(specIds: Iterable<string>, { before, after }: Boundaries): (text: string) => string[] {
  const all = new Set(specIds);
  const lengths = new Map<string, Set<number>>();
  for (const id of all) lengths.set(id[0]!, (lengths.get(id[0]!) ?? new Set()).add(id.length));
  const begins = new RegExp(before, 'y');
  const ends = new RegExp(after, 'y');
  const holds = (boundary: RegExp, text: string, at: number): boolean => {
    boundary.lastIndex = at;
    return boundary.test(text);
  };
  return (text) => {
    const found = new Set<string>();
    for (let at = 0; at < text.length; at++) {
      const candidates = lengths.get(text[at]!);
      if (candidates === undefined || !holds(begins, text, at)) continue;
      for (const length of candidates) {
        const word = text.slice(at, at + length);
        if (all.has(word) && holds(ends, text, at + length)) found.add(word);
      }
    }
    return [...found];
  };
}

/** The index of the first line that states each ID as `id: <ID>`, by the ID */
// @implements IMPACT-704, TRANSPARENCY-007
export function specBlockStarts(lines: string[]): Map<string, number> {
  const starts = new Map<string, number>();
  lines.forEach((line, index) => {
    const key = /^\s*(?:-\s*)?id:/.exec(line)?.[0];
    if (key === undefined) return;
    const id = line.slice(key.length).trim();
    if (!starts.has(id)) starts.set(id, index);
  });
  return starts;
}

// @implements COMMON-107
function literal(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
