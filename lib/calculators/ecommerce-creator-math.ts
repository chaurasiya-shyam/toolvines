import type { FormattedMetricRow } from '@/lib/calculators/metric-format';

export type FulfillmentMode = 'fba' | 'fbm';
export type FlipkartTier = 'local' | 'zonal' | 'national';
export type PaymentCollectionMode = 'prepaid' | 'cod';
export type DimUnitSystem = 'imperial' | 'metric';
export type CpmSolveTarget = 'cpm' | 'budget' | 'impressions';
export type CreatorPlatform = 'instagram' | 'tiktok' | 'youtube' | 'x';
export type CreatorNiche = 'general' | 'tech' | 'finance' | 'beauty' | 'gaming' | 'education';

export interface FlipkartInputs {
  sellingPrice: number;
  productCost: number;
  referralPct: number;
  weightKg: number;
  shippingTier: FlipkartTier;
  paymentMode: PaymentCollectionMode;
  returnRatePct: number;
  gstOnFeesPct: number;
}

export interface FlipkartResult {
  metrics: FormattedMetricRow[];
  netProfit: number;
  totalFeesWithGst: number;
  netMarginPct: number;
  warning?: string;
}

export function computeFlipkartFixedFee(price: number): number {
  if (price <= 300) return 15;
  if (price <= 500) return 26;
  if (price <= 1000) return 45;
  return 69;
}

export function computeFlipkartShippingFee(weightKg: number, tier: FlipkartTier): number {
  const safeWeight = Math.max(0.1, weightKg);
  const slabs500g = Math.ceil(safeWeight / 0.5);
  const baseFirst500g = tier === 'local' ? 38 : tier === 'zonal' ? 49 : 69;
  const extraPer500g = tier === 'local' ? 18 : tier === 'zonal' ? 24 : 34;
  return baseFirst500g + Math.max(0, slabs500g - 1) * extraPer500g;
}

export function calculateFlipkartFees(input: FlipkartInputs): FlipkartResult {
  const price = Math.max(0, input.sellingPrice);
  const referralFee = price * (Math.max(0, input.referralPct) / 100);
  const fixedFee = price > 0 ? computeFlipkartFixedFee(price) : 0;
  const collectionFee = input.paymentMode === 'cod' ? Math.max(price * 0.025, 15) : price * 0.02;
  const shippingFee = price > 0 ? computeFlipkartShippingFee(input.weightKg, input.shippingTier) : 0;
  const baseFees = referralFee + fixedFee + collectionFee + shippingFee;
  const gstOnFees = baseFees * (Math.max(0, input.gstOnFeesPct) / 100);
  const returnLoss = price > 0 ? (input.returnRatePct / 100) * (shippingFee * 1.4 + fixedFee * 0.5) : 0;
  const totalFeesWithGst = baseFees + gstOnFees + returnLoss;
  const netSettlement = price - totalFeesWithGst;
  const netProfit = netSettlement - input.productCost;
  const netMarginPct = price > 0 ? (netProfit / price) * 100 : 0;

  return {
    netProfit,
    totalFeesWithGst,
    netMarginPct,
    warning:
      price <= 0
        ? 'Enter a Selling Price greater than 0 to compute Flipkart fee slabs.'
        : netProfit < 0
          ? 'Negative net margin at current price, COGS, and return rate.'
          : undefined,
    metrics: [
      { key: 'referralFee', label: `Referral Fee (${input.referralPct}%)`, value: round2(referralFee), format: 'currency' },
      { key: 'fixedFee', label: 'Flipkart Fixed Closing Fee', value: round2(fixedFee), format: 'currency' },
      {
        key: 'collectionFee',
        label: `Collection Fee (${input.paymentMode.toUpperCase()})`,
        value: round2(collectionFee),
        format: 'currency',
      },
      {
        key: 'shippingFee',
        label: `Shipping Fee (${input.shippingTier})`,
        value: round2(shippingFee),
        format: 'currency',
      },
      { key: 'gstOnFees', label: `GST on Fees (${input.gstOnFeesPct}%)`, value: round2(gstOnFees), format: 'currency' },
      ...(input.returnRatePct > 0
        ? [
            {
              key: 'returnBuffer',
              label: `RTO / Return Buffer (${input.returnRatePct}%)`,
              value: round2(returnLoss),
              format: 'currency' as const,
            },
          ]
        : []),
      { key: 'totalFees', label: 'Total Marketplace Deductions', value: round2(totalFeesWithGst), format: 'currency' },
      { key: 'bankSettlement', label: 'Net Bank Settlement', value: round2(netSettlement), format: 'currency' },
      {
        key: 'netProfit',
        label: 'Net Profit After COGS',
        value: round2(netProfit),
        format: 'currency',
        highlight: netProfit >= 0 ? 'positive' : 'danger',
      },
      {
        key: 'netMarginPct',
        label: 'Net Profit Margin',
        value: round1(netMarginPct),
        format: 'percent',
        highlight: netMarginPct >= 15 ? 'positive' : netMarginPct >= 0 ? 'warning' : 'danger',
      },
    ],
  };
}

