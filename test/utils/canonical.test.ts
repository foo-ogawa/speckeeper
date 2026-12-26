/**
 * The hash of a value and the one text of it (src/utils/canonical.ts).
 *
 * Test design:
 *  - Question: does the text of a value depend on nothing but the value (not on the order of the keys), do other values have other texts, and are the hashes
 *    those that the records of the release 0.21.1 hold? Source: FINGERPRINT-3 and REVIEW-1202 (a record stays current while its input is the same).
 *  - Method: the same value written in two orders; values that differ in one thing; the hash of a fixed text as `sha256sum` prints it.
 *  - Criterion: the texts are equal, or differ, as asked; the hash is the known one.
 */
import { describe, expect, it } from 'vitest';
import { canonicalJson, normalizeLineEndings, sha256 } from '../../src/utils/canonical.ts';

// @verifies FINGERPRINT-3-01
describe('canonicalJson, sha256 and normalizeLineEndings', () => {
  it('gives one text for a value, whatever the order of its keys', () => {
    expect(canonicalJson({ b: [{ d: 1, c: undefined }, 'x'], a: null })).toBe('{"a":null,"b":[{"d":1},"x"]}');
    expect(canonicalJson({ a: null, b: [{ d: 1 }, 'x'] })).toBe('{"a":null,"b":[{"d":1},"x"]}');
    // negative control: the order of a list, and the type of a value, are part of the value
    expect(canonicalJson([1, 2])).not.toBe(canonicalJson([2, 1]));
    expect(canonicalJson('1')).not.toBe(canonicalJson(1));
  });

  it('gives the sha256 of the text, with its name', () => {
    expect(sha256('abc')).toBe('sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(normalizeLineEndings('a\r\nb\rc\n')).toBe('a\nb\rc\n');
  });
});
