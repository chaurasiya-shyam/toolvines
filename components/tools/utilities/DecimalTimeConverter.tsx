'use client';

import { useMemo, useState, useRef } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';

// --- Core math ---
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

function roundToIncrement(decimal: number, increment: number): number {
  if (increment === 0) return decimal;
  return Math.round(decimal / increment) * increment;
}

const ROUNDING_MODES = [
  { label: 'Exact', value: 0 },
  { label: '6 min (0.1h)', value: 0.1 },
  { label: '15 min (0.25h)', value: 0.25 },
  { label: '30 min (0.5h)', value: 0.5 },
  { label: '1 hour', value: 1 },
];

const EXAMPLES = [
  { decimal: 1.5, label: '1h 30m' },
  { decimal: 2.25, label: '2h 15m' },
  { decimal: 7.45, label: '7h 27m' },
  { decimal: 0.75, label: '0h 45m' },
  { decimal: 8.33, label: '8h 20m' },
  { decimal: 1.083, label: '1h 05m' },
];

// Bulk line → result
function parseBulkLine(line: string): { raw: string; value: number | null } {
  const trimmed = line.trim();
  if (!trimmed) return { raw: trimmed, value: null };
  const v = parseFloat(trimmed);
  if (isNaN(v) || v < 0 || v > 9999) return { raw: trimmed, value: null };
  return { raw: trimmed, value: v };
}