export interface MarketplaceComparisonRow {
  channel: string;
  referralAndGatewayPct: number;
  fulfillmentAndFixedFee: number;
  totalFees: number;
  netSettlement: number;
  netProfit: number;
  netMarginPct: number;
  isBest: boolean;
}

/**
 * Rough Indian delivery cost in rupees: a first 500 g slab plus a charge for each extra 500 g.
 * An estimate only. Sellers should check their own rate card.
 */
export function amazonIndiaFulfilmentFee(weightKg: number, mode: FulfillmentMode): number {
  const extraSlabs = Math.max(0, Math.ceil(weightKg / 0.5 - 1e-9) - 1);
  return mode === 'fba' ? 75 + extraSlabs * 30 : 60 + extraSlabs * 30;
}

export function compareMarketplaces(params: {
  sellingPrice: number;
  productCost: number;
  weightLbs: number;
  adCostPct: number;
  referralPctOverride: number;
  /** Use Indian marketplace fee estimates in rupees instead of US dollar ones. */
  rupees?: boolean;
}): { rows: MarketplaceComparisonRow[]; metrics: FormattedMetricRow[] } {
  const price = Math.max(1, params.sellingPrice);
  const weight = Math.max(0.1, params.weightLbs);
  const adSpend = price * (Math.max(0, params.adCostPct) / 100);
  const kg = weight * 0.4536;
  const inr = params.rupees === true;

  const channels = [
    {
      channel: 'Amazon (FBA)',
      pct: params.referralPctOverride,
      fixed: inr ? amazonIndiaFulfilmentFee(kg, 'fba') : 3.25 + weight * 0.65,
    },
    {
      channel: 'Flipkart',
      pct: Math.max(5, params.referralPctOverride - 2) + 2, // referral + 2% collection
      fixed: computeFlipkartFixedFee(price) + computeFlipkartShippingFee(kg, 'national') * 0.5,
    },
    {
      channel: 'Shopify Store',
      pct: inr ? 2 : 2.9, // gateway
      fixed: inr ? amazonIndiaFulfilmentFee(kg, 'fbm') : 0.3 + weight * 1.15, // card fixed + self-ship estimate
    },
    {
      channel: 'eBay Store',
      pct: 13.25,
      fixed: inr ? 25 + amazonIndiaFulfilmentFee(kg, 'fbm') : 0.3 + weight * 1.1,
    },
    {
      channel: 'Etsy',
      pct: 9.5, // 6.5% transaction + 3% processing
      fixed: inr ? 38 + amazonIndiaFulfilmentFee(kg, 'fbm') : 0.45 + weight * 1.1,
    },
  ];

  const rawRows = channels.map((ch) => {
    const varFee = price * (ch.pct / 100);
    const totalFees = varFee + ch.fixed + adSpend;
    const netSettlement = price - totalFees;
    const netProfit = netSettlement - params.productCost;
    const netMarginPct = (netProfit / price) * 100;
    return {
      channel: ch.channel,
      referralAndGatewayPct: ch.pct,
      fulfillmentAndFixedFee: round2(ch.fixed),
      totalFees: round2(totalFees),
      netSettlement: round2(netSettlement),
      netProfit: round2(netProfit),
      netMarginPct: round1(netMarginPct),
      isBest: false,
    };
  });

  let bestIdx = 0;
  for (let i = 1; i < rawRows.length; i++) {
    if (rawRows[i].netProfit > rawRows[bestIdx].netProfit) bestIdx = i;
  }
  if (rawRows[bestIdx]) rawRows[bestIdx].isBest = true;

  const best = rawRows[bestIdx];
  return {
    rows: rawRows,
    metrics: [
      { key: 'bestChannel', label: 'Highest Profit Channel', value: best.channel, format: 'text', highlight: 'positive' },
      { key: 'bestProfit', label: `${best.channel} Net Profit / Unit`, value: best.netProfit, format: 'currency', highlight: best.netProfit >= 0 ? 'positive' : 'danger' },
      { key: 'bestMargin', label: `${best.channel} Net Margin`, value: best.netMarginPct, format: 'percent' },
      { key: 'adSpendUnit', label: `Ad / PPC Spend / Unit (${params.adCostPct}%)`, value: round2(adSpend), format: 'currency' },
    ],
  };
}

