// #region verifies
// test/orders.test.ts
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { total } from '../src/orders';

// @verifies DS-1, FR-001-01
describe('FR-001 合計の計算', () => {
  it('明細の金額の和を返す', () => {
    expect(total([100, 250])).toBe(350);
  });
});

// Go のコードを確かめる TypeScript の試験は、言語を括弧に書く
// @verifies(go) DS-2, FR-001-01
it('Go の関数がある', () => {
  expect(readFileSync('src/orders.go', 'utf-8')).toContain('func Total(prices []int) int');
});
// #endregion
