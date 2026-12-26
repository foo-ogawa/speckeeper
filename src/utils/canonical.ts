/**
 * The hash of a value and the one text of a value that it is made of: for the packets and the records of a review (`src/review`), and for the
 * fingerprints of the fragments and of the items of the SSOT (`src/core`).
 */
import { createHash } from 'node:crypto';

// @implements REVIEW-1202, RELIABILITY-017, FINGERPRINT-3
export function sha256(text: string): string {
  return `sha256:${createHash('sha256').update(text).digest('hex')}`;
}

/** JSON with object keys sorted at every level, so equal values serialize identically */
// @implements REVIEW-1202, RELIABILITY-017, FINGERPRINT-3
export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortKeys(value));
}

// @implements REVIEW-1202, RELIABILITY-017, FINGERPRINT-3
function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .filter(key => (value as Record<string, unknown>)[key] !== undefined)
        .map(key => [key, sortKeys((value as Record<string, unknown>)[key])]),
    );
  }
  return value;
}

/** Text with line endings normalized, so a checkout's line-ending policy does not change a hash */
// @implements REVIEW-1202, RELIABILITY-017, FINGERPRINT-3
export function normalizeLineEndings(text: string): string {
  return text.replace(/\r\n/g, '\n');
}
