// #region verifies
// test/orders.test.ts
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { total } from '../src/orders';

// @verifies DS-1, FR-001-01
describe('FR-001 the total of an order', () => {
  it('returns the sum of the prices of the lines', () => {
    expect(total([100, 250])).toBe(350);
  });
});

// A TypeScript test that verifies Go code names the language in parentheses
// @verifies(go) DS-2, FR-001-01
it('has the function in Go', () => {
  expect(readFileSync('src/orders.go', 'utf-8')).toContain('func Total(prices []int) int');
});
// #endregion
