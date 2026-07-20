'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

interface Step {
  label: string;
  pass: boolean;
  detail: string;
}

function getSteps(y: number): Step[] {
  const div4 = y % 4 === 0;
  const div100 = y % 100 === 0;
  const div400 = y % 400 === 0;

  return [
    {
      label: `Divisible by 4?`,
      pass: div4,
      detail: div4 ? `${y} ÷ 4 = ${y / 4} (exact)` : `${y} ÷ 4 = ${(y / 4).toFixed(2)} (remainder ${y % 4})`,
    },
    {
      label: `Divisible by 100?`,
      pass: div100,
      detail: div100
        ? `${y} ÷ 100 = ${y / 100} — century year check applies`
        : `${y} ÷ 100 has remainder ${y % 100} — not a century year`,
    },
    {
      label: `Divisible by 400?`,
      pass: div400,
      detail: div400
        ? `${y} ÷ 400 = ${y / 400} — overrides the 100 rule`
        : `${y} ÷ 400 has remainder ${y % 400}`,
    },
  ];
}

const FAMOUS_YEARS = [2000, 1900, 2024, 2100, 2400, 1800, 2028, 1600];

export default function LeapYearChecker() {
  const [mode, setMode] = useState<'single' | 'range'>('single');
  const currentYear = new Date().getFullYear();
  const [input, setInput] = useState(String(currentYear));

  // Range checker states
  const [startYear, setStartYear] = useState('2020');
  const [endYear, setEndYear] = useState('2050');

  const result = useMemo(() => {
    const y = parseInt(input, 10);
    if (!input.trim() || isNaN(y) || y < 1 || y > 9999) return null;
    return { year: y, isLeap: isLeapYear(y), steps: getSteps(y) };
  }, [input]);

  const rangeResults = useMemo(() => {
    const start = parseInt(startYear, 10);
    const end = parseInt(endYear, 10);
    if (isNaN(start) || isNaN(end) || start < 1 || end < 1 || start > 9999 || end > 9999 || start > end) return null;
    
    const leapYears: number[] = [];
    for (let y = start; y <= end; y++) {
      if (isLeapYear(y)) leapYears.push(y);
    }
    return { start, end, leapYears };
  }, [startYear, endYear]);

  // Generate next 5 leap years after input year
  const nextLeapYears = useMemo(() => {
    if (!result) return [];
    const list: number[] = [];
    let testYear = result.year + 1;
    while (list.length < 5) {
      if (isLeapYear(testYear)) list.push(testYear);
      testYear++;
    }
    return list;
  }, [result]);

  return (
    <div className="space-y-4">
      {/* Mode selection tabs */}
      <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
        {(['single', 'range'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`flex-1 py-2.5 text-xs sm:text-sm font-semibold transition-all ${
              mode === m ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {m === 'single' ? '🗓️ Single Year Check' : '📊 Year Range Check'}
          </button>
        ))}
      </div>

      {mode === 'single' ? (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <label className="tv-label" htmlFor="year-input">Year</label>
            <div className="flex gap-2">
              <input
                id="year-input"
                type="number"
                min="1"
                max="9999"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="tv-input flex-1"
                placeholder={String(currentYear)}
                aria-label="Year to check"
              />
            </div>

            {result && (
              <div
                className={`mt-5 rounded-2xl p-6 text-center transition-all ${
                  result.isLeap
                    ? 'border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50'
                    : 'border border-rose-200 bg-gradient-to-br from-rose-50 to-pink-50'
                }`}
              >
                <p className="text-6xl">{result.isLeap ? '🗓️' : '📅'}</p>
                <p className={`mt-3 text-4xl font-black ${result.isLeap ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {result.year}
                </p>
                <p className={`mt-1 text-xl font-bold ${result.isLeap ? 'text-emerald-600' : 'text-rose-500'}`}>
                  {result.isLeap ? '✓ Leap Year' : '✗ Not a Leap Year'}
                </p>
                {result.isLeap && (
                  <p className="mt-1 text-sm text-emerald-500">366 days · February 29th exists</p>
                )}
                <div className="mt-3 flex justify-center">
                  <CopyBtn value={`${result.year} is ${result.isLeap ? '' : 'NOT '}a leap year`} />
                </div>
              </div>
            )}
          </div>

          {result && (
            <div className="grid gap-4 md:grid-cols-2">
              {/* Rules check */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="mb-3 text-sm font-semibold text-slate-700">Divisibility Rule Breakdown</p>
                <div className="space-y-3">
                  {result.steps.map((step, i) => (
                    <div
                      key={i}
                      className={`flex items-start gap-3 rounded-xl p-3 ${
                        step.pass ? 'bg-emerald-50 border border-emerald-100' : 'bg-slate-50 border border-slate-100'
                      }`}
                    >
                      <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        step.pass ? 'bg-emerald-500 text-white' : 'bg-slate-300 text-white'
                      }`}>
                        {step.pass ? '✓' : '✗'}
                      </span>
                      <div>
                        <p className={`text-sm font-semibold ${step.pass ? 'text-emerald-700' : 'text-slate-500'}`}>
                          {step.label}
                        </p>
                        <p className="text-xs text-slate-500">{step.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Next leap years & calendar simulation */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                <div>
                  <p className="text-sm font-semibold text-slate-700">🔮 Next 5 Leap Years</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {nextLeapYears.map(y => (
                      <button
                        key={y}
                        onClick={() => setInput(String(y))}
                        className="rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-600 hover:bg-indigo-100"
                      >
                        {y}
                      </button>
                    ))}
                  </div>
                </div>

                {result.isLeap && (
                  <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4">
                    <p className="text-xs font-bold text-indigo-700 uppercase tracking-wide">366-Day Calendar Visual</p>
                    <div className="grid grid-cols-12 gap-1.5 mt-3">
                      {Array.from({ length: 12 }).map((_, i) => (
                        <div
                          key={i}
                          className={`h-6 rounded flex items-center justify-center font-bold text-[9px] ${
                            i === 1 ? 'bg-indigo-600 text-white' : 'bg-white border border-indigo-100 text-indigo-400'
                          }`}
                          title={i === 1 ? 'February: 29 days (Extra Day!)' : `${new Date(2024, i, 1).toLocaleString('default', { month: 'short' })}`}
                        >
                          {i === 1 ? '29d' : '31d'}
                        </div>
                      ))}
                    </div>
                    <p className="text-[10px] text-indigo-500 mt-2">
                      💡 February has an extra day (Feb 29) to keep calendar aligned with Earth&apos;s orbit.
                    </p>

                  </div>
                )}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <p className="text-sm font-semibold text-slate-700">📊 Leap Year Range Search</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="tv-label">Start Year</label>
              <input
                type="number"
                value={startYear}
                onChange={(e) => setStartYear(e.target.value)}
                className="tv-input"
              />
            </div>
            <div>
              <label className="tv-label">End Year</label>
              <input
                type="number"
                value={endYear}
                onChange={(e) => setEndYear(e.target.value)}
                className="tv-input"
              />
            </div>
          </div>

          {rangeResults && (
            <div className="mt-4 space-y-3">
              <div className="flex justify-between items-center rounded-xl bg-slate-50 border border-slate-100 p-4">
                <div>
                  <span className="text-xs text-slate-400 font-bold block">Leap Years Found</span>
                  <span className="text-2xl font-black text-indigo-700">{rangeResults.leapYears.length}</span>
                </div>
                <CopyBtn value={rangeResults.leapYears.join(', ')} />
              </div>

              {rangeResults.leapYears.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto">
                  {rangeResults.leapYears.map(y => (
                    <button
                      key={y}
                      onClick={() => { setInput(String(y)); setMode('single'); }}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:border-indigo-300 hover:text-indigo-600"
                    >
                      {y}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-center text-xs text-slate-400">No leap years found in this range.</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Quick check strip */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-3 text-sm font-semibold text-slate-700">Notable Years</p>
        <div className="flex flex-wrap gap-2">
          {FAMOUS_YEARS.map((y) => {
            const leap = isLeapYear(y);
            return (
              <button
                key={y}
                type="button"
                onClick={() => {
                  setInput(String(y));
                  if (mode !== 'single') setMode('single');
                }}
                className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition-all ${
                  leap
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    : 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100'
                }`}
              >
                {y} {leap ? '✓' : '✗'}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
