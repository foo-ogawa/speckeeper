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

/** Pattern source matching `specId` in a test title, where it is not part of a longer ID */
// @implements COMMON-107
export function specIdInTitleSource(specId: string): string {
  return `(?<![A-Za-z0-9-])${literal(specId)}(?![A-Za-z0-9-]|\\.\\d)`;
}

/**
 * Pattern source matching `specId` in the name of a test file. `-` and `.` also
 * join the ID to the words around it there (`auth-FR-001.test.ts`,
 * `FR-001-login.test.ts`), so only a number after them makes it another ID.
 */
// @implements COMMON-107
export function specIdInFileNameSource(specId: string): string {
  return `(?<![A-Za-z0-9])${literal(specId)}(?![A-Za-z0-9]|[-.]\\d)`;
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
