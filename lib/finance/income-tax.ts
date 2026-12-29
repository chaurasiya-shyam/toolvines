/**
 * Indian personal income tax (resident individuals below 60) on slab-rate income.
 *
 * This is the only place slab data should live. When a Budget changes the rules,
 * add a year here and update TAX_RULES_REVIEWED_ON.
 */
export type FiscalYear = '2026-27' | '2025-26' | '2024-25' | '2023-24';
export type TaxRegime = 'new' | 'old';

export const FISCAL_YEARS: readonly FiscalYear[] = ['2026-27', '2025-26', '2024-25', '2023-24'];
export const CURRENT_FISCAL_YEAR: FiscalYear = '2026-27';
export const TAX_RULES_REVIEWED_ON = '2026-12-23';
export const TAX_RULES_SOURCE_URL = 'https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1';

interface Band {
  upTo: number;
  rate: number;
}

interface RegimeRules {
  bands: readonly Band[];
  standardDeduction: number;
  /** Section 87A: no tax up to this taxable income. */
  rebateLimit: number;
  /** Whether tax just above the rebate limit is capped at the income above that limit. */
  rebateMarginalRelief: boolean;
  /** Highest threshold first. */
  surcharge: readonly { above: number; rate: number }[];
}

export interface TaxSlabRow {
  slab: string;
  /** Percentage, for example 5 for 5%. */
  rate: number;
  taxAmt: number;
}

export interface IncomeTaxResult {
  tax: number;
  rebate: number;
  surcharge: number;
  cess: number;
  total: number;
  slabs: TaxSlabRow[];
}

const LAKH = 100_000;
const CRORE = 10_000_000;

const NEW_SURCHARGE = [
  { above: 2 * CRORE, rate: 0.25 },
  { above: CRORE, rate: 0.15 },
  { above: 50 * LAKH, rate: 0.1 },
] as const;

const NEW_REGIME_FROM_2025: RegimeRules = {
  bands: [
    { upTo: 4 * LAKH, rate: 0 },
    { upTo: 8 * LAKH, rate: 0.05 },
    { upTo: 12 * LAKH, rate: 0.1 },
    { upTo: 16 * LAKH, rate: 0.15 },
    { upTo: 20 * LAKH, rate: 0.2 },
    { upTo: 24 * LAKH, rate: 0.25 },
    { upTo: Infinity, rate: 0.3 },
  ],
  standardDeduction: 75_000,
  rebateLimit: 12 * LAKH,
  rebateMarginalRelief: true,
  surcharge: NEW_SURCHARGE,
};

const NEW_REGIME: Record<FiscalYear, RegimeRules> = {
  '2026-27': NEW_REGIME_FROM_2025,
  '2025-26': NEW_REGIME_FROM_2025,
  '2024-25': {
    bands: [
      { upTo: 3 * LAKH, rate: 0 },
      { upTo: 7 * LAKH, rate: 0.05 },
      { upTo: 10 * LAKH, rate: 0.1 },
      { upTo: 12 * LAKH, rate: 0.15 },
      { upTo: 15 * LAKH, rate: 0.2 },
      { upTo: Infinity, rate: 0.3 },
    ],
    standardDeduction: 75_000,
    rebateLimit: 7 * LAKH,
    rebateMarginalRelief: true,
    surcharge: NEW_SURCHARGE,
  },
  '2023-24': {
    bands: [
      { upTo: 3 * LAKH, rate: 0 },
      { upTo: 6 * LAKH, rate: 0.05 },
      { upTo: 9 * LAKH, rate: 0.1 },
      { upTo: 12 * LAKH, rate: 0.15 },
      { upTo: 15 * LAKH, rate: 0.2 },
      { upTo: Infinity, rate: 0.3 },
    ],
    standardDeduction: 50_000,
    rebateLimit: 7 * LAKH,
    rebateMarginalRelief: true,
    surcharge: NEW_SURCHARGE,
  },
};

const OLD_REGIME: RegimeRules = {
  bands: [
    { upTo: 2.5 * LAKH, rate: 0 },
    { upTo: 5 * LAKH, rate: 0.05 },
    { upTo: 10 * LAKH, rate: 0.2 },
    { upTo: Infinity, rate: 0.3 },
  ],
  standardDeduction: 50_000,
  rebateLimit: 5 * LAKH,
  rebateMarginalRelief: false,
  surcharge: [{ above: 5 * CRORE, rate: 0.37 }, ...NEW_SURCHARGE],
};

function rulesFor(fiscalYear: FiscalYear, regime: TaxRegime): RegimeRules {
  return regime === 'old' ? OLD_REGIME : NEW_REGIME[fiscalYear];
}

export function getStandardDeduction(fiscalYear: FiscalYear, regime: TaxRegime, isSalaried: boolean): number {
  return isSalaried ? rulesFor(fiscalYear, regime).standardDeduction : 0;
}

function slabTax(taxable: number, bands: readonly Band[]): { tax: number; slabs: TaxSlabRow[] } {
  const slabs: TaxSlabRow[] = [];
  let tax = 0;
  let from = 0;
  for (const band of bands) {
    if (from > 0 && taxable <= from) break;
    const taxAmt = Math.max(0, Math.min(taxable, band.upTo) - from) * band.rate;
    const start = `₹${from / LAKH}L`;
    const slab =
      from === 0 ? `Up to ₹${band.upTo / LAKH}L` : band.upTo === Infinity ? `Above ${start}` : `${start} – ₹${band.upTo / LAKH}L`;
    slabs.push({ slab, rate: Math.round(band.rate * 100), taxAmt });
    tax += taxAmt;
    from = band.upTo;
  }
  return { tax, slabs };
}

/** Tax after rebate and surcharge, before marginal relief on the surcharge. */
function taxWithSurcharge(taxAfterRebate: number, rate: number): number {
  return taxAfterRebate * (1 + rate);
}

function computeSurcharge(taxable: number, taxAfterRebate: number, rules: RegimeRules): number {
  const index = rules.surcharge.findIndex((step) => taxable > step.above);
  if (index === -1 || taxAfterRebate <= 0) return 0;

  const { above, rate } = rules.surcharge[index];
  const lowerRate = rules.surcharge[index + 1]?.rate ?? 0;
  // Marginal relief: crossing a threshold cannot cost more than the income above it.
  const cap = taxWithSurcharge(slabTax(above, rules.bands).tax, lowerRate) + (taxable - above);
  return Math.max(0, Math.min(taxWithSurcharge(taxAfterRebate, rate), cap) - taxAfterRebate);
}

export function computeIncomeTax(taxableIncome: number, regime: TaxRegime, fiscalYear: FiscalYear): IncomeTaxResult {
  const taxable = Number.isFinite(taxableIncome) ? Math.max(0, taxableIncome) : 0;
  const rules = rulesFor(fiscalYear, regime);
  const { tax, slabs } = slabTax(taxable, rules.bands);

  let rebate = 0;
  if (taxable <= rules.rebateLimit) rebate = tax;
  else if (rules.rebateMarginalRelief) rebate = Math.max(0, tax - (taxable - rules.rebateLimit));

  const afterRebate = tax - rebate;
  const surcharge = computeSurcharge(taxable, afterRebate, rules);
  const cess = (afterRebate + surcharge) * 0.04;

  return { tax, rebate, surcharge, cess, total: Math.round(afterRebate + surcharge + cess), slabs };
}
