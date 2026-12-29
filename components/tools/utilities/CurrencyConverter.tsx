'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import { readToolQuery, useToolPreset } from '@/lib/tool-preset';
import { ArrowLeftRight, RefreshCw } from 'lucide-react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

const STATIC_RATES: Record<string, number> = {
  USD: 1.0,
  EUR: 0.92,
  GBP: 0.78,
  INR: 83.5,
  JPY: 157.2,
  CAD: 1.37,
  AUD: 1.5,
  CNY: 7.25,
  CHF: 0.89,
  SGD: 1.35,
  HKD: 7.81,
  AED: 3.6725,
  SAR: 3.75,
  KRW: 1380.0,
  BRL: 5.45,
  MXN: 18.2,
  ZAR: 18.1,
  SEK: 10.6,
  NOK: 10.7,
  DKK: 6.88,
  NZD: 1.64,
  TRY: 32.8,
  PLN: 4.02,
  THB: 36.7,
  IDR: 16250.0,
  MYR: 4.71,
  PHP: 58.6,
  VND: 25450.0,
  EGP: 47.8,
  NGN: 1500.0,
  KES: 129.0,
  PKR: 278.5,
  BDT: 117.5,
  LKR: 304.0,
  NPR: 133.6,
  ILS: 3.74,
  CZK: 23.2,
  HUF: 368.0,
  RON: 4.59,
  TWD: 32.4,
  QAR: 3.64,
  KWD: 0.307,
};

const COMPARE_CODES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'CAD', 'AUD', 'AED', 'SGD'];

