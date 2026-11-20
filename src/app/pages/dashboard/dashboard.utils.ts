import { DailyMovement } from '../../core/data/dashboard-data';
import { Product } from '../../core/models';

/** Below this percentage of the minimum stock, a product is considered critical. */
export const CRITICAL_STOCK_PERCENT = 40;

/** How full the stock is relative to its minimum, from 0 to 100. */
export function stockPercent(product: Pick<Product, 'currentStock' | 'minimumStock'>): number {
  if (product.minimumStock <= 0) return 100;
  return Math.min(100, Math.round((product.currentStock / product.minimumStock) * 100));
}

export function isCriticalStock(percent: number): boolean {
  return percent < CRITICAL_STOCK_PERCENT;
}

export function sumMovements(days: DailyMovement[]): { inputs: number; outputs: number } {
  return days.reduce(
    (totals, d) => ({ inputs: totals.inputs + d.inputs, outputs: totals.outputs + d.outputs }),
    { inputs: 0, outputs: 0 },
  );
}

/** Largest value in the chart; never below 1 so it is safe to divide by. */
export function chartMax(days: DailyMovement[]): number {
  return Math.max(1, ...days.flatMap((d) => [d.inputs, d.outputs]));
}

/** Bar height as a percentage of the chart's largest value. */
export function barHeight(value: number, max: number): number {
  return Math.round((value / max) * 100);
}
