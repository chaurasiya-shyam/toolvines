'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

interface StateConfig {
  code: string;
  name: string;
  bighaInSqFt: number;
  kathaRatio: number; // number of Katha in 1 Bigha (usually 20)
  description: string;
}

const STATES_DATA: StateConfig[] = [
  { code: 'up_pucca', name: 'Uttar Pradesh (Pucca Bigha)', bighaInSqFt: 27225, kathaRatio: 20, description: 'Standard high-value Bigha used in western and central UP.' },
  { code: 'up_kucha', name: 'Uttar Pradesh (Kucha Bigha)', bighaInSqFt: 9075, kathaRatio: 20, description: 'Commonly used by farmers in eastern UP, exactly 1/3 of a Pucca Bigha.' },
  { code: 'bihar', name: 'Bihar', bighaInSqFt: 27211, kathaRatio: 20, description: 'Standard Bigha value across Bihar, subdivided into 20 Kattha.' },
  { code: 'rajasthan', name: 'Rajasthan', bighaInSqFt: 27225, kathaRatio: 20, description: 'Equivalent to Pucca Bigha (165 ft x 165 ft).' },
  { code: 'mp', name: 'Madhya Pradesh', bighaInSqFt: 27225, kathaRatio: 20, description: 'Equivalent to 20 Kathas in MP regions.' },
  { code: 'haryana', name: 'Haryana', bighaInSqFt: 27225, kathaRatio: 20, description: 'Standard agricultural Bigha size.' },
  { code: 'punjab', name: 'Punjab (Local Bigha)', bighaInSqFt: 9075, kathaRatio: 20, description: 'Local canal Bigha size, equivalent to 1,000 sq yards.' },
  { code: 'himachal', name: 'Himachal Pradesh', bighaInSqFt: 9075, kathaRatio: 20, description: 'Same as local Punjab Bigha standard.' },
  { code: 'uttarakhand', name: 'Uttarakhand', bighaInSqFt: 24000, kathaRatio: 20, description: 'Specific regional Bigha size.' },
  { code: 'west-bengal', name: 'West Bengal', bighaInSqFt: 14400, kathaRatio: 20, description: 'Standardized by British (120 ft x 120 ft), exactly 1/3 Acre.' },
  { code: 'assam', name: 'Assam', bighaInSqFt: 14400, kathaRatio: 20, description: 'Exactly equal to West Bengal standard Bigha size.' },
  { code: 'jharkhand', name: 'Jharkhand', bighaInSqFt: 27211, kathaRatio: 20, description: 'Shares Bihar conversion factors.' },
];

export default function BighaStateConverter() {
  const [inputValue, setInputValue] = useState('1');
  const [inputUnit, setInputUnit] = useState<'bigha' | 'sqft' | 'acre'>('bigha');

  // URL State Sync
  useState(() => {
    if (typeof window === 'undefined') return;
    const query = new URLSearchParams(window.location.search);
    const qState = query.get('state');
    if (qState) {
      const match = STATES_DATA.find(s => s.code.includes(qState) || qState.includes(s.code));
      if (match) {
        setInputUnit('bigha');
      }
    }
  });

  const parsedInput = useMemo(() => {
    const v = parseFloat(inputValue);
    return isNaN(v) || v <= 0 ? 0 : v;
  }, [inputValue]);

  // Compute equivalents for all states
  const results = useMemo(() => {
    if (parsedInput <= 0) return [];

    let baselineSqFt = 0;
    if (inputUnit === 'sqft') {
      baselineSqFt = parsedInput;
    } else if (inputUnit === 'acre') {
      baselineSqFt = parsedInput * 43560;
    }

    return STATES_DATA.map((state) => {
      let bighaVal = 0;
      let sqFtVal = 0;

      if (inputUnit === 'bigha') {
        // Assume input is Bighas in the CURRENT state and calculate Sq Ft
        sqFtVal = parsedInput * state.bighaInSqFt;
        bighaVal = parsedInput;
      } else {
        sqFtVal = baselineSqFt;
        bighaVal = baselineSqFt / state.bighaInSqFt;
      }

      const kathaVal = bighaVal * state.kathaRatio;
      const acreVal = sqFtVal / 43560;
      const hectareVal = sqFtVal / 107639.1;

      return {
        ...state,
        bighas: bighaVal.toFixed(4).replace(/\.?0+$/, ''),
        kathas: kathaVal.toFixed(2).replace(/\.?0+$/, ''),
        sqFt: sqFtVal.toLocaleString(undefined, { maximumFractionDigits: 0 }),
        acres: acreVal.toFixed(4).replace(/\.?0+$/, ''),
        hectares: hectareVal.toFixed(4).replace(/\.?0+$/, ''),
      };
    });
  }, [parsedInput, inputUnit]);

  const copyText = useMemo(() => {
    if (results.length === 0) return '';
    let text = ` Bigha Comparison Table (${inputValue} ${inputUnit})\n----------------------------------------\n`;
    results.forEach((r) => {
      text += `${r.name}: ${r.bighas} Bigha = ${r.sqFt} Sq Ft = ${r.acres} Acre\n`;
    });
    return text;
  }, [results, inputValue, inputUnit]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="tv-label" htmlFor="bigha-val">Value to Convert</label>
            <input
              id="bigha-val"
              type="number"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="tv-input"
              placeholder="e.g. 1"
              min="0"
            />
          </div>
          <div>
            <label className="tv-label" htmlFor="bigha-unit">Input Unit Type</label>
            <select
              id="bigha-unit"
              value={inputUnit}
              onChange={(e) => setInputUnit(e.target.value as any)}
              className="tv-input"
            >
              <option value="bigha">Bigha (relative to each state)</option>
              <option value="sqft">Square Feet (Absolute)</option>
              <option value="acre">Acre (Absolute)</option>
            </select>
          </div>
        </div>
      </div>

      {results.length > 0 && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 overflow-hidden">
            <h3 className="text-sm font-semibold text-slate-800 mb-3">State-Wise Area Equivalents</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-500 border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-bold uppercase tracking-wider">
                    <th className="py-2.5 px-3">State / Region</th>
                    <th className="py-2.5 px-3">Bigha</th>
                    <th className="py-2.5 px-3">Katha</th>
                    <th className="py-2.5 px-3">Square Feet</th>
                    <th className="py-2.5 px-3">Acre</th>
                    <th className="py-2.5 px-3">Hectare</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 font-mono">
                  {results.map((r) => (
                    <tr key={r.code} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-3 font-sans font-semibold text-slate-700">
                        <div>
                          <span>{r.name}</span>
                          <span className="block text-[10px] text-slate-400 font-normal leading-tight mt-0.5">{r.description}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-bold text-indigo-600">{r.bighas} Bigha</td>
                      <td className="py-3 px-3 text-slate-700">{r.kathas} Katha</td>
                      <td className="py-3 px-3 text-slate-700">{r.sqFt} sq ft</td>
                      <td className="py-3 px-3 text-slate-600">{r.acres} ac</td>
                      <td className="py-3 px-3 text-slate-600">{r.hectares} ha</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end">
            <CopyBtn value={copyText} />
          </div>
        </div>
      )}
    </div>
  );
}