export default function CurrencyConverter() {
  const preset = useToolPreset();
  const [rawAmount, setRawAmount] = useState<string>('100');
  const [fxSpreadPct, setFxSpreadPct] = useState<string>('0');
  const [customRate, setCustomRate] = useState<string>('');

  const [fromUnit, setFromUnit] = useState<string>(() => {
    const asked = readToolQuery(preset).get('from')?.toUpperCase();
    if (asked && asked in STATIC_RATES) return asked;
    if (typeof window === 'undefined') return 'USD';
    try {
      const country = navigator.language.split('-')[1]?.toUpperCase() || '';
      if (country === 'IN') return 'INR';
      if (country === 'GB') return 'GBP';
      const euroCountries = ['AT', 'BE', 'CY', 'EE', 'FI', 'FR', 'DE', 'GR', 'HR', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PT', 'SK', 'SI', 'ES'];
      if (euroCountries.includes(country)) return 'EUR';
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (tz.includes('Kolkata')) return 'INR';
      if (tz.includes('London')) return 'GBP';
    } catch {
      // fallback
    }
    return 'USD';
  });

  const [toUnit, setToUnit] = useState<string>(() => {
    const asked = readToolQuery(preset).get('to')?.toUpperCase();
    if (asked && asked in STATIC_RATES) return asked;
    if (typeof window === 'undefined') return 'EUR';
    try {
      const country = navigator.language.split('-')[1]?.toUpperCase() || '';
      const defaultFrom = country === 'IN' ? 'INR' : country === 'GB' ? 'GBP' : 'USD';
      return defaultFrom === 'USD' ? 'EUR' : 'USD';
    } catch {
      return 'EUR';
    }
  });

  const [rates, setRates] = useState<Record<string, number>>(STATIC_RATES);
  const [ratesStatus, setRatesStatus] = useState<'static' | 'live' | 'error'>('static');
  const [ratesError, setRatesError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const currencyNames = useMemo(() => {
    try {
      return new Intl.DisplayNames(['en'], { type: 'currency' });
    } catch {
      return null;
    }
  }, []);

  const getCurrencyLabel = useCallback(
    (code: string) => {
      try {
        const name = currencyNames?.of(code);
        return name ? `${code} — ${name}` : code;
      } catch {
        return code;
      }
    },
    [currencyNames]
  );

  useEffect(() => {
    let active = true;
    const CACHE_DURATION = 12 * 60 * 60 * 1000;
    const forceFetch = refreshTick > 0;

    let cached: { rates: Record<string, number>; timestamp: number } | null = null;
    try {
      const cachedRatesStr = localStorage.getItem('tv_currency_rates_cache_v2');
      const cachedTimeStr = localStorage.getItem('tv_currency_rates_timestamp_v2');
      if (cachedRatesStr && cachedTimeStr) {
        const parsedRates = JSON.parse(cachedRatesStr);
        const parsedTime = parseInt(cachedTimeStr, 10);
        if (parsedRates && !isNaN(parsedTime)) {
          cached = { rates: parsedRates, timestamp: parsedTime };
        }
      }
    } catch {
      // ignore
    }

    if (!forceFetch && cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      setTimeout(() => {
        if (!active) return;
        setRates({ ...STATIC_RATES, ...cached!.rates });
        setRatesStatus('live');
        setRatesError(null);
        setLastUpdated(cached!.timestamp);
      }, 0);
      return () => {
        active = false;
      };
    }

    fetch('https://open.er-api.com/v6/latest/USD')
      .then((res) => {
        if (!res.ok) throw new Error(`API status ${res.status}`);
        return res.json();
      })
      .catch(async () => {
        const fb = await fetch('https://api.frankfurter.dev/v1/latest?from=USD');
        if (!fb.ok) throw new Error(`Fallback API status ${fb.status}`);
        const fbData = await fb.json();
        return { rates: { USD: 1, ...(fbData?.rates || {}) } };
      })
      .then((data) => {
        if (!active || !data?.rates) return;
        const nextRates: Record<string, number> = { ...STATIC_RATES };
        Object.entries(data.rates).forEach(([code, val]) => {
          if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
            nextRates[code] = val;
          }
        });
        const ts = Date.now();
        try {
          localStorage.setItem('tv_currency_rates_cache_v2', JSON.stringify(nextRates));
          localStorage.setItem('tv_currency_rates_timestamp_v2', String(ts));
        } catch {
          // ignore
        }
        setRates(nextRates);
        setRatesStatus('live');
        setRatesError(null);
        setLastUpdated(ts);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (cached) {
          setRates({ ...STATIC_RATES, ...cached.rates });
          setRatesStatus('live');
          setRatesError('Network unreachable — using cached exchange rates.');
          setLastUpdated(cached.timestamp);
        } else {
          setRatesStatus('error');
          setRatesError(err instanceof Error ? err.message : 'Network error');
        }
      });

    return () => {
      active = false;
    };
  }, [refreshTick]);

  const sortedCodes = useMemo(() => Object.keys(rates).sort(), [rates]);
  const numericAmount = rawAmount.trim() === '' ? 0 : Number(rawAmount);
  const spread = Math.max(0, Math.min(25, Number(fxSpreadPct) || 0));

  const effectiveUnitRate = useMemo(() => {
    const manual = parseFloat(customRate);
    if (!isNaN(manual) && manual > 0) {
      return manual;
    }
    const fromR = rates[fromUnit] || 1;
    const toR = rates[toUnit] || 1;
    return toR / fromR;
  }, [customRate, rates, fromUnit, toUnit]);

  const convertedAfterSpread = useMemo(() => {
    if (!Number.isFinite(numericAmount)) return 0;
    const gross = numericAmount * effectiveUnitRate;
    return gross * (1 - spread / 100);
  }, [numericAmount, effectiveUnitRate, spread]);

  const formattedOutput = useMemo(() => {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: toUnit,
        maximumFractionDigits: convertedAfterSpread < 1 ? 6 : 2,
      }).format(convertedAfterSpread);
    } catch {
      return `${convertedAfterSpread.toFixed(2)} ${toUnit}`;
    }
  }, [convertedAfterSpread, toUnit]);

  const multiRates = useMemo(() => {
    if (!Number.isFinite(numericAmount)) return [];
    const fromR = rates[fromUnit] || 1;
    const usdVal = numericAmount / fromR;
    return COMPARE_CODES.filter((c) => c !== fromUnit).map((code) => {
      const r = rates[code] || 1;
      const val = usdVal * r * (1 - spread / 100);
      return { code, val };
    });
  }, [numericAmount, rates, fromUnit, spread]);

  const copyText = `${numericAmount} ${fromUnit} = ${formattedOutput} (Rate: 1 ${fromUnit} = ${effectiveUnitRate.toFixed(4)} ${toUnit}${spread > 0 ? `, ${spread}% FX spread` : ''})`;

  const swapCurrencies = () => {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
    setCustomRate('');
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider dark:text-slate-200">
              Currency Converter ({sortedCodes.length} Currencies)
            </h3>
            {ratesStatus === 'live' && lastUpdated && (
              <p className="text-[10px] text-slate-400">
                Rates updated: {new Date(lastUpdated).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRefreshTick((t) => t + 1)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
              aria-label="Refresh exchange rates"
            >
              <RefreshCw className="h-3 w-3" /> Refresh
            </button>
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                ratesStatus === 'live'
                  ? 'text-emerald-700 bg-emerald-50 dark:text-emerald-300 dark:bg-emerald-950/40'
                  : ratesStatus === 'error'
                    ? 'text-rose-700 bg-rose-50 dark:text-rose-300 dark:bg-rose-950/40'
                    : 'text-slate-500 bg-slate-100 dark:text-slate-400 dark:bg-slate-800'
              }`}
            >
              {ratesStatus === 'live' ? 'Live Rates' : ratesStatus === 'error' ? 'Offline Fallback' : 'Static / Syncing'}
            </span>
          </div>
        </div>

        {ratesError && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800 dark:bg-amber-950/40 dark:border-amber-900 dark:text-amber-200">
            Notice: {ratesError}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="tv-label" htmlFor="convert-value">Amount to Convert</label>
            <input
              id="convert-value"
              type="number"
              min="0"
              step="any"
              placeholder="0"
              value={rawAmount}
              onChange={(e) => setRawAmount(e.target.value)}
              className="tv-input font-mono text-lg font-bold"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end gap-2">
            <div className="flex-1">
              <label className="tv-label" htmlFor="from-unit-select">From Currency</label>
              <select
                id="from-unit-select"
                value={fromUnit}
                onChange={(e) => {
                  setFromUnit(e.target.value);
                  setCustomRate('');
                }}
                className="tv-input text-xs"
              >
                {sortedCodes.map((code) => (
                  <option key={code} value={code}>{getCurrencyLabel(code)}</option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={swapCurrencies}
              aria-label="Swap currencies"
              className="self-center sm:mb-0.5 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer shrink-0 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>

            <div className="flex-1">
              <label className="tv-label" htmlFor="to-unit-select">To Currency</label>
              <select
                id="to-unit-select"
                value={toUnit}
                onChange={(e) => {
                  setToUnit(e.target.value);
                  setCustomRate('');
                }}
                className="tv-input text-xs"
              >
                {sortedCodes.map((code) => (
                  <option key={code} value={code}>{getCurrencyLabel(code)}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="tv-label text-[11px]" htmlFor="fx-spread-input">Bank / Card FX Spread (%)</label>
              <input
                id="fx-spread-input"
                type="number"
                min="0"
                max="25"
                step="0.1"
                value={fxSpreadPct}
                onChange={(e) => setFxSpreadPct(e.target.value)}
                className="tv-input text-xs font-mono"
                placeholder="0"
              />
            </div>
            <div>
              <label className="tv-label text-[11px]" htmlFor="custom-fx-rate">Manual Rate Override (Optional)</label>
              <input
                id="custom-fx-rate"
                type="number"
                min="0"
                step="any"
                value={customRate}
                onChange={(e) => setCustomRate(e.target.value)}
                className="tv-input text-xs font-mono"
                placeholder={effectiveUnitRate.toFixed(4)}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 space-y-5">
        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-xs space-y-4 dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
          <div>
            <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest block">
              Converted Amount
            </span>
            <span className="text-3xl sm:text-4xl font-bold text-indigo-700 block mt-2 break-all dark:text-indigo-300">
              {formattedOutput}
            </span>
            <p className="text-xs text-slate-600 mt-2 font-mono dark:text-slate-400">
              1 {fromUnit} = {effectiveUnitRate.toFixed(4)} {toUnit} · 1 {toUnit} = {(1 / effectiveUnitRate).toFixed(4)} {fromUnit}
            </p>
          </div>

          <div className="border-t border-indigo-100 pt-3 dark:border-indigo-900">
            <span className="text-[10px] font-bold text-slate-500 uppercase block mb-2 dark:text-slate-400">
              Quick Multi-Currency Matrix ({numericAmount} {fromUnit})
            </span>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              {multiRates.slice(0, 6).map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => setToUnit(item.code)}
                  className="flex justify-between rounded-lg bg-white/80 border border-indigo-100 px-2.5 py-1.5 hover:border-indigo-300 cursor-pointer text-left dark:bg-slate-900 dark:border-indigo-900"
                >
                  <span className="font-bold text-slate-700 dark:text-slate-300">{item.code}</span>
                  <span className="font-mono text-indigo-700 dark:text-indigo-300">{item.val.toLocaleString('en-US', { maximumFractionDigits: 2 })}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end border-t border-indigo-100/50 pt-3 dark:border-indigo-900">
            <CopyBtn value={copyText} />
          </div>
        </div>
      </div>
    </div>
  );
}
