'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';

const EXAMPLES = [
  { decimal: 1.5, label: '1h 30m' },
  { decimal: 2.25, label: '2h 15m' },
  { decimal: 7.45, label: '7h 27m' },
  { decimal: 0.75, label: '0h 45m' },
  { decimal: 8.33, label: '8h 20m' },
  { decimal: 1.083, label: '1h 05m' },
];

function decimalToHM(decimal: number): { hours: number; minutes: number; seconds: number } {
  const totalSeconds = Math.round(decimal * 3600);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { hours, minutes, seconds };
}

function hmToDecimal(hours: number, minutes: number): number {
  return hours + minutes / 60;
}

export default function DecimalTimeConverter() {
  const [decInput, setDecInput] = useState('');
  const [hInput, setHInput] = useState('');
  const [mInput, setMInput] = useState('');
  const [mode, setMode] = useState<'dec-to-hm' | 'hm-to-dec'>('dec-to-hm');

  const decResult = useMemo(() => {
    const v = parseFloat(decInput);
    if (!decInput.trim() || isNaN(v) || v < 0) return null;
    if (v > 9999) return null;
    return decimalToHM(v);
  }, [decInput]);

  const hmResult = useMemo(() => {
    if (!hInput && !mInput) return null;
    const h = parseInt(hInput || '0', 10);
    const m = parseInt(mInput || '0', 10);
    if (isNaN(h) || isNaN(m) || m < 0 || m > 59 || h < 0) return null;
    return hmToDecimal(h, m).toFixed(4).replace(/\.?0+$/, '');
  }, [hInput, mInput]);

  const hmError = useMemo(() => {
    if (!hInput && !mInput) return '';
    const h = hInput ? parseInt(hInput, 10) : 0;
    const m = mInput ? parseInt(mInput, 10) : 0;
    if (hInput && (isNaN(h) || h < 0)) {
      return 'Invalid hours: The hours value must be a non-negative integer. Please enter a valid number (e.g., 7).';
    }
    if (mInput && (isNaN(m) || m < 0 || m > 59)) {
      return 'Invalid minutes: The minutes value must be between 0 and 59. Please enter a valid number (e.g., 30).';
    }
    return '';
  }, [hInput, mInput]);

  const copyDec = decResult ? `${decResult.hours}h ${decResult.minutes}m ${decResult.seconds}s` : '';
  const copyHM = hmResult ? `${hmResult} hours` : '';

  return (
    <div className="space-y-4">
      {/* Mode toggle */}
      <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
        {(['dec-to-hm', 'hm-to-dec'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`flex-1 py-2.5 text-sm font-semibold transition-all ${
              mode === m ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {m === 'dec-to-hm' ? '🔣 Decimal → H:MM' : '⏱️ H:MM → Decimal'}
          </button>
        ))}
      </div>

      {mode === 'dec-to-hm' ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <label className="tv-label">Decimal Hours</label>
          <input
            id="decimal-input"
            type="number"
            min="0"
            step="0.01"
            value={decInput}
            onChange={(e) => setDecInput(e.target.value)}
            className="tv-input"
            placeholder="e.g. 7.45"
            aria-label="Decimal hours input"
          />

          {decResult !== null && (
            <div className="mt-4 rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-5">
              <p className="mb-1 text-xs font-medium text-indigo-500">Result</p>
              <div className="flex flex-wrap items-end gap-3">
                <div className="text-center">
                  <p className="text-4xl font-black text-indigo-700">{decResult.hours}</p>
                  <p className="text-xs text-indigo-400">hours</p>
                </div>
                <p className="mb-3 text-2xl font-bold text-indigo-300">:</p>
                <div className="text-center">
                  <p className="text-4xl font-black text-indigo-700">{String(decResult.minutes).padStart(2, '0')}</p>
                  <p className="text-xs text-indigo-400">minutes</p>
                </div>
                <p className="mb-3 text-2xl font-bold text-indigo-300">:</p>
                <div className="text-center">
                  <p className="text-4xl font-black text-indigo-700">{String(decResult.seconds).padStart(2, '0')}</p>
                  <p className="text-xs text-indigo-400">seconds</p>
                </div>
              </div>
              <div className="mt-3">
                <CopyBtn value={copyDec} />
              </div>
            </div>
          )}

          {decInput && !decResult && (
            <div className="mt-4">
              <StatusBadge type="error">Invalid decimal input: The entered value is not a valid non-negative number. Please enter a valid positive decimal hours value (e.g., 7.45 or 1.5).</StatusBadge>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="tv-label" htmlFor="hours-input">Hours</label>
              <input
                id="hours-input"
                type="number"
                min="0"
                value={hInput}
                onChange={(e) => setHInput(e.target.value)}
                className="tv-input"
                placeholder="e.g. 7"
              />
            </div>
            <div>
              <label className="tv-label" htmlFor="minutes-input">Minutes (0–59)</label>
              <input
                id="minutes-input"
                type="number"
                min="0"
                max="59"
                value={mInput}
                onChange={(e) => setMInput(e.target.value)}
                className="tv-input"
                placeholder="e.g. 27"
              />
            </div>
          </div>

          {hmResult !== null && !hmError && (
            <div className="mt-4 rounded-xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-teal-50 p-5">
              <p className="mb-1 text-xs font-medium text-emerald-600">Decimal Hours</p>
              <p className="text-5xl font-black text-emerald-700">{hmResult}</p>
              <p className="mt-1 text-sm text-emerald-600">hours</p>
              <div className="mt-3">
                <CopyBtn value={copyHM} />
              </div>
            </div>
          )}

          {hmError && (
            <div className="mt-4">
              <StatusBadge type="error">{hmError}</StatusBadge>
            </div>
          )}
        </div>
      )}

      {/* Quick examples */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-3 text-sm font-semibold text-slate-700">Quick Billing Examples</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {EXAMPLES.map((ex) => (
            <button
              key={ex.decimal}
              type="button"
              onClick={() => {
                setMode('dec-to-hm');
                setDecInput(String(ex.decimal));
              }}
              className="group flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm transition-all hover:border-indigo-200 hover:bg-indigo-50"
            >
              <span className="font-mono font-semibold text-slate-700 group-hover:text-indigo-700">{ex.decimal}</span>
              <span className="text-xs text-slate-400 group-hover:text-indigo-500">= {ex.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
        <p>
          <span className="font-semibold">Formula:</span> Decimal Hours × 60 = total minutes. E.g. 7.45 × 60 = 447
          minutes = 7 hours 27 minutes. Essential for consulting billing and payroll systems.
        </p>
      </div>
    </div>
  );
}
