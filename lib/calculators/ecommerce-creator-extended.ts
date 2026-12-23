import type { FormattedMetricRow } from '@/lib/calculators/metric-format';
import {
  CreatorNiche,
  CreatorPlatform,
  CpmSolveTarget,
  DimUnitSystem,
  FulfillmentMode,
  amazonIndiaFulfilmentFee,
  round1,
  round2,
} from '@/lib/calculators/ecommerce-creator-math';

export function calculateAmazonFees(params: {
  sellingPrice: number;
  productCost: number;
  referralPct: number;
  shippingWeightLbs: number;
  /** Use Indian fee estimates in rupees instead of US dollar ones. */
  rupees?: boolean;
  storageFee: number;
  fulfillmentMode: FulfillmentMode;
  adCostPct: number;
  taxPct: number;
}): { metrics: FormattedMetricRow[]; warning?: string } {
  const price = Math.max(0, params.sellingPrice);
  const referralFee = price * (params.referralPct / 100);
  const weightFee = params.rupees
    ? amazonIndiaFulfilmentFee(params.shippingWeightLbs * 0.4536, params.fulfillmentMode)
    : params.fulfillmentMode === 'fba'
      ? 3.22 + Math.max(0, params.shippingWeightLbs - 0.5) * 0.75
      : Math.max(0, params.shippingWeightLbs) * 1.15;
  const storageFee = params.fulfillmentMode === 'fba' ? Math.max(0, params.storageFee) : 0;
  const adCost = price * (Math.max(0, params.adCostPct) / 100);
  const taxOnFees = (referralFee + weightFee + storageFee) * (Math.max(0, params.taxPct) / 100);
  const totalFees = referralFee + weightFee + storageFee + taxOnFees + adCost;
  const netPayout = price - totalFees;
  const netProfit = netPayout - params.productCost;
  const marginPct = price > 0 ? (netProfit / price) * 100 : 0;
  const roiPct = params.productCost > 0 ? (netProfit / params.productCost) * 100 : 0;

  return {
    warning:
      price <= 0
        ? 'Selling Price must be greater than 0.'
        : netProfit < 0
          ? 'Negative net profit at current price, fees, and PPC ad spend.'
          : undefined,
    metrics: [
      { key: 'referralFee', label: `Amazon Referral Fee (${params.referralPct}%)`, value: round2(referralFee), format: 'currency' },
      {
        key: 'fulfillmentFee',
        label: params.fulfillmentMode === 'fba' ? 'FBA Pick & Weight Fee' : 'FBM Self-Ship Cost',
        value: round2(weightFee),
        format: 'currency',
      },
      ...(params.fulfillmentMode === 'fba'
        ? [{ key: 'storageFee', label: 'Monthly FBA Storage / Unit', value: round2(storageFee), format: 'currency' as const }]
        : []),
      ...(params.taxPct > 0
        ? [{ key: 'feeTax', label: `GST / VAT on Fees (${params.taxPct}%)`, value: round2(taxOnFees), format: 'currency' as const }]
        : []),
      ...(params.adCostPct > 0
        ? [{ key: 'adSpend', label: `PPC Ad Spend (${params.adCostPct}%)`, value: round2(adCost), format: 'currency' as const }]
        : []),
      { key: 'totalFees', label: 'Total Amazon & Ad Deductions', value: round2(totalFees), format: 'currency' },
      { key: 'netPayout', label: 'Net Seller Payout', value: round2(netPayout), format: 'currency' },
      {
        key: 'netProfit',
        label: 'Net Profit After COGS',
        value: round2(netProfit),
        format: 'currency',
        highlight: netProfit >= 0 ? 'positive' : 'danger',
      },
      { key: 'marginPct', label: 'Net Profit Margin', value: round1(marginPct), format: 'percent' },
      { key: 'roiPct', label: 'Return on COGS (ROI)', value: round1(roiPct), format: 'percent' },
    ],
  };
}

