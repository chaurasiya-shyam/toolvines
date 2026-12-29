/** Longest period the calculators accept. Longer values freeze the tab and overflow to Infinity. */
export const MAX_YEARS = 100;

/** Reads a years field: blank or invalid becomes 0, and the result stays between 0 and `max`. */
export function parseYears(value: string | number, max = MAX_YEARS): number {
  const years = Number(value);
  if (!Number.isFinite(years)) return years === Infinity ? max : 0;
  return Math.min(max, Math.max(0, years));
}

/** Reads a yearly percentage field, kept between 0 and 100. */
export const parseRate = (value: string | number): number => parseYears(value, 100);

/**
 * Bank recurring deposit maturity with quarterly compounding: every instalment earns
 * interest from its own deposit month, as in the IBA formula M = Σ P(1 + r/4)^(k/3).
 */
export function recurringDepositMaturity(monthly: number, annualRatePct: number, years: number): number {
  const months = Math.round(years * 12);
  const growth = Math.pow(1 + annualRatePct / 400, 1 / 3);
  if (growth === 1) return monthly * months;
  return (monthly * growth * (Math.pow(growth, months) - 1)) / (growth - 1);
}
