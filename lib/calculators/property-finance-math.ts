import type { FormattedMetricRow } from '@/lib/calculators/metric-format';

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function calculateMortgageAndLoanEmi(params: {
  isMortgage: boolean;
  price: number;
  downPaymentPct: number;
  interestRatePct: number;
  loanTermYears: number;
  extraPrepaymentMonthly: number;
  annualTaxRatePct: number;
  annualInsurance: number;
  monthlyHoa: number;
}): {
  metrics: FormattedMetricRow[];
  principal: number;
  totalInterest: number;
  totalPayment: number;
  warning?: string;
} {
  const safePrice = Math.max(0, params.price);
  const principal = safePrice * (1 - Math.max(0, Math.min(95, params.downPaymentPct)) / 100);
  const r = Math.max(0, params.interestRatePct) / 12 / 100;
  const n = Math.max(1, Math.round(params.loanTermYears * 12));
  const baseEmi = r === 0 ? principal / n : (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);

  // Amortization with optional prepayment
  let bal = principal;
  let monthsActual = 0;
  let totalInt = 0;
  while (bal > 0.01 && monthsActual < n) {
    const interestM = bal * r;
    const principalPaid = Math.min(bal, Math.max(0, baseEmi + params.extraPrepaymentMonthly - interestM));
    totalInt += interestM;
    bal -= principalPaid;
    monthsActual++;
    if (params.extraPrepaymentMonthly <= 0 && r === 0 && principalPaid <= 0) break;
  }

  const monthlyPropTax = params.isMortgage ? (safePrice * (params.annualTaxRatePct / 100)) / 12 : 0;
  const monthlyIns = params.isMortgage ? params.annualInsurance / 12 : 0;
  const pmiMonthly = params.isMortgage && params.downPaymentPct < 20 ? (principal * 0.005) / 12 : 0;
  const pitiMonthly = baseEmi + monthlyPropTax + monthlyIns + (params.isMortgage ? params.monthlyHoa : 0) + pmiMonthly;
  const totalPay = principal + totalInt;
  const monthsSaved = Math.max(0, n - monthsActual);

  return {
    principal,
    totalInterest: Math.round(totalInt),
    totalPayment: Math.round(totalPay),
    warning:
      params.isMortgage && params.downPaymentPct < 20
        ? `Down payment under 20% triggers estimated PMI (~${Math.round(pmiMonthly)}/mo).`
        : undefined,
    metrics: [
      { key: 'emi', label: 'Monthly Principal & Interest (P&I)', value: round2(baseEmi), format: 'currency', highlight: 'positive' },
      ...(params.isMortgage
        ? [
            { key: 'piti', label: 'Total Monthly PITI (Incl. Tax/Ins/HOA/PMI)', value: round2(pitiMonthly), format: 'currency' as const, highlight: 'positive' as const },
            ...(pmiMonthly > 0 ? [{ key: 'pmi', label: 'Estimated Monthly PMI (<20% Down)', value: round2(pmiMonthly), format: 'currency' as const, highlight: 'warning' as const }] : []),
          ]
        : []),
      { key: 'principal', label: 'Financed Loan Principal', value: Math.round(principal), format: 'currency' },
      { key: 'interest', label: 'Total Interest Payable', value: Math.round(totalInt), format: 'currency', highlight: 'warning' },
      { key: 'totalPay', label: 'Total Principal + Interest', value: Math.round(totalPay), format: 'currency' },
      ...(params.extraPrepaymentMonthly > 0
        ? [{ key: 'saved', label: 'Tenure Saved via Prepayment', value: `${Math.floor(monthsSaved / 12)}y ${monthsSaved % 12}m`, format: 'text' as const, highlight: 'positive' as const }]
        : []),
    ],
  };
}