export interface ForecastMonthPoint {
  month: number;
  label: string;
  orders: number;
  revenue: number;
  grossProfit: number;
  fixedCosts: number;
  netProfit: number;
  cumulativeNetProfit: number;
}

export interface ProfitForecastResult {
  schedule: ForecastMonthPoint[];
  metrics: FormattedMetricRow[];
}

export function calculateProfitForecast12m(params: {
  aov: number;
  monthlyOrders: number;
  grossMarginPct: number;
  fixedCosts: number;
  momGrowthPct: number;
  monthlyChurnPct: number;
}): ProfitForecastResult {
  const schedule: ForecastMonthPoint[] = [];
  let currentOrders = Math.max(0, params.monthlyOrders);
  const netRate = (params.momGrowthPct - params.monthlyChurnPct) / 100;
  let totalRevenue = 0;
  let totalNetProfit = 0;

  for (let m = 1; m <= 12; m++) {
    if (m > 1) {
      currentOrders = Math.max(0, currentOrders * (1 + netRate));
    }
    const revenue = currentOrders * Math.max(0, params.aov);
    const grossProfit = revenue * (params.grossMarginPct / 100);
    const netProfit = grossProfit - params.fixedCosts;
    totalRevenue += revenue;
    totalNetProfit += netProfit;
    schedule.push({
      month: m,
      label: `M${m}`,
      orders: Math.round(currentOrders),
      revenue: Math.round(revenue),
      grossProfit: Math.round(grossProfit),
      fixedCosts: Math.round(params.fixedCosts),
      netProfit: Math.round(netProfit),
      cumulativeNetProfit: Math.round(totalNetProfit),
    });
  }

  const m1 = schedule[0];
  const m12 = schedule[11];

  return {
    schedule,
    metrics: [
      { key: 'month1Revenue', label: 'Month 1 Starting Revenue', value: m1.revenue, format: 'currency' },
      { key: 'month12Revenue', label: 'Month 12 Projected Revenue', value: m12.revenue, format: 'currency' },
      {
        key: 'month12NetProfit',
        label: 'Month 12 Monthly Net Profit',
        value: m12.netProfit,
        format: 'currency',
        highlight: m12.netProfit >= 0 ? 'positive' : 'danger',
      },
      { key: 'annualRevenue', label: '12-Month Cumulative Revenue', value: Math.round(totalRevenue), format: 'currency' },
      {
        key: 'annualNetProfit',
        label: '12-Month Cumulative Net Profit',
        value: Math.round(totalNetProfit),
        format: 'currency',
        highlight: totalNetProfit >= 0 ? 'positive' : 'danger',
      },
      { key: 'netGrowthRate', label: 'Net Compound Rate (Growth - Churn)', value: round1(params.momGrowthPct - params.monthlyChurnPct), format: 'percent' },
    ],
  };
}