export function calculateMarginAndShopify(params: {
  isShopify: boolean;
  sellingPrice: number;
  productCost: number;
  discountPct: number;
  gatewayPct: number;
  gatewayFixed: number;
  shippingAndAdCost: number;
  taxPct: number;
}): { metrics: FormattedMetricRow[]; warning?: string; netProfit: number; grossMarginPct: number } {
  const effectivePrice = Math.max(0, params.sellingPrice * (1 - params.discountPct / 100));
  const taxComponent = params.taxPct > 0 ? effectivePrice - effectivePrice / (1 + params.taxPct / 100) : 0;
  const exTaxRevenue = effectivePrice - taxComponent;
  const gatewayFee = params.isShopify && effectivePrice > 0 ? effectivePrice * (params.gatewayPct / 100) + params.gatewayFixed : 0;
  const totalCost = params.productCost + gatewayFee + Math.max(0, params.shippingAndAdCost);
  const netProfit = exTaxRevenue - totalCost;
  const grossMarginPct = exTaxRevenue > 0 ? (netProfit / exTaxRevenue) * 100 : 0;
  const markupPct = params.productCost > 0 ? ((exTaxRevenue - params.productCost) / params.productCost) * 100 : 0;

  return {
    netProfit,
    grossMarginPct,
    warning:
      effectivePrice <= 0
        ? 'Effective Selling Price must be greater than 0.'
        : netProfit < 0
          ? 'Selling at a loss after COGS, gateway fees, and shipping/ads.'
          : undefined,
    metrics: [
      { key: 'effectiveRevenue', label: params.taxPct > 0 ? 'Net Ex-Tax Revenue' : 'Net Selling Revenue', value: round2(exTaxRevenue), format: 'currency' },
      { key: 'cogs', label: 'Product Cost (COGS)', value: round2(params.productCost), format: 'currency' },
      ...(params.isShopify
        ? [{ key: 'gatewayFee', label: `Shopify Gateway Fee (${params.gatewayPct}% + ${params.gatewayFixed})`, value: round2(gatewayFee), format: 'currency' as const }]
        : []),
      ...(params.shippingAndAdCost > 0
        ? [{ key: 'extraCost', label: 'Shipping / Landed / Ad Cost', value: round2(params.shippingAndAdCost), format: 'currency' as const }]
        : []),
      ...(taxComponent > 0
        ? [{ key: 'taxComponent', label: `Included Tax (${params.taxPct}%)`, value: round2(taxComponent), format: 'currency' as const }]
        : []),
      {
        key: 'netProfit',
        label: params.isShopify ? 'Net Order Profit' : 'Gross Profit',
        value: round2(netProfit),
        format: 'currency',
        highlight: netProfit >= 0 ? 'positive' : 'danger',
      },
      {
        key: 'marginPct',
        label: 'Profit Margin',
        value: round1(grossMarginPct),
        format: 'percent',
        highlight: grossMarginPct >= 20 ? 'positive' : grossMarginPct >= 0 ? 'warning' : 'danger',
      },
      {
        key: 'markupPct',
        label: 'Markup on Cost',
        value: params.productCost > 0 ? round1(markupPct) : 'N/A (0 COGS)',
        format: params.productCost > 0 ? 'percent' : 'text',
      },
    ],
  };
}

