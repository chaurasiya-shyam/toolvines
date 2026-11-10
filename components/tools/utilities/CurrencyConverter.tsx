'use client';

import { useEffect, useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

const CURRENCY_RATES: Record<string, string> = {
  USD: 'US Dollar ($)',
  EUR: 'Euro (€)',
  GBP: 'British Pound (£)',
  INR: 'Indian Rupee (₹)',
  JPY: 'Japanese Yen (¥)',
  CAD: 'Canadian Dollar (C$)',
  AUD: 'Australian Dollar (A$)',
  CNY: 'Chinese Yuan (¥)',
};

const CURRENCY_CONVERSION: Record<string, number> = {
  USD: 1.0,
  EUR: 0.92,
  GBP: 0.78,
  INR: 83.5,
  JPY: 157.2,
  CAD: 1.37,
  AUD: 1.50,
  CNY: 7.25,
};

export default function CurrencyConverter() {
  const [value, setValue] = useState<number>(1);
  
  const [fromUnit, setFromUnit] = useState<string>(() => {
    if (typeof window === 'undefined') return 'USD';
    try {
      const locale = navigator.language;
      const country = locale.split('-')[1]?.toUpperCase();
      if (country === 'IN') return 'INR';
      if (country === 'GB') return 'GBP';
      const euroCountries = ['AT', 'BE', 'CY', 'EE', 'FI', 'FR', 'DE', 'GR', 'HR', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PT', 'SK', 'SI', 'ES'];
      if (euroCountries.includes(country)) return 'EUR';
      
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (tz.includes('Kolkata')) return 'INR';
      if (tz.includes('London')) return 'GBP';
      if (tz.includes('Europe')) return 'EUR';
    } catch {}
    return 'USD';
  });

  const [toUnit, setToUnit] = useState<string>(() => {
    if (typeof window === 'undefined') return 'EUR';
    try {
      const locale = navigator.language;
      const country = locale.split('-')[1]?.toUpperCase();
      const defaultFrom = (country === 'IN') ? 'INR' : (country === 'GB') ? 'GBP' : 'USD';
      return defaultFrom === 'USD' ? 'EUR' : 'USD';
    } catch {}
    return 'EUR';
  });

  const [rates, setRates] = useState<Record<string, number>>(CURRENCY_CONVERSION);
  const [ratesStatus, setRatesStatus] = useState<'static' | 'live' | 'error'>('static');
  const [ratesError, setRatesError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const CACHE_DURATION = 12 * 60 * 60 * 1000; // 12 hours (twice a day)

    const getCachedData = () => {
      try {
        const cachedRatesStr = localStorage.getItem('tv_currency_rates_cache');
        const cachedTimeStr = localStorage.getItem('tv_currency_rates_timestamp');
        if (cachedRatesStr && cachedTimeStr) {
          const cachedRates = JSON.parse(cachedRatesStr);
          const cachedTime = parseInt(cachedTimeStr, 10);
          if (cachedRates && !isNaN(cachedTime)) {
            return { rates: cachedRates, timestamp: cachedTime };
          }
        }
      } catch (e) {
        console.error('Failed to parse cached currency rates', e);
      }
      return null;
    };

    const cache = getCachedData();
    const now = Date.now();

    if (cache && now - cache.timestamp < CACHE_DURATION) {
      setTimeout(() => {
        if (active) {
          setRates(cache.rates);
          setRatesStatus('live');
          setRatesError(null);
          setLastUpdated(cache.timestamp);
        }
      }, 0);
      return;
    }

    fetch('https://open.er-api.com/v6/latest/USD')
      .then((res) => {
        if (!res.ok) throw new Error(`API returned status ${res.status}`);
        return res.json();
      })
      .catch(async () => {
        const fallbackRes = await fetch('https://api.frankfurter.app/latest?from=USD');
        if (!fallbackRes.ok) throw new Error(`Fallback API returned status ${fallbackRes.status}`);
        const fbData = await fallbackRes.json();
        return { rates: { USD: 1, ...(fbData?.rates || {}) } };
      })
      .then((data) => {
        if (active && data && data.rates) {
          const nextRates = { ...CURRENCY_CONVERSION };
          Object.keys(CURRENCY_CONVERSION).forEach((code) => {
            if (data.rates[code] !== undefined) {
              nextRates[code] = data.rates[code];
            }
          });
          
          try {
            localStorage.setItem('tv_currency_rates_cache', JSON.stringify(nextRates));
            localStorage.setItem('tv_currency_rates_timestamp', Date.now().toString());
          } catch (e) {
            console.error('Failed to write currency rates cache', e);
          }

          setRates(nextRates);
          setRatesStatus('live');
          setRatesError(null);
          setLastUpdated(Date.now());
        }
      })
      .catch((err: any) => {
        if (active) {
          if (cache) {
            setRates(cache.rates);
            setRatesStatus('live');
            setRatesError(`Failed to update live rates: ${err?.message || 'Network error'}. Using cached rates.`);
            setLastUpdated(cache.timestamp);
          } else {
            setRatesStatus('error');
            setRatesError(err?.message || 'Network error');
          }
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const conversionResult = useMemo(() => {
    if (isNaN(value)) return 0;
    const fromRate = rates[fromUnit] || 1;
    const toRate = rates[toUnit] || 1;
    const baseUSD = value / fromRate;
    return parseFloat((baseUSD * toRate).toFixed(4));
  }, [value, fromUnit, toUnit, rates]);

  const explanationText = useMemo(() => {
    const fromRate = rates[fromUnit] || 1;
    const toRate = rates[toUnit] || 1;
    return `💡 1 ${fromUnit} = ${(toRate / fromRate).toFixed(4)} ${toUnit}`;
  }, [fromUnit, toUnit, rates]);

  const copyText = useMemo(() => {
    return `${value} ${fromUnit} = ${conversionResult} ${toUnit}\n${explanationText}`;
  }, [value, fromUnit, conversionResult, toUnit, explanationText]);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Inputs Panel */}
      <div className="lg:col-span-7 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Currency Converter
            </h3>
            {ratesStatus === 'live' && lastUpdated && (
              <p className="text-[10px] text-slate-400 font-sans">
                Rates cached: {new Date(lastUpdated).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold">
            {ratesStatus === 'live' ? (
              <span className="flex items-center gap-1 text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Rates
              </span>
            ) : ratesStatus === 'error' ? (
              <span className="text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
                Offline (Static Fallback)
              </span>
            ) : (
              <span className="text-slate-500 bg-slate-50 px-2 py-0.5 rounded-full">
                Connecting...
              </span>
            )}
          </div>
        </div>

        {ratesStatus === 'live' && ratesError && (
          <div className="rounded-xl bg-amber-50 border border-amber-100 p-3.5 text-xs text-amber-800 font-sans">
            Notice: {ratesError}
          </div>
        )}

        {ratesStatus === 'error' && ratesError && (
          <div className="rounded-xl bg-rose-50 border border-rose-100 p-3.5 text-xs text-rose-700 font-sans">
            Warning: Failed to fetch live exchange rates ({ratesError}). Operating with static fallback rates.
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="tv-label" htmlFor="convert-value">Value to Convert</label>
            <input
              id="convert-value"
              type="number" placeholder="0"
              value={value === 0 ? '' : value}
              onChange={(e) => setValue(Number(e.target.value))}
              className="tv-input"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="tv-label" htmlFor="from-unit-select">From Currency</label>
              <select
                id="from-unit-select"
                value={fromUnit}
                onChange={(e) => setFromUnit(e.target.value)}
                className="tv-input"
              >
                {Object.entries(CURRENCY_RATES).map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="tv-label" htmlFor="to-unit-select">To Currency</label>
              <select
                id="to-unit-select"
                value={toUnit}
                onChange={(e) => setToUnit(e.target.value)}
                className="tv-input"
              >
                {Object.entries(CURRENCY_RATES).map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Right Output Panel */}
      <div className="lg:col-span-5 space-y-6">
        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-xs">
          <div>
            <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-sans">
              Converted Output
            </span>
            <span className="text-4xl font-black text-indigo-700 block mt-2 break-all">
              {conversionResult} <span className="text-lg font-medium text-indigo-500">{toUnit}</span>
            </span>
          </div>

          <div className="border-t border-indigo-100 pt-4 mt-4 text-[11px] text-slate-500 font-sans leading-relaxed">
            {explanationText}
          </div>

          <div className="mt-5 flex justify-end border-t border-indigo-100/50 pt-4">
            <CopyBtn value={copyText} />
          </div>
        </div>
      </div>
    </div>
  );
}
