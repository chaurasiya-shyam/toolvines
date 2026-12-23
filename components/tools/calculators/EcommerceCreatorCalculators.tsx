'use client';

import { useRupeeDefaults } from '@/lib/hooks/useRupeeDefaults';
import { useMemo, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { RangeNumberField } from '@/components/tools/shared/RangeNumberField';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { getLocalCurrencySymbol, numberLocale } from '@/lib/currency-detection';
import { callAi, formatAiProviderLabel } from '@/lib/ai-service';
import { useAiSettings } from '@/hooks/useAiSettings';
import AiSettingsPanel from '@/components/tools/ai/AiSettingsPanel';
import { triggerDownload } from '@/lib/tool-utils';
import { buildMetricsCsvBlob, buildMetricsSummaryText, formatMetricValue, type FormattedMetricRow } from '@/lib/calculators/metric-format';
import {
  buildCategorizedHashtags,
  calculateCtrMetrics,
  calculateFlipkartFees,
  calculateProfitForecast12m,
  calculateRoasMetrics,
  CHANNEL_CTR_BENCHMARKS,
  compareMarketplaces,
  extractYouTubeVideoId,
  type CreatorNiche,
  type CreatorPlatform,
  type CpmSolveTarget,
  type DimUnitSystem,
  type FlipkartTier,
  type FulfillmentMode,
  type PaymentCollectionMode,
} from '@/lib/calculators/ecommerce-creator-math';
import {
  calculateAmazonFees,
  calculateAspectRatio,
  calculateBurnRate,
  calculateBreakEven,
  calculateCommission,
  calculateCpmMetrics,
  calculateEngagementMetrics,
  calculateInfluencerRates,
  calculateMarginAndShopify,
  calculateRoiAndCagr,
  calculateSellingPrice,
  calculateShippingEstimate,
} from '@/lib/calculators/ecommerce-creator-extended';
import { Sparkles, Download, RotateCcw, Plus, Trash2, Printer } from 'lucide-react';
import { triggerNavigationProgress } from '@/components/navigation-progress';

type EcommerceCreatorTab =
  | 'amazon-fee-calculator' | 'flipkart-fee-calculator' | 'shopify-profit-calculator' | 'product-margin-calculator'
  | 'break-even-calculator' | 'roi-calculator' | 'selling-price-calculator' | 'commission-calculator'
  | 'shipping-cost-calculator' | 'marketplace-fee-calculator' | 'youtube-thumbnail-downloader'
  | 'youtube-tag-generator' | 'youtube-title-generator' | 'instagram-engagement-calculator'
  | 'tiktok-engagement-calculator' | 'hashtag-generator' | 'thumbnail-aspect-ratio-calculator'
  | 'influencer-rate-calculator' | 'cpm-calculator' | 'burn-rate-calculator' | 'profit-forecast-calculator'
  | 'invoice-generator' | 'quote-generator' | 'ctr-calculator' | 'roas-calculator';

interface InvoiceLineItem {
  id: number;
  desc: string;
  qty: number;
  rate: number;
}

const FLIPKART_CATEGORIES: Array<{ label: string; pct: number }> = [
  { label: 'Electronics (6%)', pct: 6 },
  { label: 'Books & Media (10%)', pct: 10 },
  { label: 'Beauty & Personal (14%)', pct: 14 },
  { label: 'Apparel & Fashion (18%)', pct: 18 },
];

const AMAZON_CATEGORIES: Array<{ label: string; pct: number }> = [
  { label: 'Electronics (8%)', pct: 8 },
  { label: 'Home & Kitchen (15%)', pct: 15 },
  { label: 'Beauty (15%)', pct: 15 },
  { label: 'Apparel (17%)', pct: 17 },
];

const SHOPIFY_PLANS: Array<{ label: string; pct: number; fixed: number }> = [
  { label: 'Basic (2.9% + 0.30)', pct: 2.9, fixed: 0.3 },
  { label: 'Shopify (2.6% + 0.30)', pct: 2.6, fixed: 0.3 },
  { label: 'Advanced (2.4% + 0.30)', pct: 2.4, fixed: 0.3 },
  { label: 'India Razorpay (2.0%)', pct: 2.0, fixed: 0 },
];

function MiniSvgChart({
  title,
  seriesA,
  seriesB,
  labelA,
  labelB,
  labels,
}: {
  title: string;
  seriesA: number[];
  seriesB: number[];
  labelA: string;
  labelB: string;
  labels: string[];
}) {
  const allVals = [...seriesA, ...seriesB, 0];
  const minVal = Math.min(...allVals);
  const maxVal = Math.max(...allVals, 1);
  const range = Math.max(1, maxVal - minVal);
  const w = 360;
  const h = 130;
  const padX = 16;
  const padY = 14;
  const toX = (i: number) => padX + (i / Math.max(1, seriesA.length - 1)) * (w - padX * 2);
  const toY = (v: number) => h - padY - ((v - minVal) / range) * (h - padY * 2);
  const polyA = seriesA.map((v, i) => `${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join(' ');
  const polyB = seriesB.map((v, i) => `${toX(i).toFixed(1)},${toY(v).toFixed(1)}`).join(' ');

  return (
    <div className="rounded-xl border border-indigo-100 dark:border-indigo-900/50 bg-white dark:bg-slate-900 p-3.5 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-200">
        <span>{title}</span>
        <div className="flex items-center gap-3 text-[10px]">
          <span className="flex items-center gap-1 text-indigo-600 dark:text-indigo-400">
            <span className="h-2 w-2 rounded-full bg-indigo-500" /> {labelA}
          </span>
          <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> {labelB}
          </span>
        </div>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-32 overflow-visible" role="img" aria-label={title}>
        <line x1={padX} y1={toY(0)} x2={w - padX} y2={toY(0)} stroke="#cbd5e1" strokeDasharray="3 3" strokeWidth="1" />
        <polyline fill="none" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={polyA} />
        <polyline fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={polyB} />
        {seriesA.map((v, i) => (
          <circle key={`a-${i}`} cx={toX(i)} cy={toY(v)} r="2.8" fill="#6366f1" />
        ))}
        {seriesB.map((v, i) => (
          <circle key={`b-${i}`} cx={toX(i)} cy={toY(v)} r="2.8" fill="#10b981" />
        ))}
      </svg>
      <div className="flex justify-between text-[10px] text-slate-400 font-mono">
        <span>{labels[0]}</span>
        <span>{labels[Math.floor(labels.length / 2)]}</span>
        <span>{labels[labels.length - 1]}</span>
      </div>
    </div>
  );
}

export default function EcommerceCreatorCalculators({ tool }: ToolRendererProps) {
  const [prevToolId, setPrevToolId] = useState(tool?.id);
  const [activeTab, setActiveTab] = useState<EcommerceCreatorTab>(() => (tool?.id as EcommerceCreatorTab) || 'amazon-fee-calculator');
  const router = useRouter();
  const settings = useAiSettings();

  const currencySymbol = useSyncExternalStore(
    () => () => {},
    () => getLocalCurrencySymbol(),
    () => '₹'
  );

  // AI State
  const [nicheTopic, setNicheTopic] = useState<string>('tech reviews');
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiOutput, setAiOutput] = useState('');
  const [aiProviderLabel, setAiProviderLabel] = useState('');
  const [aiError, setAiError] = useState('');

  if (tool?.id && tool.id !== prevToolId) {
    setPrevToolId(tool.id);
    setActiveTab(tool.id as EcommerceCreatorTab);
    setAiOutput('');
    setAiError('');
  }

  // E-Commerce / Marketplace Inputs
  const [sellingPrice, setSellingPrice] = useState<number>(599);
  const [productCost, setProductCost] = useState<number>(220);
  const [referralFeePct, setReferralFeePct] = useState<number>(15);
  const [shippingWeight, setShippingWeight] = useState<number>(1.2);
  const [storageFee, setStorageFee] = useState<number>(1.5);
  const [fulfillmentMode, setFulfillmentMode] = useState<FulfillmentMode>('fba');
  const [flipkartTier, setFlipkartTier] = useState<FlipkartTier>('national');
  const [paymentMode, setPaymentMode] = useState<PaymentCollectionMode>('prepaid');
  const [returnRatePct, setReturnRatePct] = useState<number>(5);
  const [gstOnFeesPct, setGstOnFeesPct] = useState<number>(18);
  const [adCostPct, setAdCostPct] = useState<number>(10);
  const [gatewayPct, setGatewayPct] = useState<number>(2.9);
  const [gatewayFixed, setGatewayFixed] = useState<number>(0.3);
  const [discountPct, setDiscountPct] = useState<number>(0);
  const [extraShippingOrAdCost, setExtraShippingOrAdCost] = useState<number>(0);
  const [pricingMode, setPricingMode] = useState<'margin' | 'markup'>('margin');
  const [targetMarginPct, setTargetMarginPct] = useState<number>(40);
  const [feePassThroughPct, setFeePassThroughPct] = useState<number>(3);

  // Break-Even, ROI, Commission, Shipping
  const [fixedCosts, setFixedCosts] = useState<number>(5000);
  const [variableCost, setVariableCost] = useState<number>(20);
  const [targetProfit, setTargetProfit] = useState<number>(2500);
  const [investmentAmt, setInvestmentAmt] = useState<number>(10000);
  const [returnAmt, setReturnAmt] = useState<number>(15500);
  const [roiYears, setRoiYears] = useState<number>(2);
  const [commissionPct, setCommissionPct] = useState<number>(10);
  const [baseSalary, setBaseSalary] = useState<number>(0);
  const [dimUnitSystem, setDimUnitSystem] = useState<DimUnitSystem>('imperial');
  const [dimDivisor, setDimDivisor] = useState<number>(139);
  const [packageLength, setPackageLength] = useState<number>(12);
  const [packageWidth, setPackageWidth] = useState<number>(8);
  const [packageHeight, setPackageHeight] = useState<number>(6);
  const [flatShippingCost, setFlatShippingCost] = useState<number>(5.5);
  const [perWeightRate, setPerWeightRate] = useState<number>(1.25);

  // Marketing (CPM / CTR / ROAS / Burn / Forecast)
  const [cpmSolveTarget, setCpmSolveTarget] = useState<CpmSolveTarget>('cpm');
  const [cpmBudget, setCpmBudget] = useState<number>(500);
  const [targetCpmVal, setTargetCpmVal] = useState<number>(5);
  const [impressionsCount, setImpressionsCount] = useState<number>(100000);
  const [clicksCount, setClicksCount] = useState<number>(2000);
  const [ctrBenchmarkKey, setCtrBenchmarkKey] = useState<string>('google_search');
  const [targetCtrPct, setTargetCtrPct] = useState<number>(3.5);
  const [adRevenue, setAdRevenue] = useState<number>(5000);
  const [adSpend, setAdSpend] = useState<number>(1000);
  const [roasMarginPct, setRoasMarginPct] = useState<number>(50);
  const [startingCash, setStartingCash] = useState<number>(50000);
  const [endingCash, setEndingCash] = useState<number>(35000);
  const [burnMonths, setBurnMonths] = useState<number>(3);
  const [monthlyRevInflow, setMonthlyRevInflow] = useState<number>(0);
  const [monthlyOrders, setMonthlyOrders] = useState<number>(120);
  const [forecastMarginPct, setForecastMarginPct] = useState<number>(35);
  const [momGrowthPct, setMomGrowthPct] = useState<number>(8);
  const [monthlyChurnPct, setMonthlyChurnPct] = useState<number>(2);

  // Creator & Video Metrics
  const [followersCount, setFollowersCount] = useState<number>(50000);
  const [likesCount, setLikesCount] = useState<number>(2500);
  const [commentsCount, setCommentsCount] = useState<number>(150);
  const [sharesCount, setSharesCount] = useState<number>(75);
  const [viewsCount, setViewsCount] = useState<number>(45000);
  const [creatorPlatform, setCreatorPlatform] = useState<CreatorPlatform>('instagram');
  const [creatorNiche, setCreatorNiche] = useState<CreatorNiche>('tech');
  const [includeUsageRights, setIncludeUsageRights] = useState<boolean>(false);
  const [ytUrl, setYtUrl] = useState<string>('');
  const [aspectWidth, setAspectWidth] = useState<number>(1920);
  const [aspectHeight, setAspectHeight] = useState<number>(1080);

  // Invoice / Quote Generator (Multi-line items)
  const [senderName, setSenderName] = useState<string>('');
  const [clientName, setClientName] = useState<string>('');
  const [invoiceNumber, setInvoiceNumber] = useState<string>('');
  const [issueDate, setIssueDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });
  const [lineItems, setLineItems] = useState<InvoiceLineItem[]>([{ id: 1, desc: 'Software Architecture & UI UX Design', qty: 10, rate: 120 }]);
  const [nextLineId, setNextLineId] = useState<number>(2);
  const [invoiceTaxPct, setInvoiceTaxPct] = useState<number>(10);
  const [invoiceDiscountPct, setInvoiceDiscountPct] = useState<number>(0);

  useRupeeDefaults(() => {
    setStorageFee(20);
    setGatewayPct(2);
    setGatewayFixed(0);
    setShippingWeight(0.5);
    setFixedCosts(100000);
    setVariableCost(220);
    setTargetProfit(50000);
    setInvestmentAmt(100000);
    setReturnAmt(155000);
    setDimUnitSystem('metric');
    setDimDivisor(5000);
    setPackageLength(30);
    setPackageWidth(20);
    setPackageHeight(15);
    setFlatShippingCost(45);
    setPerWeightRate(30);
    setCpmBudget(10000);
    setTargetCpmVal(100);
    setAdRevenue(100000);
    setAdSpend(25000);
    setStartingCash(5000000);
    setEndingCash(3500000);
    setInvoiceTaxPct(18);
    setLineItems((items) => (items.length === 1 && items[0].rate === 120 ? [{ ...items[0], rate: 1500 }] : items));
  });

  const loadInvoiceExample = () => {
    setSenderName('Acme Digital Studio Ltd');
    setClientName('Global Ventures Inc.');
    setInvoiceNumber(activeTab === 'quote-generator' ? 'QT-2026-104' : 'INV-2026-104');
    setLineItems([
      { id: 1, desc: 'Product Strategy & UX Audit', qty: 8, rate: 150 },
      { id: 2, desc: 'Full-Stack Implementation', qty: 20, rate: 120 },
    ]);
    setNextLineId(3);
    setInvoiceTaxPct(18);
    setInvoiceDiscountPct(5);
  };

  const clearInvoiceInputs = () => {
    setSenderName('');
    setClientName('');
    setInvoiceNumber('');
    setLineItems([{ id: nextLineId, desc: '', qty: 1, rate: 0 }]);
    setNextLineId((n) => n + 1);
    setInvoiceTaxPct(0);
    setInvoiceDiscountPct(0);
  };

  const generateAiContent = async () => {
    if (!nicheTopic.trim()) return;
    setIsGenerating(true);
    setAiError('');
    setAiOutput('');

    const getLocalFallback = () => {
      const clean = nicheTopic.trim() || 'tech';
      if (activeTab === 'youtube-tag-generator') {
        return [`${clean}`, `${clean} 2026`, `${clean} tutorial`, `best ${clean}`, `${clean} review`, `${clean} guide`, `${clean} tips`, `how to ${clean}`].join(', ');
      }
      if (activeTab === 'youtube-title-generator') {
        return [
          `Mastering ${clean}: Complete 2026 Guide`,
          `10 ${clean} Mistakes Costing You Growth`,
          `How I Optimized ${clean} Step-by-Step`,
          `${clean} Breakdown: Beginner to Pro`,
        ].join('\n');
      }
      const { viralTags, nicheTags, communityTags } = buildCategorizedHashtags(clean);
      return [...viralTags, ...nicheTags, ...communityTags].join(' ');
    };

    if (settings.hasAiSupport) {
      try {
        const sysPrompt =
          activeTab === 'youtube-tag-generator'
            ? 'Generate high-ranking comma-separated YouTube SEO tags (no # symbols, under 500 characters total).'
            : activeTab === 'youtube-title-generator'
              ? 'Generate 4 high-CTR YouTube titles (SEO, Listicle, How-To, Case Study) under 70 chars each.'
              : 'Generate categorized hashtags for social media discovery.';
        const res = await callAi({
          apiKey: settings.effectiveApiKey || undefined,
          model: settings.model,
          temperature: settings.temperature,
          systemPrompt: sysPrompt,
          userPrompt: `Topic: ${nicheTopic}`,
          mode: 'generate',
          tool: activeTab,
        });
        setAiOutput(res.text);
        setAiProviderLabel(formatAiProviderLabel(res));
        settings.updateQuotaRemaining(res.quotaRemaining);
      } catch (err: unknown) {
        setAiOutput(getLocalFallback());
        setAiProviderLabel('Offline Template Fallback');
        setAiError(`AI request unavailable (${err instanceof Error ? err.message : 'network error'}). Showing local template instead.`);
      } finally {
        setIsGenerating(false);
      }
    } else {
      setTimeout(() => {
        setIsGenerating(false);
        setAiProviderLabel('Offline Template Fallback');
        setAiOutput(getLocalFallback());
      }, 120);
    }
  };

  const isRupee = currencySymbol === '₹';
  const money = (amount: number) =>
    amount.toLocaleString(numberLocale(currencySymbol), { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  // Compute Structured Results
  const computed = useMemo(() => {
    switch (activeTab) {
      case 'flipkart-fee-calculator':
        return calculateFlipkartFees({
          sellingPrice,
          productCost,
          referralPct: referralFeePct,
          weightKg: shippingWeight,
          shippingTier: flipkartTier,
          paymentMode,
          returnRatePct,
          gstOnFeesPct,
        });
      case 'marketplace-fee-calculator':
        return compareMarketplaces({
          sellingPrice,
          productCost,
          weightLbs: isRupee ? shippingWeight / 0.4536 : shippingWeight,
          rupees: isRupee,
          adCostPct,
          referralPctOverride: referralFeePct,
        });
      case 'amazon-fee-calculator':
        return calculateAmazonFees({
          sellingPrice,
          productCost,
          referralPct: referralFeePct,
          shippingWeightLbs: isRupee ? shippingWeight / 0.4536 : shippingWeight,
          rupees: isRupee,
          storageFee,
          fulfillmentMode,
          adCostPct,
          taxPct: gstOnFeesPct,
        });
      case 'shopify-profit-calculator':
      case 'product-margin-calculator':
        return calculateMarginAndShopify({
          isShopify: activeTab === 'shopify-profit-calculator',
          sellingPrice,
          productCost,
          discountPct,
          gatewayPct,
          gatewayFixed,
          shippingAndAdCost: extraShippingOrAdCost,
          taxPct: gstOnFeesPct,
        });
      case 'selling-price-calculator':
        return calculateSellingPrice({
          productCost,
          targetPct: targetMarginPct,
          pricingMode,
          feePassThroughPct,
          taxPct: gstOnFeesPct,
        });
      case 'break-even-calculator':
        return calculateBreakEven({ fixedCosts, variableCost, sellingPrice, targetProfit });
      case 'roi-calculator':
        return calculateRoiAndCagr({ invested: investmentAmt, returned: returnAmt, years: roiYears });
      case 'commission-calculator':
        return calculateCommission({ dealValue: sellingPrice, commissionPct, baseSalary, taxPct: gstOnFeesPct });
      case 'shipping-cost-calculator':
        return calculateShippingEstimate({
          unitSystem: dimUnitSystem,
          weight: shippingWeight,
          length: packageLength,
          width: packageWidth,
          height: packageHeight,
          divisor: dimDivisor,
          baseRate: flatShippingCost,
          perUnitRate: perWeightRate,
        });
      case 'roas-calculator':
        return calculateRoasMetrics({ adRevenue, adSpend, grossMarginPct: roasMarginPct });
      case 'ctr-calculator':
        return calculateCtrMetrics({
          clicks: clicksCount,
          impressions: impressionsCount,
          benchmarkKey: ctrBenchmarkKey,
          targetCtrPct,
        });
      case 'cpm-calculator':
        return calculateCpmMetrics({
          solveTarget: cpmSolveTarget,
          budget: cpmBudget,
          impressions: impressionsCount,
          targetCpm: targetCpmVal,
        });
      case 'burn-rate-calculator':
        return calculateBurnRate({ startingCash, endingCash, months: burnMonths, monthlyRevenueInflow: monthlyRevInflow });
      case 'profit-forecast-calculator':
        return calculateProfitForecast12m({
          aov: sellingPrice,
          monthlyOrders,
          grossMarginPct: forecastMarginPct,
          fixedCosts,
          momGrowthPct,
          monthlyChurnPct,
        });
      case 'influencer-rate-calculator':
        return calculateInfluencerRates({
          followers: followersCount,
          likes: likesCount,
          comments: commentsCount,
          shares: sharesCount,
          platform: creatorPlatform,
          niche: creatorNiche,
          includeUsageRights,
          currencySymbol,
        });
      case 'instagram-engagement-calculator':
      case 'tiktok-engagement-calculator':
        return calculateEngagementMetrics({
          platform: activeTab === 'tiktok-engagement-calculator' ? 'tiktok' : 'instagram',
          followers: followersCount,
          likes: likesCount,
          comments: commentsCount,
          shares: sharesCount,
          views: viewsCount,
          currencySymbol,
        });
      case 'thumbnail-aspect-ratio-calculator':
        return calculateAspectRatio(aspectWidth, aspectHeight);
      default:
        return { metrics: [] as FormattedMetricRow[] };
    }
  }, [
    activeTab,
    currencySymbol,
    isRupee,
    sellingPrice,
    productCost,
    referralFeePct,
    shippingWeight,
    flipkartTier,
    paymentMode,
    returnRatePct,
    gstOnFeesPct,
    adCostPct,
    storageFee,
    fulfillmentMode,
    discountPct,
    gatewayPct,
    gatewayFixed,
    extraShippingOrAdCost,
    pricingMode,
    targetMarginPct,
    feePassThroughPct,
    fixedCosts,
    variableCost,
    targetProfit,
    investmentAmt,
    returnAmt,
    roiYears,
    commissionPct,
    baseSalary,
    dimUnitSystem,
    packageLength,
    packageWidth,
    packageHeight,
    dimDivisor,
    flatShippingCost,
    perWeightRate,
    adRevenue,
    adSpend,
    roasMarginPct,
    clicksCount,
    impressionsCount,
    ctrBenchmarkKey,
    targetCtrPct,
    cpmSolveTarget,
    cpmBudget,
    targetCpmVal,
    startingCash,
    endingCash,
    burnMonths,
    monthlyRevInflow,
    monthlyOrders,
    forecastMarginPct,
    momGrowthPct,
    monthlyChurnPct,
    followersCount,
    likesCount,
    commentsCount,
    sharesCount,
    creatorPlatform,
    creatorNiche,
    includeUsageRights,
    viewsCount,
    aspectWidth,
    aspectHeight,
  ]);

  // Creator non-numeric tabs
  const ytVideoId = useMemo(() => (activeTab === 'youtube-thumbnail-downloader' ? extractYouTubeVideoId(ytUrl) : ''), [activeTab, ytUrl]);
  const hashtagBuckets = useMemo(() => buildCategorizedHashtags(nicheTopic), [nicheTopic]);
  const youtubeTagsList = useMemo(() => {
    const clean = nicheTopic.trim() || 'tech reviews';
    const words = clean.split(/\s+/).filter(Boolean);
    const root = words.slice(0, 3).join(' ');
    return [`${root}`, `${root} tutorial`, `${root} review`, `best ${root}`, `${root} tips`, `${root} 2026`, `how to ${root}`, `${words[0] || root} guide`];
  }, [nicheTopic]);
  const youtubeTitles = useMemo(() => {
    const clean = nicheTopic.trim() || 'Next.js Performance';
    return [
      { kind: 'SEO Optimal', title: `Mastering ${clean}: Complete 2026 Guide`, color: 'indigo' },
      { kind: 'Curiosity / Click', title: `I Tested Everything in ${clean} — Here Is What Actually Worked`, color: 'rose' },
      { kind: 'Listicle', title: `7 ${clean} Mistakes Slowing You Down in 2026`, color: 'amber' },
      { kind: 'How-To', title: `How to Master ${clean} Step-by-Step`, color: 'emerald' },
    ];
  }, [nicheTopic]);

  // Invoice / Quote Totals
  const invoiceSummary = useMemo(() => {
    const rawSub = lineItems.reduce((sum, item) => sum + Math.max(0, item.qty) * Math.max(0, item.rate), 0);
    const discAmt = rawSub * (Math.max(0, invoiceDiscountPct) / 100);
    const netSub = rawSub - discAmt;
    const taxAmt = netSub * (Math.max(0, invoiceTaxPct) / 100);
    const grandTotal = netSub + taxAmt;
    return { rawSub, discAmt, netSub, taxAmt, grandTotal };
  }, [lineItems, invoiceDiscountPct, invoiceTaxPct]);

  const ECOMMERCE_TABS: Array<[EcommerceCreatorTab, string]> = useMemo(() => [
    ['amazon-fee-calculator', '📦 Amazon FBA'],
    ['flipkart-fee-calculator', '🛍️ Flipkart'],
    ['marketplace-fee-calculator', '⚖️ Multi-Channel'],
    ['shopify-profit-calculator', '🛒 Shopify'],
    ['product-margin-calculator', '🏷️ Margin'],
    ['selling-price-calculator', '💲 Price Target'],
    ['break-even-calculator', '📈 Break-Even'],
    ['roi-calculator', '💸 ROI & CAGR'],
    ['commission-calculator', '🤝 Commission'],
    ['shipping-cost-calculator', '🚚 DIM Shipping'],
  ], []);

  const CREATOR_TABS: Array<[EcommerceCreatorTab, string]> = useMemo(() => [
    ['youtube-thumbnail-downloader', '📺 YT Thumbnail'],
    ['youtube-tag-generator', '🏷️ YT Tags'],
    ['youtube-title-generator', '📝 YT Titles'],
    ['instagram-engagement-calculator', '📸 IG Engagement'],
    ['tiktok-engagement-calculator', '🎵 TikTok Eng.'],
    ['hashtag-generator', '#️⃣ Hashtags'],
    ['thumbnail-aspect-ratio-calculator', '📐 Aspect Ratio'],
    ['influencer-rate-calculator', '🌟 Sponsor Rate'],
    ['cpm-calculator', '📊 CPM'],
    ['ctr-calculator', '🎯 CTR'],
    ['roas-calculator', '📈 ROAS'],
  ], []);

  const BUSINESS_TABS: Array<[EcommerceCreatorTab, string]> = useMemo(() => [
    ['burn-rate-calculator', '🔥 Burn & Runway'],
    ['profit-forecast-calculator', '📈 12M Forecast'],
    ['invoice-generator', '📄 Invoice PDF'],
    ['quote-generator', '📝 Quote PDF'],
  ], []);

  const { visibleTabs, hubTitle, gridClass } = useMemo(() => {
    if (ECOMMERCE_TABS.some(([id]) => id === activeTab)) {
      return { visibleTabs: ECOMMERCE_TABS, hubTitle: 'E-Commerce & Seller Finance Suite', gridClass: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5' };
    }
    if (CREATOR_TABS.some(([id]) => id === activeTab)) {
      return { visibleTabs: CREATOR_TABS, hubTitle: 'Creator Growth & Paid Ad Tools', gridClass: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4' };
    }
    return { visibleTabs: BUSINESS_TABS, hubTitle: 'Startup Finance & Billing Tools', gridClass: 'grid-cols-2 sm:grid-cols-4' };
  }, [activeTab, ECOMMERCE_TABS, CREATOR_TABS, BUSINESS_TABS]);

  const metricsList: FormattedMetricRow[] = 'metrics' in computed ? computed.metrics : [];

  const copyText = useMemo(() => {
    if (activeTab === 'youtube-tag-generator') return youtubeTagsList.join(', ');
    if (activeTab === 'youtube-title-generator') return youtubeTitles.map((t) => `${t.kind}: ${t.title}`).join('\n');
    if (activeTab === 'hashtag-generator') {
      return [...hashtagBuckets.viralTags, ...hashtagBuckets.nicheTags, ...hashtagBuckets.communityTags, ...hashtagBuckets.lowCompTags].join(' ');
    }
    if (activeTab === 'youtube-thumbnail-downloader') {
      return ytVideoId ? `Video ID: ${ytVideoId}\nMaxRes: https://img.youtube.com/vi/${ytVideoId}/maxresdefault.jpg` : 'No video URL entered';
    }
    if (activeTab === 'invoice-generator' || activeTab === 'quote-generator') {
      const docType = activeTab === 'quote-generator' ? 'QUOTATION' : 'INVOICE';
      const defaultNum = activeTab === 'quote-generator' ? 'QT-2026-001' : 'INV-2026-001';
      return `${docType} #${invoiceNumber || defaultNum}\nFrom: ${senderName || 'Your Business'}\nTo: ${clientName || 'Client'}\nIssue Date: ${issueDate} | Due: ${dueDate}\n\n${lineItems.map((i) => `- ${i.desc || 'Item'} x${i.qty} @ ${currencySymbol}${i.rate}`).join('\n')}\nTotal: ${currencySymbol}${money(invoiceSummary.grandTotal)}`;
    }
    return buildMetricsSummaryText(tool?.name || activeTab, metricsList, currencySymbol);
  }, [
    activeTab,
    youtubeTagsList,
    youtubeTitles,
    hashtagBuckets,
    ytVideoId,
    invoiceNumber,
    senderName,
    clientName,
    issueDate,
    dueDate,
    lineItems,
    currencySymbol,
    invoiceSummary.grandTotal,
    tool?.name,
    metricsList,
  ]);

  const handleDownloadThumbnail = async (url: string, suffix: string) => {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('Image unavailable');
      const blob = await res.blob();
      triggerDownload(blob, `yt-thumbnail-${ytVideoId}-${suffix}.jpg`);
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{hubTitle}</span>
        </div>
        <div className={`grid ${gridClass} gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800/70 rounded-2xl`}>
          {visibleTabs.map(([tab, label]) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                triggerNavigationProgress('Opening...');
                router.push('/tools/' + tab);
              }}
              className={`py-2 px-2 text-center text-xs font-bold rounded-xl transition-all cursor-pointer ${
                activeTab === tab
                  ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-slate-700/50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {['hashtag-generator', 'youtube-tag-generator', 'youtube-title-generator'].includes(activeTab) && (
        <AiSettingsPanel settings={settings} />
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel */}
        <div className="lg:col-span-6 space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-3">
            Calculator Inputs
          </h3>

          <div className="space-y-4">
            {/* Shared E-Commerce Selling Price + COGS (excluded cleanly from Invoice/Quote!) */}
            {['amazon-fee-calculator', 'flipkart-fee-calculator', 'marketplace-fee-calculator', 'shopify-profit-calculator', 'product-margin-calculator', 'selling-price-calculator', 'commission-calculator'].includes(activeTab) && (
              <>
                {activeTab !== 'selling-price-calculator' && (
                  <RangeNumberField
                    id="selling-price-input"
                    label={activeTab === 'commission-calculator' ? `Deal / Contract Value (${currencySymbol})` : `Selling Price (${currencySymbol})`}
                    value={sellingPrice}
                    onChange={setSellingPrice}
                    min={0}
                    sliderMax={10000}
                    step={5}
                    prefix={currencySymbol}
                  />
                )}
                {activeTab !== 'commission-calculator' && (
                  <RangeNumberField
                    id="product-cost-input"
                    label={`Product Cost / COGS (${currencySymbol})`}
                    value={productCost}
                    onChange={setProductCost}
                    min={0}
                    sliderMax={5000}
                    step={5}
                    prefix={currencySymbol}
                  />
                )}
              </>
            )}

            {/* Amazon & Multi-Marketplace */}
            {['amazon-fee-calculator', 'marketplace-fee-calculator'].includes(activeTab) && (
              <>
                <RangeNumberField
                  id="referral-fee-input"
                  label="Category Referral Fee (%)"
                  value={referralFeePct}
                  onChange={setReferralFeePct}
                  min={1}
                  max={50}
                  sliderMax={40}
                  step={0.5}
                  suffix="%"
                  presets={AMAZON_CATEGORIES.map((c) => ({ label: c.label, value: c.pct }))}
                />
                <RangeNumberField
                  id="marketplace-weight-input"
                  label={`Shipping Weight (${isRupee ? 'kg' : 'lbs'})`}
                  value={shippingWeight}
                  onChange={setShippingWeight}
                  min={0.1}
                  sliderMax={50}
                  step={0.25}
                  suffix={isRupee ? 'kg' : 'lbs'}
                />
                <RangeNumberField
                  id="ad-cost-pct-input"
                  label="PPC / Ad Cost (% of Price)"
                  value={adCostPct}
                  onChange={setAdCostPct}
                  min={0}
                  max={60}
                  sliderMax={40}
                  step={1}
                  suffix="%"
                />
                {activeTab === 'amazon-fee-calculator' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="fulfillment-mode-select" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                        Fulfillment Mode
                      </label>
                      <select
                        id="fulfillment-mode-select"
                        value={fulfillmentMode}
                        onChange={(e) => setFulfillmentMode(e.target.value as FulfillmentMode)}
                        className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2"
                      >
                        <option value="fba">Amazon FBA</option>
                        <option value="fbm">FBM (Self-Ship)</option>
                      </select>
                    </div>
                    <RangeNumberField
                      id="storage-fee-input"
                      label="Storage Fee / Unit"
                      value={storageFee}
                      onChange={setStorageFee}
                      min={0}
                      sliderMax={25}
                      step={0.25}
                      prefix={currencySymbol}
                    />
                  </div>
                )}
              </>
            )}

            {/* Flipkart Seller Fee Inputs (Previously Broken/Empty!) */}
            {activeTab === 'flipkart-fee-calculator' && (
              <>
                <RangeNumberField
                  id="flipkart-referral-input"
                  label="Flipkart Category Commission (%)"
                  value={referralFeePct}
                  onChange={setReferralFeePct}
                  min={1}
                  max={45}
                  sliderMax={35}
                  step={0.5}
                  suffix="%"
                  presets={FLIPKART_CATEGORIES.map((c) => ({ label: c.label, value: c.pct }))}
                />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="flipkart-tier-select" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Shipping Zone Tier
                    </label>
                    <select
                      id="flipkart-tier-select"
                      value={flipkartTier}
                      onChange={(e) => setFlipkartTier(e.target.value as FlipkartTier)}
                      className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2"
                    >
                      <option value="local">Local (Intracity)</option>
                      <option value="zonal">Zonal (Regional)</option>
                      <option value="national">National</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="flipkart-payment-select" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Collection Mode
                    </label>
                    <select
                      id="flipkart-payment-select"
                      value={paymentMode}
                      onChange={(e) => setPaymentMode(e.target.value as PaymentCollectionMode)}
                      className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2"
                    >
                      <option value="prepaid">Prepaid (2%)</option>
                      <option value="cod">Cash on Delivery</option>
                    </select>
                  </div>
                </div>
                <RangeNumberField
                  id="flipkart-weight-input"
                  label="Package Weight (kg)"
                  value={shippingWeight}
                  onChange={setShippingWeight}
                  min={0.1}
                  sliderMax={10}
                  step={0.1}
                  suffix="kg"
                />
                <div className="grid grid-cols-2 gap-3">
                  <RangeNumberField id="flipkart-gst-input" label="GST on Fees (%)" value={gstOnFeesPct} onChange={setGstOnFeesPct} min={0} max={28} sliderMax={28} suffix="%" />
                  <RangeNumberField id="flipkart-return-input" label="Return / RTO (%)" value={returnRatePct} onChange={setReturnRatePct} min={0} max={50} sliderMax={35} suffix="%" />
                </div>
              </>
            )}

            {/* Shopify & Product Margin */}
            {['shopify-profit-calculator', 'product-margin-calculator'].includes(activeTab) && (
              <>
                {activeTab === 'shopify-profit-calculator' && (
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold text-slate-500">Shopify Plan Payment Gateway Preset</span>
                    <div className="flex flex-wrap gap-1.5">
                      {SHOPIFY_PLANS.map((plan) => (
                        <button
                          key={plan.label}
                          type="button"
                          onClick={() => {
                            setGatewayPct(plan.pct);
                            setGatewayFixed(plan.fixed);
                          }}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                            gatewayPct === plan.pct
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                        >
                          {plan.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <RangeNumberField id="margin-discount-input" label="Discount (%)" value={discountPct} onChange={setDiscountPct} min={0} max={90} sliderMax={50} suffix="%" />
                  <RangeNumberField id="margin-tax-input" label="Included Tax (%)" value={gstOnFeesPct} onChange={setGstOnFeesPct} min={0} max={40} sliderMax={30} suffix="%" />
                </div>
                <RangeNumberField
                  id="extra-landed-input"
                  label={`Shipping / Packaging / Ad Cost (${currencySymbol})`}
                  value={extraShippingOrAdCost}
                  onChange={setExtraShippingOrAdCost}
                  min={0}
                  sliderMax={1000}
                  step={1}
                  prefix={currencySymbol}
                />
              </>
            )}

            {/* Selling Price Target */}
            {activeTab === 'selling-price-calculator' && (
              <>
                <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  {(['margin', 'markup'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPricingMode(m)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                        pricingMode === m ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Target {m} %
                    </button>
                  ))}
                </div>
                <RangeNumberField id="target-margin-input" label={`Target ${pricingMode === 'margin' ? 'Margin' : 'Markup'} (%)`} value={targetMarginPct} onChange={setTargetMarginPct} min={1} max={pricingMode === 'margin' ? 95 : 500} sliderMax={95} suffix="%" />
                <div className="grid grid-cols-2 gap-3">
                  <RangeNumberField id="gateway-pass-input" label="Platform / Gateway Fee (%)" value={feePassThroughPct} onChange={setFeePassThroughPct} min={0} max={40} sliderMax={25} step={0.5} suffix="%" />
                  <RangeNumberField id="sticker-tax-input" label="Add Sales Tax / GST (%)" value={gstOnFeesPct} onChange={setGstOnFeesPct} min={0} max={30} sliderMax={28} suffix="%" />
                </div>
              </>
            )}

            {/* Commission */}
            {activeTab === 'commission-calculator' && (
              <>
                <RangeNumberField id="commission-pct-input" label="Commission Rate (%)" value={commissionPct} onChange={setCommissionPct} min={0} max={100} sliderMax={50} step={0.5} suffix="%" />
                <RangeNumberField id="base-salary-input" label={`Base Salary / Draw (${currencySymbol})`} value={baseSalary} onChange={setBaseSalary} min={0} sliderMax={20000} step={100} prefix={currencySymbol} />
                <RangeNumberField id="comm-tax-input" label="Tax Withholding (%)" value={gstOnFeesPct} onChange={setGstOnFeesPct} min={0} max={50} sliderMax={40} suffix="%" />
              </>
            )}

            {/* Break-Even */}
            {activeTab === 'break-even-calculator' && (
              <>
                <RangeNumberField id="fixed-costs-input" label={`Fixed Overhead Costs (${currencySymbol})`} value={fixedCosts} onChange={setFixedCosts} min={0} sliderMax={100000} step={500} prefix={currencySymbol} />
                <RangeNumberField id="variable-cost-input" label={`Variable Cost / Unit (${currencySymbol})`} value={variableCost} onChange={setVariableCost} min={0} sliderMax={2000} step={5} prefix={currencySymbol} />
                <RangeNumberField id="breakeven-price-input" label={`Unit Selling Price (${currencySymbol})`} value={sellingPrice} onChange={setSellingPrice} min={1} sliderMax={5000} step={5} prefix={currencySymbol} />
                <RangeNumberField id="target-profit-input" label={`Target Profit Goal (${currencySymbol})`} value={targetProfit} onChange={setTargetProfit} min={0} sliderMax={50000} step={500} prefix={currencySymbol} />
              </>
            )}

            {/* ROI */}
            {activeTab === 'roi-calculator' && (
              <>
                <RangeNumberField id="invest-amt-input" label={`Amount Invested (${currencySymbol})`} value={investmentAmt} onChange={setInvestmentAmt} min={1} sliderMax={500000} step={500} prefix={currencySymbol} />
                <RangeNumberField id="return-amt-input" label={`Final Returned Value (${currencySymbol})`} value={returnAmt} onChange={setReturnAmt} min={0} sliderMax={1000000} step={500} prefix={currencySymbol} />
                <RangeNumberField id="roi-years-input" label="Holding Period (Years)" value={roiYears} onChange={setRoiYears} min={0.1} max={50} sliderMax={20} step={0.5} suffix="yrs" />
              </>
            )}

            {/* Shipping */}
            {activeTab === 'shipping-cost-calculator' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex rounded-lg bg-slate-100 dark:bg-slate-800 p-1">
                    {(['imperial', 'metric'] as const).map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => {
                          setDimUnitSystem(u);
                          setDimDivisor(u === 'imperial' ? 139 : 5000);
                        }}
                        className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer ${
                          dimUnitSystem === u ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs' : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {u === 'imperial' ? 'in / lbs' : 'cm / kg'}
                      </button>
                    ))}
                  </div>
                  <select
                    aria-label="Carrier DIM Divisor"
                    value={dimDivisor}
                    onChange={(e) => setDimDivisor(Number(e.target.value))}
                    className="text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg px-2 py-1"
                  >
                    <option value={139}>UPS / FedEx Daily (÷139)</option>
                    <option value={166}>USPS Retail (÷166)</option>
                    <option value={5000}>DHL / Intl Metric (÷5000)</option>
                  </select>
                </div>
                <RangeNumberField id="shipping-weight-input" label={`Actual Weight (${dimUnitSystem === 'imperial' ? 'lbs' : 'kg'})`} value={shippingWeight} onChange={setShippingWeight} min={0.1} sliderMax={100} step={0.5} suffix={dimUnitSystem === 'imperial' ? 'lbs' : 'kg'} />
                <div className="grid grid-cols-3 gap-2">
                  {([
                    ['dim-len', dimUnitSystem === 'imperial' ? 'L (in)' : 'L (cm)', packageLength, setPackageLength],
                    ['dim-wid', dimUnitSystem === 'imperial' ? 'W (in)' : 'W (cm)', packageWidth, setPackageWidth],
                    ['dim-hgt', dimUnitSystem === 'imperial' ? 'H (in)' : 'H (cm)', packageHeight, setPackageHeight],
                  ] as const).map(([id, lbl, val, setter]) => (
                    <div key={id}>
                      <label htmlFor={id} className="block text-[10px] font-semibold text-slate-500 mb-1">{lbl}</label>
                      <input
                        id={id}
                        type="number"
                        min={1}
                        value={val}
                        onChange={(e) => setter(Math.max(1, Number(e.target.value)))}
                        className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2"
                      />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <RangeNumberField id="ship-base-input" label="Base Pickup Fee" value={flatShippingCost} onChange={setFlatShippingCost} min={0} sliderMax={100} step={0.5} prefix={currencySymbol} />
                  <RangeNumberField id="ship-rate-input" label={`Rate / ${dimUnitSystem === 'imperial' ? 'lb' : 'kg'}`} value={perWeightRate} onChange={setPerWeightRate} min={0} sliderMax={50} step={0.25} prefix={currencySymbol} />
                </div>
              </>
            )}

            {/* ROAS */}
            {activeTab === 'roas-calculator' && (
              <>
                <RangeNumberField
                  id="roas-revenue-input"
                  label={`Total Attributed Ad Revenue (${currencySymbol})`}
                  value={adRevenue}
                  onChange={setAdRevenue}
                  min={0}
                  sliderMax={250000}
                  step={100}
                  prefix={currencySymbol}
                  presets={[
                    { label: '4x Meta ($8k/$2k)', value: 8000 },
                    { label: '6x Search', value: 12000 },
                  ]}
                />
                <RangeNumberField id="roas-spend-input" label={`Total Ad Spend (${currencySymbol})`} value={adSpend} onChange={setAdSpend} min={1} sliderMax={100000} step={50} prefix={currencySymbol} />
                <RangeNumberField id="roas-margin-input" label="Product Gross Margin (%)" value={roasMarginPct} onChange={setRoasMarginPct} min={1} max={100} sliderMax={100} step={1} suffix="%" hint="Used to compute Break-Even ROAS & Net Profit" />
              </>
            )}

            {/* CTR */}
            {activeTab === 'ctr-calculator' && (
              <>
                <RangeNumberField id="ctr-clicks-input" label="Total Ad / Link Clicks" value={clicksCount} onChange={setClicksCount} min={0} sliderMax={250000} step={10} allowDecimal={false} />
                <RangeNumberField id="ctr-impressions-input" label="Total Impressions Served" value={impressionsCount} onChange={setImpressionsCount} min={1} sliderMax={5000000} step={1000} allowDecimal={false} />
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ctr-benchmark-select" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Industry Benchmark
                    </label>
                    <select
                      id="ctr-benchmark-select"
                      value={ctrBenchmarkKey}
                      onChange={(e) => setCtrBenchmarkKey(e.target.value)}
                      className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2"
                    >
                      {Object.entries(CHANNEL_CTR_BENCHMARKS).map(([k, info]) => (
                        <option key={k} value={k}>{info.label}</option>
                      ))}
                    </select>
                  </div>
                  <RangeNumberField id="target-ctr-input" label="Target CTR Goal (%)" value={targetCtrPct} onChange={setTargetCtrPct} min={0.1} max={50} sliderMax={15} step={0.1} suffix="%" />
                </div>
              </>
            )}

            {/* CPM (3-way solver!) */}
            {activeTab === 'cpm-calculator' && (
              <>
                <div className="flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
                  {([
                    ['cpm', 'Solve CPM'],
                    ['budget', 'Solve Budget'],
                    ['impressions', 'Solve Impressions'],
                  ] as const).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setCpmSolveTarget(key)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        cpmSolveTarget === key ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {cpmSolveTarget !== 'budget' && (
                  <RangeNumberField id="cpm-budget-input" label={`Campaign Budget (${currencySymbol})`} value={cpmBudget} onChange={setCpmBudget} min={1} sliderMax={100000} step={50} prefix={currencySymbol} />
                )}
                {cpmSolveTarget !== 'impressions' && (
                  <RangeNumberField id="impressions-input" label="Target Impressions" value={impressionsCount} onChange={setImpressionsCount} min={100} sliderMax={5000000} step={1000} allowDecimal={false} />
                )}
                {cpmSolveTarget !== 'cpm' && (
                  <RangeNumberField id="target-cpm-input" label={`Target CPM (${currencySymbol})`} value={targetCpmVal} onChange={setTargetCpmVal} min={0.1} sliderMax={100} step={0.5} prefix={currencySymbol} />
                )}
              </>
            )}

            {/* Startup Burn Rate */}
            {activeTab === 'burn-rate-calculator' && (
              <>
                <RangeNumberField id="starting-cash-input" label={`Starting Cash Balance (${currencySymbol})`} value={startingCash} onChange={setStartingCash} min={0} sliderMax={5000000} step={5000} prefix={currencySymbol} />
                <RangeNumberField id="ending-cash-input" label={`Ending Cash Balance (${currencySymbol})`} value={endingCash} onChange={setEndingCash} min={0} sliderMax={Math.max(startingCash, 500000)} step={2500} prefix={currencySymbol} />
                <RangeNumberField id="burn-months-input" label="Measurement Window (Months)" value={burnMonths} onChange={setBurnMonths} min={1} max={36} sliderMax={24} step={1} suffix="mo" allowDecimal={false} />
                <RangeNumberField id="burn-rev-inflow" label={`Monthly Revenue Inflow (${currencySymbol})`} value={monthlyRevInflow} onChange={setMonthlyRevInflow} min={0} sliderMax={500000} step={500} prefix={currencySymbol} hint="Optional: calculates Gross Burn alongside Net Burn" />
              </>
            )}

            {/* 12-Month Profit Forecast (Real Model, Not Hardcoded Mock!) */}
            {activeTab === 'profit-forecast-calculator' && (
              <>
                <RangeNumberField id="forecast-price-input" label={`Average Order Value (${currencySymbol})`} value={sellingPrice} onChange={setSellingPrice} min={1} sliderMax={5000} step={5} prefix={currencySymbol} />
                <RangeNumberField id="forecast-orders-input" label="Starting Monthly Orders" value={monthlyOrders} onChange={setMonthlyOrders} min={1} sliderMax={10000} step={10} allowDecimal={false} />
                <RangeNumberField id="forecast-margin-input" label="Gross Profit Margin (%)" value={forecastMarginPct} onChange={setForecastMarginPct} min={1} max={95} sliderMax={90} step={1} suffix="%" />
                <RangeNumberField id="forecast-fixed-input" label={`Monthly Fixed Overhead (${currencySymbol})`} value={fixedCosts} onChange={setFixedCosts} min={0} sliderMax={100000} step={250} prefix={currencySymbol} />
                <div className="grid grid-cols-2 gap-3">
                  <RangeNumberField id="mom-growth-input" label="MoM Growth (%)" value={momGrowthPct} onChange={setMomGrowthPct} min={-20} max={50} sliderMax={50} sliderMin={-10} suffix="%" />
                  <RangeNumberField id="mom-churn-input" label="Monthly Churn (%)" value={monthlyChurnPct} onChange={setMonthlyChurnPct} min={0} max={40} sliderMax={30} suffix="%" />
                </div>
              </>
            )}

            {/* Creator Engagement & Sponsor Rates */}
            {['instagram-engagement-calculator', 'tiktok-engagement-calculator', 'influencer-rate-calculator'].includes(activeTab) && (
              <>
                <RangeNumberField id="followers-input" label="Followers / Audience Size" value={followersCount} onChange={setFollowersCount} min={100} sliderMax={5000000} step={500} allowDecimal={false} />
                <RangeNumberField id="likes-input" label="Average Likes / Post" value={likesCount} onChange={setLikesCount} min={0} sliderMax={500000} step={50} allowDecimal={false} />
                <div className="grid grid-cols-2 gap-3">
                  <RangeNumberField id="comments-input" label="Avg Comments" value={commentsCount} onChange={setCommentsCount} min={0} sliderMax={50000} step={10} allowDecimal={false} />
                  <RangeNumberField id="shares-input" label="Avg Shares & Saves" value={sharesCount} onChange={setSharesCount} min={0} sliderMax={50000} step={10} allowDecimal={false} />
                </div>
                {activeTab === 'tiktok-engagement-calculator' && (
                  <RangeNumberField id="tiktok-views-input" label="Average Video Views" value={viewsCount} onChange={setViewsCount} min={0} sliderMax={5000000} step={500} allowDecimal={false} />
                )}
                {activeTab === 'influencer-rate-calculator' && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label htmlFor="creator-plat-select" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Platform</label>
                      <select
                        id="creator-plat-select"
                        value={creatorPlatform}
                        onChange={(e) => setCreatorPlatform(e.target.value as CreatorPlatform)}
                        className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2"
                      >
                        <option value="instagram">Instagram</option>
                        <option value="tiktok">TikTok</option>
                        <option value="youtube">YouTube</option>
                        <option value="x">X / Twitter</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="creator-niche-select" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Niche</label>
                      <select
                        id="creator-niche-select"
                        value={creatorNiche}
                        onChange={(e) => setCreatorNiche(e.target.value as CreatorNiche)}
                        className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2"
                      >
                        <option value="general">Lifestyle / General</option>
                        <option value="tech">Tech / SaaS</option>
                        <option value="finance">Finance / Investing</option>
                        <option value="beauty">Beauty / Fashion</option>
                        <option value="education">Education</option>
                        <option value="gaming">Gaming</option>
                      </select>
                    </div>
                    <label className="col-span-2 flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                      <input type="checkbox" checked={includeUsageRights} onChange={(e) => setIncludeUsageRights(e.target.checked)} className="rounded accent-indigo-600" />
                      Include 90-Day Paid Usage / Whitelisting Rights (+30%)
                    </label>
                  </div>
                )}
              </>
            )}

            {/* YouTube Thumbnail Downloader */}
            {activeTab === 'youtube-thumbnail-downloader' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="yt-url-input" className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    YouTube URL (Watch, Shorts, Live, Embed, or ID)
                  </label>
                  <button
                    type="button"
                    onClick={() => setYtUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')}
                    className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                  >
                    Use Example
                  </button>
                </div>
                <input
                  id="yt-url-input"
                  type="text"
                  value={ytUrl}
                  onChange={(e) => setYtUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=... or /shorts/..."
                  className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2.5"
                />
                {ytUrl.trim() && !ytVideoId && (
                  <StatusBadge type="error">Could not extract a valid 11-character YouTube video ID from this URL.</StatusBadge>
                )}
              </div>
            )}

            {/* YouTube Tags / Titles / Hashtags Topic */}
            {['youtube-tag-generator', 'youtube-title-generator', 'hashtag-generator'].includes(activeTab) && (
              <div>
                <label htmlFor="niche-topic-input" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Topic / Primary Keyword
                </label>
                <input
                  id="niche-topic-input"
                  type="text"
                  value={nicheTopic}
                  onChange={(e) => setNicheTopic(e.target.value)}
                  placeholder="e.g. Next.js 16 performance tips"
                  className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2.5"
                />
              </div>
            )}

            {/* Thumbnail Aspect Ratio */}
            {activeTab === 'thumbnail-aspect-ratio-calculator' && (
              <div className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ['16:9 YouTube', 1920, 1080],
                    ['9:16 Reels', 1080, 1920],
                    ['4:5 IG Post', 1080, 1350],
                    ['1:1 Square', 1080, 1080],
                    ['OG Card', 1200, 630],
                  ].map(([lbl, w, h]) => (
                    <button
                      key={lbl as string}
                      type="button"
                      onClick={() => {
                        setAspectWidth(w as number);
                        setAspectHeight(h as number);
                      }}
                      className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 text-[10px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="aspect-width-input" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Width (px)</label>
                    <input id="aspect-width-input" type="number" value={aspectWidth} onChange={(e) => setAspectWidth(Number(e.target.value))} className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2" />
                  </div>
                  <div>
                    <label htmlFor="aspect-height-input" className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Height (px)</label>
                    <input id="aspect-height-input" type="number" value={aspectHeight} onChange={(e) => setAspectHeight(Number(e.target.value))} className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2" />
                  </div>
                </div>
              </div>
            )}

            {/* Invoice / Quote Multi-line Builder (Stray Selling Price slider REMOVED!) */}
            {['invoice-generator', 'quote-generator'].includes(activeTab) && (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span className="text-[11px] font-bold text-slate-500 uppercase">
                    {activeTab === 'quote-generator' ? 'Quotation Header & Line Items' : 'Invoice Header & Line Items'}
                  </span>
                  <div className="flex gap-2">
                    <button type="button" onClick={loadInvoiceExample} className="px-2 py-1 rounded bg-indigo-50 text-indigo-700 text-[11px] font-bold cursor-pointer">
                      Use Example
                    </button>
                    <button type="button" onClick={clearInvoiceInputs} className="px-2 py-1 rounded text-rose-600 text-[11px] font-semibold cursor-pointer">
                      Clear
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="invoice-number-input" className="block text-[10px] font-semibold text-slate-500 mb-1">
                      {activeTab === 'quote-generator' ? 'Quote #' : 'Invoice #'}
                    </label>
                    <input id="invoice-number-input" type="text" placeholder="INV-2026-001" value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2" />
                  </div>
                  <div>
                    <label htmlFor="invoice-due-input" className="block text-[10px] font-semibold text-slate-500 mb-1">
                      {activeTab === 'quote-generator' ? 'Valid Until' : 'Due Date'}
                    </label>
                    <input id="invoice-due-input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2" />
                  </div>
                  <div>
                    <label htmlFor="sender-name-input" className="block text-[10px] font-semibold text-slate-500 mb-1">From (Business)</label>
                    <input id="sender-name-input" type="text" placeholder="Your Business" value={senderName} onChange={(e) => setSenderName(e.target.value)} className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2" />
                  </div>
                  <div>
                    <label htmlFor="client-name-input" className="block text-[10px] font-semibold text-slate-500 mb-1">To (Client)</label>
                    <input id="client-name-input" type="text" placeholder="Client Name" value={clientName} onChange={(e) => setClientName(e.target.value)} className="w-full text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-2" />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-500">Line Items ({lineItems.length})</span>
                    <button
                      type="button"
                      onClick={() => {
                        setLineItems((prev) => [...prev, { id: nextLineId, desc: '', qty: 1, rate: 0 }]);
                        setNextLineId((n) => n + 1);
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      <Plus className="h-3 w-3" /> Add Item
                    </button>
                  </div>
                  {lineItems.map((item, idx) => (
                    <div key={item.id} className="grid grid-cols-12 gap-1.5 items-center">
                      <input
                        aria-label={`Item ${idx + 1} description`}
                        placeholder="Item description"
                        value={item.desc}
                        onChange={(e) => setLineItems((prev) => prev.map((r) => (r.id === item.id ? { ...r, desc: e.target.value } : r)))}
                        className="col-span-6 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-1.5"
                      />
                      <input
                        aria-label={`Item ${idx + 1} quantity`}
                        type="number"
                        min={1}
                        value={item.qty}
                        onChange={(e) => setLineItems((prev) => prev.map((r) => (r.id === item.id ? { ...r, qty: Math.max(0, Number(e.target.value)) } : r)))}
                        className="col-span-2 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-1.5"
                      />
                      <input
                        aria-label={`Item ${idx + 1} rate`}
                        type="number"
                        min={0}
                        value={item.rate}
                        onChange={(e) => setLineItems((prev) => prev.map((r) => (r.id === item.id ? { ...r, rate: Math.max(0, Number(e.target.value)) } : r)))}
                        className="col-span-3 text-xs border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 rounded-lg p-1.5"
                      />
                      <button
                        type="button"
                        aria-label={`Remove item ${idx + 1}`}
                        disabled={lineItems.length <= 1}
                        onClick={() => setLineItems((prev) => prev.filter((r) => r.id !== item.id))}
                        className="col-span-1 flex justify-center text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <RangeNumberField id="invoice-tax-input" label="Tax / GST (%)" value={invoiceTaxPct} onChange={setInvoiceTaxPct} min={0} max={50} sliderMax={30} suffix="%" />
                  <RangeNumberField id="invoice-disc-input" label="Discount (%)" value={invoiceDiscountPct} onChange={setInvoiceDiscountPct} min={0} max={90} sliderMax={50} suffix="%" />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-2xl border border-indigo-100 dark:border-indigo-900/60 bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-slate-900 dark:to-indigo-950/30 p-6 shadow-xs h-full flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Calculation Output</span>
                {metricsList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => triggerDownload(buildMetricsCsvBlob(metricsList, currencySymbol), `${activeTab}-report.csv`)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    <Download className="h-3 w-3" /> Export CSV
                  </button>
                )}
              </div>

              {'warning' in computed && typeof computed.warning === 'string' && computed.warning && (
                <StatusBadge type="error">{computed.warning}</StatusBadge>
              )}

              {/* Invoice / Quote Printable Card */}
              {['invoice-generator', 'quote-generator'].includes(activeTab) ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
                    <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                      <div>
                        <span className="text-lg font-black text-slate-900 dark:text-white uppercase">
                          {activeTab === 'quote-generator' ? 'QUOTATION' : 'INVOICE'}
                        </span>
                        <div className="text-xs font-mono text-slate-500">
                          #{invoiceNumber || (activeTab === 'quote-generator' ? 'QT-2026-001' : 'INV-2026-001')}
                        </div>
                      </div>
                      <div className="text-right text-[11px] text-slate-500">
                        <div>Issue: {issueDate}</div>
                        <div>{activeTab === 'quote-generator' ? 'Valid Until' : 'Due'}: {dueDate}</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div><span className="text-[10px] uppercase font-bold text-slate-400 block">From</span><strong>{senderName || 'Your Business'}</strong></div>
                      <div><span className="text-[10px] uppercase font-bold text-slate-400 block">To</span><strong>{clientName || 'Client Name'}</strong></div>
                    </div>
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-[10px] uppercase text-slate-400">
                          <th className="py-1.5">Description</th>
                          <th className="py-1.5 text-center">Qty</th>
                          <th className="py-1.5 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {lineItems.map((it) => (
                          <tr key={it.id}>
                            <td className="py-1.5 font-medium">{it.desc || 'Services rendered'}</td>
                            <td className="py-1.5 text-center">{it.qty}</td>
                            <td className="py-1.5 text-right font-bold">{currencySymbol}{(it.qty * it.rate).toLocaleString(numberLocale(currencySymbol))}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="border-t border-slate-200 dark:border-slate-800 pt-2 text-xs space-y-1">
                      <div className="flex justify-between"><span>Subtotal</span><span>{currencySymbol}{money(invoiceSummary.rawSub)}</span></div>
                      {invoiceSummary.discAmt > 0 && <div className="flex justify-between text-emerald-600"><span>Discount ({invoiceDiscountPct}%)</span><span>-{currencySymbol}{money(invoiceSummary.discAmt)}</span></div>}
                      {invoiceSummary.taxAmt > 0 && <div className="flex justify-between"><span>Tax ({invoiceTaxPct}%)</span><span>{currencySymbol}{money(invoiceSummary.taxAmt)}</span></div>}
                      <div className="flex justify-between font-black text-sm pt-1 border-t border-slate-100 dark:border-slate-800">
                        <span>Grand Total</span>
                        <span className="text-indigo-600 dark:text-indigo-400">{currencySymbol}{money(invoiceSummary.grandTotal)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => window.print()} className="py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer">
                      <Printer className="h-3.5 w-3.5" /> Print / Save PDF
                    </button>
                    <CopyBtn value={copyText} />
                  </div>
                </div>
              ) : activeTab === 'youtube-thumbnail-downloader' ? (
                ytVideoId ? (
                  <div className="space-y-3 rounded-xl border border-indigo-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`https://img.youtube.com/vi/${ytVideoId}/maxresdefault.jpg`}
                      alt="YouTube Thumbnail Preview"
                      className="w-full aspect-video object-cover rounded-lg border border-slate-200"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = `https://img.youtube.com/vi/${ytVideoId}/hqdefault.jpg`;
                      }}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        ['MaxRes (1280×720)', 'maxresdefault'],
                        ['SD (640×480)', 'sddefault'],
                        ['HQ (480×360)', 'hqdefault'],
                        ['MQ (320×180)', 'mqdefault'],
                      ].map(([label, variant]) => (
                        <button
                          key={variant}
                          type="button"
                          onClick={() => handleDownloadThumbnail(`https://img.youtube.com/vi/${ytVideoId}/${variant}.jpg`, variant)}
                          className="py-2 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" /> {label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <StatusBadge type="info">Paste any YouTube URL (Watch, Shorts, Live, Embed) to extract HD thumbnails.</StatusBadge>
                )
              ) : activeTab === 'youtube-tag-generator' ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-indigo-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span>YouTube Tags ({youtubeTagsList.join(', ').length} / 500 chars)</span>
                      <CopyBtn value={youtubeTagsList.join(', ')} />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {youtubeTagsList.map((t) => (
                        <span key={t} className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-mono text-[11px] font-bold rounded-lg border border-indigo-100 dark:border-indigo-900">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ) : activeTab === 'youtube-title-generator' ? (
                <div className="space-y-2.5">
                  {youtubeTitles.map((item) => (
                    <div key={item.kind} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="flex items-center gap-2 text-[10px] font-bold text-indigo-600 uppercase">
                          <span>{item.kind}</span>
                          <span className={item.title.length > 60 ? 'text-amber-600' : 'text-emerald-600'}>({item.title.length}/60 SERP chars)</span>
                        </div>
                        <div className="font-bold text-slate-800 dark:text-slate-100 mt-0.5">{item.title}</div>
                      </div>
                      <CopyBtn value={item.title} />
                    </div>
                  ))}
                </div>
              ) : activeTab === 'hashtag-generator' ? (
                <div className="space-y-3">
                  {[
                    ['🔥 Viral & High Reach', hashtagBuckets.viralTags],
                    ['🎯 Niche & Keyword Focused', hashtagBuckets.nicheTags],
                    ['🌱 Community & Low Competition', [...hashtagBuckets.communityTags, ...hashtagBuckets.lowCompTags]],
                  ].map(([title, tags]) => (
                    <div key={title as string} className="rounded-xl border border-indigo-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span>{title as string}</span>
                        <CopyBtn value={(tags as string[]).join(' ')} />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(tags as string[]).map((tag) => (
                          <span key={tag} className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-mono text-[11px] rounded">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <>
                  {/* Clean Properly-Typed Metric Rows */}
                  <div className="space-y-2.5 text-xs">
                    {metricsList.map((row) => (
                      <div key={row.key} className="flex justify-between items-center border-b border-indigo-100/60 dark:border-slate-800 pb-2">
                        <span className="text-slate-600 dark:text-slate-300">{row.label}</span>
                        <span
                          className={`font-bold tabular-nums ${
                            row.highlight === 'positive'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : row.highlight === 'danger'
                                ? 'text-rose-600 dark:text-rose-400'
                                : row.highlight === 'warning'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {formatMetricValue(row, currencySymbol)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Multi-Marketplace Side-by-Side Comparison Table */}
                  {activeTab === 'marketplace-fee-calculator' && 'rows' in computed && (
                    <div className="rounded-xl border border-indigo-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 overflow-x-auto">
                      <table className="w-full text-[11px] border-collapse">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-400">
                            <th className="py-1.5">Channel</th>
                            <th className="py-1.5 text-right">Fees</th>
                            <th className="py-1.5 text-right">Net Profit</th>
                            <th className="py-1.5 text-right">Margin</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {(computed as ReturnType<typeof compareMarketplaces>).rows.map((r) => (
                            <tr key={r.channel} className={r.isBest ? 'bg-emerald-50/60 dark:bg-emerald-950/20 font-bold' : ''}>
                              <td className="py-1.5">{r.channel} {r.isBest ? '★' : ''}</td>
                              <td className="py-1.5 text-right">{currencySymbol}{r.totalFees}</td>
                              <td className={`py-1.5 text-right ${r.netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{currencySymbol}{r.netProfit}</td>
                              <td className="py-1.5 text-right">{r.netMarginPct}%</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* 12-Month Profit Forecast Chart + Table */}
                  {activeTab === 'profit-forecast-calculator' && 'schedule' in computed && (() => {
                    const forecastRes = computed as ReturnType<typeof calculateProfitForecast12m>;
                    return (
                      <div className="space-y-3">
                        <MiniSvgChart
                          title="12-Month Revenue vs Net Profit Trajectory"
                          seriesA={forecastRes.schedule.map((s) => s.revenue)}
                          seriesB={forecastRes.schedule.map((s) => s.netProfit)}
                          labelA="Monthly Revenue"
                          labelB="Net Profit"
                          labels={forecastRes.schedule.map((s) => s.label)}
                        />
                        <div tabIndex={0} role="region" aria-label="Month by month forecast" className="max-h-40 overflow-y-auto rounded-xl border border-indigo-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 text-[11px]">
                          <table className="w-full border-collapse">
                            <thead>
                              <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-400">
                                <th className="py-1">Mo</th>
                                <th className="py-1 text-right">Orders</th>
                                <th className="py-1 text-right">Revenue</th>
                                <th className="py-1 text-right">Net Profit</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                              {forecastRes.schedule.map((s) => (
                                <tr key={s.month}>
                                  <td className="py-1 font-mono">{s.label}</td>
                                  <td className="py-1 text-right">{s.orders.toLocaleString(numberLocale(currencySymbol))}</td>
                                  <td className="py-1 text-right">{currencySymbol}{s.revenue.toLocaleString(numberLocale(currencySymbol))}</td>
                                  <td className={`py-1 text-right font-bold ${s.netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{currencySymbol}{s.netProfit.toLocaleString(numberLocale(currencySymbol))}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Break-Even Revenue vs Cost Crossover SVG */}
                  {activeTab === 'break-even-calculator' && 'chartPoints' in computed && (() => {
                    const beRes = computed as ReturnType<typeof calculateBreakEven>;
                    return (
                      <MiniSvgChart
                        title="Break-Even Crossover (Revenue vs Total Cost)"
                        seriesA={beRes.chartPoints.map((p) => p.revenue)}
                        seriesB={beRes.chartPoints.map((p) => p.totalCost)}
                        labelA="Total Revenue"
                        labelB="Total Cost"
                        labels={beRes.chartPoints.map((p) => `${p.units}u`)}
                      />
                    );
                  })()}

                  {/* Aspect Ratio Proportional Frame */}
                  {activeTab === 'thumbnail-aspect-ratio-calculator' && 'scaledW' in computed && (() => {
                    const arRes = computed as ReturnType<typeof calculateAspectRatio>;
                    return (
                      <div className="rounded-xl border border-indigo-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col items-center gap-2">
                        <span className="text-[10px] font-bold uppercase text-slate-400">Proportional Canvas Preview ({arRes.ratioStr})</span>
                        <div
                          className="border-2 border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 rounded-lg flex items-center justify-center text-xs font-bold text-indigo-700 dark:text-indigo-300"
                          style={{
                            width: `${Math.min(180, Math.max(48, (arRes.scaledW / Math.max(arRes.scaledW, arRes.scaledH)) * 160))}px`,
                            height: `${Math.min(140, Math.max(48, (arRes.scaledH / Math.max(arRes.scaledW, arRes.scaledH)) * 140))}px`,
                          }}
                        >
                          {arRes.ratioStr}
                        </div>
                      </div>
                    );
                  })()}
                </>
              )}

              {/* AI Enhancement Output Section (NOW INCLUDES 'hashtag-generator'!) */}
              {['hashtag-generator', 'youtube-tag-generator', 'youtube-title-generator'].includes(activeTab) && (
                <div className="border-t border-indigo-100 dark:border-slate-800 pt-3 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-indigo-500 uppercase flex items-center gap-1">
                      <Sparkles className="h-3 w-3" /> AI Discovery Assistant
                    </span>
                    <button
                      type="button"
                      disabled={isGenerating || !nicheTopic.trim()}
                      onClick={generateAiContent}
                      className="py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold disabled:opacity-50 cursor-pointer"
                    >
                      {isGenerating ? 'Generating...' : '✨ Generate with AI'}
                    </button>
                  </div>
                  {aiError && <StatusBadge type="error">{aiError}</StatusBadge>}
                  {isGenerating && (
                    <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-500 animate-pulse">
                      Analyzing topic &quot;{nicheTopic}&quot; for {activeTab.replace(/-/g, ' ')}...
                    </div>
                  )}
                  {aiOutput && !isGenerating && (
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 space-y-2">
                      <div className="flex justify-between items-center text-[10px] text-slate-400">
                        <span>{aiProviderLabel || 'Offline Template'}</span>
                        <CopyBtn value={aiOutput} />
                      </div>
                      <pre className="text-xs font-mono whitespace-pre-wrap break-words text-slate-800 dark:text-slate-200">{aiOutput}</pre>
                    </div>
                  )}
                </div>
              )}
            </div>

            {!['invoice-generator', 'quote-generator'].includes(activeTab) && (
              <div className="flex justify-between items-center border-t border-indigo-100/60 dark:border-slate-800 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setSellingPrice(599);
                    setProductCost(220);
                    setAdRevenue(5000);
                    setAdSpend(1000);
                    setClicksCount(2000);
                    setImpressionsCount(100000);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
                </button>
                <CopyBtn value={copyText} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
