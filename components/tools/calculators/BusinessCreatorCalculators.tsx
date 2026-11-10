'use client';

import { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { getLocalCurrencySymbol } from '@/lib/currency-detection';
import { triggerNavigationProgress } from '@/components/navigation-progress';

type BusinessTab =
  | 'youtube'
  | 'electricity'
  | 'solar'
  | 'fuel'
  | 'runway'
  | 'cac-ltv'
  | 'saas'
  | 'valuation';

const TAB_ROUTES: Record<BusinessTab, string> = {
  youtube: 'youtube-money-calculator',
  electricity: 'electricity-bill-calculator',
  solar: 'solar-roi-calculator',
  fuel: 'fuel-cost-calculator',
  runway: 'startup-runway-calculator',
  'cac-ltv': 'cac-ltv-calculator',
  saas: 'saas-pricing-calculator',
  valuation: 'business-valuation-calculator',
};

export default function BusinessCreatorCalculators({ tool }: ToolRendererProps) {
  const [prevToolId, setPrevToolId] = useState(tool?.id);
  const [activeTab, setActiveTab] = useState<BusinessTab>(() => {
    if (!tool?.id) return 'youtube';
    if (tool.id === 'youtube-money-calculator') return 'youtube';
    if (tool.id === 'electricity-bill-calculator') return 'electricity';
    if (tool.id === 'solar-roi-calculator') return 'solar';
    if (tool.id === 'fuel-cost-calculator') return 'fuel';
    if (tool.id === 'startup-runway-calculator') return 'runway';
    if (tool.id === 'cac-ltv-calculator') return 'cac-ltv';
    if (tool.id === 'saas-pricing-calculator') return 'saas';
    if (tool.id === 'business-valuation-calculator') return 'valuation';
    return 'youtube';
  });

  const router = useRouter();

  if (tool?.id && tool.id !== prevToolId) {
    setPrevToolId(tool.id);
    const foundTab = Object.keys(TAB_ROUTES).find(
      (key) => TAB_ROUTES[key as BusinessTab] === tool.id
    ) as BusinessTab | undefined;
    if (foundTab) {
      setActiveTab(foundTab);
    }
  }

  const [currencySymbol, setCurrencySymbol] = useState('₹');

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrencySymbol(getLocalCurrencySymbol());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // YouTube Money State
  const [dailyViews, setDailyViews] = useState<number>(20000);
  const [rpm, setRpm] = useState<number>(4.5); // USD

  // Electricity Bill State
  const [powerWatts, setPowerWatts] = useState<number>(1500); // 1.5 kW
  const [usageHours, setUsageHours] = useState<number>(6); // 6 hours/day
  const [ratePerUnit, setRatePerUnit] = useState<number>(8); // Rs per kWh

  // Solar ROI State
  const [systemCost, setSystemCost] = useState<number>(250000); // Rs 2.5L
  const [subsidy, setSubsidy] = useState<number>(78000); // Rs 78k
  const [currentBill, setCurrentBill] = useState<number>(5000); // Rs/month
  const [solarBill, setSolarBill] = useState<number>(500); // Rs/month after solar

  // Fuel Cost State
  const [tripDistance, setTripDistance] = useState<number>(350); // km
  const [fuelEfficiency, setFuelEfficiency] = useState<number>(15); // km/L
  const [fuelPrice, setFuelPrice] = useState<number>(100); // Rs/L
  const [travelers, setTravelers] = useState<number>(4);

  // Startup Runway State
  const [cashBalance, setCashBalance] = useState<number>(5000000); // Rs 50L
  const [monthlyInflow, setMonthlyInflow] = useState<number>(200000); // Rs 2L
  const [monthlyOutflow, setMonthlyOutflow] = useState<number>(700000); // Rs 7L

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

  // 2. Electricity Bill
  const electricityResults = useMemo(() => {
    const dailyKwh = (powerWatts * usageHours) / 1000;
    const monthlyKwh = dailyKwh * 30;
    const monthlyBill = monthlyKwh * ratePerUnit;
    return {
      dailyUnits: parseFloat(dailyKwh.toFixed(2)),
      monthlyUnits: parseFloat(monthlyKwh.toFixed(1)),
      monthlyBill: Math.round(monthlyBill),
    };
  }, [powerWatts, usageHours, ratePerUnit]);

  // 3. Solar ROI
  const solarResults = useMemo(() => {
    const netCost = Math.max(0, systemCost - subsidy);
    const monthlySavings = Math.max(0, currentBill - solarBill);
    const annualSavings = monthlySavings * 12;
    const paybackYears = annualSavings > 0 ? netCost / annualSavings : 0;
    const savings25Years = annualSavings * 25 - netCost;
    return {
      netCost,
      monthlySavings,
      paybackYears: parseFloat(paybackYears.toFixed(1)),
      savings25Years: Math.round(savings25Years),
    };
  }, [systemCost, subsidy, currentBill, solarBill]);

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

  // 5. Startup Runway
  const runwayResults = useMemo(() => {
    const netBurn = Math.max(0, monthlyOutflow - monthlyInflow);
    const runwayMonths = netBurn > 0 ? cashBalance / netBurn : Infinity;
    return {
      netBurn,
      runway: runwayMonths === Infinity ? 'Infinite' : parseFloat(runwayMonths.toFixed(1)),
    };
  }, [cashBalance, monthlyInflow, monthlyOutflow]);

  // 6. CAC-LTV
  const cacLtvResults = useMemo(() => {
    const cac = acquiredCustomers > 0 ? marketingSpend / acquiredCustomers : 0;
    const customerLifespan = churnRate > 0 ? 100 / churnRate : 0; // in years
    const ltv = arpu * customerLifespan * (marginPct / 100);
    const ratio = cac > 0 ? ltv / cac : 0;

    let health = 'Unhealthy';
    if (ratio >= 3) health = 'Very Healthy';
    else if (ratio >= 1.5) health = 'Moderate';

    return {
      cac: Math.round(cac),
      ltv: Math.round(ltv),
      ratio: parseFloat(ratio.toFixed(2)),
      health,
    };
  }, [marketingSpend, acquiredCustomers, arpu, churnRate, marginPct]);

  // 7. SaaS Pricing
  const saasResults = useMemo(() => {
    const mrr = saasSubscribers * pricePerSeat;
    const arr = mrr * 12;
    const ltv = annualChurn > 0 ? pricePerSeat * (100 / annualChurn) : 0;
    return {
      mrr: Math.round(mrr),
      arr: Math.round(arr),
      ltv: Math.round(ltv),
    };
  }, [saasSubscribers, pricePerSeat, annualChurn]);

  // 8. Business Valuation
  const valuationResults = useMemo(() => {
    const ebitda = annualRevenue * (ebitdaMargin / 100);
    const multipleValuation = ebitda * industryMultiple;

    // Simple DCF with 10% discount rate, 5-year project, 3% terminal growth
    const discountRate = 0.1;
    let dcfValuation = 0;
    let cf = ebitda;
    for (let i = 1; i <= 5; i++) {
      cf = cf * 1.05; // 5% growth
      dcfValuation += cf / Math.pow(1 + discountRate, i);
    }
    const terminalValue = (cf * 1.03) / (discountRate - 0.03);
    dcfValuation += terminalValue / Math.pow(1 + discountRate, 5);

    return {
      ebitda: Math.round(ebitda),
      multipleValuation: Math.round(multipleValuation),
      dcfValuation: Math.round(dcfValuation),
    };
  }, [annualRevenue, ebitdaMargin, industryMultiple]);

  const copyText = useMemo(() => {
    switch (activeTab) {
      case 'youtube':
        return `YouTube Earnings Estimation\nDaily Income: ${currencySymbol}${youtubeResults.daily}\nMonthly Income: ${currencySymbol}${youtubeResults.monthly}\nAnnual Income: ${currencySymbol}${youtubeResults.annual}`;
      case 'electricity':
        return `Electricity Bill Estimate\nDaily Consumption: ${electricityResults.dailyUnits} kWh\nMonthly Bill: ${electricityResults.monthlyBill}`;
      case 'solar':
        return `Solar ROI Analysis\nNet Setup Cost: ${solarResults.netCost}\nMonthly bill Savings: ${solarResults.monthlySavings}\nPayback period: ${solarResults.paybackYears} Years\n25-Year Cumulative Savings: ${solarResults.savings25Years}`;
      case 'fuel':
        return `Fuel Cost Breakup\nTrip Distance: ${tripDistance} km\nTotal Fuel Needed: ${fuelResults.fuelNeeded} L\nTotal Trip Cost: ${fuelResults.totalCost}\nSplit Cost per traveler: ${fuelResults.splitCost}`;
      case 'runway':
        return `Startup Runway Projection\nNet Monthly Cash Burn: ${runwayResults.netBurn}\nProjected Runway: ${runwayResults.runway} Months`;
      case 'cac-ltv':
        return `LTV:CAC Metrics Dashboard\nCAC: ${cacLtvResults.cac}\nCustomer LTV: ${cacLtvResults.ltv}\nLTV:CAC Ratio: ${cacLtvResults.ratio}x (${cacLtvResults.health})`;
      case 'saas':
        return `SaaS Revenue Projections\nMRR: ${currencySymbol}${saasResults.mrr}\nARR: ${currencySymbol}${saasResults.arr}\nAvg Customer LTV: ${currencySymbol}${saasResults.ltv}`;
      case 'valuation':
        return `Business Valuation Projections\nEBITDA: ${valuationResults.ebitda}\nMultiple Valuation: ${valuationResults.multipleValuation}\nDCF Valuation: ${valuationResults.dcfValuation}`;
    }
  }, [
    activeTab,
    youtubeResults,
    electricityResults,
    solarResults,
    fuelResults,
    runwayResults,
    cacLtvResults,
    saasResults,
    valuationResults,
    tripDistance,
    currencySymbol,
  ]);

  return (
    <div className="space-y-6">
      {/* Tabs selectors */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
        {(
          [
            ['youtube', '🎥 YouTube'],
            ['electricity', '⚡ Electric Bill'],
            ['solar', '☀️ Solar ROI'],
            ['fuel', '🚗 Fuel Trip'],
            ['runway', '🚀 Startup Burn'],
            ['cac-ltv', '📈 LTV:CAC'],
            ['saas', '💻 SaaS MRR'],
            ['valuation', '🏢 Valuation'],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            onClick={() => {
              triggerNavigationProgress('Opening...');
              router.push('/tools/' + TAB_ROUTES[tab]);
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
                  <span>Daily Video Views</span>
                  <span className="text-indigo-600 font-bold">{dailyViews.toLocaleString()} Views</span>
                </div>
                <input
                  type="range"
                  min="1000"
                  max="1000000"
                  step="5000"
                  value={dailyViews}
                  onChange={(e) => setDailyViews(Number(e.target.value))}
                  className="w-full mt-2 accent-indigo-600"
                />
                <input
                  type="number" placeholder="0"
                  value={dailyViews === 0 ? '' : dailyViews}
                  onChange={(e) => setDailyViews(Number(e.target.value))}
                  className="tv-input mt-2"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <span>Expected RPM (per 1,000 views)</span>
                  <span className="text-indigo-600 font-bold">{currencySymbol}{rpm}</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="20"
                  step="0.1"
                  value={rpm}
                  onChange={(e) => setRpm(Number(e.target.value))}
                  className="w-full mt-2 accent-indigo-600"
                />
              </div>
            </div>
          )}

          {/* Electricity inputs */}
          {activeTab === 'electricity' && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <span>Appliance Power (Watts)</span>
                  <span className="text-indigo-600 font-bold">{powerWatts} W</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="10000"
                  step="50"
                  value={powerWatts}
                  onChange={(e) => setPowerWatts(Number(e.target.value))}
                  className="w-full mt-2 accent-indigo-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600">
                  <span>Daily Usage Duration</span>
                  <span className="text-indigo-600 font-bold">{usageHours} Hours/day</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="24"
                  value={usageHours}
                  onChange={(e) => setUsageHours(Number(e.target.value))}
                  className="w-full mt-2 accent-indigo-600"
                />
              </div>

              <div>
                <label className="tv-label" htmlFor="rate-per-unit-input">Utility Cost Rate (per kWh unit)</label>
                <input
                  id="rate-per-unit-input"
                  type="number" placeholder="0"
                  value={ratePerUnit === 0 ? '' : ratePerUnit}
                  onChange={(e) => setRatePerUnit(Number(e.target.value))}
                  className="tv-input"
                />
              </div>
            </div>
          )}

          {/* Solar ROI inputs */}
          {activeTab === 'solar' && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="tv-label" htmlFor="system-cost-input">Solar Setup Cost</label>
                  <input
                    id="system-cost-input"
                    type="number" placeholder="0"
                    value={systemCost === 0 ? '' : systemCost}
                    onChange={(e) => setSystemCost(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="subsidy-input">Government Subsidy</label>
                  <input
                    id="subsidy-input"
                    type="number" placeholder="0"
                    value={subsidy === 0 ? '' : subsidy}
                    onChange={(e) => setSubsidy(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="tv-label" htmlFor="current-bill-input">Current Monthly Bill</label>
                  <input
                    id="current-bill-input"
                    type="number" placeholder="0"
                    value={currentBill === 0 ? '' : currentBill}
                    onChange={(e) => setCurrentBill(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="solar-bill-input">Bill with Solar panels</label>
                  <input
                    id="solar-bill-input"
                    type="number" placeholder="0"
                    value={solarBill === 0 ? '' : solarBill}
                    onChange={(e) => setSolarBill(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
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
                <input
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

          {/* Startup Runway inputs */}
          {activeTab === 'runway' && (
            <div className="space-y-4">
              <div>
                <label className="tv-label" htmlFor="cash-balance-input">Current Cash Balance</label>
                <input
                  id="cash-balance-input"
                  type="number" placeholder="0"
                  value={cashBalance === 0 ? '' : cashBalance}
                  onChange={(e) => setCashBalance(Number(e.target.value))}
                  className="tv-input"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="tv-label" htmlFor="monthly-inflow-input">Monthly Cash Inflow</label>
                  <input
                    id="monthly-inflow-input"
                    type="number" placeholder="0"
                    value={monthlyInflow === 0 ? '' : monthlyInflow}
                    onChange={(e) => setMonthlyInflow(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="monthly-outflow-input">Monthly Cash Outflow</label>
                  <input
                    id="monthly-outflow-input"
                    type="number" placeholder="0"
                    value={monthlyOutflow === 0 ? '' : monthlyOutflow}
                    onChange={(e) => setMonthlyOutflow(Number(e.target.value))}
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
                <input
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
                <label className="tv-label" htmlFor="annual-revenue-input">Annual Revenue</label>
                <input
                  id="annual-revenue-input"
                  type="number" placeholder="0"
                  value={annualRevenue === 0 ? '' : annualRevenue}
                  onChange={(e) => setAnnualRevenue(Number(e.target.value))}
                  className="tv-input"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="tv-label" htmlFor="ebitda-margin-input">EBITDA Margin (%)</label>
                  <input
                    id="ebitda-margin-input"
                    type="number" placeholder="0"
                    value={ebitdaMargin === 0 ? '' : ebitdaMargin}
                    onChange={(e) => setEbitdaMargin(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="ind-multiple-input">Industry EBITDA Multiple</label>
                  <input
                    id="ind-multiple-input"
                    type="number" placeholder="0"
                    value={industryMultiple === 0 ? '' : industryMultiple}
                    onChange={(e) => setIndustryMultiple(Number(e.target.value))}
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
                    {currencySymbol}{youtubeResults.monthly.toLocaleString()}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 text-xs">
                  <div>
                    <span className="block text-slate-500 font-sans">Daily Projected Revenue</span>
                    <span className="text-sm font-bold text-slate-800">
                      {currencySymbol}{youtubeResults.daily.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">Annual Projected Revenue</span>
                    <span className="text-sm font-bold text-slate-800">
                      {currencySymbol}{youtubeResults.annual.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'electricity' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Estimated Monthly Power Cost
                  </span>
                  <span className="text-5xl font-black text-indigo-700">
                    ₹ {electricityResults.monthlyBill.toLocaleString()}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 text-xs">
                  <div>
                    <span className="block text-slate-500 font-sans">Daily Consumed Units</span>
                    <span className="text-sm font-bold text-slate-800">
                      {electricityResults.dailyUnits} kWh
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">Monthly Units Consumed</span>
                    <span className="text-sm font-bold text-slate-800">
                      {electricityResults.monthlyUnits} kWh
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'solar' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Payback Break-Even Timeline
                  </span>
                  <span className="text-5xl font-black text-indigo-700">
                    {solarResults.paybackYears} <span className="text-lg font-medium">Years</span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 text-xs">
                  <div>
                    <span className="block text-slate-500 font-sans">Net Installation Cost</span>
                    <span className="text-sm font-bold text-slate-800">
                      ₹ {solarResults.netCost.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">Monthly Bills Saved</span>
                    <span className="text-sm font-bold text-emerald-700">
                      ₹ {solarResults.monthlySavings.toLocaleString()}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="block text-slate-500 font-sans">Cumulative 25-Year Clean Savings</span>
                    <span className="text-sm font-bold text-indigo-700">
                      ₹ {solarResults.savings25Years.toLocaleString()}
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
                    ₹ {fuelResults.splitCost.toLocaleString()}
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
                      ₹ {fuelResults.totalCost.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'runway' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block">
                    Estimated Startup Runway
                  </span>
                  <span className="text-5xl font-black text-indigo-700">
                    {typeof runwayResults.runway === 'number'
                      ? `${runwayResults.runway} Months`
                      : runwayResults.runway}
                  </span>
                </div>

                <div className="border-t border-indigo-100 pt-4 text-xs space-y-2">
                  <div>
                    <span className="block text-slate-500 font-sans">Net Monthly Cash Burn Rate</span>
                    <span className="text-sm font-bold text-red-600">
                      ₹ {runwayResults.netBurn.toLocaleString()} / month
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed pt-2">
                    💡 Runway calculates the amount of time in months your startup has before running
                    out of cash reserves, assuming a constant inflow and outflow.
                  </p>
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
                      ₹ {cacLtvResults.cac.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">Projected Customer LTV</span>
                    <span className="text-sm font-bold text-emerald-700">
                      ₹ {cacLtvResults.ltv.toLocaleString()}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <span className="block text-slate-500 font-sans">LTV:CAC Health Evaluation</span>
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
                    {currencySymbol}{saasResults.mrr.toLocaleString()}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 text-xs">
                  <div>
                    <span className="block text-slate-500 font-sans">Annual Recurring Revenue (ARR)</span>
                    <span className="text-sm font-bold text-slate-800">
                      {currencySymbol}{saasResults.arr.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">Customer Lifetime Value (LTV)</span>
                    <span className="text-sm font-bold text-emerald-700">
                      {currencySymbol}{saasResults.ltv.toLocaleString()}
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
                    ₹ {valuationResults.multipleValuation.toLocaleString()}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 text-xs">
                  <div>
                    <span className="block text-slate-500 font-sans">Annual EBITDA Earnings</span>
                    <span className="text-sm font-bold text-slate-800">
                      ₹ {valuationResults.ebitda.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans">DCF Valued Enterprise Cost</span>
                    <span className="text-sm font-bold text-indigo-700">
                      ₹ {valuationResults.dcfValuation.toLocaleString()}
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