export function calculatePropertyTax(params: {
  marketValue: number;
  taxRatePct: number;
  assessmentRatioPct: number;
  exemptionAmount: number;
}): { metrics: FormattedMetricRow[] } {
  const assessed = Math.max(0, params.marketValue) * (Math.max(1, Math.min(100, params.assessmentRatioPct)) / 100);
  const taxable = Math.max(0, assessed - Math.max(0, params.exemptionAmount));
  const annualTax = taxable * (Math.max(0, params.taxRatePct) / 100);
  const monthlyEscrow = annualTax / 12;
  const effectiveRateOnMarket = params.marketValue > 0 ? (annualTax / params.marketValue) * 100 : 0;

  return {
    metrics: [
      { key: 'assessed', label: `Assessed Value (${params.assessmentRatioPct}% Ratio)`, value: Math.round(assessed), format: 'currency' },
      { key: 'taxable', label: 'Net Taxable Assessment', value: Math.round(taxable), format: 'currency' },
      { key: 'annualTax', label: `Annual Property Tax (${params.taxRatePct}%)`, value: Math.round(annualTax), format: 'currency', highlight: 'positive' },
      { key: 'monthlyEscrow', label: 'Monthly Mortgage Escrow Share', value: Math.round(monthlyEscrow), format: 'currency' },
      { key: 'effRate', label: 'Effective Rate on Market Value', value: round2(effectiveRateOnMarket), format: 'percent' },
    ],
  };
}

export function calculateDownPaymentPlan(params: {
  homePrice: number;
  downPaymentPct: number;
  closingCostPct: number;
  currentSavings: number;
  monthlySavings: number;
}): { metrics: FormattedMetricRow[]; warning?: string } {
  const downAmt = Math.max(0, params.homePrice) * (params.downPaymentPct / 100);
  const closingCost = Math.max(0, params.homePrice) * (params.closingCostPct / 100);
  const totalCashNeeded = downAmt + closingCost;
  const remainingNeeded = Math.max(0, totalCashNeeded - Math.max(0, params.currentSavings));
  const monthsToGoal = params.monthlySavings > 0 ? Math.ceil(remainingNeeded / params.monthlySavings) : 0;
  const ltvPct = 100 - params.downPaymentPct;

  return {
    warning:
      params.downPaymentPct < 20
        ? `LTV is ${ltvPct.toFixed(0)}% (>80%): Conventional mortgages usually require Private Mortgage Insurance (PMI).`
        : undefined,
    metrics: [
      { key: 'downAmt', label: `Down Payment (${params.downPaymentPct}%)`, value: Math.round(downAmt), format: 'currency' },
      { key: 'closingCost', label: `Est. Closing Costs (${params.closingCostPct}%)`, value: Math.round(closingCost), format: 'currency' },
      { key: 'totalCash', label: 'Total Cash Required at Closing', value: Math.round(totalCashNeeded), format: 'currency', highlight: 'positive' },
      { key: 'ltv', label: 'Loan-to-Value (LTV) Ratio', value: round1(ltvPct), format: 'percent', highlight: ltvPct > 80 ? 'warning' : 'positive' },
      {
        key: 'goalTimeline',
        label: 'Time Left to Save Remaining Cash',
        value: remainingNeeded === 0 ? 'Goal Already Saved!' : params.monthlySavings > 0 ? `${monthsToGoal} months (${(monthsToGoal / 12).toFixed(1)} yrs)` : 'Set Monthly Savings',
        format: 'text',
      },
    ],
  };
}

