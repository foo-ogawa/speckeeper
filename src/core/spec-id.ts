/**
 * Where a spec ID starts and ends in a text, for everything that looks for IDs:
 * the annotation scanner and the test verification. The Contract of speckeeper's
 * own test references (ssot/contracts/test-ref.contract.yaml) writes the same
 * boundaries without lookarounds, which its regular expressions do not have.
 *
 * An ID is a run of ASCII letters, digits, `_` and `-`; a `.` joins such runs
 * into one ID (`FR-1.2`), and the period that ends a sentence is not part of it.
 */

/** Pattern source that reads one ID */
export const SPEC_ID_SOURCE = '[\\w-]+(?:\\.[\\w-]+)*';

/** Pattern source matching `specId` in a test title, where it is not part of a longer ID */
export function specIdInTitleSource(specId: string): string {
  return `(?<![A-Za-z0-9-])${literal(specId)}(?![A-Za-z0-9-]|\\.\\d)`;
}

/**
 * Pattern source matching `specId` in the name of a test file. `-` and `.` also
 * join the ID to the words around it there (`auth-FR-001.test.ts`,
 * `FR-001-login.test.ts`), so only a number after them makes it another ID.
 */
export function specIdInFileNameSource(specId: string): string {
  return `(?<![A-Za-z0-9])${literal(specId)}(?![A-Za-z0-9]|[-.]\\d)`;
}

function literal(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
