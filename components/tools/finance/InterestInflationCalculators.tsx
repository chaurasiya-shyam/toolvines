'use client';

import { parseRate, parseYears } from '@/lib/finance/limits';
import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { Loader2, TrendingUp, TrendingDown, AlertTriangle, WifiOff } from 'lucide-react';
import { useToolState } from '@/hooks/useToolState';
import { ShareMenu } from '@/components/tools/shared/ShareMenu';
import {
  readCache, writeCache, readExpiredCache,
  TV_CACHE_KEYS, TV_CACHE_TTL, getInfraErrorMsg, getStaleCacheMsg
} from '@/lib/apiCache';

type TabType = 'cagr' | 'inflation';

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
    cagrInitial: 100000,
    cagrFinal: 250000,
    cagrYears: 5,
    inflationAmount: 10000,
    inflationRate: 6.5,
    inflationYears: 10,
    inflationType: 'future' as 'future' | 'past',
    selectedCountryCode: '',
  });

  const {
    cagrInitial,
    cagrFinal,
    cagrYears,
    inflationAmount,
    inflationRate,
    inflationYears,
    inflationType,
    selectedCountryCode,
  } = toolState;

  const activeTab: TabType = tool.id === 'inflation-calculator' ? 'inflation' : 'cagr';
  const setCagrInitial = (cagrInitial: number) => updateToolState({ cagrInitial });
  const setCagrFinal = (cagrFinal: number) => updateToolState({ cagrFinal });
  const setCagrYears = (cagrYears: number) => updateToolState({ cagrYears });
  const setInflationAmount = (inflationAmount: number) => updateToolState({ inflationAmount });
  const setInflationRate = (inflationRate: number) => updateToolState({ inflationRate });
  const setInflationYears = (inflationYears: number) => updateToolState({ inflationYears });
  const setInflationType = (inflationType: 'future' | 'past') => updateToolState({ inflationType });
  const setSelectedCountryCode = (selectedCountryCode: string) => updateToolState({ selectedCountryCode });

  // Separate non-query states
  const [historicalInflation, setHistoricalInflation] = useState<{ year: number; rate: number }[]>([]);
  const [isLoadingInflation, setIsLoadingInflation] = useState<boolean>(false);
  const [inflationError, setInflationError] = useState<string | null>(null);
  const [inflationStaleMsg, setInflationStaleMsg] = useState<string | null>(null);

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
        const url = `/api/worldbank?cca2=${selectedCountryCode}&indicator=FP.CPI.TOTL.ZG&dateRange=2000:${new Date().getFullYear()}`;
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

  return (
    <div className="space-y-6">

      {activeTab === 'cagr' && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* CAGR Inputs */}
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Your investment</h3>

            <div>
              <label className="tv-label font-bold" htmlFor="cagr-i">Value at the start</label>
              <input
                id="cagr-i"
                type="number" placeholder="0"
                value={cagrInitial === 0 ? '' : cagrInitial}
                onChange={(e) => setCagrInitial(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            <div>
              <label className="tv-label font-bold" htmlFor="cagr-f">Value at the end</label>
              <input
                id="cagr-f"
                type="number" placeholder="0"
                value={cagrFinal === 0 ? '' : cagrFinal}
                onChange={(e) => setCagrFinal(Number(e.target.value))}
                className="tv-input"
              />
            </div>

            <div>
              <label className="tv-label font-bold" htmlFor="cagr-y">Years</label>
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
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Growth each year (CAGR)</span>
              <div className="mt-1">
                <span className="text-5xl font-bold text-indigo-700 dark:text-indigo-300">{cagrResults.cagr} %</span>
              </div>

              <div className="mt-5 border-t border-indigo-100 pt-4 space-y-2 text-xs font-mono dark:border-indigo-900">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans dark:text-slate-400">Total gain:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{cagrResults.absoluteReturn} %</span>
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
          <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 relative dark:border-slate-800 dark:bg-slate-900">
            {isLoadingInflation && (
              <div className="absolute inset-0 bg-white/70 flex items-center justify-center rounded-2xl z-10 dark:bg-slate-900">
                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin dark:text-indigo-400" />
              </div>
            )}
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">Your amount</h3>

            {/* Country Selector */}
            <div>
              <label className="tv-label font-bold" htmlFor="inf-country">Country</label>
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
              <label className="tv-label font-bold" htmlFor="inf-val">Amount</label>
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
                <label className="tv-label" htmlFor="inf-rate">Average rate a year (%)</label>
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
              <label className="tv-label">What do you want to know?</label>
              <div className="flex rounded-lg border border-slate-200 p-1 bg-white mt-1 dark:border-slate-800 dark:bg-slate-900">
                <button
                  onClick={() => setInflationType('future')}
                  className={`flex-1 rounded py-1.5 text-center text-xs font-bold transition-all ${
                    inflationType === 'future' ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300' : 'text-slate-600 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  Future Cost
                </button>
                <button
                  onClick={() => setInflationType('past')}
                  className={`flex-1 rounded py-1.5 text-center text-xs font-bold transition-all ${
                    inflationType === 'past' ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300' : 'text-slate-600 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  Purchasing Power
                </button>
              </div>
            </div>

            {inflationError && (
              <div className="flex gap-3 p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs dark:bg-rose-950/40 dark:border-rose-900 dark:text-rose-300">
                <WifiOff className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{inflationError} Using default calculator rate.</span>
              </div>
            )}
            {inflationStaleMsg && (
              <div className="flex gap-3 p-3 bg-amber-50 border border-amber-200 text-amber-700 rounded-xl text-xs dark:bg-amber-950/40 dark:border-amber-900 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{inflationStaleMsg}</span>
              </div>
            )}
          </div>

          {/* Inflation Outputs */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">
                {inflationType === 'future' ? 'Adjusted Value (Future Cost)' : 'Adjusted Value (Purchasing Power)'}
              </span>
              <div className="mt-1">
                <span className="text-4xl font-bold text-indigo-700 dark:text-indigo-300">₹ {inflationResults.resultAmount.toLocaleString('en-IN')}</span>
              </div>

              <div className="mt-5 border-t border-indigo-100 pt-4 space-y-2 text-xs font-mono dark:border-indigo-900">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-sans dark:text-slate-400">
                    {inflationType === 'future' ? 'Required Additional Cost:' : 'Lost Purchasing Value:'}
                  </span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">₹ {inflationResults.diff.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="mt-5 flex justify-end gap-2">
                <CopyBtn value={inflationCopy} />
                <ShareMenu toolId="inflation-calculator" title="Check out this Inflation Cost Adjustment on ToolVines!" />
              </div>
            </div>

            {/* Historical CPI Graph Card */}
            {historicalInflation.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex justify-between items-center text-xs font-mono text-slate-500 border-b border-slate-100 pb-2 dark:text-slate-400 dark:border-slate-800">
                  <span className="flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    HISTORICAL INFLATION (2000 - 2024)
                  </span>
                  <span className="text-indigo-600 font-bold dark:text-indigo-400">
                    RANGE: {Math.min(...historicalInflation.map((d) => d.rate)).toFixed(1)}% - {Math.max(...historicalInflation.map((d) => d.rate)).toFixed(1)}%
                  </span>
                </div>

                <div className="h-28 w-full bg-slate-50 rounded-lg overflow-hidden border border-slate-100 relative dark:bg-slate-950/40 dark:border-slate-800">
                  <svg className="w-full h-full" viewBox="0 0 400 100" preserveAspectRatio="none">
                    <line x1="0" y1="25" x2="400" y2="25" stroke="#e2e8f0" strokeWidth="0.5" strokeDasharray="3 3" />
                    <line x1="0" y1="50" x2="400" y2="50" stroke="#e2e8f0" strokeWidth="0.5" strokeDasharray="3 3" />
                    <line x1="0" y1="75" x2="400" y2="75" stroke="#e2e8f0" strokeWidth="0.5" strokeDasharray="3 3" />

                    {chartPoints && (
                      <polyline
                        fill="none"
                        stroke="#0ea5e9"
                        strokeWidth="2.5"
                        points={chartPoints}
                      />
                    )}
                  </svg>
                </div>

                {/* Economic Insights */}
                <div className="grid grid-cols-2 gap-2 text-left font-mono text-[10px] text-slate-600 dark:text-slate-400">
                  {maxInflationYear && (
                    <div className="bg-slate-50 p-2 rounded border border-slate-100 flex items-center gap-1.5 dark:bg-slate-950/40 dark:border-slate-800">
                      <TrendingUp className="w-3.5 h-3.5 text-rose-500 flex-shrink-0" />
                      <div>
                        <span className="text-[9px] text-slate-400 block uppercase">Peak Rate</span>
                        <span className="font-bold text-slate-700 dark:text-slate-300">{maxInflationYear.rate.toFixed(1)}% ({maxInflationYear.year})</span>
                      </div>
                    </div>
                  )}
                  {minInflationYear && (
                    <div className="bg-slate-50 p-2 rounded border border-slate-100 flex items-center gap-1.5 dark:bg-slate-950/40 dark:border-slate-800">
                      <TrendingDown className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
                      <div>
                        <span className="text-[9px] text-slate-400 block uppercase">Lowest rate</span>
                        <span className="font-bold text-slate-700 dark:text-slate-300">{minInflationYear.rate.toFixed(1)}% ({minInflationYear.year})</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
