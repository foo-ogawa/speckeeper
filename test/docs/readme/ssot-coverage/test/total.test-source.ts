// #region results
// test/total.test.ts
import { expect, it } from 'vitest';
import { total } from '../src/total';
import { totalSuite } from './total-suite';

// 試験を持つ関数の呼び出し: このファイルの結果のうち、ほかの試験に結ばれない物が結ばれる
// @verifies DS-2
totalSuite(total);

// it.each: 値の部分がどの文字列でも、題名の合う結果がすべて結ばれる
// @verifies FR-001-01
it.each([
  { prices: [100], sum: 100 },
  { prices: [100, 250], sum: 350 },
])('$prices の合計は $sum', ({ prices, sum }) => {
  expect(total(prices)).toBe(sum);
});
// #endregion
