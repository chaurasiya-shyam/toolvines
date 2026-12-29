'use client';

import { useRupeeDefaults } from '@/lib/hooks/useRupeeDefaults';
import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { getLocalCurrencySymbol, numberLocale } from '@/lib/currency-detection';

type BusinessTab =
  | 'youtube'
  | 'fuel'
  | 'cac-ltv';

const SCREEN_BY_TOOL: Record<string, BusinessTab> = {
  'youtube-money-calculator': 'youtube',
  'fuel-cost-calculator': 'fuel',
  'cac-ltv-calculator': 'cac-ltv',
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

  useRupeeDefaults(() => {
    setRpm(60);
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

  const copyText = useMemo(() => {
    switch (activeTab) {
      case 'youtube':
        return `YouTube Earnings Estimation\nDaily Income: ${currencySymbol}${youtubeResults.daily}\nMonthly Income: ${currencySymbol}${youtubeResults.monthly}\nAnnual Income: ${currencySymbol}${youtubeResults.annual}`;
      case 'fuel':
        return `Fuel Cost Breakup\nTrip Distance: ${tripDistance} km\nTotal Fuel Needed: ${fuelResults.fuelNeeded} L\nTotal Trip Cost: ${currencySymbol}${fuelResults.totalCost}\nSplit Cost per traveler: ${currencySymbol}${fuelResults.splitCost}`;
      case 'cac-ltv':
        return `LTV:CAC Metrics Dashboard\nCAC: ${currencySymbol}${cacLtvResults.cac}\nCustomer LTV: ${currencySymbol}${cacLtvResults.ltv}\nPayback: ${cacLtvResults.paybackMonths} months\nLTV:CAC Ratio: ${cacLtvResults.ratio}x (${cacLtvResults.health})`;
    }
  }, [activeTab, youtubeResults, fuelResults, cacLtvResults, tripDistance, currencySymbol]);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs block */}
        <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3 dark:text-slate-200 dark:border-slate-800">
            Your details
          </h3>

          {/* YouTube inputs */}
          {activeTab === 'youtube' && (
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <label htmlFor="yt-views-input">Daily Video Views</label>
                  <span className="text-indigo-600 font-bold dark:text-indigo-400">{dailyViews.toLocaleString(numberLocale(currencySymbol))} Views</span>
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
                <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <label htmlFor="yt-rpm-input">Expected RPM ({currencySymbol} per 1,000 views)</label>
                  <span className="text-indigo-600 font-bold dark:text-indigo-400">{currencySymbol}{rpm}</span>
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
                <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <span>Travel Distance</span>
                  <span className="text-indigo-600 font-bold dark:text-indigo-400">{tripDistance} km</span>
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
                  <label className="tv-label" htmlFor="sales-spend-input">Money spent on sales and marketing</label>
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
                  <label className="tv-label" htmlFor="arpu-input">Yearly income per customer</label>
                  <input
                    id="arpu-input"
                    type="number" placeholder="0"
                    value={arpu === 0 ? '' : arpu}
                    onChange={(e) => setArpu(Number(e.target.value))}
                    className="tv-input"
                  />
                </div>
                <div>
                  <label className="tv-label" htmlFor="churn-rate-input">Customers lost each year (%)</label>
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


        </div>

        {/* Right Outputs block */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-xs dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
            {activeTab === 'youtube' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest block">
                    Estimated Monthly Earnings
                  </span>
                  <span className="text-5xl font-bold text-indigo-700 dark:text-indigo-300">
                    {currencySymbol}{youtubeResults.monthly.toLocaleString(numberLocale(currencySymbol))}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 text-xs dark:border-indigo-900">
                  <div>
                    <span className="block text-slate-500 font-sans dark:text-slate-400">Daily Projected Revenue</span>
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      {currencySymbol}{youtubeResults.daily.toLocaleString(numberLocale(currencySymbol))}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans dark:text-slate-400">Annual Projected Revenue</span>
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      {currencySymbol}{youtubeResults.annual.toLocaleString(numberLocale(currencySymbol))}
                    </span>
                  </div>
                </div>
              </div>
            )}



            {activeTab === 'fuel' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest block">
                    Split Cost Per Traveler
                  </span>
                  <span className="text-5xl font-bold text-indigo-700 dark:text-indigo-300">
                    {currencySymbol} {fuelResults.splitCost.toLocaleString(numberLocale(currencySymbol))}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 text-xs dark:border-indigo-900">
                  <div>
                    <span className="block text-slate-500 font-sans dark:text-slate-400">Total Journey Fuel Required</span>
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      {fuelResults.fuelNeeded} Liters
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans dark:text-slate-400">Total Fuel Bill</span>
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      {currencySymbol} {fuelResults.totalCost.toLocaleString(numberLocale(currencySymbol))}
                    </span>
                  </div>
                </div>
              </div>
            )}


            {activeTab === 'cac-ltv' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest block">
                    LTV : CAC Health Ratio
                  </span>
                  <span className="text-5xl font-bold text-indigo-700 dark:text-indigo-300">
                    {cacLtvResults.ratio} x
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 text-xs dark:border-indigo-900">
                  <div>
                    <span className="block text-slate-500 font-sans dark:text-slate-400">CAC Cost per User</span>
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      {currencySymbol} {cacLtvResults.cac.toLocaleString(numberLocale(currencySymbol))}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans dark:text-slate-400">Projected Customer LTV</span>
                    <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                      {currencySymbol} {cacLtvResults.ltv.toLocaleString(numberLocale(currencySymbol))}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans dark:text-slate-400">CAC Payback Period</span>
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                      {cacLtvResults.paybackMonths} Months
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-500 font-sans dark:text-slate-400">Health Evaluation</span>
                    <span className="text-sm font-bold text-indigo-700 dark:text-indigo-300">
                      {cacLtvResults.health}
                    </span>
                  </div>
                </div>
              </div>
            )}



            <div className="mt-5 flex justify-end border-t border-indigo-100/50 pt-4 dark:border-indigo-900">
              <CopyBtn value={copyText} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
