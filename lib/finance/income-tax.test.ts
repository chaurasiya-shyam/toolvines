import { describe, expect, it } from 'vitest';
import { computeIncomeTax, CURRENT_FISCAL_YEAR, FISCAL_YEARS, getStandardDeduction } from './income-tax';

describe('computeIncomeTax', () => {
  it.each([
    // taxable income, slab tax before rebate, total payable including 4% cess
    [400_000, 0, 0],
    [1_200_000, 60_000, 0],
    [1_600_000, 120_000, 124_800],
    [2_400_000, 300_000, 312_000],
    [3_000_000, 480_000, 499_200],
  ])('FY 2026-27 new regime on %i', (taxable, tax, total) => {
    const result = computeIncomeTax(taxable, 'new', '2026-27');
    expect(result.tax).toBe(tax);
    expect(result.total).toBe(total);
  });

  it('caps tax just above the rebate limit at the income above it', () => {
    // Slab tax is 61,500, but only 10,000 was earned above 12 lakh.
    const result = computeIncomeTax(1_210_000, 'new', '2026-27');
    expect(result.tax - result.rebate).toBeCloseTo(10_000);
    expect(result.total).toBe(10_400);
  });

  it('keeps earlier years on their own slabs', () => {
    expect(computeIncomeTax(1_500_000, 'new', '2024-25').tax).toBe(140_000);
    expect(computeIncomeTax(1_500_000, 'new', '2023-24').tax).toBe(150_000);
    expect(getStandardDeduction('2023-24', 'new', true)).toBe(50_000);
    expect(getStandardDeduction('2026-27', 'new', true)).toBe(75_000);
    expect(getStandardDeduction('2026-27', 'new', false)).toBe(0);
  });

  it('applies the old regime without relief above 5 lakh', () => {
    expect(computeIncomeTax(500_000, 'old', '2026-27').total).toBe(0);
    expect(computeIncomeTax(1_000_000, 'old', '2026-27').total).toBe(117_000);
  });

  it('limits surcharge just above 50 lakh', () => {
    const at = computeIncomeTax(5_000_000, 'new', '2026-27');
    const above = computeIncomeTax(5_010_000, 'new', '2026-27');
    expect(at.surcharge).toBe(0);
    // Before cess, 10,000 more income costs exactly 10,000 more tax.
    expect(above.tax + above.surcharge - at.tax).toBeCloseTo(10_000);
  });

  it('never makes earning more leave someone worse off before cess', () => {
    for (const fiscalYear of FISCAL_YEARS) {
      let previous = 0;
      for (let taxable = 0; taxable <= 60_000_000; taxable += 50_000) {
        const { tax, rebate, surcharge } = computeIncomeTax(taxable, 'new', fiscalYear);
        const payable = tax - rebate + surcharge;
        expect(payable).toBeGreaterThanOrEqual(previous - 0.01);
        expect(payable - previous).toBeLessThanOrEqual(50_000.01);
        previous = payable;
      }
    }
  });

  it('handles invalid income', () => {
    expect(computeIncomeTax(Number.NaN, 'new', CURRENT_FISCAL_YEAR).total).toBe(0);
    expect(computeIncomeTax(-5, 'old', CURRENT_FISCAL_YEAR).total).toBe(0);
  });
});
