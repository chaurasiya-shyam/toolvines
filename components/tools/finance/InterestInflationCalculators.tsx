'use client';

import { parseRate, parseYears } from '@/lib/finance/limits';
import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { Loader2, Info, TrendingUp, TrendingDown, AlertTriangle, WifiOff } from 'lucide-react';
import { useToolState } from '@/hooks/useToolState';
import { ShareMenu } from '@/components/tools/shared/ShareMenu';
import {
  readCache, writeCache, readExpiredCache,
  TV_CACHE_KEYS, TV_CACHE_TTL, getInfraErrorMsg, getStaleCacheMsg
} from '@/lib/apiCache';

type TabType = 'cagr' | 'inflation' | 'compound';

const INFLATION_COUNTRIES = [
  { name: 'Global Average (Default 6.5%)', code: '' },
  { name: 'India', code: 'IN' },
  { name: 'United States', code: 'US' },
  { name: 'United Kingdom', code: 'GB' },
  { name: 'Germany', code: 'DE' },
  { name: 'Japan', code: 'JP' },
  { name: 'France', code: 'FR' },
  { name: 'Canada', code: 'CA' },
  { name: 'Australia', code: 'AU' },
  { name: 'Brazil', code: 'BR' },
  { name: 'Russia', code: 'RU' },
  { name: 'China', code: 'CN' },
  { name: 'South Africa', code: 'ZA' },
  { name: 'Italy', code: 'IT' },
  { name: 'Mexico', code: 'MX' },
  { name: 'South Korea', code: 'KR' },
  { name: 'Spain', code: 'ES' },
  { name: 'Indonesia', code: 'ID' },
  { name: 'Turkey', code: 'TR' },
  { name: 'Saudi Arabia', code: 'SA' }
];

import type { ToolRendererProps } from '@/components/tools/registry-types';

