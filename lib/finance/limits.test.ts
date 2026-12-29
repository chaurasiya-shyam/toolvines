import { describe, expect, it } from 'vitest';
import { parseYears, recurringDepositMaturity } from './limits';

describe('parseYears', () => {
  it('keeps years inside the supported range', () => {
    expect(parseYears('7.5')).toBe(7.5);
    expect(parseYears('')).toBe(0);
    expect(parseYears('-4')).toBe(0);
    expect(parseYears('abc')).toBe(0);
    expect(parseYears('999999999999')).toBe(100);
    expect(parseYears(Infinity)).toBe(100);
  });
});

describe('recurringDepositMaturity', () => {
  it('compounds quarterly from each deposit month', () => {
    let expected = 0;
    for (let k = 1; k <= 60; k++) expected += 5000 * Math.pow(1 + 0.068 / 4, k / 3);
    expect(recurringDepositMaturity(5000, 6.8, 5)).toBeCloseTo(expected, 4);
  });

  it('returns the deposits when the rate is zero', () => {
    expect(recurringDepositMaturity(1000, 0, 2)).toBe(24000);
  });
});
