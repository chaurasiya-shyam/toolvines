import { describe, expect, it } from 'vitest';
import { fixedDepositGrowth, recurringDepositGrowth, withdrawalAnswer, withdrawalGrowth, yearPoints } from './growth';

describe('growth graphs', () => {
  it('includes the start and a part-year end', () => {
    expect(yearPoints(3)).toEqual([0, 1, 2, 3]);
    expect(yearPoints(1.5)).toEqual([0, 1, 1.5]);
    expect(yearPoints(0)).toEqual([]);
  });

  it('ends an FD and RD at the same value as the headline result', () => {
    const fd = fixedDepositGrowth(100000, 7.1, 5, 4);
    expect(fd.value[0]).toBe(100000);
    expect(fd.value.at(-1)).toBeCloseTo(100000 * (1 + 0.071 / 4) ** 20, 6);
    const rd = recurringDepositGrowth(5000, 6.8, 5);
    expect(rd.invested.at(-1)).toBe(300000);
    expect(rd.value.at(-1)).toBeGreaterThan(300000);
  });

  it('says when withdrawals run out, matching the month-by-month balance', () => {
    const answer = withdrawalAnswer(1000000, 20000, 8);
    let left = 1000000;
    let months = 0;
    while (left > 0) {
      left = left * (1 + 8 / 1200) - 20000;
      months += 1;
    }
    expect(answer.monthsUntilEmpty).toBe(months);
    expect(withdrawalAnswer(120000, 10000, 0).monthsUntilEmpty).toBe(12);
  });

  it('never runs out at or below the safe amount', () => {
    const { safeMonthly, monthsUntilEmpty } = withdrawalAnswer(5000000, 30000, 8.5);
    expect(monthsUntilEmpty).toBeNull();
    expect(safeMonthly).toBe(35416);
    expect(withdrawalGrowth(5000000, safeMonthly, 8.5, 10).balance.at(-1)).toBeGreaterThanOrEqual(5000000);
  });
});
