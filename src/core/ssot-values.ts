/**
 * Whether the code of an item holds a value of the item that says so (`inCode: true` of an entry of `values`): a literal of the same value in the
 * tokens of a fragment whose `@implements` names the item, in each language of the value or of the item.
 *
 * The check finds a value that is in no literal: the value of the SSOT or the one of the code was changed alone. It does not find a changed value
 * where another literal of the item has the same value, and it does not read a value that the code computes, takes from a configuration or from code
 * of another item: the author of the item leaves `inCode` out there.
 */
import type { SsotInventory } from './ssot-inventory.js';
import type { SsotItem, SsotValue } from './ssot-specs.js';

/** The literals of numbers in a token, also of one in a string (`LIMIT 10`), with `_` between the digits, and a suffix of a type after them (`10usize`) */
// @implements VALUE-3
const NUMBER = /(?<![\w.])(0[xX][\da-fA-F_]+|0[oO][0-7_]+|0[bB][01_]+|(?:\d[\d_]*)?\.?\d[\d_]*(?:[eE][+-]?\d+)?)/g;

/** The token holds the value: a number as a literal of the same number, a truth value as its word, a text between characters that are of no word */
// @implements VALUE-3
export function tokenHolds(token: string, value: unknown): boolean {
  // the sign of a number is a token of its own
  if (typeof value === 'number') return [...token.matchAll(NUMBER)].some(([, literal]) => Number(literal!.replaceAll('_', '')) === Math.abs(value));
  if (typeof value === 'boolean') return token.toLowerCase() === String(value);
  const text = String(value);
  const isWord = (character: string | undefined): boolean => character !== undefined && /[\p{L}\p{N}_]/u.test(character);
  for (let at = token.indexOf(text); at >= 0 && text !== ''; at = token.indexOf(text, at + 1)) {
    if (!(isWord(text[0]) && isWord(token[at - 1])) && !(isWord(text.at(-1)) && isWord(token[at + text.length]))) return true;
  }
  return false;
}

/** The tokens of the code of each item, by its languages: the fragments of the sources, and the whole files (`file`) by their lines that are no comment */
// @implements VALUE-3
export type CodeOfItems = (id: string) => ReadonlyMap<string, readonly (() => readonly string[])[]>;

// @implements VALUE-3
export function codeOfItems(inventory: SsotInventory | undefined): CodeOfItems {
  const byItem = new Map<string, Map<string, (() => readonly string[])[]>>();
  const add = (ids: readonly string[], languages: readonly string[], tokens: () => readonly string[]): void => {
    for (const id of ids) {
      const ofItem = byItem.get(id) ?? new Map<string, (() => readonly string[])[]>();
      byItem.set(id, ofItem);
      for (const language of languages) ofItem.set(language, [...(ofItem.get(language) ?? []), tokens]);
    }
  };
  for (const source of inventory?.scanned ?? []) {
    if (source.test) continue;
    for (const fragment of source.fragments) if (fragment.kind !== 'test') add(fragment.implements, source.targets ?? [source.language], fragment.tokens);
  }
  for (const { implements: ids, content } of inventory?.wholeFiles ?? []) add(ids, ['file'], () => content.split('\n').filter((line) => !/^\s*#/.test(line)));
  return (id) => byItem.get(id) ?? new Map<string, (() => readonly string[])[]>();
}

/**
 * The languages of a value in which no code of its item holds it: of those of the value or of the item, the ones in which the item has code (a language
 * without any is a gap of the coverage); all of them when it has code in none
 */
// @implements VALUE-3
export function languagesWithout(item: SsotItem, value: SsotValue, code: ReturnType<CodeOfItems>): string[] {
  const asked = value.language !== undefined ? [value.language] : item.languages.length > 0 ? item.languages : [...code.keys()];
  const withCode = asked.filter((language) => code.has(language));
  if (withCode.length === 0) return asked.length > 0 ? asked : ['any language'];
  return withCode.filter((language) => !code.get(language)!.some((tokens) => tokens().some((token) => tokenHolds(token, value.value))));
}
