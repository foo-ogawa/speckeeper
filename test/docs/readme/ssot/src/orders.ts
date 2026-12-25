// #region implements
// src/orders.ts

/** 明細の金額の和 */
// @implements DS-1
export function total(prices: number[]): number {
  return prices.reduce((sum, price) => sum + price, 0);
}
// #endregion