export default function InterestInflationCalculators({ tool }: ToolRendererProps) {
  const [toolState, updateToolState] = useToolState('finance-calculators', {
    tab: (tool?.id === 'inflation-calculator' ? 'inflation' : tool?.id === 'compound-interest-calculator' ? 'compound' : 'cagr') as TabType,
    cagrInitial: 100000,
    cagrFinal: 250000,
    cagrYears: 5,
    inflationAmount: 10000,
    inflationRate: 6.5,
    inflationYears: 10,
    inflationType: 'future' as 'future' | 'past',
    selectedCountryCode: '',
    compPrincipal: 50000,
    compRate: 8,
    compYears: 10,
    compInterval: 4,
    compMonthlyAdd: 2000,
  });

  useEffect(() => {
    if (tool?.id) {
      const targetTab = tool.id === 'inflation-calculator' ? 'inflation' : tool.id === 'compound-interest-calculator' ? 'compound' : 'cagr';
      if (toolState.tab !== targetTab) {
        updateToolState({ tab: targetTab });
      }
    }
  }, [tool?.id]);

  const {
    tab: activeTab,
    cagrInitial,
    cagrFinal,
    cagrYears,
    inflationAmount,
    inflationRate,
    inflationYears,
    inflationType,
    selectedCountryCode,
    compPrincipal,
    compRate,
    compYears,
    compInterval,
    compMonthlyAdd,
  } = toolState;

  const setActiveTab = (tab: TabType) => updateToolState({ tab });
  const setCagrInitial = (cagrInitial: number) => updateToolState({ cagrInitial });
  const setCagrFinal = (cagrFinal: number) => updateToolState({ cagrFinal });
  const setCagrYears = (cagrYears: number) => updateToolState({ cagrYears });
  const setInflationAmount = (inflationAmount: number) => updateToolState({ inflationAmount });
  const setInflationRate = (inflationRate: number) => updateToolState({ inflationRate });
  const setInflationYears = (inflationYears: number) => updateToolState({ inflationYears });
  const setInflationType = (inflationType: 'future' | 'past') => updateToolState({ inflationType });
  const setSelectedCountryCode = (selectedCountryCode: string) => updateToolState({ selectedCountryCode });
  const setCompPrincipal = (compPrincipal: number) => updateToolState({ compPrincipal });
  const setCompRate = (compRate: number) => updateToolState({ compRate });
  const setCompYears = (compYears: number) => updateToolState({ compYears });
  const setCompInterval = (compInterval: number) => updateToolState({ compInterval });
  const setCompMonthlyAdd = (compMonthlyAdd: number) => updateToolState({ compMonthlyAdd });

  // Separate non-query states
  const [historicalInflation, setHistoricalInflation] = useState<{ year: number; rate: number }[]>([]);
  const [isLoadingInflation, setIsLoadingInflation] = useState<boolean>(false);
  const [inflationError, setInflationError] = useState<string | null>(null);
  const [inflationStaleMsg, setInflationStaleMsg] = useState<string | null>(null);

  // Hook legacy query parameters if custom intents are parsed
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const query = new URLSearchParams(window.location.search);
    const qTool = query.get('tool');
    const qComp = query.get('compounding');
    if (qTool === 'cagr-calculator') {
      setActiveTab('cagr');
    } else if (qTool === 'inflation-calculator') {
      setActiveTab('inflation');
    } else if (qTool === 'compound-interest-calculator' || qComp) {
      setActiveTab('compound');
    }
  }, []);

  // Fetch inflation data from World Bank API — 24h localStorage cache per country
  useEffect(() => {
    if (!selectedCountryCode) {
      setTimeout(() => {
        setHistoricalInflation([]);
        setInflationRate(6.5);
      }, 0);
      return;
    }

    const cacheKey = `${TV_CACHE_KEYS.WORLDBANK_PREFIX}${selectedCountryCode}_inflation`;

    const fetchInflationData = async () => {
      setIsLoadingInflation(true);
      setInflationError(null);
      setInflationStaleMsg(null);

      // 1. Check fresh cache first
      const cached = readCache<{ year: number; rate: number }[]>(cacheKey, TV_CACHE_TTL.WORLDBANK);
      if (cached && cached.length > 0) {
        setHistoricalInflation(cached);
        setInflationRate(Number(cached[cached.length - 1].rate.toFixed(2)));
        setIsLoadingInflation(false);
        return;
      }

      try {
        const url = `/api/worldbank?cca2=${selectedCountryCode}&indicator=FP.CPI.TOTL.ZG&dateRange=2000:2024`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Proxy API error ${res.status}`);
        const data = await res.json();

        if (!Array.isArray(data) || data.length < 2 || !Array.isArray(data[1])) {
          throw new Error('Invalid response format from World Bank API');
        }

        const records = data[1]
          .filter((r: any) => r.value !== null)
          .map((r: any) => ({
            year: Number(r.date),
            rate: Number(r.value)
          }))
          .reverse();

        if (records.length === 0) throw new Error('No inflation data for this country');

        // Save to cache
        writeCache(cacheKey, records);

        setHistoricalInflation(records);
        setInflationRate(Number(records[records.length - 1].rate.toFixed(2)));
      } catch (err: any) {
        console.warn('[Inflation] API failed:', err);

        // 2. Try stale (expired) cache as fallback
        const stale = readExpiredCache<{ year: number; rate: number }[]>(cacheKey);
        if (stale && stale.length > 0) {
          const staleMeta = localStorage.getItem(cacheKey);
          const staleTs = staleMeta ? JSON.parse(staleMeta)?.timestamp : null;
          setHistoricalInflation(stale);
          setInflationRate(Number(stale[stale.length - 1].rate.toFixed(2)));
          if (staleTs) setInflationStaleMsg(getStaleCacheMsg(staleTs));
        } else {
          // 3. No cache at all — show generic infra message
          setInflationError(getInfraErrorMsg('Inflation Data'));
        }
      } finally {
        setIsLoadingInflation(false);
      }
    };

    fetchInflationData();
  }, [selectedCountryCode]);

  // Calculate CAGR
  const cagrResults = useMemo(() => {
    const init = cagrInitial;
    const fin = cagrFinal;
    const t = cagrYears;

    if (init <= 0 || fin <= 0 || t <= 0) {
      return { cagr: 0, absoluteReturn: 0 };
    }

    const cagr = Math.pow(fin / init, 1 / t) - 1;
    const absReturn = (fin - init) / init;

    return {
      cagr: (cagr * 100).toFixed(2),
      absoluteReturn: (absReturn * 100).toFixed(2),
    };
  }, [cagrInitial, cagrFinal, cagrYears]);

  // Calculate Inflation
  const inflationResults = useMemo(() => {
    const amount = inflationAmount;
    const rate = inflationRate / 100;
    const t = inflationYears;

    if (amount <= 0 || t <= 0) {
      return { resultAmount: 0, diff: 0 };
    }

    let result = 0;
    if (inflationType === 'future') {
      result = amount * Math.pow(1 + rate, t);
    } else {
      result = amount / Math.pow(1 + rate, t);
    }

    return {
      resultAmount: Math.round(result),
      diff: Math.round(Math.abs(result - amount)),
    };
  }, [inflationAmount, inflationRate, inflationYears, inflationType]);

  // Calculate Compound Interest
  const compoundResults = useMemo(() => {
    const P = compPrincipal;
    const r = compRate / 100;
    const t = compYears;
    const n = compInterval;
    const add = compMonthlyAdd;

    if (P < 0 || r < 0 || t <= 0) {
      return { wealth: 0, invested: 0, interest: 0, investedPct: 50, interestPct: 50 };
    }

    let balance = P;
    let totalInvested = P;

    const totalMonths = t * 12;
    for (let m = 1; m <= totalMonths; m++) {
      balance += add;
      totalInvested += add;

      const cycleMonths = 12 / n;
      if (m % cycleMonths === 0) {
        const interest = balance * (r / n);
        balance += interest;
      }
    }

    const interestEarned = Math.max(0, balance - totalInvested);
    const investedPct = balance > 0 ? Math.round((totalInvested / balance) * 100) : 50;
    const interestPct = 100 - investedPct;

    return {
      wealth: Math.round(balance),
      invested: Math.round(totalInvested),
      interest: Math.round(interestEarned),
      investedPct,
      interestPct,
    };
  }, [compPrincipal, compRate, compYears, compInterval, compMonthlyAdd]);

  // SVG Chart points calculation for historical inflation
  const chartPoints = useMemo(() => {
    if (historicalInflation.length === 0) return '';
    const maxVal = Math.max(...historicalInflation.map((d) => d.rate), 1);
    const minVal = Math.min(...historicalInflation.map((d) => d.rate), 0);
    const range = maxVal - minVal || 1;

    return historicalInflation
      .map((d, i) => {
        const x = (i / (historicalInflation.length - 1)) * 400;
        const y = 90 - ((d.rate - minVal) / range) * 80;
        return `${x},${y}`;
      })
      .join(' ');
  }, [historicalInflation]);

  const maxInflationYear = useMemo(() => {
    if (historicalInflation.length === 0) return null;
    return [...historicalInflation].sort((a, b) => b.rate - a.rate)[0];
  }, [historicalInflation]);

  const minInflationYear = useMemo(() => {
    if (historicalInflation.length === 0) return null;
    return [...historicalInflation].sort((a, b) => a.rate - b.rate)[0];
  }, [historicalInflation]);

  // Copy helpers
  const cagrCopy = `CAGR Calculation\nInitial Balance: ₹ ${cagrInitial.toLocaleString('en-IN')}\nFinal Balance: ₹ ${cagrFinal.toLocaleString('en-IN')}\nDuration: ${cagrYears} Years\nCompound Annual Growth Rate: ${cagrResults.cagr}%\nAbsolute Returns: ${cagrResults.absoluteReturn}%`;
  const inflationCopy = `Inflation Adjustment\nBaseline Amount: ₹ ${inflationAmount.toLocaleString('en-IN')}\nRate: ${inflationRate}%\nTenure: ${inflationYears} Years\nMode: ${inflationType === 'future' ? 'Future Pricing' : 'Purchasing Power'}\nResult Value: ₹ ${inflationResults.resultAmount.toLocaleString('en-IN')}\nDifference: ₹ ${inflationResults.diff.toLocaleString('en-IN')}`;
  const compoundCopy = `Compound Interest returns\nPrincipal: ₹ ${compPrincipal.toLocaleString('en-IN')}\nInterest Rate: ${compRate}%\nTenure: ${compYears} Years\nMonthly Top-up: ₹ ${compMonthlyAdd.toLocaleString('en-IN')}\nTotal Invested: ₹ ${compoundResults.invested.toLocaleString('en-IN')}\nEst. Wealth: ₹ ${compoundResults.wealth.toLocaleString('en-IN')}\nInterest Earned: ₹ ${compoundResults.interest.toLocaleString('en-IN')}`;

  return (
    <div className="space-y-6">
      {/* Tab Controls */}
      <div className="flex rounded-xl bg-slate-100 p-1">
        <button
          onClick={() => setActiveTab('cagr')}
          className={`flex-1 rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'cagr' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          🔗 CAGR Calculator
        </button>
        <button
          onClick={() => setActiveTab('inflation')}
          className={`flex-1 rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'inflation' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          💸 Inflation Calculator
        </button>
        <button
          onClick={() => setActiveTab('compound')}
          className={`flex-1 rounded-lg py-2.5 text-center text-xs font-bold transition-all ${
            activeTab === 'compound' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          🌀 Compound Interest
        </button>
      </div>

      {activeTab === 'cagr' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* CAGR Inputs */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure CAGR details</h3>

            <div>
              <label className="tv-label font-bold" htmlFor="cagr-i">Initial Investment Value</label>
              <input
                id="cagr-i"
                type="number" placeholder="0"
                value={cagrInitial === 0 ? '' : cagrInitial}
                onChange={(e) => setCagrInitial(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            <div>
              <label className="tv-label font-bold" htmlFor="cagr-f">Final Investment Value</label>
              <input
                id="cagr-f"
                type="number" placeholder="0"
                value={cagrFinal === 0 ? '' : cagrFinal}
                onChange={(e) => setCagrFinal(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            <div>
              <label className="tv-label font-bold" htmlFor="cagr-y">Duration in Years</label>
              <input
                id="cagr-y"
                type="number" placeholder="0"
                value={cagrYears === 0 ? '' : cagrYears}
                onChange={(e) => setCagrYears(parseYears(e.target.value))}
                className="tv-input"
              />
            </div>
          </div>

          {/* CAGR Outputs */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Compound Annual Growth Rate</span>
              <div className="mt-1">
                <span className="text-5xl font-black text-indigo-700">{cagrResults.cagr} %</span>
              </div>

              <div className="mt-5 border-t border-indigo-100 pt-4 space-y-2 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">Absolute Capital Gain Return:</span>
                  <span className="font-bold text-slate-800">{cagrResults.absoluteReturn} %</span>
                </div>
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <CopyBtn value={cagrCopy} />
                <ShareMenu toolId="cagr-calculator" title="Check out this CAGR Calculation on ToolVines!" />
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'inflation' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Inflation Inputs */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 relative">
            {isLoadingInflation && (
              <div className="absolute inset-0 bg-white/70 flex items-center justify-center rounded-2xl z-10">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
              </div>
            )}
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure Inflation Details</h3>

            {/* Country Selector */}
            <div>
              <label className="tv-label font-bold" htmlFor="inf-country">Select Country Economy (API)</label>
              <select
                id="inf-country"
                value={selectedCountryCode}
                onChange={(e) => setSelectedCountryCode(e.target.value)}
                className="tv-input cursor-pointer"
              >
                {INFLATION_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="tv-label font-bold" htmlFor="inf-val">Baseline Amount</label>
              <input
                id="inf-val"
                type="number" placeholder="0"
                value={inflationAmount === 0 ? '' : inflationAmount}
                onChange={(e) => setInflationAmount(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="inf-rate">Avg Annual Rate (%)</label>
                <input
                  id="inf-rate"
                  type="number" placeholder="0"
                  value={inflationRate === 0 ? '' : inflationRate}
                  onChange={(e) => setInflationRate(parseRate(e.target.value))}
                  className="tv-input"
                  step="0.01"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="inf-y">Tenure (Years)</label>
                <input
                  id="inf-y"
                  type="number" placeholder="0"
                  value={inflationYears === 0 ? '' : inflationYears}
                  onChange={(e) => setInflationYears(parseYears(e.target.value))}
                  className="tv-input"
                />
              </div>
            </div>

            <div>
              <label className="tv-label">Inflation Calculation Direction</label>
              <div className="flex rounded-lg border border-slate-200 p-1 bg-white mt-1">
                <button
                  onClick={() => setInflationType('future')}
                  className={`flex-1 rounded py-1.5 text-center text-xs font-bold transition-all ${
                    inflationType === 'future' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  🔮 Future Cost
                </button>
                <button
                  onClick={() => setInflationType('past')}
                  className={`flex-1 rounded py-1.5 text-center text-xs font-bold transition-all ${
                    inflationType === 'past' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-slate-800'
                  }`}
                >
                  📉 Purchasing Power
                </button>
              </div>
            </div>

            {inflationError && (
              <div className="flex gap-3 p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs">
                <WifiOff className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{inflationError} Using default calculator rate.</span>
              </div>
            )}
            {inflationStaleMsg && (
              <div className="flex gap-3 p-3 bg-amber-50 border border-amber-200 text-amber-700 rounded-xl text-xs">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{inflationStaleMsg}</span>
              </div>
            )}
          </div>

          {/* Inflation Outputs */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">
                {inflationType === 'future' ? 'Adjusted Value (Future Cost)' : 'Adjusted Value (Purchasing Power)'}
              </span>
              <div className="mt-1">
                <span className="text-4xl font-black text-indigo-700">₹ {inflationResults.resultAmount.toLocaleString('en-IN')}</span>
              </div>

              <div className="mt-5 border-t border-indigo-100 pt-4 space-y-2 text-xs font-mono">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans">
                    {inflationType === 'future' ? 'Required Additional Cost:' : 'Lost Purchasing Value:'}
                  </span>
                  <span className="font-bold text-slate-800">₹ {inflationResults.diff.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <CopyBtn value={inflationCopy} />
                <ShareMenu toolId="inflation-calculator" title="Check out this Inflation Cost Adjustment on ToolVines!" />
              </div>
            </div>

            {/* Historical CPI Graph Card */}
            {historicalInflation.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex justify-between items-center text-xs font-mono text-slate-500 border-b border-slate-100 pb-2">
                  <span className="flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5 text-indigo-600" />
                    HISTORICAL INFLATION (2000 - 2024)
                  </span>
                  <span className="text-indigo-600 font-bold">
                    RANGE: {Math.min(...historicalInflation.map((d) => d.rate)).toFixed(1)}% - {Math.max(...historicalInflation.map((d) => d.rate)).toFixed(1)}%
                  </span>
                </div>

                <div className="h-28 w-full bg-slate-50 rounded-lg overflow-hidden border border-slate-100 relative">
                  <svg className="w-full h-full" viewBox="0 0 400 100" preserveAspectRatio="none">
                    <line x1="0" y1="25" x2="400" y2="25" stroke="#e2e8f0" strokeWidth="0.5" strokeDasharray="3 3" />
                    <line x1="0" y1="50" x2="400" y2="50" stroke="#e2e8f0" strokeWidth="0.5" strokeDasharray="3 3" />
                    <line x1="0" y1="75" x2="400" y2="75" stroke="#e2e8f0" strokeWidth="0.5" strokeDasharray="3 3" />

                    {chartPoints && (
                      <polyline
                        fill="none"
                        stroke="#6366f1"
                        strokeWidth="2.5"
                        points={chartPoints}
                      />
                    )}
                  </svg>
                </div>

                {/* Economic Insights */}
                <div className="grid grid-cols-2 gap-2 text-left font-mono text-[10px] text-slate-600">
                  {maxInflationYear && (
                    <div className="bg-slate-50 p-2 rounded border border-slate-100 flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-rose-500 flex-shrink-0" />
                      <div>
                        <span className="text-[9px] text-slate-400 block uppercase">Peak Rate</span>
                        <span className="font-bold text-slate-700">{maxInflationYear.rate.toFixed(1)}% ({maxInflationYear.year})</span>
                      </div>
                    </div>
                  )}
                  {minInflationYear && (
                    <div className="bg-slate-50 p-2 rounded border border-slate-100 flex items-center gap-1.5">
                      <TrendingDown className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                      <div>
                        <span className="text-[9px] text-slate-400 block uppercase">lowest Rate</span>
                        <span className="font-bold text-slate-700">{minInflationYear.rate.toFixed(1)}% ({minInflationYear.year})</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'compound' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Compound Inputs */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Configure Compound Savings</h3>

            <div>
              <label className="tv-label font-bold" htmlFor="comp-p">Principal Deposit</label>
              <input
                id="comp-p"
                type="number" placeholder="0"
                value={compPrincipal === 0 ? '' : compPrincipal}
                onChange={(e) => setCompPrincipal(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            <div>
              <label className="tv-label font-bold" htmlFor="comp-add">Monthly Regular Addition</label>
              <input
                id="comp-add"
                type="number" placeholder="0"
                value={compMonthlyAdd === 0 ? '' : compMonthlyAdd}
                onChange={(e) => setCompMonthlyAdd(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="tv-label" htmlFor="comp-rate">Interest Rate (%)</label>
                <input
                  id="comp-rate"
                  type="number" placeholder="0"
                  value={compRate === 0 ? '' : compRate}
                  onChange={(e) => setCompRate(parseRate(e.target.value))}
                  className="tv-input"
                  step="0.1"
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="comp-t">Tenure (Years)</label>
                <input
                  id="comp-t"
                  type="number" placeholder="0"
                  value={compYears === 0 ? '' : compYears}
                  onChange={(e) => setCompYears(parseYears(e.target.value))}
                  className="tv-input"
                />
              </div>
            </div>

            <div>
              <label className="tv-label" htmlFor="comp-cyc">Compounding Interval Cycle</label>
              <select
                id="comp-cyc"
                value={compInterval}
                onChange={(e) => setCompInterval(Number(e.target.value))}
                className="tv-input"
              >
                <option value="12">Monthly</option>
                <option value="4">Quarterly</option>
                <option value="2">Half-Yearly</option>
                <option value="1">Yearly</option>
              </select>
            </div>
          </div>

          {/* Compound Outputs */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Future Compounded Value</span>
              <div className="mt-1">
                <span className="text-4xl font-black text-indigo-700">₹ {compoundResults.wealth.toLocaleString('en-IN')}</span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-t border-indigo-100 pt-4 font-mono text-xs">
                <div>
                  <span className="block text-slate-500 font-sans">Total Sum Invested</span>
                  <span className="text-sm font-bold text-slate-800">₹ {compoundResults.invested.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="block text-slate-500 font-sans">Interest Earned</span>
                  <span className="text-sm font-bold text-emerald-600">₹ {compoundResults.interest.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Progress visual */}
              <div className="mt-5 space-y-2">
                <div className="flex h-3 overflow-hidden rounded-full bg-indigo-200">
                  <div style={{ width: `${compoundResults.investedPct}%` }} className="bg-indigo-600" />
                  <div style={{ width: `${compoundResults.interestPct}%` }} className="bg-emerald-500" />
                </div>
                <div className="flex justify-between text-[10px] font-semibold text-slate-500">
                  <span>Invested: {compoundResults.investedPct}%</span>
                  <span>Interest Gains: {compoundResults.interestPct}%</span>
                </div>
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <CopyBtn value={compoundCopy} />
                <ShareMenu toolId="compound-interest-calculator" title="Check out these Compound Interest Savings on ToolVines!" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