export function calculateSellingPrice(params: {
  productCost: number;
  targetPct: number;
  pricingMode: 'margin' | 'markup';
  feePassThroughPct: number;
  taxPct: number;
}): { metrics: FormattedMetricRow[]; warning?: string } {
  const denomPct = params.pricingMode === 'margin' ? 100 - params.targetPct - params.feePassThroughPct : 100 - params.feePassThroughPct;
  if (denomPct <= 0) {
    return {
      warning: 'Target Margin + Gateway Fees must total less than 100% of selling price.',
      metrics: [{ key: 'error', label: 'Required Price', value: 'Unreachable (>=100% deductions)', format: 'text', highlight: 'danger' }],
    };
  }
  const exTaxPrice =
    params.pricingMode === 'margin'
      ? params.productCost / (denomPct / 100)
      : (params.productCost * (1 + params.targetPct / 100)) / (denomPct / 100);
  const feeAmount = exTaxPrice * (params.feePassThroughPct / 100);
  const taxInclusivePrice = exTaxPrice * (1 + Math.max(0, params.taxPct) / 100);
  const netProfit = exTaxPrice - params.productCost - feeAmount;
  const actualMarginPct = exTaxPrice > 0 ? (netProfit / exTaxPrice) * 100 : 0;

  return {
    metrics: [
      { key: 'requiredExTaxPrice', label: 'Recommended Selling Price (Ex-Tax)', value: round2(exTaxPrice), format: 'currency', highlight: 'positive' },
      ...(params.taxPct > 0
        ? [{ key: 'taxInclusivePrice', label: `Customer Sticker Price (Incl. ${params.taxPct}% Tax)`, value: round2(taxInclusivePrice), format: 'currency' as const }]
        : []),
      { key: 'netProfitUnit', label: 'Net Profit per Unit', value: round2(netProfit), format: 'currency' },
      ...(feeAmount > 0
        ? [{ key: 'platformFees', label: `Platform / Payment Fees (${params.feePassThroughPct}%)`, value: round2(feeAmount), format: 'currency' as const }]
        : []),
      { key: 'effectiveMargin', label: 'Effective Net Margin', value: round1(actualMarginPct), format: 'percent' },
    ],
  };
}

export function calculateBreakEven(params: {
  fixedCosts: number;
  variableCost: number;
  sellingPrice: number;
  targetProfit: number;
}): {
  metrics: FormattedMetricRow[];
  warning?: string;
  units: number;
  targetUnits: number;
  chartPoints: Array<{ units: number; revenue: number; totalCost: number }>;
} {
  const contribution = params.sellingPrice - params.variableCost;
  const valid = contribution > 0;
  const units = valid ? Math.ceil(params.fixedCosts / contribution) : 0;
  const targetUnits = valid ? Math.ceil((params.fixedCosts + Math.max(0, params.targetProfit)) / contribution) : 0;
  const breakEvenRev = units * params.sellingPrice;
  const maxUnits = valid ? Math.max(10, Math.ceil(Math.max(units, targetUnits) * 1.5)) : 100;
  const step = Math.max(1, Math.round(maxUnits / 6));
  const chartPoints = Array.from({ length: 7 }, (_, i) => {
    const u = i === 6 ? maxUnits : i * step;
    return {
      units: u,
      revenue: Math.round(u * params.sellingPrice),
      totalCost: Math.round(params.fixedCosts + u * params.variableCost),
    };
  });

  return {
    units,
    targetUnits,
    chartPoints,
    warning: !valid ? 'Unit Selling Price must exceed Variable Cost per unit to achieve positive contribution margin.' : undefined,
    metrics: [
      {
        key: 'contribution',
        label: 'Contribution Margin / Unit',
        value: round2(contribution),
        format: 'currency',
        highlight: valid ? 'positive' : 'danger',
      },
      { key: 'breakEvenUnits', label: 'Break-Even Volume', value: units, format: 'integer', unit: 'units' },
      { key: 'breakEvenRevenue', label: 'Break-Even Revenue', value: round2(breakEvenRev), format: 'currency' },
      ...(params.targetProfit > 0
        ? [{ key: 'targetUnits', label: `Units for Target Profit`, value: targetUnits, format: 'integer' as const, unit: 'units', highlight: 'positive' as const }]
        : []),
    ],
  };
}

