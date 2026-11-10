'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

export default function PercentageCalculator() {
  const [pctType, setPctType] = useState<'of' | 'what' | 'change'>('of');
  const [pctValA, setPctValA] = useState<number>(15);
  const [pctValB, setPctValB] = useState<number>(200);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const valA = params.get('x');
    const valB = params.get('y');
    const type = params.get('type') as 'of' | 'what' | 'change' | null;

    if (valA) setPctValA(Number(valA) || 0);
    if (valB) setPctValB(Number(valB) || 0);
    if (type && ['of', 'what', 'change'].includes(type)) setPctType(type);
  }, []);

  // Calculate Percentage tasks
  const percentageResult = useMemo(() => {
    let answer = 0;
    if (pctType === 'of') {
      // What is A% of B?
      answer = (pctValA * pctValB) / 100;
    } else if (pctType === 'what') {
      // A is what % of B?
      answer = pctValB > 0 ? (pctValA / pctValB) * 100 : 0;
    } else {
      // % change from A to B
      answer = pctValA > 0 ? ((pctValB - pctValA) / pctValA) * 100 : 0;
    }
    return parseFloat(answer.toFixed(2));
  }, [pctType, pctValA, pctValB]);

  const copyText = useMemo(() => {
    if (pctType === 'of') return `${pctValA}% of ${pctValB} is ${percentageResult}`;
    if (pctType === 'what') return `${pctValA} is ${percentageResult}% of ${pctValB}`;
    return `Percentage change from ${pctValA} to ${pctValB} is ${percentageResult}%`;
  }, [pctType, pctValA, pctValB, percentageResult]);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Percentage Inputs Panel */}
      <div className="lg:col-span-7 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">
          Percentage Configurator
        </h3>

        <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold gap-1">
          <button
            onClick={() => setPctType('of')}
            className={`flex-1 py-2 rounded-lg text-center cursor-pointer transition-all ${
              pctType === 'of' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            What is X% of Y?
          </button>
          <button
            onClick={() => setPctType('what')}
            className={`flex-1 py-2 rounded-lg text-center cursor-pointer transition-all ${
              pctType === 'what' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            X is what % of Y?
          </button>
          <button
            onClick={() => setPctType('change')}
            className={`flex-1 py-2 rounded-lg text-center cursor-pointer transition-all ${
              pctType === 'change' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            % Increase/Decrease
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="tv-label" htmlFor="pct-val-a-input">
              Value X {pctType === 'of' ? '(%)' : ''}
            </label>
            <input
              id="pct-val-a-input"
              type="number" placeholder="0"
              value={pctValA === 0 ? '' : pctValA}
              onChange={(e) => setPctValA(Number(e.target.value))}
              className="tv-input"
            />
          </div>
          <div>
            <label className="tv-label" htmlFor="pct-val-b-input">Value Y</label>
            <input
              id="pct-val-b-input"
              type="number" placeholder="0"
              value={pctValB === 0 ? '' : pctValB}
              onChange={(e) => setPctValB(Number(e.target.value))}
              className="tv-input"
            />
          </div>
        </div>
      </div>

      {/* Percentage Outputs Panel */}
      <div className="lg:col-span-5 space-y-6">
        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-sm">
          <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-sans">
            Resulting Value
          </span>
          <span className="text-5xl font-black text-indigo-700 block mt-2">
            {percentageResult}
            {pctType === 'what' || pctType === 'change' ? '%' : ''}
          </span>

          <div className="border-t border-indigo-100 pt-4 mt-4 text-[11px] text-slate-500 leading-relaxed font-sans">
            {pctType === 'of' && `💡 ${pctValA}% of ${pctValB} is calculated as (${pctValA} / 100) * ${pctValB}.`}
            {pctType === 'what' && `💡 ${pctValA} as a percentage of ${pctValB} is (${pctValA} / ${pctValB}) * 100.`}
            {pctType === 'change' && `💡 The percentage change from ${pctValA} to ${pctValB} is ((${pctValB} - ${pctValA}) / ${pctValA}) * 100.`}
          </div>

          <div className="mt-5 flex justify-end border-t border-indigo-100/50 pt-4">
            <CopyBtn value={copyText} />
          </div>
        </div>
      </div>
    </div>
  );
}
