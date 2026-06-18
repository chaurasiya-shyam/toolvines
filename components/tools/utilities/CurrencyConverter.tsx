'use client';

import { useMemo, useState } from 'react';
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
  const [fromUnit, setFromUnit] = useState<string>('USD');
  const [toUnit, setToUnit] = useState<string>('EUR');

  const conversionResult = useMemo(() => {
    if (isNaN(value)) return 0;
    const fromRate = CURRENCY_CONVERSION[fromUnit] || 1;
    const toRate = CURRENCY_CONVERSION[toUnit] || 1;
    const baseUSD = value / fromRate;
    return parseFloat((baseUSD * toRate).toFixed(4));
  }, [value, fromUnit, toUnit]);

  const explanationText = useMemo(() => {
    return `💡 1 ${fromUnit} = ${(CURRENCY_CONVERSION[toUnit] / CURRENCY_CONVERSION[fromUnit]).toFixed(4)} ${toUnit}`;
  }, [fromUnit, toUnit]);

  const copyText = useMemo(() => {
    return `${value} ${fromUnit} = ${conversionResult} ${toUnit}\n${explanationText}`;
  }, [value, fromUnit, conversionResult, toUnit, explanationText]);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Inputs Panel */}
      <div className="lg:col-span-7 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">
          Currency Converter
        </h3>

        <div className="space-y-4">
          <div>
            <label className="tv-label" htmlFor="convert-value">Value to Convert</label>
            <input
              id="convert-value"
              type="number"
              value={value}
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
