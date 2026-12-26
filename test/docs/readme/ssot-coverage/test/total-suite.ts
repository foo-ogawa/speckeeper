import { expect, it } from 'vitest';

/** The tests that every implementation of the total passes */
export function totalSuite(total: (prices: number[]) => number): void {
  it('returns 0 without a price', () => {
    expect(total([])).toBe(0);
  });
}
