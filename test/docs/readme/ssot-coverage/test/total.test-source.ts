// #region results
// test/total.test.ts
import { expect, it } from 'vitest';
import { total } from '../src/total';
import { totalSuite } from './total-suite';

// A call of a function that holds tests: the results of this file that are linked to no other test are linked to it
// @verifies DS-2
totalSuite(total);

// it.each: every result whose title fits is linked, whatever strings are in the places of the values
// @verifies FR-001-01
it.each([
  { prices: [100], sum: 100 },
  { prices: [100, 250], sum: 350 },
])('$prices add up to $sum', ({ prices, sum }) => {
  expect(total(prices)).toBe(sum);
});
// #endregion