export function calculateRentalYieldAnalysis(params: {
  propertyPrice: number;
  monthlyRent: number;
  annualExpenses: number;
  vacancyRatePct: number;
  downPaymentPct: number;
  interestRatePct: number;
  loanTermYears: number;
}): { metrics: FormattedMetricRow[] } {
  const safePrice = Math.max(1, params.propertyPrice);
  const grossAnnualRent = Math.max(0, params.monthlyRent) * 12;
  const effectiveRent = grossAnnualRent * (1 - Math.max(0, Math.min(100, params.vacancyRatePct)) / 100);
  const netOperatingIncome = effectiveRent - Math.max(0, params.annualExpenses);
  const grossYieldPct = (grossAnnualRent / safePrice) * 100;
  const netCapRatePct = (netOperatingIncome / safePrice) * 100;

  // Cash-on-cash calculation with leverage
  const downCash = Math.max(1, safePrice * (params.downPaymentPct / 100));
  const loanPrincipal = Math.max(0, safePrice - downCash);
  const r = Math.max(0, params.interestRatePct) / 12 / 100;
  const n = Math.max(1, Math.round(params.loanTermYears * 12));
  const monthlyDebt = loanPrincipal <= 0 ? 0 : r === 0 ? loanPrincipal / n : (loanPrincipal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const annualDebtService = monthlyDebt * 12;
  const annualCashFlow = netOperatingIncome - annualDebtService;
  const cashOnCashPct = (annualCashFlow / downCash) * 100;

  return {
    metrics: [
      { key: 'grossRent', label: 'Gross Annual Rental Income', value: Math.round(grossAnnualRent), format: 'currency' },
      { key: 'grossYield', label: 'Gross Rental Yield', value: round2(grossYieldPct), format: 'percent' },
      { key: 'noi', label: 'Net Operating Income (NOI)', value: Math.round(netOperatingIncome), format: 'currency', highlight: netOperatingIncome >= 0 ? 'positive' : 'danger' },
      { key: 'capRate', label: 'Net Cap Rate (After Expenses & Vacancy)', value: round2(netCapRatePct), format: 'percent', highlight: netCapRatePct >= 4 ? 'positive' : 'warning' },
      { key: 'cashFlow', label: 'Annual Leveraged Cash Flow', value: Math.round(annualCashFlow), format: 'currency', highlight: annualCashFlow >= 0 ? 'positive' : 'danger' },
      { key: 'coc', label: 'Cash-on-Cash Return', value: round2(cashOnCashPct), format: 'percent' },
    ],
  };
}

export function calculatePropertyAppreciationSchedule(params: {
  purchasePrice: number;
  annualAppreciationPct: number;
  holdingYears: number;
  sellingClosingCostPct: number;
}): {
  metrics: FormattedMetricRow[];
  schedule: Array<{ year: number; propertyValue: number; equityGain: number }>;
} {
  const years = Math.max(1, Math.min(40, Math.round(params.holdingYears)));
  const rate = params.annualAppreciationPct / 100;
  const schedule: Array<{ year: number; propertyValue: number; equityGain: number }> = [];
  for (let y = 1; y <= years; y++) {
    const val = params.purchasePrice * Math.pow(1 + rate, y);
    schedule.push({
      year: y,
      propertyValue: Math.round(val),
      equityGain: Math.round(val - params.purchasePrice),
    });
  }
  const finalVal = schedule[schedule.length - 1].propertyValue;
  const sellingCost = finalVal * (Math.max(0, params.sellingClosingCostPct) / 100);
  const netGainAfterSale = finalVal - sellingCost - params.purchasePrice;
  const totalReturnPct = params.purchasePrice > 0 ? (netGainAfterSale / params.purchasePrice) * 100 : 0;

  return {
    schedule,
    metrics: [
      { key: 'futureVal', label: `Projected Property Value (Year ${years})`, value: finalVal, format: 'currency', highlight: 'positive' },
      { key: 'grossGain', label: 'Gross Capital Appreciation', value: finalVal - params.purchasePrice, format: 'currency' },
      { key: 'sellingCost', label: `Est. Selling Costs (${params.sellingClosingCostPct}%)`, value: Math.round(sellingCost), format: 'currency' },
      { key: 'netGain', label: 'Net Pre-Tax Gain After Sale', value: Math.round(netGainAfterSale), format: 'currency', highlight: netGainAfterSale >= 0 ? 'positive' : 'danger' },
      { key: 'totalPct', label: 'Net Appreciation Return', value: round1(totalReturnPct), format: 'percent' },
    ],
  };
}
