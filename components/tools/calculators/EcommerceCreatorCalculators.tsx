'use client';

import { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { getLocalCurrencySymbol } from '@/lib/currency-detection';
import { callOpenAi } from '@/lib/ai-service';
import { useAiSettings } from '@/hooks/useAiSettings';
import AiSettingsPanel from '@/components/tools/ai/AiSettingsPanel';
import { Sparkles } from 'lucide-react';

type EcommerceCreatorTab =
  | 'amazon-fee-calculator' | 'flipkart-fee-calculator' | 'shopify-profit-calculator' | 'product-margin-calculator'
  | 'break-even-calculator' | 'roi-calculator' | 'selling-price-calculator' | 'commission-calculator'
  | 'shipping-cost-calculator' | 'marketplace-fee-calculator' | 'youtube-thumbnail-downloader'
  | 'youtube-tag-generator' | 'youtube-title-generator' | 'instagram-engagement-calculator'
  | 'tiktok-engagement-calculator' | 'hashtag-generator' | 'thumbnail-aspect-ratio-calculator'
  | 'influencer-rate-calculator' | 'cpm-calculator' | 'burn-rate-calculator' | 'profit-forecast-calculator'
  | 'invoice-generator' | 'quote-generator' | 'ctr-calculator' | 'roas-calculator';

export default function EcommerceCreatorCalculators({ tool }: ToolRendererProps) {
  const [prevToolId, setPrevToolId] = useState(tool?.id);
  const [activeTab, setActiveTab] = useState<EcommerceCreatorTab>(() => {
    if (!tool?.id) return 'amazon-fee-calculator';
    return tool.id as EcommerceCreatorTab;
  });

  const router = useRouter();

  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [nicheTopic, setNicheTopic] = useState<string>('tech reviews');

  const settings = useAiSettings();
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiOutput, setAiOutput] = useState('');
  const [aiError, setAiError] = useState('');

  if (tool?.id && tool.id !== prevToolId) {
    setPrevToolId(tool.id);
    setActiveTab(tool.id as EcommerceCreatorTab);
    setAiOutput('');
    setAiError('');
  }

  const nicheMetadata = useMemo(() => {
    switch (activeTab) {
      case 'youtube-tag-generator':
        return {
          label: 'YouTube Video Topic / Keywords',
          placeholder: 'e.g. Next.js performance hacks, coding tutorial',
        };
      case 'youtube-title-generator':
        return {
          label: 'YouTube Video Subject / Niche',
          placeholder: 'e.g. 10 Mistakes to Avoid in React, web development',
        };
      case 'hashtag-generator':
      default:
        return {
          label: 'Social Media Topic / Brand',
          placeholder: 'e.g. fitness motivation, healthy recipes, travel vlogs',
        };
    }
  }, [activeTab]);

  const generateAiContent = async () => {
    if (!nicheTopic.trim()) return;
    setIsGenerating(true);
    setAiError('');
    setAiOutput('');

    const getLocalStaticFallback = () => {
      if (activeTab === 'youtube-tag-generator') {
        return [
          `${nicheTopic} tutorial`,
          `${nicheTopic} review`,
          `best ${nicheTopic}`,
          `${nicheTopic} tips`,
          `${nicheTopic} 2026`,
          `how to start ${nicheTopic}`,
          `${nicheTopic} tutorial for beginners`,
          `why ${nicheTopic} matters`,
        ].join(', ');
      } else if (activeTab === 'youtube-title-generator') {
        return [
          `1. Mastering ${nicheTopic}: The Ultimate 2026 Beginner's Guide`,
          `2. 10 Epic ${nicheTopic} Tips You Need to Know in 2026`,
          `3. How to Master ${nicheTopic} in Under 10 Minutes!`,
          `4. I Tried the Best ${nicheTopic.toUpperCase()}... Here's What Happened!`,
        ].join('\n');
      } else {
        const clean = nicheTopic.replace(/\s+/g, '').toLowerCase();
        return [
          `#${clean}`,
          `#${clean}tips`,
          `#${clean}trends`,
          `#${clean}lifestyle`,
          `#${clean}community`,
          `#viral${clean}`,
          `#explorepage`,
          `#trending`,
        ].join(' ');
      }
    };

    if (settings.hasAiSupport) {
      try {
        const sysPrompt = activeTab === 'youtube-tag-generator'
          ? 'Generate high-ranking SEO tags/keywords for a YouTube video. Return as comma-separated list.'
          : activeTab === 'youtube-title-generator'
          ? 'Generate 4 click-worthy, SEO-optimized YouTube video titles (clickbait, listicle, how-to, standard).'
          : 'Generate popular, relevant social media hashtags for input topic. Return only hashtags.';

        const usrPrompt = `Topic: ${nicheTopic}`;

        const res = await callOpenAi({
          apiKey: settings.effectiveApiKey || undefined,
          model: settings.model,
          temperature: settings.temperature,
          systemPrompt: sysPrompt,
          userPrompt: usrPrompt,
          tool: activeTab,
        });

        setAiOutput(res);
      } catch (err: any) {
        setAiOutput(getLocalStaticFallback());
        setAiError(`AI Generation failed (${err?.message || 'network connection'}). Using local static template output instead.`);
      } finally {
        setIsGenerating(false);
      }
    } else {
      // Offline fallback mock
      setTimeout(() => {
        setIsGenerating(false);
        setAiOutput(getLocalStaticFallback());
      }, 800);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrencySymbol(getLocalCurrencySymbol());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // 1. E-Commerce / Pricing Inputs
  const [sellingPrice, setSellingPrice] = useState<number>(100);
  const [productCost, setProductCost] = useState<number>(40);
  const [referralFeePct, setReferralFeePct] = useState<number>(15);
  const [shippingWeight, setShippingWeight] = useState<number>(2); // lbs
  const [flatShippingCost, setFlatShippingCost] = useState<number>(5.5);
  const [targetMarginPct, setTargetMarginPct] = useState<number>(40);

  // 2. Break Even / ROI
  const [fixedCosts, setFixedCosts] = useState<number>(5000);
  const [variableCost, setVariableCost] = useState<number>(20);
  const [investmentAmt, setInvestmentAmt] = useState<number>(1000);
  const [returnAmt, setReturnAmt] = useState<number>(1500);
  const [adRevenue, setAdRevenue] = useState<number>(5000);
  const [adSpend, setAdSpend] = useState<number>(1000);

  // 3. Creator Metrics
  const [followersCount, setFollowersCount] = useState<number>(50000);
  const [likesCount, setLikesCount] = useState<number>(2500);
  const [commentsCount, setCommentsCount] = useState<number>(150);
  const [sharesCount, setSharesCount] = useState<number>(50);
  const [cpmBudget, setCpmBudget] = useState<number>(500);
  const [impressionsCount, setImpressionsCount] = useState<number>(100000);
  const [clicksCount, setClicksCount] = useState<number>(2000);

  // 4. Video & Content Details
  const [ytUrl, setYtUrl] = useState<string>('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  const [aspectWidth, setAspectWidth] = useState<number>(1920);
  const [aspectHeight, setAspectHeight] = useState<number>(1080);

  // 5. Commission & Shipping Detail
  const [commissionPct, setCommissionPct] = useState<number>(10);
  const [packageLength, setPackageLength] = useState<number>(12);
  const [packageWidth, setPackageWidth] = useState<number>(8);
  const [packageHeight, setPackageHeight] = useState<number>(6);

  // 6. Business Burn & Growth
  const [startingCash, setStartingCash] = useState<number>(50000);
  const [endingCash, setEndingCash] = useState<number>(35000);
  const [burnMonths, setBurnMonths] = useState<number>(3);
  const [momGrowthPct, setMomGrowthPct] = useState<number>(8);

  // 7. Invoice / Quote Generator
  const [senderName, setSenderName] = useState<string>('My Creator Studio');
  const [clientName, setClientName] = useState<string>('Acme Corp');
  const [invoiceItemQty, setInvoiceItemQty] = useState<number>(5);
  const [invoiceItemRate, setInvoiceItemRate] = useState<number>(150);
  const [invoiceTaxPct, setInvoiceTaxPct] = useState<number>(8);

  // Calculation Results
  const results = useMemo(() => {
    switch (activeTab) {
      case 'amazon-fee-calculator':
      case 'marketplace-fee-calculator': {
        const referralFee = sellingPrice * (referralFeePct / 100);
        const weightFee = shippingWeight * 0.75; // simple FBA weight estimate
        const storageFee = 1.5;
        const totalFees = referralFee + weightFee + storageFee;
        const netPayout = sellingPrice - totalFees;
        return {
          referralFee: parseFloat(referralFee.toFixed(2)),
          weightHandlingFee: parseFloat(weightFee.toFixed(2)),
          monthlyStorageFee: storageFee,
          totalMarketplaceFees: parseFloat(totalFees.toFixed(2)),
          netSellerPayout: parseFloat(netPayout.toFixed(2)),
          profitMarginPct: parseFloat(((netPayout - productCost) / sellingPrice * 100).toFixed(1)),
        };
      }
      case 'flipkart-fee-calculator': {
        const referralFee = sellingPrice * 0.12;
        const fixedFee = 2.0;
        const collectionFee = sellingPrice * 0.02;
        const shippingFee = shippingWeight * 0.8;
        const totalFees = referralFee + fixedFee + collectionFee + shippingFee;
        const netPayout = sellingPrice - totalFees;
        return {
          referralFee: parseFloat(referralFee.toFixed(2)),
          fixedFee: fixedFee,
          collectionFee: parseFloat(collectionFee.toFixed(2)),
          shippingFee: parseFloat(shippingFee.toFixed(2)),
          totalFlipkartFees: parseFloat(totalFees.toFixed(2)),
          netSellerPayout: parseFloat(netPayout.toFixed(2)),
        };
      }
      case 'shopify-profit-calculator':
      case 'product-margin-calculator': {
        const profit = sellingPrice - productCost;
        const marginPct = (profit / sellingPrice) * 100;
        const markupPct = ((sellingPrice - productCost) / productCost) * 100;
        return {
          costOfGoods: productCost,
          grossProfit: parseFloat(profit.toFixed(2)),
          grossMarginPct: parseFloat(marginPct.toFixed(1)),
          markupPct: isFinite(markupPct) ? parseFloat(markupPct.toFixed(1)) : 0,
        };
      }
      case 'selling-price-calculator': {
        // Selling Price = Cost / (1 - (Margin / 100))
        const price = productCost / (1 - targetMarginPct / 100);
        const profit = price - productCost;
        return {
          calculatedSellingPrice: parseFloat(price.toFixed(2)),
          netProfit: parseFloat(profit.toFixed(2)),
          targetGrossMarginPct: targetMarginPct,
        };
      }
      case 'break-even-calculator': {
        // Break Even Units = Fixed Costs / (Price - Variable Cost)
        const denominator = sellingPrice - variableCost;
        const units = denominator > 0 ? Math.ceil(fixedCosts / denominator) : 0;
        const breakevenRev = units * sellingPrice;
        return {
          contributionMarginPerUnit: parseFloat(denominator.toFixed(2)),
          breakEvenUnitsNeeded: units,
          breakEvenRevenueNeeded: breakevenRev,
        };
      }
      case 'roi-calculator': {
        const gain = returnAmt - investmentAmt;
        const roi = (gain / investmentAmt) * 100;
        return {
          netGainOrLoss: parseFloat(gain.toFixed(2)),
          returnOnInvestmentPct: parseFloat(roi.toFixed(1)),
        };
      }
      case 'commission-calculator': {
        const commAmount = sellingPrice * (commissionPct / 100);
        const netAmount = sellingPrice - commAmount;
        return {
          commissionAmountEarned: parseFloat(commAmount.toFixed(2)),
          netPayoutAfterCommission: parseFloat(netAmount.toFixed(2)),
        };
      }
      case 'shipping-cost-calculator': {
        // Dimensional Weight = (L x W x H) / 139 (standard carrier rule)
        const dimWeight = Math.ceil((packageLength * packageWidth * packageHeight) / 139);
        const billableWeight = Math.max(shippingWeight, dimWeight);
        const estCost = flatShippingCost + (billableWeight * 1.25);
        return {
          dimensionalWeightLbs: dimWeight,
          billableWeightLbs: billableWeight,
          estimatedShippingCost: parseFloat(estCost.toFixed(2)),
        };
      }
      case 'youtube-thumbnail-downloader': {
        let videoId = 'dQw4w9WgXcQ';
        if (ytUrl.includes('v=')) {
          videoId = ytUrl.split('v=')[1]?.split('&')[0] || videoId;
        } else if (ytUrl.includes('youtu.be/')) {
          videoId = ytUrl.split('youtu.be/')[1]?.split('?')[0] || videoId;
        }
        return {
          videoId: videoId,
          highResolutionUrl: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
          standardResolutionUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
          previewStatus: 'Links Generated Below',
        };
      }
      case 'youtube-tag-generator': {
        const commonTags = [
          `${nicheTopic} tutorial`,
          `${nicheTopic} review`,
          `best ${nicheTopic}`,
          `${nicheTopic} tips`,
          `${nicheTopic} 2026`,
          `how to start ${nicheTopic}`,
        ];
        return {
          suggestedTags: commonTags.join(', '),
          totalSuggestedTagsCount: commonTags.length,
          seoOptimizationRank: 'High',
        };
      }
      case 'youtube-title-generator': {
        return {
          option1Clickbait: `I Tried the Best ${nicheTopic.toUpperCase()}... Here's What Happened!`,
          option2Listicle: `10 Epic ${nicheTopic} Tips You Need to Know in 2026`,
          option3HowTo: `How to Master ${nicheTopic} in Under 10 Minutes!`,
          seoOptimalTitle: `Mastering ${nicheTopic}: The Ultimate 2026 Beginner's Guide`,
        };
      }
      case 'instagram-engagement-calculator':
      case 'tiktok-engagement-calculator': {
        // Eng Rate = (Likes + Comments + Shares) / Followers * 100
        const totalEng = likesCount + commentsCount + sharesCount;
        const rate = followersCount > 0 ? (totalEng / followersCount) * 100 : 0;
        return {
          totalEngagementsPerPost: totalEng,
          calculatedEngagementRatePct: parseFloat(rate.toFixed(2)),
          audienceHealthRating: rate > 5 ? 'Excellent' : rate > 2 ? 'Healthy' : 'Needs Work',
        };
      }
      case 'hashtag-generator': {
        const clean = nicheTopic.replace(/\s+/g, '').toLowerCase();
        const generated = [
          `#${clean}`,
          `#${clean}tips`,
          `#${clean}trends`,
          `#${clean}lifestyle`,
          `#${clean}community`,
          `#viral${clean}`,
        ];
        return {
          generatedHashtagsList: generated.join(' '),
          tagCount: generated.length,
          recommendedPlatform: 'Instagram / TikTok / YouTube Shorts',
        };
      }
      case 'thumbnail-aspect-ratio-calculator': {
        const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
        const divisor = gcd(aspectWidth, aspectHeight);
        const ratio = `${aspectWidth / divisor}:${aspectHeight / divisor}`;
        return {
          calculatedRatio: ratio,
          isStandardYtRatio: ratio === '16:9' ? 'Yes (Perfect for YouTube)' : 'No',
          totalPixels: aspectWidth * aspectHeight,
        };
      }
      case 'influencer-rate-calculator': {
        // Average rate is typically $100 per 10,000 followers, scaled by engagement
        const base = (followersCount / 10000) * 100;
        const ratePost = base * (1 + (likesCount / followersCount));
        return {
          estimatedPostRate: Math.round(ratePost),
          estimatedStoryRate: Math.round(ratePost * 0.6),
          estimatedVideoOrReelRate: Math.round(ratePost * 1.5),
        };
      }
      case 'cpm-calculator': {
        // CPM = Cost / (Impressions / 1000)
        const cpm = impressionsCount > 0 ? (cpmBudget / (impressionsCount / 1000)) : 0;
        return {
          calculatedCpm: parseFloat(cpm.toFixed(2)),
          totalImpressionsTargeted: impressionsCount,
          campaignBudgetAllocated: cpmBudget,
        };
      }
      case 'ctr-calculator': {
        // CTR = (Clicks / Impressions) * 100
        const ctr = impressionsCount > 0 ? (clicksCount / impressionsCount) * 100 : 0;
        return {
          totalClicksRecorded: clicksCount,
          totalImpressionsServed: impressionsCount,
          calculatedCtrPct: parseFloat(ctr.toFixed(2)),
        };
      }
      case 'roas-calculator': {
        // ROAS = Revenue / Spend
        const roas = adSpend > 0 ? (adRevenue / adSpend) : 0;
        const roasPercentage = roas * 100;
        return {
          totalAdSpend: adSpend,
          totalRevenueGenerated: adRevenue,
          calculatedRoasMultiplier: `${roas.toFixed(2)}x`,
          roasPercentagePct: parseFloat(roasPercentage.toFixed(2)),
        };
      }
      case 'burn-rate-calculator': {
        // Monthly Burn = (Starting Cash - Ending Cash) / Months
        const totalSpent = startingCash - endingCash;
        const burnRate = burnMonths > 0 ? (totalSpent / burnMonths) : 0;
        const runway = burnRate > 0 ? (endingCash / burnRate) : 999;
        return {
          netCashSpent: totalSpent,
          monthlyBurnRate: parseFloat(burnRate.toFixed(2)),
          estimatedRunwayMonths: isFinite(runway) ? parseFloat(runway.toFixed(1)) : 999,
        };
      }
      case 'profit-forecast-calculator': {
        // Forecast Revenue next 12 months with Growth
        let currentMonthRev = sellingPrice * 100; // Mock current monthly revenue
        let futureRev12Months = currentMonthRev;
        for (let i = 0; i < 12; i++) {
          futureRev12Months *= (1 + momGrowthPct / 100);
        }
        const marginMultiplier = (referralFeePct / 100) || 0.3; // fallback margin estimate
        return {
          currentEstimatedMonthlyRevenue: Math.round(currentMonthRev),
          projectedMonthlyRevenueIn12Months: Math.round(futureRev12Months),
          estimatedProfitIn12Months: Math.round(futureRev12Months * marginMultiplier),
        };
      }
      case 'invoice-generator':
      case 'quote-generator': {
        const subtotal = invoiceItemQty * invoiceItemRate;
        const taxAmount = subtotal * (invoiceTaxPct / 100);
        const grandTotal = subtotal + taxAmount;
        return {
          billingSender: senderName,
          billingClient: clientName,
          itemsCount: invoiceItemQty,
          itemBaseRate: invoiceItemRate,
          subtotalAmount: subtotal,
          taxAmountCalculated: parseFloat(taxAmount.toFixed(2)),
          grandTotalPayable: parseFloat(grandTotal.toFixed(2)),
        };
      }
      default:
        return {};
    }
  }, [
    activeTab,
    sellingPrice,
    productCost,
    referralFeePct,
    shippingWeight,
    flatShippingCost,
    targetMarginPct,
    fixedCosts,
    variableCost,
    investmentAmt,
    returnAmt,
    followersCount,
    likesCount,
    commentsCount,
    sharesCount,
    cpmBudget,
    impressionsCount,
    ytUrl,
    nicheTopic,
    aspectWidth,
    aspectHeight,
    commissionPct,
    packageLength,
    packageWidth,
    packageHeight,
    startingCash,
    endingCash,
    burnMonths,
    momGrowthPct,
    senderName,
    clientName,
    invoiceItemQty,
    invoiceItemRate,
    invoiceTaxPct,
  ]);

  const copyText = useMemo(() => {
    return `Tool: ${activeTab}\nResults: ${JSON.stringify(results, null, 2)}`;
  }, [activeTab, results]);

  const ECOMMERCE_TABS = useMemo(() => [
    'amazon-fee-calculator',
    'flipkart-fee-calculator',
    'shopify-profit-calculator',
    'product-margin-calculator',
    'break-even-calculator',
    'roi-calculator',
    'selling-price-calculator',
    'commission-calculator',
    'shipping-cost-calculator',
    'marketplace-fee-calculator',
  ], []);

  const CREATOR_TABS = useMemo(() => [
    'youtube-thumbnail-downloader',
    'youtube-tag-generator',
    'youtube-title-generator',
    'instagram-engagement-calculator',
    'tiktok-engagement-calculator',
    'hashtag-generator',
    'thumbnail-aspect-ratio-calculator',
    'influencer-rate-calculator',
    'cpm-calculator',
    'ctr-calculator',
    'roas-calculator',
  ], []);

  const BUSINESS_TABS = useMemo(() => [
    'burn-rate-calculator',
    'profit-forecast-calculator',
    'invoice-generator',
    'quote-generator',
  ], []);

  const { visibleTabs, hubTitle, gridClass } = useMemo(() => {
    if (CREATOR_TABS.includes(activeTab as any)) {
      return {
        visibleTabs: [
          ['youtube-thumbnail-downloader', '🖼️ YT Thumbnail'],
          ['youtube-tag-generator', '🏷️ YT Tag Gen'],
          ['youtube-title-generator', '📝 YT Title Gen'],
          ['instagram-engagement-calculator', '📸 IG Engagement'],
          ['tiktok-engagement-calculator', '🎵 TikTok Eng'],
          ['hashtag-generator', '#️⃣ Hashtag Gen'],
          ['thumbnail-aspect-ratio-calculator', '📐 Aspect Ratio'],
          ['influencer-rate-calculator', '⭐ Influencer Rates'],
          ['cpm-calculator', '📊 CPM Calculator'],
          ['ctr-calculator', '📈 CTR Calculator'],
          ['roas-calculator', '💸 ROAS Calculator'],
        ] as const,
        hubTitle: 'Social Media & Creator AI Hub',
        gridClass: 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-1.5 p-1.5 bg-slate-100 rounded-2xl',
      };
    }
    if (BUSINESS_TABS.includes(activeTab as any)) {
      return {
        visibleTabs: [
          ['burn-rate-calculator', '🔥 Burn & Runway'],
          ['profit-forecast-calculator', '📈 Profit Forecast'],
          ['invoice-generator', '📄 Invoice Gen'],
          ['quote-generator', '💬 Quote Gen'],
        ] as const,
        hubTitle: 'Business Operations & Invoicing',
        gridClass: 'grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 bg-slate-100 rounded-2xl',
      };
    }
    return {
      visibleTabs: [
        ['amazon-fee-calculator', '📦 Amazon FBA Fees'],
        ['flipkart-fee-calculator', '🛍️ Flipkart Fees'],
        ['shopify-profit-calculator', '🏷️ Shopify Profit'],
        ['product-margin-calculator', '📈 Product Margin'],
        ['break-even-calculator', '⚖️ Break Even'],
        ['roi-calculator', '💰 ROI Calculator'],
        ['selling-price-calculator', '🏷️ Selling Price'],
        ['commission-calculator', '🤝 Commission'],
        ['shipping-cost-calculator', '🚚 Shipping cost'],
        ['marketplace-fee-calculator', '🛒 Marketplace Fee'],
      ] as const,
      hubTitle: 'E-Commerce Fees & Pricing Hub',
      gridClass: 'grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-1.5 p-1.5 bg-slate-100 rounded-2xl',
    };
  }, [activeTab, CREATOR_TABS, BUSINESS_TABS]);

  return (
    <div className="space-y-6">
      {/* Category Hub Title */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-500">
          📍 {hubTitle}
        </span>
        <span className="text-[10px] text-slate-400 font-medium">
          Showing {visibleTabs.length} related calculators
        </span>
      </div>

      {/* Tabs list */}
      <div className={gridClass}>
        {visibleTabs.map(([tab, label]) => (
          <button
            key={tab}
            id={`tab-btn-${tab}`}
            onClick={() => {
              router.push('/tools/' + tab);
            }}
            className={`py-2 px-1 text-center text-xs font-bold rounded-xl transition-all ${
              activeTab === tab
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* API Settings Panel */}
      <AiSettingsPanel settings={settings} />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel */}
        <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">
            Calculator Inputs
          </h3>

          <div className="space-y-4">
            {/* 1. Ecommerce / Pricing / Commission Sliders */}
            {['amazon-fee-calculator', 'marketplace-fee-calculator', 'shopify-profit-calculator', 'product-margin-calculator', 'selling-price-calculator', 'commission-calculator', 'invoice-generator', 'quote-generator'].includes(activeTab) && (
              <>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="selling-price-input">Selling Price / Item Value ({currencySymbol})</label>
                    <span>{currencySymbol}{sellingPrice}</span>
                  </div>
                  <input
                    id="selling-price-input"
                    type="range"
                    min="1"
                    max="5000"
                    step="5"
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>

                {['amazon-fee-calculator', 'marketplace-fee-calculator', 'shopify-profit-calculator', 'product-margin-calculator', 'selling-price-calculator'].includes(activeTab) && (
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                      <label htmlFor="product-cost-input">Product Cost / Cost of Goods ({currencySymbol})</label>
                      <span>{currencySymbol}{productCost}</span>
                    </div>
                    <input
                      id="product-cost-input"
                      type="range"
                      min="1"
                      max="4000"
                      step="5"
                      value={productCost}
                      onChange={(e) => setProductCost(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>
                )}

                {['amazon-fee-calculator', 'marketplace-fee-calculator'].includes(activeTab) && (
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                      <label htmlFor="referral-fee-input">Referral / Category Fee (%)</label>
                      <span>{referralFeePct}%</span>
                    </div>
                    <input
                      id="referral-fee-input"
                      type="range"
                      min="1"
                      max="50"
                      step="1"
                      value={referralFeePct}
                      onChange={(e) => setReferralFeePct(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>
                )}

                {activeTab === 'selling-price-calculator' && (
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                      <label htmlFor="target-margin-input">Desired Profit Margin (%)</label>
                      <span>{targetMarginPct}%</span>
                    </div>
                    <input
                      id="target-margin-input"
                      type="range"
                      min="1"
                      max="95"
                      step="1"
                      value={targetMarginPct}
                      onChange={(e) => setTargetMarginPct(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>
                )}

                {activeTab === 'commission-calculator' && (
                  <div>
                    <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                      <label htmlFor="commission-pct-input">Commission Rate (%)</label>
                      <span>{commissionPct}%</span>
                    </div>
                    <input
                      id="commission-pct-input"
                      type="range"
                      min="0"
                      max="100"
                      step="1"
                      value={commissionPct}
                      onChange={(e) => setCommissionPct(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>
                )}
              </>
            )}

            {/* 2. Break Even Inputs */}
            {activeTab === 'break-even-calculator' && (
              <>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="fixed-costs-input">Fixed Costs ({currencySymbol})</label>
                    <span>{currencySymbol}{fixedCosts.toLocaleString()}</span>
                  </div>
                  <input
                    id="fixed-costs-input"
                    type="range"
                    min="100"
                    max="100000"
                    step="500"
                    value={fixedCosts}
                    onChange={(e) => setFixedCosts(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="variable-cost-input">Variable Cost per Unit ({currencySymbol})</label>
                    <span>{currencySymbol}{variableCost}</span>
                  </div>
                  <input
                    id="variable-cost-input"
                    type="range"
                    min="0"
                    max="1000"
                    step="5"
                    value={variableCost}
                    onChange={(e) => setVariableCost(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="breakeven-price-input">Unit Selling Price ({currencySymbol})</label>
                    <span>{currencySymbol}{sellingPrice}</span>
                  </div>
                  <input
                    id="breakeven-price-input"
                    type="range"
                    min="1"
                    max="2000"
                    step="5"
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
              </>
            )}

            {/* 3. ROI Calculator */}
            {activeTab === 'roi-calculator' && (
              <>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="invest-amt-input">Amount Invested ({currencySymbol})</label>
                    <span>{currencySymbol}{investmentAmt.toLocaleString()}</span>
                  </div>
                  <input
                    id="invest-amt-input"
                    type="range"
                    min="100"
                    max="100000"
                    step="500"
                    value={investmentAmt}
                    onChange={(e) => setInvestmentAmt(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="return-amt-input">Amount Returned ({currencySymbol})</label>
                    <span>{currencySymbol}{returnAmt.toLocaleString()}</span>
                  </div>
                  <input
                    id="return-amt-input"
                    type="range"
                    min="100"
                    max="200000"
                    step="500"
                    value={returnAmt}
                    onChange={(e) => setReturnAmt(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
              </>
            )}

            {/* 4. Creator Channels & Engagement Sliders */}
            {['instagram-engagement-calculator', 'tiktok-engagement-calculator', 'influencer-rate-calculator'].includes(activeTab) && (
              <>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="followers-input">Followers / Audience Size</label>
                    <span>{followersCount.toLocaleString()}</span>
                  </div>
                  <input
                    id="followers-input"
                    type="range"
                    min="500"
                    max="10000000"
                    step="500"
                    value={followersCount}
                    onChange={(e) => setFollowersCount(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="likes-input">Average Likes per Post</label>
                    <span>{likesCount.toLocaleString()}</span>
                  </div>
                  <input
                    id="likes-input"
                    type="range"
                    min="0"
                    max="1000000"
                    step="100"
                    value={likesCount}
                    onChange={(e) => setLikesCount(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="comments-input">Average Comments per Post</label>
                    <span>{commentsCount.toLocaleString()}</span>
                  </div>
                  <input
                    id="comments-input"
                    type="range"
                    min="0"
                    max="100000"
                    step="10"
                    value={commentsCount}
                    onChange={(e) => setCommentsCount(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
              </>
            )}

            {/* 5. Shipping Cost Calculator Details */}
            {activeTab === 'shipping-cost-calculator' && (
              <>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="shipping-weight-input">Package Weight (lbs)</label>
                    <span>{shippingWeight} lbs</span>
                  </div>
                  <input
                    id="shipping-weight-input"
                    type="range"
                    min="1"
                    max="150"
                    step="1"
                    value={shippingWeight}
                    onChange={(e) => setShippingWeight(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label htmlFor="length-input" className="block text-[10px] font-semibold text-slate-500 mb-1">Length (in)</label>
                    <input
                      id="length-input"
                      type="number"
                      value={packageLength}
                      onChange={(e) => setPackageLength(Number(e.target.value))}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2"
                    />
                  </div>
                  <div>
                    <label htmlFor="width-input" className="block text-[10px] font-semibold text-slate-500 mb-1">Width (in)</label>
                    <input
                      id="width-input"
                      type="number"
                      value={packageWidth}
                      onChange={(e) => setPackageWidth(Number(e.target.value))}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2"
                    />
                  </div>
                  <div>
                    <label htmlFor="height-input" className="block text-[10px] font-semibold text-slate-500 mb-1">Height (in)</label>
                    <input
                      id="height-input"
                      type="number"
                      value={packageHeight}
                      onChange={(e) => setPackageHeight(Number(e.target.value))}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2"
                    />
                  </div>
                </div>
              </>
            )}

            {/* 6. YT Thumbnail Downloader Url */}
            {activeTab === 'youtube-thumbnail-downloader' && (
              <div>
                <label htmlFor="yt-url-input" className="block text-xs font-semibold text-slate-500 mb-1">YouTube Video Link</label>
                <input
                  id="yt-url-input"
                  type="text"
                  value={ytUrl}
                  onChange={(e) => setYtUrl(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:outline-indigo-500"
                  placeholder="https://www.youtube.com/watch?v=..."
                />
              </div>
            )}

            {/* 7. YouTube tag/title niche topics */}
            {['youtube-tag-generator', 'youtube-title-generator', 'hashtag-generator'].includes(activeTab) && (
              <div>
                <label htmlFor="niche-topic-input" className="block text-xs font-semibold text-slate-500 mb-1">
                  {nicheMetadata.label}
                </label>
                <input
                  id="niche-topic-input"
                  type="text"
                  value={nicheTopic}
                  onChange={(e) => setNicheTopic(e.target.value)}
                  className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:outline-indigo-500"
                  placeholder={nicheMetadata.placeholder}
                />
              </div>
            )}

            {/* 8. Thumbnail Aspect Ratio Inputs */}
            {activeTab === 'thumbnail-aspect-ratio-calculator' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="aspect-width-input" className="block text-xs font-semibold text-slate-500 mb-1">Width (px)</label>
                  <input
                    id="aspect-width-input"
                    type="number"
                    value={aspectWidth}
                    onChange={(e) => setAspectWidth(Number(e.target.value))}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:outline-indigo-500"
                  />
                </div>
                <div>
                  <label htmlFor="aspect-height-input" className="block text-xs font-semibold text-slate-500 mb-1">Height (px)</label>
                  <input
                    id="aspect-height-input"
                    type="number"
                    value={aspectHeight}
                    onChange={(e) => setAspectHeight(Number(e.target.value))}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:outline-indigo-500"
                  />
                </div>
              </div>
            )}

            {/* 9. CPM Calculator */}
            {activeTab === 'cpm-calculator' && (
              <>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="cpm-budget-input">Campaign Budget ({currencySymbol})</label>
                    <span>{currencySymbol}{cpmBudget.toLocaleString()}</span>
                  </div>
                  <input
                    id="cpm-budget-input"
                    type="range"
                    min="10"
                    max="50000"
                    step="50"
                    value={cpmBudget}
                    onChange={(e) => setCpmBudget(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="impressions-input">Target Impressions</label>
                    <span>{impressionsCount.toLocaleString()}</span>
                  </div>
                  <input
                    id="impressions-input"
                    type="range"
                    min="1000"
                    max="5000000"
                    step="5000"
                    value={impressionsCount}
                    onChange={(e) => setImpressionsCount(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
              </>
            )}

            {/* Click-Through Rate (CTR) */}
            {activeTab === 'ctr-calculator' && (
              <>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="ctr-clicks-input">Total Clicks</label>
                    <span>{clicksCount.toLocaleString()}</span>
                  </div>
                  <input
                    id="ctr-clicks-input"
                    type="range"
                    min="1"
                    max="250000"
                    step="100"
                    value={clicksCount}
                    onChange={(e) => setClicksCount(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="ctr-impressions-input">Total Impressions</label>
                    <span>{impressionsCount.toLocaleString()}</span>
                  </div>
                  <input
                    id="ctr-impressions-input"
                    type="range"
                    min="100"
                    max="5000000"
                    step="1000"
                    value={impressionsCount}
                    onChange={(e) => setImpressionsCount(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
              </>
            )}

            {/* ROAS Calculator */}
            {activeTab === 'roas-calculator' && (
              <>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="roas-revenue-input">Total Revenue ({currencySymbol})</label>
                    <span>{currencySymbol}{adRevenue.toLocaleString()}</span>
                  </div>
                  <input
                    id="roas-revenue-input"
                    type="range"
                    min="10"
                    max="100000"
                    step="100"
                    value={adRevenue}
                    onChange={(e) => setAdRevenue(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="roas-spend-input">Total Ad Spend ({currencySymbol})</label>
                    <span>{currencySymbol}{adSpend.toLocaleString()}</span>
                  </div>
                  <input
                    id="roas-spend-input"
                    type="range"
                    min="5"
                    max="50000"
                    step="50"
                    value={adSpend}
                    onChange={(e) => setAdSpend(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
              </>
            )}

            {/* 10. Startup Burn Rate */}
            {activeTab === 'burn-rate-calculator' && (
              <>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="starting-cash-input">Starting Cash ({currencySymbol})</label>
                    <span>{currencySymbol}{startingCash.toLocaleString()}</span>
                  </div>
                  <input
                    id="starting-cash-input"
                    type="range"
                    min="1000"
                    max="1000000"
                    step="5000"
                    value={startingCash}
                    onChange={(e) => setStartingCash(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="ending-cash-input">Ending Cash ({currencySymbol})</label>
                    <span>{currencySymbol}{endingCash.toLocaleString()}</span>
                  </div>
                  <input
                    id="ending-cash-input"
                    type="range"
                    min="0"
                    max={startingCash}
                    step="5000"
                    value={endingCash}
                    onChange={(e) => setEndingCash(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="burn-months-input">Time Period (Months)</label>
                    <span>{burnMonths} Months</span>
                  </div>
                  <input
                    id="burn-months-input"
                    type="range"
                    min="1"
                    max="24"
                    step="1"
                    value={burnMonths}
                    onChange={(e) => setBurnMonths(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
              </>
            )}

            {/* 11. Profit Forecast */}
            {activeTab === 'profit-forecast-calculator' && (
              <>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="forecast-price-input">Average Order Value ({currencySymbol})</label>
                    <span>{currencySymbol}{sellingPrice}</span>
                  </div>
                  <input
                    id="forecast-price-input"
                    type="range"
                    min="1"
                    max="1000"
                    step="5"
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1">
                    <label htmlFor="mom-growth-input">Month-over-Month Growth (%)</label>
                    <span>{momGrowthPct}%</span>
                  </div>
                  <input
                    id="mom-growth-input"
                    type="range"
                    min="-10"
                    max="50"
                    step="1"
                    value={momGrowthPct}
                    onChange={(e) => setMomGrowthPct(Number(e.target.value))}
                    className="w-full accent-indigo-600"
                  />
                </div>
              </>
            )}

            {/* 12. Invoice & Quotes Generator inputs */}
            {['invoice-generator', 'quote-generator'].includes(activeTab) && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="sender-name-input" className="block text-xs font-semibold text-slate-500 mb-1">From (Sender)</label>
                    <input
                      id="sender-name-input"
                      type="text"
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2"
                    />
                  </div>
                  <div>
                    <label htmlFor="client-name-input" className="block text-xs font-semibold text-slate-500 mb-1">To (Client)</label>
                    <input
                      id="client-name-input"
                      type="text"
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label htmlFor="invoice-qty-input" className="block text-[10px] font-semibold text-slate-500 mb-1">Item Qty</label>
                    <input
                      id="invoice-qty-input"
                      type="number"
                      value={invoiceItemQty}
                      onChange={(e) => setInvoiceItemQty(Number(e.target.value))}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2"
                    />
                  </div>
                  <div>
                    <label htmlFor="invoice-rate-input" className="block text-[10px] font-semibold text-slate-500 mb-1">Unit Rate ({currencySymbol})</label>
                    <input
                      id="invoice-rate-input"
                      type="number"
                      value={invoiceItemRate}
                      onChange={(e) => setInvoiceItemRate(Number(e.target.value))}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2"
                    />
                  </div>
                  <div>
                    <label htmlFor="invoice-tax-input" className="block text-[10px] font-semibold text-slate-500 mb-1">Tax (%)</label>
                    <input
                      id="invoice-tax-input"
                      type="number"
                      value={invoiceTaxPct}
                      onChange={(e) => setInvoiceTaxPct(Number(e.target.value))}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2"
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-xs h-full flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-sans">
                Calculation Output
              </span>

              <div className="mt-4 space-y-3 font-sans text-xs">
                {Object.entries(results).map(([key, val]) => (
                  <div key={key} className="flex justify-between border-b border-indigo-100/50 pb-2">
                    <span className="text-slate-500 capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                    <span className="font-bold text-slate-800">
                      {typeof val === 'number'
                        ? key.toLowerCase().includes('pct') || key.toLowerCase().includes('ratio') || key.toLowerCase().includes('count')
                          ? `${val.toLocaleString()}%`
                          : key.toLowerCase().includes('qty') || key.toLowerCase().includes('units') || key.toLowerCase().includes('lbs') || key.toLowerCase().includes('pixels') || key.toLowerCase().includes('months')
                            ? val.toLocaleString()
                            : `${currencySymbol}${val.toLocaleString()}`
                        : String(val)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* YouTube Thumbnail Preview */}
            {activeTab === 'youtube-thumbnail-downloader' && results.videoId && (
              <div className="mt-4 border border-indigo-100 rounded-xl overflow-hidden shadow-xs bg-white p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={results.highResolutionUrl}
                  alt="YouTube Thumbnail Preview"
                  className="w-full aspect-video object-cover rounded-lg"
                  onError={(e) => {
                    // Fallback to standard resolution if highres fails
                    (e.target as HTMLImageElement).src = results.standardResolutionUrl;
                  }}
                />
              </div>
            )}

            {/* AI Enhancement Section */}
            {['youtube-tag-generator', 'youtube-title-generator', 'hashtag-generator'].includes(activeTab) && (
              <div className="mt-6 border-t border-indigo-100/50 pt-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="h-3 w-3" /> Advanced AI Generator
                  </span>
                  <button
                    type="button"
                    disabled={isGenerating || !nicheTopic.trim()}
                    onClick={generateAiContent}
                    className="py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition disabled:opacity-50 flex items-center gap-1 cursor-pointer"
                  >
                    {isGenerating ? 'Generating...' : '✨ Generate with AI'}
                  </button>
                </div>

                {aiError && (
                  <div className="mt-2 text-xs text-rose-600 bg-rose-50 border border-rose-100 rounded-lg p-2.5">
                    {aiError}
                  </div>
                )}

                {isGenerating && (
                  <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500 animate-pulse">
                    Analyzing topic &quot;{nicheTopic}&quot; and generating tags...
                  </div>
                )}

                {aiOutput && !isGenerating && (
                  <div className="relative rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden mt-3">
                    <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-2">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                        AI Output
                      </span>
                      <CopyBtn value={aiOutput} />
                    </div>
                    <pre className="max-h-[300px] overflow-auto p-4 font-mono text-xs text-slate-800 whitespace-pre-wrap break-words bg-slate-50/50">
                      <code>{aiOutput}</code>
                    </pre>
                  </div>
                )}

                {aiOutput && !isGenerating && (
                  <div className="mt-2 text-[10px] text-slate-400 font-medium">
                    Generated via {settings.apiKey ? 'your API key' : 'secure server-side key'}. {settings.apiKey ? '' : 'Cached for 24h.'}
                  </div>
                )}
              </div>
            )}

            <div className="mt-5 flex justify-end border-t border-indigo-100/50 pt-4">
              <CopyBtn value={copyText} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