export function calculateRoasMetrics(params: {
  adRevenue: number;
  adSpend: number;
  grossMarginPct: number;
}): { metrics: FormattedMetricRow[]; warning?: string; isProfitable: boolean; roas: number; breakEvenRoas: number } {
  const spend = Math.max(0, params.adSpend);
  const rev = Math.max(0, params.adRevenue);
  const margin = Math.max(0, Math.min(100, params.grossMarginPct));
  const roas = spend > 0 ? rev / spend : 0;
  const roasPct = roas * 100;
  const breakEvenRoas = margin > 0 ? 100 / margin : Infinity;
  const grossProfitBeforeAds = rev * (margin / 100);
  const netProfitAfterAds = grossProfitBeforeAds - spend;
  const merPct = rev > 0 ? (spend / rev) * 100 : 0;
  const isProfitable = spend === 0 ? rev > 0 : roas >= breakEvenRoas && netProfitAfterAds >= 0;

  let warning: string | undefined;
  if (spend <= 0) {
    warning = 'Ad Spend must be greater than 0 to compute ROAS.';
  } else if (margin <= 0) {
    warning = 'Gross Profit Margin is 0%, so advertising cannot break even.';
  } else if (!isProfitable) {
    warning = `Losing money on ads: current ROAS (${roas.toFixed(2)}x) is below Break-Even ROAS (${breakEvenRoas.toFixed(2)}x).`;
  }

  return {
    warning,
    isProfitable,
    roas,
    breakEvenRoas,
    metrics: [
      { key: 'roasMultiplier', label: 'Return on Ad Spend (ROAS)', value: `${roas.toFixed(2)}x`, format: 'text', highlight: isProfitable ? 'positive' : 'danger' },
      { key: 'roasPct', label: 'ROAS Percentage', value: round1(roasPct), format: 'percent' },
      {
        key: 'breakEvenRoas',
        label: `Break-Even ROAS (${margin}% margin)`,
        value: Number.isFinite(breakEvenRoas) ? `${breakEvenRoas.toFixed(2)}x` : 'Unreachable',
        format: 'text',
      },
      {
        key: 'netProfitAfterAds',
        label: 'Net Profit After Ads & COGS',
        value: round2(netProfitAfterAds),
        format: 'currency',
        highlight: netProfitAfterAds >= 0 ? 'positive' : 'danger',
      },
      { key: 'merPct', label: 'Ad Spend % of Revenue (MER)', value: round1(merPct), format: 'percent' },
      { key: 'adSpend', label: 'Total Ad Spend', value: round2(spend), format: 'currency' },
      { key: 'adRevenue', label: 'Total Attributed Revenue', value: round2(rev), format: 'currency' },
    ],
  };
}

export const CHANNEL_CTR_BENCHMARKS: Record<string, { label: string; avgCtr: number }> = {
  google_search: { label: 'Google Search Ads (~3.17%)', avgCtr: 3.17 },
  meta_feed: { label: 'Meta / Instagram Feed (~0.90%)', avgCtr: 0.9 },
  google_display: { label: 'Google Display Network (~0.46%)', avgCtr: 0.46 },
  youtube_ads: { label: 'YouTube In-Stream Ads (~0.65%)', avgCtr: 0.65 },
  email: { label: 'Email Marketing (~2.60%)', avgCtr: 2.6 },
  linkedin: { label: 'LinkedIn Sponsored (~0.56%)', avgCtr: 0.56 },
};