export function calculateRoiAndCagr(params: {
  invested: number;
  returned: number;
  years: number;
}): { metrics: FormattedMetricRow[]; warning?: string } {
  const invested = Math.max(0, params.invested);
  const gain = params.returned - invested;
  const totalRoi = invested > 0 ? (gain / invested) * 100 : 0;
  const yrs = Math.max(0.1, params.years);
  const annualizedCagr = invested > 0 && params.returned > 0 ? (Math.pow(params.returned / invested, 1 / yrs) - 1) * 100 : -100;

  return {
    warning: invested <= 0 ? 'Amount Invested must be greater than 0 to compute ROI.' : undefined,
    metrics: [
      { key: 'netGain', label: 'Net Gain / Loss', value: round2(gain), format: 'currency', highlight: gain >= 0 ? 'positive' : 'danger' },
      { key: 'totalRoi', label: 'Total ROI', value: round1(totalRoi), format: 'percent', highlight: totalRoi >= 0 ? 'positive' : 'danger' },
      { key: 'cagr', label: `Annualized ROI (CAGR · ${yrs}y)`, value: round1(annualizedCagr), format: 'percent' },
      { key: 'multiple', label: 'Capital Multiple', value: `${(invested > 0 ? params.returned / invested : 0).toFixed(2)}x`, format: 'text' },
    ],
  };
}

export function calculateCommission(params: {
  dealValue: number;
  commissionPct: number;
  baseSalary: number;
  taxPct: number;
}): { metrics: FormattedMetricRow[] } {
  const commAmount = params.dealValue * (params.commissionPct / 100);
  const grossComp = params.baseSalary + commAmount;
  const taxWithheld = grossComp * (Math.max(0, params.taxPct) / 100);
  const netPayout = grossComp - taxWithheld;

  return {
    metrics: [
      { key: 'commissionEarned', label: `Commission Earned (${params.commissionPct}%)`, value: round2(commAmount), format: 'currency', highlight: 'positive' },
      ...(params.baseSalary > 0 ? [{ key: 'grossTotal', label: 'Total Gross Comp (Base + Comm)', value: round2(grossComp), format: 'currency' as const }] : []),
      ...(params.taxPct > 0 ? [{ key: 'taxDed', label: `Tax Withheld (${params.taxPct}%)`, value: round2(taxWithheld), format: 'currency' as const }] : []),
      { key: 'netPayout', label: 'Net Take-Home Payout', value: round2(netPayout), format: 'currency', highlight: 'positive' },
    ],
  };
}

export function calculateShippingEstimate(params: {
  unitSystem: DimUnitSystem;
  weight: number;
  length: number;
  width: number;
  height: number;
  divisor: number;
  baseRate: number;
  perUnitRate: number;
}): { metrics: FormattedMetricRow[] } {
  const safeDiv = Math.max(1, params.divisor);
  const rawDim = (params.length * params.width * params.height) / safeDiv;
  const dimWeight = params.unitSystem === 'imperial' ? Math.ceil(rawDim) : round1(Math.ceil(rawDim * 2) / 2);
  const billableWeight = Math.max(params.weight, dimWeight);
  const totalCost = Math.max(0, params.baseRate) + billableWeight * Math.max(0, params.perUnitRate);
  const weightUnit = params.unitSystem === 'imperial' ? 'lbs' : 'kg';

  return {
    metrics: [
      { key: 'actualWeight', label: `Actual Weight`, value: round2(params.weight), format: 'decimal', unit: weightUnit },
      { key: 'dimWeight', label: `Dimensional Weight (÷ ${safeDiv})`, value: round2(dimWeight), format: 'decimal', unit: weightUnit },
      {
        key: 'billableWeight',
        label: 'Carrier Billable Weight',
        value: round2(billableWeight),
        format: 'decimal',
        unit: weightUnit,
        highlight: dimWeight > params.weight ? 'warning' : 'neutral',
      },
      { key: 'estShippingCost', label: 'Estimated Total Shipping Cost', value: round2(totalCost), format: 'currency', highlight: 'positive' },
    ],
  };
}

