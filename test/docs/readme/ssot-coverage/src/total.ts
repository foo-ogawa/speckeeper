// @implements DS-2
export function total(prices: number[]): number {
  return prices.reduce((sum, price) => sum + price, 0);
}

// @implements DS-3
export const TOTAL_COLOR = '#1a1a1a';