export function calculateCtrMetrics(params: {
  clicks: number;
  impressions: number;
  benchmarkKey: string;
  targetCtrPct: number;
}): { metrics: FormattedMetricRow[]; warning?: string; ctrPct: number } {
  const clicks = Math.max(0, params.clicks);
  const impressions = Math.max(0, params.impressions);
  const ctr = impressions > 0 ? (clicks / impressions) * 100 : 0;
  const benchmark = CHANNEL_CTR_BENCHMARKS[params.benchmarkKey] || CHANNEL_CTR_BENCHMARKS.google_search;
  const deltaVsBench = ctr - benchmark.avgCtr;
  const clicksNeededForTarget = Math.ceil((impressions * Math.max(0, params.targetCtrPct)) / 100);

  let warning: string | undefined;
  if (impressions <= 0) {
    warning = 'Total Impressions must be greater than 0 to compute CTR.';
  } else if (clicks > impressions) {
    warning = 'Total Clicks exceed Total Impressions (CTR > 100%). Verify unique vs total click tracking.';
  }

  return {
    warning,
    ctrPct: ctr,
    metrics: [
      {
        key: 'ctrPct',
        label: 'Click-Through Rate (CTR)',
        value: round2(ctr),
        format: 'percent',
        highlight: deltaVsBench >= 0 && ctr <= 100 ? 'positive' : 'warning',
      },
      { key: 'totalClicks', label: 'Total Clicks Recorded', value: clicks, format: 'integer', unit: 'clicks' },
      { key: 'totalImpressions', label: 'Total Impressions Served', value: impressions, format: 'integer', unit: 'impressions' },
      {
        key: 'vsBenchmark',
        label: `vs ${benchmark.label.split(' (')[0]}`,
        value: `${deltaVsBench >= 0 ? '+' : ''}${deltaVsBench.toFixed(2)}%`,
        format: 'text',
        highlight: deltaVsBench >= 0 ? 'positive' : 'warning',
      },
      {
        key: 'clicksNeededForTarget',
        label: `Clicks Needed @ ${params.targetCtrPct}% Target CTR`,
        value: clicksNeededForTarget,
        format: 'integer',
        unit: 'clicks',
      },
    ],
  };
}

export function extractYouTubeVideoId(input: string): string {
  const raw = input.trim();
  if (!raw) return '';
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
  try {
    const url = new URL(raw.startsWith('http') ? raw : `https://${raw}`);
    const host = url.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const seg = url.pathname.split('/').filter(Boolean)[0] || '';
      return /^[a-zA-Z0-9_-]{11}$/.test(seg) ? seg : '';
    }
    if (host.includes('youtube.com') || host.includes('youtube-nocookie.com')) {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;
      const parts = url.pathname.split('/').filter(Boolean);
      const markerIdx = parts.findIndex((p) => ['shorts', 'embed', 'live', 'v'].includes(p));
      if (markerIdx !== -1 && parts[markerIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[markerIdx + 1])) {
        return parts[markerIdx + 1];
      }
    }
  } catch {
    const match = raw.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([a-zA-Z0-9_-]{11})/);
    if (match?.[1]) return match[1];
  }
  return '';
}

export function buildCategorizedHashtags(topic: string): {
  viralTags: string[];
  nicheTags: string[];
  communityTags: string[];
  lowCompTags: string[];
} {
  const words = topic
    .toLowerCase()
    .split(/[\s,;/]+/)
    .map((w) => w.replace(/[^a-z0-9]/g, ''))
    .filter((w) => w.length >= 2);
  const roots = words.length > 0 ? words : ['creator'];
  const joined = roots.join('');
  const primary = roots[0];
  const secondary = roots[1] || primary;

  const viralTags = Array.from(
    new Set([`#${joined}`, `#${primary}`, `#${secondary}`, `#${joined}2026`, `#${primary}viral`, `#trending${primary}`]),
  ).slice(0, 6);
  const nicheTags = Array.from(
    new Set([`#${primary}tips`, `#${primary}guide`, `#${primary}hacks`, `#${secondary}tips`, `#${joined}tutorial`, `#learn${primary}`]),
  ).slice(0, 6);
  const communityTags = Array.from(
    new Set([`#${primary}community`, `#${primary}creators`, `#${primary}daily`, `#${secondary}life`, `#${joined}hub`, `#creators2026`]),
  ).slice(0, 6);
  const lowCompTags = Array.from(
    new Set([`#${primary}forbeginners`, `#best${joined}`, `#${primary}workflow`, `#${secondary}strategy`, `#${primary}notes`]),
  ).slice(0, 5);

  return { viralTags, nicheTags, communityTags, lowCompTags };
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