export function calculateBurnRate(params: {
  startingCash: number;
  endingCash: number;
  months: number;
  monthlyRevenueInflow: number;
}): { metrics: FormattedMetricRow[]; warning?: string } {
  const safeMonths = Math.max(1, params.months);
  const netCashBurned = params.startingCash - params.endingCash;
  const netBurnPerMonth = netCashBurned / safeMonths;
  const grossBurnPerMonth = Math.max(0, netBurnPerMonth + params.monthlyRevenueInflow);
  const isCashPositive = netBurnPerMonth <= 0;
  const runwayMonths = isCashPositive ? null : params.endingCash / netBurnPerMonth;
  const cashZeroDate =
    runwayMonths !== null && Number.isFinite(runwayMonths)
      ? new Date(Date.now() + runwayMonths * 30.44 * 86400000).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
      : 'Cash Flow Positive (No Depletion)';

  return {
    warning: netBurnPerMonth > 0 && runwayMonths !== null && runwayMonths < 6 ? 'Critical Runway Alert: Less than 6 months of cash remaining.' : undefined,
    metrics: [
      { key: 'netSpent', label: `Net Cash Change (${safeMonths} mo)`, value: round2(netCashBurned), format: 'currency' },
      {
        key: 'netBurnRate',
        label: 'Monthly Net Burn Rate',
        value: round2(netBurnPerMonth),
        format: 'currency',
        highlight: isCashPositive ? 'positive' : 'warning',
      },
      ...(params.monthlyRevenueInflow > 0
        ? [{ key: 'grossBurnRate', label: 'Implied Monthly Gross Burn', value: round2(grossBurnPerMonth), format: 'currency' as const }]
        : []),
      {
        key: 'runway',
        label: 'Estimated Cash Runway',
        value: runwayMonths !== null ? round1(runwayMonths) : 'Infinite (Net Cash Positive)',
        format: runwayMonths !== null ? 'decimal' : 'text',
        unit: runwayMonths !== null ? 'months' : undefined,
        highlight: isCashPositive ? 'positive' : runwayMonths !== null && runwayMonths < 6 ? 'danger' : 'neutral',
      },
      { key: 'zeroDate', label: 'Projected Zero-Cash Month', value: cashZeroDate, format: 'text' },
    ],
  };
}

const PLATFORM_MULT: Record<CreatorPlatform, { label: string; factor: number; reelsFactor: number }> = {
  instagram: { label: 'Instagram', factor: 1.0, reelsFactor: 1.5 },
  tiktok: { label: 'TikTok', factor: 0.85, reelsFactor: 1.35 },
  youtube: { label: 'YouTube', factor: 1.75, reelsFactor: 1.2 },
  x: { label: 'X / Twitter', factor: 0.6, reelsFactor: 0.9 },
};

const NICHE_MULT: Record<CreatorNiche, { label: string; mult: number }> = {
  general: { label: 'Lifestyle / General', mult: 1.0 },
  tech: { label: 'Tech / SaaS', mult: 1.45 },
  finance: { label: 'Finance / Investing', mult: 1.8 },
  beauty: { label: 'Beauty / Fashion', mult: 1.25 },
  gaming: { label: 'Gaming', mult: 0.9 },
  education: { label: 'Education / Career', mult: 1.3 },
};

/**
 * Sponsor rates are market prices, not exchange rates: an Indian brand pays about ₹150 per
 * 1,000 followers where a US brand pays about $10. Other currencies are close to par.
 */
const SPONSOR_MARKET_FACTOR: Record<string, number> = { '₹': 15, '£': 0.8, '€': 0.9, '¥': 150, '₩': 1400 };

function sponsorMarketFactor(currencySymbol = '$'): number {
  return SPONSOR_MARKET_FACTOR[currencySymbol] ?? 1;
}