export default function DecimalTimeConverter() {
  const [decInput, setDecInput] = useState('');
  const [hInput, setHInput] = useState('');
  const [mInput, setMInput] = useState('');
  const [mode, setMode] = useState<'dec-to-hm' | 'hm-to-dec' | 'bulk'>('dec-to-hm');
  const [roundingMode, setRoundingMode] = useState(0); // 0 = exact
  const [bulkInput, setBulkInput] = useState('');
  const bulkRef = useRef<HTMLTextAreaElement>(null);

  // --- Dec to HM ---
  const decResult = useMemo(() => {
    const v = parseFloat(decInput);
    if (!decInput.trim() || isNaN(v) || v < 0) return null;
    if (v > 9999) return null;
    const rounded = roundingMode > 0 ? roundToIncrement(v, roundingMode) : v;
    return { ...decimalToHM(rounded), rounded };
  }, [decInput, roundingMode]);

  // --- HM to Dec ---
  const hmResult = useMemo(() => {
    if (!hInput && !mInput) return null;
    const h = parseInt(hInput || '0', 10);
    const m = parseInt(mInput || '0', 10);
    if (isNaN(h) || isNaN(m) || m < 0 || m > 59 || h < 0) return null;
    const raw = hmToDecimal(h, m);
    const rounded = roundingMode > 0 ? roundToIncrement(raw, roundingMode) : raw;
    return rounded.toFixed(4).replace(/\.?0+$/, '');
  }, [hInput, mInput, roundingMode]);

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

  // --- Bulk conversion ---
  const bulkResults = useMemo(() => {
    if (!bulkInput.trim()) return [];
    const lines = bulkInput.split('\n');
    return lines.map(line => {
      const parsed = parseBulkLine(line);
      if (parsed.value === null) {
        return { raw: parsed.raw, isValid: false, hm: null, rounded: null };
      }
      const rounded = roundingMode > 0 ? roundToIncrement(parsed.value, roundingMode) : parsed.value;
      const hm = decimalToHM(rounded);
      return {
        raw: parsed.raw,
        isValid: true,
        hm,
        rounded,
        display: `${hm.hours}h ${String(hm.minutes).padStart(2, '0')}m`,
      };
    });
  }, [bulkInput, roundingMode]);

  const bulkCsv = useMemo(() => {
    if (!bulkResults.length) return '';
    const rows = ['Decimal Hours,Hours,Minutes,Seconds,H:MM'];
    bulkResults.forEach(r => {
      if (r.isValid && r.hm) {
        rows.push(`${r.raw},${r.hm.hours},${r.hm.minutes},${r.hm.seconds},"${r.hm.hours}:${String(r.hm.minutes).padStart(2, '0')}"`);
      } else {
        rows.push(`${r.raw},INVALID,,,`);
      }
    });
    return rows.join('\n');
  }, [bulkResults]);

  function downloadCsv() {
    const blob = new Blob([bulkCsv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'decimal-time-conversion.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  const copyDec = decResult ? `${decResult.hours}h ${decResult.minutes}m ${decResult.seconds}s` : '';
  const copyHM = hmResult ? `${hmResult} hours` : '';

  return (
    <div className="space-y-4">
      {/* Mode toggle */}
      <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40">
        {(['dec-to-hm', 'hm-to-dec', 'bulk'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`flex-1 py-2.5 text-xs sm:text-sm font-semibold transition-all ${
              mode === m ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {m === 'dec-to-hm' ? 'Decimal → H:MM' : m === 'hm-to-dec' ? 'H:MM → Decimal' : 'Bulk Convert'}
          </button>
        ))}
      </div>

      {/* Rounding mode */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <p className="mb-2 text-xs font-bold text-slate-600 uppercase tracking-wide dark:text-slate-400">Billing Rounding Mode</p>
        <div className="flex flex-wrap gap-1.5">
          {ROUNDING_MODES.map(r => (
            <button
              key={r.value}
              type="button"
              onClick={() => setRoundingMode(r.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                roundingMode === r.value
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
        {roundingMode > 0 && (
          <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
            Rounding to nearest {roundingMode}h increment for billing
          </p>
        )}
      </div>

      {/* Single convert modes */}
      {mode === 'dec-to-hm' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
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
            <div className="mt-4 rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-5 dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <p className="mb-1 text-xs font-medium text-indigo-500">Result</p>
              <div className="flex flex-wrap items-end gap-3">
                <div className="text-center">
                  <p className="text-4xl font-bold text-indigo-700 dark:text-indigo-300">{decResult.hours}</p>
                  <p className="text-xs text-indigo-400">hours</p>
                </div>
                <p className="mb-3 text-2xl font-bold text-indigo-300">:</p>
                <div className="text-center">
                  <p className="text-4xl font-bold text-indigo-700 dark:text-indigo-300">{String(decResult.minutes).padStart(2, '0')}</p>
                  <p className="text-xs text-indigo-400">minutes</p>
                </div>
                <p className="mb-3 text-2xl font-bold text-indigo-300">:</p>
                <div className="text-center">
                  <p className="text-4xl font-bold text-indigo-700 dark:text-indigo-300">{String(decResult.seconds).padStart(2, '0')}</p>
                  <p className="text-xs text-indigo-400">seconds</p>
                </div>
              </div>
              {roundingMode > 0 && (
                <p className="mt-2 text-xs text-indigo-400">
                  Rounded: {decInput} → {decResult.rounded?.toFixed(4).replace(/\.?0+$/, '')} decimal hours
                </p>
              )}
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
      )}

      {mode === 'hm-to-dec' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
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
            <div className="mt-4 rounded-xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-teal-50 p-5 dark:border-emerald-900 dark:from-emerald-950/40 dark:to-teal-950/40">
              <p className="mb-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">Decimal Hours</p>
              <p className="text-5xl font-bold text-emerald-700 dark:text-emerald-300">{hmResult}</p>
              <p className="mt-1 text-sm text-emerald-600 dark:text-emerald-400">hours</p>
              {roundingMode > 0 && (
                <p className="mt-1 text-xs text-emerald-400">Rounded to nearest {roundingMode}h</p>
              )}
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

      {mode === 'bulk' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <label className="tv-label" htmlFor="bulk-input">
              Paste Decimal Hours (one per line, max 100 rows)
            </label>
            <textarea
              id="bulk-input"
              ref={bulkRef}
              value={bulkInput}
              onChange={(e) => setBulkInput(e.target.value)}
              rows={6}
              className="tv-input font-mono text-sm resize-y"
              placeholder={`1.5\n2.25\n7.45\n0.75`}
              aria-label="Bulk decimal hours input"
            />
          </div>

          {bulkResults.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Results ({bulkResults.filter(r => r.isValid).length} valid)
                </p>
                <button
                  type="button"
                  onClick={downloadCsv}
                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/60"
                >
                  ⬇️ Download CSV
                </button>
              </div>
              <div className="rounded-xl border border-slate-100 overflow-hidden dark:border-slate-800">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 dark:bg-slate-950/40 dark:border-slate-800">
                      <th className="text-left px-3 py-2 text-slate-500 font-semibold dark:text-slate-400">Decimal</th>
                      <th className="text-left px-3 py-2 text-slate-500 font-semibold dark:text-slate-400">H:MM</th>
                      <th className="text-left px-3 py-2 text-slate-500 font-semibold dark:text-slate-400">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {bulkResults.slice(0, 50).map((row, i) => (
                      <tr key={i} className={row.isValid ? '' : 'bg-red-50'}>
                        <td className="px-3 py-2 font-mono text-slate-700 dark:text-slate-300">{row.raw || <span className="text-slate-300">empty</span>}</td>
                        <td className="px-3 py-2 font-mono font-semibold text-indigo-700 dark:text-indigo-300">
                          {row.isValid ? row.display : '—'}
                        </td>
                        <td className="px-3 py-2">
                          {row.isValid
                            ? <span className="text-emerald-600 dark:text-emerald-400">✓</span>
                            : <span className="text-red-500">Invalid</span>
                          }
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Quick examples */}
      {mode !== 'bulk' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">Quick Billing Examples</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {EXAMPLES.map((ex) => (
              <button
                key={ex.decimal}
                type="button"
                onClick={() => {
                  setMode('dec-to-hm');
                  setDecInput(String(ex.decimal));
                }}
                className="group flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm transition-all hover:border-indigo-200 hover:bg-indigo-50 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:bg-indigo-950/40"
              >
                <span className="font-mono font-semibold text-slate-700 group-hover:text-indigo-700 dark:text-slate-300">{ex.decimal}</span>
                <span className="text-xs text-slate-400 group-hover:text-indigo-500">= {ex.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
        <p>
          <span className="font-semibold">Formula:</span> Decimal Hours × 60 = total minutes. E.g. 7.45 × 60 = 447
          minutes = 7 hours 27 minutes. Essential for consulting billing and payroll systems.
        </p>
      </div>
    </div>
  );
}
