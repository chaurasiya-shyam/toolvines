import { recurringDepositMaturity } from './limits';

/** 0, 1, 2 … and the last part-year when the tenure is not a whole number. */
export function yearPoints(tenure: number): number[] {
  if (!(tenure > 0)) return [];
  const whole = Array.from({ length: Math.floor(tenure) + 1 }, (_, year) => year);
  return Number.isInteger(tenure) ? whole : [...whole, tenure];
}

export function fixedDepositGrowth(principal: number, ratePercent: number, tenure: number, timesPerYear: number) {
  const years = yearPoints(tenure);
  return {
    years,
    invested: years.map(() => principal),
    value: years.map((year) => principal * (1 + ratePercent / 100 / timesPerYear) ** (timesPerYear * year)),
  };
}

export function recurringDepositGrowth(monthly: number, ratePercent: number, tenure: number) {
  const years = yearPoints(tenure);
  return {
    years,
    invested: years.map((year) => monthly * Math.round(year * 12)),
    value: years.map((year) => (year === 0 ? 0 : recurringDepositMaturity(monthly, ratePercent, year))),
  };
}

export type WithdrawalAnswer = { monthsUntilEmpty: number | null; safeMonthly: number };

/** How long the money lasts, and the monthly amount that never touches the starting balance. */
export function withdrawalAnswer(balance: number, monthly: number, ratePercent: number): WithdrawalAnswer {
  const rate = ratePercent / 1200;
  // Round down, so that following the advice never eats into the balance.
  const safeMonthly = Math.max(0, Math.floor(balance * rate));
  if (balance <= 0 || monthly <= 0 || monthly <= balance * rate) return { monthsUntilEmpty: null, safeMonthly };
  const months = rate === 0 ? balance / monthly : -Math.log(1 - (balance * rate) / monthly) / Math.log(1 + rate);
  return { monthsUntilEmpty: Math.ceil(months - 1e-9), safeMonthly };
}

/** Balance and total taken out at each year mark. */
export function withdrawalGrowth(start: number, monthly: number, ratePercent: number, tenure: number) {
  const years = yearPoints(tenure);
  const rate = ratePercent / 1200;
  const balance = [start];
  const withdrawn = [0];
  let left = start;
  let taken = 0;
  for (let i = 1; i < years.length; i++) {
    for (let month = Math.round(years[i - 1] * 12); month < Math.round(years[i] * 12); month++) {
      left += left * rate;
      const payment = Math.min(left, monthly);
      left -= payment;
      taken += payment;
    }
    balance.push(left);
    withdrawn.push(taken);
  }
  return { years, balance, withdrawn };
}