export function calculateInfluencerRates(params: {
  currencySymbol?: string;
  followers: number;
  likes: number;
  comments: number;
  shares: number;
  platform: CreatorPlatform;
  niche: CreatorNiche;
  includeUsageRights: boolean;
}): { metrics: FormattedMetricRow[]; engRatePct: number } {
  const safeFollowers = Math.max(1, params.followers);
  const weightedEng = params.likes + params.comments * 2 + params.shares * 2.5;
  const engRatePct = (weightedEng / safeFollowers) * 100;
  const plat = PLATFORM_MULT[params.platform];
  const niche = NICHE_MULT[params.niche];
  const rightsMult = params.includeUsageRights ? 1.3 : 1.0;

  const baseUsdRate = (safeFollowers / 10000) * 100 * plat.factor * niche.mult * rightsMult;
  const engMultiplier = Math.max(0.75, Math.min(3.5, 1 + engRatePct / 8));
  const postRate = Math.round(baseUsdRate * engMultiplier * sponsorMarketFactor(params.currencySymbol));
  const storyRate = Math.round(postRate * 0.55);
  const reelRate = Math.round(postRate * plat.reelsFactor);

  return {
    engRatePct,
    metrics: [
      { key: 'postRate', label: `${plat.label} Dedicated Post Rate`, value: postRate, format: 'currency', highlight: 'positive' },
      { key: 'storyRate', label: 'Story / Short Mention Rate', value: storyRate, format: 'currency' },
      { key: 'videoRate', label: `${plat.label} Reel / Video Sponsorship`, value: reelRate, format: 'currency', highlight: 'positive' },
      { key: 'effectiveEng', label: 'Weighted Engagement Rate', value: round2(engRatePct), format: 'percent' },
      { key: 'nicheNote', label: 'Pricing Basis (Guide Only)', value: `${niche.label}${params.includeUsageRights ? ' + 30% Usage Rights' : ''}`, format: 'text' },
    ],
  };
}

export function calculateCpmMetrics(params: {
  solveTarget: CpmSolveTarget;
  budget: number;
  impressions: number;
  targetCpm: number;
}): { metrics: FormattedMetricRow[]; warning?: string } {
  let cpm = params.targetCpm;
  let budget = params.budget;
  let impressions = params.impressions;
  let warning: string | undefined;

  if (params.solveTarget === 'cpm') {
    if (impressions <= 0) warning = 'Target Impressions must be greater than 0.';
    cpm = impressions > 0 ? budget / (impressions / 1000) : 0;
  } else if (params.solveTarget === 'budget') {
    budget = cpm * (impressions / 1000);
  } else {
    if (cpm <= 0) warning = 'Target CPM must be greater than 0.';
    impressions = cpm > 0 ? Math.round((budget / cpm) * 1000) : 0;
  }

  return {
    warning,
    metrics: [
      { key: 'cpm', label: 'Cost per 1,000 Impressions (CPM)', value: round2(cpm), format: 'currency', highlight: 'positive' },
      { key: 'impressions', label: 'Total Impressions Targeted', value: Math.round(impressions), format: 'integer', unit: 'impressions' },
      { key: 'budget', label: 'Total Campaign Budget', value: round2(budget), format: 'currency' },
    ],
  };
}

