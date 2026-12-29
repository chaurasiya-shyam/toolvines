'use client';

import { useRupeeDefaults } from '@/lib/hooks/useRupeeDefaults';
import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { getLocalCurrencySymbol, numberLocale } from '@/lib/currency-detection';

type BusinessTab =
  | 'youtube'
  | 'fuel'
  | 'cac-ltv'
  | 'saas'
  | 'valuation';

const SCREEN_BY_TOOL: Record<string, BusinessTab> = {
  'youtube-money-calculator': 'youtube',
  'fuel-cost-calculator': 'fuel',
  'cac-ltv-calculator': 'cac-ltv',
  'saas-pricing-calculator': 'saas',
  'business-valuation-calculator': 'valuation',
};

export default function BusinessCreatorCalculators({ tool }: ToolRendererProps) {
  const activeTab = SCREEN_BY_TOOL[tool.id] ?? 'youtube';

  const [currencySymbol, setCurrencySymbol] = useState('₹');

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrencySymbol(getLocalCurrencySymbol());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // YouTube Money State
  const [dailyViews, setDailyViews] = useState<number>(20000);
  const [rpm, setRpm] = useState<number>(4.5); // Rs/month after solar

  // Fuel Cost State
  const [tripDistance, setTripDistance] = useState<number>(350); // km
  const [fuelEfficiency, setFuelEfficiency] = useState<number>(15); // km/L
  const [fuelPrice, setFuelPrice] = useState<number>(100); // Rs/L
  const [travelers, setTravelers] = useState<number>(4); // Rs 7L

  // CAC-LTV State
  const [marketingSpend, setMarketingSpend] = useState<number>(500000);
  const [acquiredCustomers, setAcquiredCustomers] = useState<number>(100);
  const [arpu, setArpu] = useState<number>(3000); // annual revenue per customer
  const [churnRate, setChurnRate] = useState<number>(15); // % annual churn
  const [marginPct, setMarginPct] = useState<number>(70); // gross margin %

  // SaaS Pricing State
  const [saasSubscribers, setSaasSubscribers] = useState<number>(500);
  const [pricePerSeat, setPricePerSeat] = useState<number>(29);
  const [annualChurn, setAnnualChurn] = useState<number>(8);

  // Business Valuation State
  const [annualRevenue, setAnnualRevenue] = useState<number>(12000000); // 1.2 Crore
  const [ebitdaMargin, setEbitdaMargin] = useState<number>(20); // 20%
  const [industryMultiple, setIndustryMultiple] = useState<number>(6); // EBITDA multiple
  const [valuationGrowthPct, setValuationGrowthPct] = useState<number>(5);
  const [valuationDiscountPct, setValuationDiscountPct] = useState<number>(10);
  const [terminalGrowthPct, setTerminalGrowthPct] = useState<number>(3);

  useRupeeDefaults(() => {
    setRpm(60);
    setPricePerSeat(999);
  });

  // 1. YouTube Earnings
  const youtubeResults = useMemo(() => {
    const daily = (dailyViews / 1000) * rpm;
    const monthly = daily * 30.4;
    const annual = daily * 365;
    return {
      daily: Math.round(daily),
      monthly: Math.round(monthly),
      annual: Math.round(annual),
    };
  }, [dailyViews, rpm]);

  // 4. Fuel Cost
  const fuelResults = useMemo(() => {
    const fuelNeeded = fuelEfficiency > 0 ? tripDistance / fuelEfficiency : 0;
    const totalCost = fuelNeeded * fuelPrice;
    const splitCost = travelers > 0 ? totalCost / travelers : totalCost;
    return {
      fuelNeeded: parseFloat(fuelNeeded.toFixed(1)),
      totalCost: Math.round(totalCost),
      splitCost: Math.round(splitCost),
    };
  }, [tripDistance, fuelEfficiency, fuelPrice, travelers]);

  // 6. CAC-LTV
  const cacLtvResults = useMemo(() => {
    const cac = acquiredCustomers > 0 ? marketingSpend / acquiredCustomers : 0;
    const customerLifespan = churnRate > 0 ? 100 / churnRate : 0; // in years
    const grossFraction = Math.max(0, Math.min(100, marginPct)) / 100;
    const ltv = arpu * customerLifespan * grossFraction;
    const ratio = cac > 0 ? ltv / cac : 0;
    const monthlyGrossProfitPerUser = (arpu / 12) * grossFraction;
    const paybackMonths = monthlyGrossProfitPerUser > 0 ? cac / monthlyGrossProfitPerUser : 0;

    let health = 'Unhealthy';
    if (ratio >= 3) health = 'Very Healthy';
    else if (ratio >= 1.5) health = 'Moderate';

    return {
      cac: Math.round(cac),
      ltv: Math.round(ltv),
      ratio: parseFloat(ratio.toFixed(2)),
      paybackMonths: parseFloat(paybackMonths.toFixed(1)),
      health,
    };
  }, [marketingSpend, acquiredCustomers, arpu, churnRate, marginPct]);

  // 7. SaaS Pricing (Monthly pricePerSeat * 12 months * 100/annualChurn)
  const saasResults = useMemo(() => {
    const mrr = saasSubscribers * pricePerSeat;
    const arr = mrr * 12;
    const lifespanMonths = annualChurn > 0 ? (100 / annualChurn) * 12 : 0;
    const ltv = annualChurn > 0 ? pricePerSeat * lifespanMonths : 0;
    return {
      mrr: Math.round(mrr),
      arr: Math.round(arr),
      ltv: Math.round(ltv),
      monthlyChurnPct: parseFloat((annualChurn / 12).toFixed(2)),
    };
  }, [saasSubscribers, pricePerSeat, annualChurn]);

  // 8. Business Valuation
  const valuationResults = useMemo(() => {
    const ebitda = annualRevenue * (ebitdaMargin / 100);
    const multipleValuation = ebitda * industryMultiple;

    const discountRate = Math.max(0.02, valuationDiscountPct / 100);
    const growthRate = valuationGrowthPct / 100;
    const safeTerminalGrowth = Math.min(discountRate - 0.01, terminalGrowthPct / 100);

    let dcfValuation = 0;
    let cf = ebitda;
    for (let i = 1; i <= 5; i++) {
      cf = cf * (1 + growthRate);
      dcfValuation += cf / Math.pow(1 + discountRate, i);
    }
    const terminalValue = (cf * (1 + safeTerminalGrowth)) / (discountRate - safeTerminalGrowth);
    dcfValuation += terminalValue / Math.pow(1 + discountRate, 5);

    return {
      ebitda: Math.round(ebitda),
      multipleValuation: Math.round(multipleValuation),
      dcfValuation: Math.round(dcfValuation),
      effectiveTerminalPct: parseFloat((safeTerminalGrowth * 100).toFixed(1)),
    };
  }, [annualRevenue, ebitdaMargin, industryMultiple, valuationGrowthPct, valuationDiscountPct, terminalGrowthPct]);

  const copyText = useMemo(() => {
    switch (activeTab) {
      case 'youtube':
        return `YouTube Earnings Estimation\nDaily Income: ${currencySymbol}${youtubeResults.daily}\nMonthly Income: ${currencySymbol}${youtubeResults.monthly}\nAnnual Income: ${currencySymbol}${youtubeResults.annual}`;
      case 'fuel':
        return `Fuel Cost Breakup\nTrip Distance: ${tripDistance} km\nTotal Fuel Needed: ${fuelResults.fuelNeeded} L\nTotal Trip Cost: ${currencySymbol}${fuelResults.totalCost}\nSplit Cost per traveler: ${currencySymbol}${fuelResults.splitCost}`;
      case 'cac-ltv':
        return `LTV:CAC Metrics Dashboard\nCAC: ${currencySymbol}${cacLtvResults.cac}\nCustomer LTV: ${currencySymbol}${cacLtvResults.ltv}\nPayback: ${cacLtvResults.paybackMonths} months\nLTV:CAC Ratio: ${cacLtvResults.ratio}x (${cacLtvResults.health})`;
      case 'saas':
        return `SaaS Revenue Projections\nMRR: ${currencySymbol}${saasResults.mrr}\nARR: ${currencySymbol}${saasResults.arr}\nAvg Customer LTV: ${currencySymbol}${saasResults.ltv}`;
      case 'valuation':
        return `Business Valuation Projections\nEBITDA: ${currencySymbol}${valuationResults.ebitda}\nMultiple Valuation: ${currencySymbol}${valuationResults.multipleValuation}\nDCF Valuation: ${currencySymbol}${valuationResults.dcfValuation}`;
    }
  }, [activeTab, youtubeResults, fuelResults, cacLtvResults, saasResults, valuationResults, tripDistance, currencySymbol]);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs block */}
        <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">
            Configure Inputs
          </h3>

          {/* YouTube inputs */}
          {activeTab === 'youtube' && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <label htmlFor="yt-views-input">Daily Video Views</label>
                  <span className="text-indigo-600 font-bold">{dailyViews.toLocaleString(numberLocale(currencySymbol))} Views</span>
                </div>
                <input
                  aria-label="Daily views slider"
                  type="range"
                  min="1000"
                  max="1000000"
                  step="5000"
                  value={dailyViews}
                  onChange={(e) => setDailyViews(Number(e.target.value))}
                  className="w-full mt-2 accent-indigo-600"
                />
                <input
                  id="yt-views-input"
                  type="number"
                  placeholder="0"
                  value={dailyViews === 0 ? '' : dailyViews}
                  onChange={(e) => setDailyViews(Math.max(0, Number(e.target.value)))}
                  className="tv-input mt-2"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <label htmlFor="yt-rpm-input">Expected RPM ({currencySymbol} per 1,000 views)</label>
                  <span className="text-indigo-600 font-bold">{currencySymbol}{rpm}</span>
                </div>
                <input
                  aria-label="Expected RPM slider"
                  type="range"
                  min="0.5"
                  max="100"
                  step="0.5"
                  value={Math.min(100, rpm)}
                  onChange={(e) => setRpm(Number(e.target.value))}
                  className="w-full mt-2 accent-indigo-600"
                />
                <input
                  id="yt-rpm-input"
                  type="number"
                  step="0.1"
                  min="0"
                  value={rpm === 0 ? '' : rpm}
                  onChange={(e) => setRpm(Math.max(0, Number(e.target.value)))}
                  className="tv-input mt-2"
                />
              </div>
            </div>
          )}



          {/* Fuel Cost inputs */}
          {activeTab === 'fuel' && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <span>Travel Distance</span>
                  <span className="text-indigo-600 font-bold">{tripDistance} km</span>
                </div>
                <input aria-label="Travel Distance"
                  type="range"
                  min="1"
                  max="2000"
                  step="10"
                  value={tripDistance}
                  onChange={(e) => setTripDistance(Number(e.target.value))}
                  className="w-full mt-2 accent-indigo-600"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="col-span-1">
                  <label className="tv-label" htmlFor="mileage-input">Mileage (km/L)</label>
                  <input
                    id="mileage-input"
                    type="number" placeholder="0"
                    value={fuelEfficiency === 0 ? '' : fuelEfficiency}
                    onChange={(e) => setFuelEfficiency(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div className="col-span-1">
                  <label className="tv-label" htmlFor="fuel-price-input">Fuel Cost</label>
                  <input
                    id="fuel-price-input"
                    type="number" placeholder="0"
                    value={fuelPrice === 0 ? '' : fuelPrice}
                    onChange={(e) => setFuelPrice(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div className="col-span-1">
                  <label className="tv-label" htmlFor="travelers-input">Travelers</label>
                  <input
                    id="travelers-input"
                    type="number" placeholder="0"
                    value={travelers === 0 ? '' : travelers}
                    onChange={(e) => setTravelers(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
              </div>
            </div>
          )}


          {/* CAC LTV inputs */}
          {activeTab === 'cac-ltv' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="tv-label" htmlFor="sales-spend-input">Sales & Marketing Spend</label>
                  <input
                    id="sales-spend-input"
                    type="number" placeholder="0"
                    value={marketingSpend === 0 ? '' : marketingSpend}
                    onChange={(e) => setMarketingSpend(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="acquired-cust-input">New Customers Acquired</label>
                  <input
                    id="acquired-cust-input"
                    type="number" placeholder="0"
                    value={acquiredCustomers === 0 ? '' : acquiredCustomers}
                    onChange={(e) => setAcquiredCustomers(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="tv-label" htmlFor="arpu-input">ARPU (Annual)</label>
                  <input
                    id="arpu-input"
                    type="number" placeholder="0"
                    value={arpu === 0 ? '' : arpu}
                    onChange={(e) => setArpu(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="churn-rate-input">Annual Churn (%)</label>
                  <input
                    id="churn-rate-input"
                    type="number" placeholder="0"
                    value={churnRate === 0 ? '' : churnRate}
                    onChange={(e) => setChurnRate(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="margin-pct-input">Gross Margin (%)</label>
                  <input
                    id="margin-pct-input"
                    type="number" placeholder="0"
                    value={marginPct === 0 ? '' : marginPct}
                    onChange={(e) => setMarginPct(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SaaS Pricing inputs */}
          {activeTab === 'saas' && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <span>SaaS Subscribers</span>
                  <span className="text-indigo-600 font-bold">{saasSubscribers} Members</span>
                </div>
                <input aria-label="SaaS Subscribers"
                  type="range"
                  min="50"
                  max="10000"
                  step="50"
                  value={saasSubscribers}
                  onChange={(e) => setSaasSubscribers(Number(e.target.value))}
                  className="w-full mt-2 accent-indigo-600"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="tv-label" htmlFor="price-seat-input">Price Per Seat ({currencySymbol})</label>
                  <input
                    id="price-seat-input"
                    type="number" placeholder="0"
                    value={pricePerSeat === 0 ? '' : pricePerSeat}
                    onChange={(e) => setPricePerSeat(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="annual-churn-input">Annual Churn (%)</label>
                  <input
                    id="annual-churn-input"
                    type="number" placeholder="0"
                    value={annualChurn === 0 ? '' : annualChurn}
                    onChange={(e) => setAnnualChurn(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Business Valuation inputs */}
          {activeTab === 'valuation' && (
            <div className="space-y-4">
              <div>
                <label className="tv-label" htmlFor="annual-revenue-input">Annual Revenue ({currencySymbol})</label>
                <input
                  id="annual-revenue-input"
                  type="number"
                  placeholder="0"
                  value={annualRevenue === 0 ? '' : annualRevenue}
                  onChange={(e) => setAnnualRevenue(Math.max(0, Number(e.target.value)))}
                  className="tv-input"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="tv-label" htmlFor="ebitda-margin-input">EBITDA Margin (%)</label>
                  <input
                    id="ebitda-margin-input"
                    type="number"
                    placeholder="0"
                    value={ebitdaMargin === 0 ? '' : ebitdaMargin}
                    onChange={(e) => setEbitdaMargin(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="ind-multiple-input">Industry EBITDA Multiple</label>
                  <input
                    id="ind-multiple-input"
                    type="number"
                    placeholder="0"
                    step="0.5"
                    value={industryMultiple === 0 ? '' : industryMultiple}
                    onChange={(e) => setIndustryMultiple(Math.max(0, Number(e.target.value)))}
                    className="tv-input"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3 border-t border-slate-100 pt-3">
                <div>
                  <label className="tv-label" htmlFor="val-growth-input">5Y Growth (%)</label>
                  <input
                    id="val-growth-input"
                    type="number"
                    step="0.5"
                    value={valuationGrowthPct}
                    onChange={(e) => setValuationGrowthPct(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="val-discount-input">WACC / Discount (%)</label>
                  <input
                    id="val-discount-input"
                    type="number"
                    min="2"
                    step="0.5"
                    value={valuationDiscountPct}
                    onChange={(e) => setValuationDiscountPct(Math.max(2, Number(e.target.value)))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="val-terminal-input">Terminal Growth (%)</label>
                  <input
                    id="val-terminal-input"
                    type="number"
                    step="0.5"
                    value={terminalGrowthPct}
                    onChange={(e) => setTerminalGrowthPct(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Outputs block */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-xs">
            {activeTab === 'youtube' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Estimated Monthly Earnings
                  </span>
                  <span className="text-5xl font-black text-indigo-700">
                    {currencySymbol}{youtubeResults.monthly.toLocaleString(numberLocale(currencySymbol))}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 text-xs">
                  <div>
                    <span className="block text-slate-500 font-sans">Daily Projected Revenue</span>
                    <span className="text-sm font-bold text-slate-800">
                      {currencySymbol}{youtubeResults.daily.toLocaleString(numberLocale(currencySymbol))}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">Annual Projected Revenue</span>
                    <span className="text-sm font-bold text-slate-800">
                      {currencySymbol}{youtubeResults.annual.toLocaleString(numberLocale(currencySymbol))}
                    </span>
                  </div>
                </div>
              </div>
            )}



            {activeTab === 'fuel' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Split Cost Per Traveler
                  </span>
                  <span className="text-5xl font-black text-indigo-700">
                    {currencySymbol} {fuelResults.splitCost.toLocaleString(numberLocale(currencySymbol))}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 text-xs">
                  <div>
                    <span className="block text-slate-500 font-sans">Total Journey Fuel Required</span>
                    <span className="text-sm font-bold text-slate-800">
                      {fuelResults.fuelNeeded} Liters
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">Total Fuel Bill</span>
                    <span className="text-sm font-bold text-slate-800">
                      {currencySymbol} {fuelResults.totalCost.toLocaleString(numberLocale(currencySymbol))}
                    </span>
                  </div>
                </div>
              </div>
            )}


            {activeTab === 'cac-ltv' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    LTV : CAC Health Ratio
                  </span>
                  <span className="text-5xl font-black text-indigo-700">
                    {cacLtvResults.ratio} x
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 text-xs">
                  <div>
                    <span className="block text-slate-500 font-sans">CAC Cost per User</span>
                    <span className="text-sm font-bold text-slate-800">
                      {currencySymbol} {cacLtvResults.cac.toLocaleString(numberLocale(currencySymbol))}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">Projected Customer LTV</span>
                    <span className="text-sm font-bold text-emerald-700">
                      {currencySymbol} {cacLtvResults.ltv.toLocaleString(numberLocale(currencySymbol))}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">CAC Payback Period</span>
                    <span className="text-sm font-bold text-slate-800">
                      {cacLtvResults.paybackMonths} Months
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">Health Evaluation</span>
                    <span className="text-sm font-bold text-indigo-700">
                      {cacLtvResults.health}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'saas' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Monthly Recurring Revenue (MRR)
                  </span>
                  <span className="text-5xl font-black text-indigo-700">
                    {currencySymbol}{saasResults.mrr.toLocaleString(numberLocale(currencySymbol))}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 border-t border-indigo-100 pt-4 text-xs">
                  <div>
                    <span className="block text-slate-500 font-sans">Annual ARR</span>
                    <span className="text-sm font-bold text-slate-800">
                      {currencySymbol}{saasResults.arr.toLocaleString(numberLocale(currencySymbol))}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">Customer LTV</span>
                    <span className="text-sm font-bold text-emerald-700">
                      {currencySymbol}{saasResults.ltv.toLocaleString(numberLocale(currencySymbol))}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">Monthly Churn</span>
                    <span className="text-sm font-bold text-slate-800">
                      {saasResults.monthlyChurnPct}%
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'valuation' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    EBITDA Multiplier Valuation
                  </span>
                  <span className="text-4xl font-black text-indigo-700">
                    {currencySymbol} {valuationResults.multipleValuation.toLocaleString(numberLocale(currencySymbol))}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 text-xs">
                  <div>
                    <span className="block text-slate-500 font-sans">Annual EBITDA Earnings</span>
                    <span className="text-sm font-bold text-slate-800">
                      {currencySymbol} {valuationResults.ebitda.toLocaleString(numberLocale(currencySymbol))}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">
                      5Y DCF Valuation ({valuationDiscountPct}% WACC / {valuationResults.effectiveTerminalPct}% Term)
                    </span>
                    <span className="text-sm font-bold text-indigo-700">
                      {currencySymbol} {valuationResults.dcfValuation.toLocaleString(numberLocale(currencySymbol))}
                    </span>
                  </div>
                </div>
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
