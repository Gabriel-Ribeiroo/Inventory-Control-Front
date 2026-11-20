import { DailyMovement } from '../../core/data/dashboard-data';
import { barHeight, chartMax, isCriticalStock, stockPercent, sumMovements } from './dashboard.utils';

describe('dashboard utils', () => {
  describe('stockPercent', () => {
    it('returns the current stock as a percentage of the minimum', () => {
      expect(stockPercent({ currentStock: 4, minimumStock: 20 })).toBe(20);
    });

    it('rounds to the nearest integer', () => {
      expect(stockPercent({ currentStock: 1, minimumStock: 3 })).toBe(33);
    });

    it('caps at 100 when the stock is above the minimum', () => {
      expect(stockPercent({ currentStock: 50, minimumStock: 10 })).toBe(100);
    });

    it('returns 100 when there is no minimum, instead of dividing by zero', () => {
      expect(stockPercent({ currentStock: 0, minimumStock: 0 })).toBe(100);
    });
  });

  describe('isCriticalStock', () => {
    it('is critical below 40%', () => {
      expect(isCriticalStock(39)).toBe(true);
    });

    it('is not critical at exactly 40%', () => {
      expect(isCriticalStock(40)).toBe(false);
    });
  });

  describe('sumMovements', () => {
    it('adds up inputs and outputs separately', () => {
      const days: DailyMovement[] = [
        { day: 'Seg', inputs: 10, outputs: 3 },
        { day: 'Ter', inputs: 5, outputs: 7 },
      ];

      expect(sumMovements(days)).toEqual({ inputs: 15, outputs: 10 });
    });

    it('returns zero totals for an empty week', () => {
      expect(sumMovements([])).toEqual({ inputs: 0, outputs: 0 });
    });
  });

  describe('chartMax', () => {
    it('returns the largest input or output', () => {
      const days: DailyMovement[] = [
        { day: 'Seg', inputs: 10, outputs: 30 },
        { day: 'Ter', inputs: 25, outputs: 5 },
      ];

      expect(chartMax(days)).toBe(30);
    });

    it('never returns less than 1, so bars can be divided by it', () => {
      expect(chartMax([])).toBe(1);
      expect(chartMax([{ day: 'Seg', inputs: 0, outputs: 0 }])).toBe(1);
    });
  });

  describe('barHeight', () => {
    it('is 100% for the largest value and proportional for the others', () => {
      expect(barHeight(30, 30)).toBe(100);
      expect(barHeight(15, 30)).toBe(50);
      expect(barHeight(0, 30)).toBe(0);
    });
  });
});
