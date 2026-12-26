// #region implements
// src/orders.ts

/** The sum of the prices of the lines */
// @implements DS-1
export function total(prices: number[]): number {
  return prices.reduce((sum, price) => sum + price, 0);
}
// #endregion