export function calculateEngagementMetrics(params: {
  platform: 'instagram' | 'tiktok';
  followers: number;
  likes: number;
  comments: number;
  shares: number;
  views: number;
  currencySymbol?: string;
}): {
  totalEngagements: number;
  engByFollowersPct: number;
  engByViewsPct: number | null;
  ratingLabel: string;
  estPerPost: number;
  estMonthly: number;
  metrics: FormattedMetricRow[];
} {
  const safeFollowers = Math.max(1, params.followers);
  const totalEngagements = params.likes + params.comments + params.shares;
  const engByFollowersPct = (totalEngagements / safeFollowers) * 100;
  const engByViewsPct = params.platform === 'tiktok' && params.views > 0 ? (totalEngagements / params.views) * 100 : null;

  // TikTok averages ~4-6% typical engagement vs Instagram ~1.5-3%
  const highCut = params.platform === 'tiktok' ? 8 : 5;
  const goodCut = params.platform === 'tiktok' ? 4.5 : 2.5;
  const avgCut = params.platform === 'tiktok' ? 2.0 : 1.2;

  const ratingLabel =
    engByFollowersPct >= highCut
      ? '🔥 Viral Tier (Top 5%)'
      : engByFollowersPct >= goodCut
        ? '✨ High Engagement'
        : engByFollowersPct >= avgCut
          ? '👍 Healthy Average'
          : '⚠️ Below Benchmark';

  const estPerPost = Math.round(
    (safeFollowers * (engByFollowersPct / 100) * 0.15 + (safeFollowers / 1000) * 8) *
      sponsorMarketFactor(params.currencySymbol),
  );
  const estMonthly = estPerPost * 4;

  return {
    totalEngagements,
    engByFollowersPct,
    engByViewsPct,
    ratingLabel,
    estPerPost,
    estMonthly,
    metrics: [
      { key: 'totalEngagements', label: 'Total Interactions per Post', value: totalEngagements, format: 'integer', unit: 'interactions' },
      { key: 'engByFollowers', label: 'Engagement Rate (by Followers)', value: round2(engByFollowersPct), format: 'percent', highlight: 'positive' },
      ...(engByViewsPct !== null
        ? [{ key: 'engByViews', label: 'TikTok Engagement Rate (by Views)', value: round2(engByViewsPct), format: 'percent' as const, highlight: 'positive' as const }]
        : []),
      { key: 'health', label: 'Audience Health Tier', value: ratingLabel, format: 'text' },
      { key: 'estPost', label: 'Est. Sponsor Value / Post', value: estPerPost, format: 'currency' },
      { key: 'estMonthly', label: 'Est. Monthly Value (4 Posts)', value: estMonthly, format: 'currency' },
    ],
  };
}

export function calculateAspectRatio(width: number, height: number): {
  warning?: string;
  metrics: FormattedMetricRow[];
  ratioStr: string;
  decimalRatio: number;
  scaledW: number;
  scaledH: number;
} {
  const wInt = Math.round(width);
  const hInt = Math.round(height);
  if (!Number.isFinite(width) || !Number.isFinite(height) || wInt <= 0 || hInt <= 0) {
    return {
      warning: 'Enter positive Width and Height integers greater than 0.',
      ratioStr: 'Invalid',
      decimalRatio: 0,
      scaledW: 16,
      scaledH: 9,
      metrics: [
        { key: 'ratio', label: 'Simplified Aspect Ratio', value: 'Invalid (Enter > 0 px)', format: 'text', highlight: 'danger' },
      ],
    };
  }
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const div = gcd(wInt, hInt);
  const rx = wInt / div;
  const ry = hInt / div;
  const ratioStr = `${rx}:${ry}`;
  const decimalRatio = wInt / hInt;

  let match = 'Custom Ratio';
  if (Math.abs(decimalRatio - 16 / 9) < 0.02) match = '16:9 Widescreen (YouTube / HD)';
  else if (Math.abs(decimalRatio - 9 / 16) < 0.02) match = '9:16 Vertical (Shorts / Reels / TikTok)';
  else if (Math.abs(decimalRatio - 4 / 5) < 0.02) match = '4:5 Portrait (Instagram Feed)';
  else if (Math.abs(decimalRatio - 1) < 0.01) match = '1:1 Square (Profile / Carousel)';
  else if (Math.abs(decimalRatio - 1.91) < 0.03) match = '1.91:1 Link Card (LinkedIn / X / OG)';
  else if (Math.abs(decimalRatio - 4 / 3) < 0.02) match = '4:3 Classic Presentation';

  const mp = (wInt * hInt) / 1_000_000;
  return {
    ratioStr,
    decimalRatio,
    scaledW: rx,
    scaledH: ry,
    metrics: [
      { key: 'ratio', label: 'Simplified Aspect Ratio', value: ratioStr, format: 'text', highlight: 'positive' },
      { key: 'decimal', label: 'Decimal Ratio', value: `${decimalRatio.toFixed(3)} : 1`, format: 'text' },
      { key: 'match', label: 'Platform Standard Match', value: match, format: 'text' },
      { key: 'pixels', label: 'Total Pixel Count', value: wInt * hInt, format: 'integer', unit: 'px' },
      { key: 'mp', label: 'Megapixels', value: round2(mp), format: 'decimal', unit: 'MP' },
    ],
  };
}
