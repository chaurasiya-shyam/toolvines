import { describe, expect, test } from 'vitest';
import {
  buildCategorizedHashtags,
  calculateCtrMetrics,
  calculateFlipkartFees,
  calculateProfitForecast12m,
  calculateRoasMetrics,
  compareMarketplaces,
  extractYouTubeVideoId,
} from '@/lib/calculators/ecommerce-creator-math';
import {
  calculateAspectRatio,
  calculateBreakEven,
  calculateCpmMetrics,
  calculateRoiAndCagr,
} from '@/lib/calculators/ecommerce-creator-extended';
import { formatMetricValue } from '@/lib/calculators/metric-format';

describe('Ecommerce & Creator Math Engine', () => {
  test('Flipkart fees model fixed slabs, shipping tier, collection mode, 18% GST and return buffer', () => {
    const res = calculateFlipkartFees({
      sellingPrice: 800,
      productCost: 300,
      referralPct: 12,
      weightKg: 0.8,
      shippingTier: 'national',
      paymentMode: 'cod',
      returnRatePct: 10,
      gstOnFeesPct: 18,
    });
    expect(res.metrics.find((m) => m.key === 'fixedFee')?.value).toBe(45);
    expect(res.totalFeesWithGst).toBeGreaterThan(250);
    expect(res.netProfit).toBeLessThan(300);
  });

  test('Multi-Marketplace comparison evaluates 5 distinct platforms and marks best profit channel', () => {
    const cmp = compareMarketplaces({
      sellingPrice: 100,
      productCost: 30,
      weightLbs: 2,
      adCostPct: 5,
      referralPctOverride: 15,
    });
    expect(cmp.rows).toHaveLength(5);
    expect(cmp.rows.map((r) => r.channel)).toEqual([
      'Amazon (FBA)',
      'Flipkart',
      'Shopify Store',
      'eBay Store',
      'Etsy',
    ]);
    expect(cmp.rows.filter((r) => r.isBest)).toHaveLength(1);
  });

  test('Profit Forecast calculates real 12-month compounding trajectory using orders, margin & fixed costs', () => {
    const res = calculateProfitForecast12m({
      aov: 100,
      monthlyOrders: 50,
      grossMarginPct: 40,
      fixedCosts: 1000,
      momGrowthPct: 10,
      monthlyChurnPct: 0,
    });
    expect(res.schedule).toHaveLength(12);
    expect(res.schedule[0].revenue).toBe(5000);
    expect(res.schedule[0].netProfit).toBe(1000);
    expect(res.schedule[11].revenue).toBeGreaterThan(14000);
  });

  test('ROAS & Break-Even ROAS recalculate reactively and warn below break-even', () => {
    const losing = calculateRoasMetrics({ adRevenue: 3000, adSpend: 1000, grossMarginPct: 25 });
    expect(losing.roas).toBe(3);
    expect(losing.breakEvenRoas).toBe(4);
    expect(losing.isProfitable).toBe(false);
    expect(losing.warning).toContain('below Break-Even ROAS');

    const winning = calculateRoasMetrics({ adRevenue: 8000, adSpend: 1000, grossMarginPct: 50 });
    expect(winning.isProfitable).toBe(true);
    expect(winning.warning).toBeUndefined();
  });

  test('CTR formats clicks & impressions without currency symbol and warns when clicks > impressions', () => {
    const res = calculateCtrMetrics({ clicks: 300, impressions: 10000, benchmarkKey: 'google_search', targetCtrPct: 5 });
    expect(res.ctrPct).toBeCloseTo(3);
    const clicksRow = res.metrics.find((m) => m.key === 'totalClicks')!;
    expect(formatMetricValue(clicksRow, '₹')).toBe('300 clicks');

    const invalid = calculateCtrMetrics({ clicks: 500, impressions: 100, benchmarkKey: 'meta_feed', targetCtrPct: 2 });
    expect(invalid.warning).toContain('exceed');
  });

  test('Aspect ratio guards 0x0 and supports shorts/live/embed YouTube URL extraction', () => {
    const bad = calculateAspectRatio(0, 0);
    expect(bad.warning).toBeTruthy();
    expect(bad.ratioStr).toBe('Invalid');

    expect(extractYouTubeVideoId('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeVideoId('https://youtu.be/dQw4w9WgXcQ?t=10')).toBe('dQw4w9WgXcQ');
    expect(extractYouTubeVideoId('https://www.youtube.com/live/dQw4w9WgXcQ?feature=share')).toBe('dQw4w9WgXcQ');
  });

  test('Break-Even, ROI CAGR, 3-Way CPM, and Multi-word Hashtags work cleanly', () => {
    const be = calculateBreakEven({ fixedCosts: 1000, variableCost: 50, sellingPrice: 40, targetProfit: 500 });
    expect(be.warning).toContain('must exceed Variable Cost');

    const roi = calculateRoiAndCagr({ invested: 1000, returned: 4000, years: 2 });
    expect(roi.metrics.find((m) => m.key === 'cagr')?.value).toBe(100);

    const cpm = calculateCpmMetrics({ solveTarget: 'impressions', budget: 500, impressions: 0, targetCpm: 5 });
    expect(cpm.metrics.find((m) => m.key === 'impressions')?.value).toBe(100000);

    const tags = buildCategorizedHashtags('fitness motivation');
    expect(tags.viralTags).toContain('#fitness');
    expect(tags.viralTags).toContain('#motivation');
  });
});
