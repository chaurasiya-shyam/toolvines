'use client';

import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { triggerDownload } from '@/lib/tool-utils';
import { getMonthDaysInYear } from '@/lib/utilities/utility-helpers';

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
      label: 'Divisible by 4?',
      pass: div4,
      detail: div4 ? `${y} ÷ 4 = ${y / 4} (exact)` : `${y} ÷ 4 = ${(y / 4).toFixed(2)} (remainder ${y % 4})`,
    },
    {
      label: 'Divisible by 100?',
      pass: div100,
      detail: div100
        ? `${y} ÷ 100 = ${y / 100} — century year requires 400 check`
        : `${y} ÷ 100 leaves remainder ${y % 100} — not a century year`,
    },
    {
      label: 'Divisible by 400?',
      pass: div400,
      detail: div400
        ? `${y} ÷ 400 = ${y / 400} — century exception passed`
        : `${y} ÷ 400 leaves remainder ${y % 400}`,
    },
  ];
}

const FAMOUS_YEARS = [2000, 1900, 2024, 2100, 2400, 1800, 2028, 1600];

export default function LeapYearChecker() {
  const [mode, setMode] = useState<'single' | 'range'>('single');
  const currentYear = new Date().getFullYear();
  const [input, setInput] = useState(String(currentYear));

  const [startYear, setStartYear] = useState('2020');
  const [endYear, setEndYear] = useState('2050');

  const singleState = useMemo(() => {
    if (!input.trim()) return { error: 'Enter a year between 1 and 9999.' };
    const y = Number(input);
    if (!Number.isInteger(y) || y < 1 || y > 9999) {
      return { error: 'Year must be a whole number from 1 to 9999.' };
    }
    return { year: y, isLeap: isLeapYear(y), steps: getSteps(y), preGregorian: y < 1582 };
  }, [input]);

  const rangeState = useMemo(() => {
    const start = Number(startYear);
    const end = Number(endYear);
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end > 9999) {
      return { error: 'Start and End years must be whole numbers between 1 and 9999.' };
    }
    if (start > end) {
      return { error: 'Start Year must be less than or equal to End Year.' };
    }
    const leapYears: number[] = [];
    for (let y = start; y <= end; y++) {
      if (isLeapYear(y)) leapYears.push(y);
    }
    return { start, end, leapYears };
  }, [startYear, endYear]);

  const nextLeapYears = useMemo(() => {
    if (!singleState.year) return [];
    const list: number[] = [];
    let testYear = singleState.year + 1;
    while (list.length < 5 && testYear <= 9999) {
      if (isLeapYear(testYear)) list.push(testYear);
      testYear++;
    }
    return list;
  }, [singleState.year]);

  const monthDays = useMemo(
    () => getMonthDaysInYear(Boolean(singleState.isLeap)),
    [singleState.isLeap]
  );

  const exportRange = (fmt: 'csv' | 'json') => {
    if (!rangeState.leapYears) return;
    if (fmt === 'csv') {
      const csv = ['year,days', ...rangeState.leapYears.map((y) => `${y},366`)].join('\n');
      triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'leap-years.csv');
    } else {
      triggerDownload(
        new Blob([JSON.stringify(rangeState.leapYears, null, 2)], { type: 'application/json;charset=utf-8' }),
        'leap-years.json'
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
        {(['single', 'range'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`flex-1 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              mode === m ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {m === 'single' ? 'Single Year Check' : 'Year Range Check'}
          </button>
        ))}
      </div>

      {mode === 'single' ? (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div>
              <label className="tv-label" htmlFor="year-input">Year (1–9999)</label>
              <input
                id="year-input"
                type="number"
                min="1"
                max="9999"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="tv-input"
                placeholder={String(currentYear)}
              />
            </div>

            {singleState.error ? (
              <StatusBadge type="error">{singleState.error}</StatusBadge>
            ) : singleState.year !== undefined ? (
              <div
                className={`rounded-2xl p-6 text-center transition-all ${
                  singleState.isLeap
                    ? 'border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50'
                    : 'border border-rose-200 bg-gradient-to-br from-rose-50 to-pink-50'
                }`}
              >
                <p className={`text-4xl font-black ${singleState.isLeap ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {singleState.year}
                </p>
                <p className={`mt-1 text-xl font-bold ${singleState.isLeap ? 'text-emerald-600' : 'text-rose-500'}`}>
                  {singleState.isLeap ? 'Leap Year (366 days)' : 'Common Year (365 days)'}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  February has {singleState.isLeap ? '29 days' : '28 days'}
                </p>
                {singleState.preGregorian && (
                  <p className="mt-2 text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1 inline-block">
                    Historical note: Prior to 1582 CE, the Julian calendar added a leap day every 4 years including century years.
                  </p>
                )}
                <div className="mt-3 flex justify-center">
                  <CopyBtn value={`${singleState.year} is ${singleState.isLeap ? 'a leap year (366 days)' : 'NOT a leap year (365 days)'}`} />
                </div>
              </div>
            ) : null}
          </div>

          {singleState.steps && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <p className="mb-3 text-sm font-semibold text-slate-700">Gregorian Rule Breakdown</p>
                <div className="space-y-3">
                  {singleState.steps.map((step, i) => (
                    <div
                      key={i}
                      className={`flex items-start gap-3 rounded-xl p-3 ${
                        step.pass ? 'bg-emerald-50 border border-emerald-100' : 'bg-slate-50 border border-slate-100'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          step.pass ? 'bg-emerald-500 text-white' : 'bg-slate-300 text-white'
                        }`}
                      >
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

              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                <div>
                  <p className="text-sm font-semibold text-slate-700">Next 5 Leap Years</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {nextLeapYears.map((y) => (
                      <button
                        key={y}
                        type="button"
                        onClick={() => setInput(String(y))}
                        className="rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-600 hover:bg-indigo-100 cursor-pointer"
                      >
                        {y}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4">
                  <p className="text-xs font-bold text-indigo-700 uppercase tracking-wide">
                    {singleState.isLeap ? '366-Day Calendar Breakdown' : '365-Day Calendar Breakdown'}
                  </p>
                  <div className="grid grid-cols-6 sm:grid-cols-12 gap-1 mt-3">
                    {monthDays.map((m) => (
                      <div
                        key={m.short}
                        className={`rounded p-1 text-center font-bold text-[10px] ${
                          m.short === 'Feb' && singleState.isLeap
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white border border-indigo-100 text-slate-600'
                        }`}
                        title={`${m.short}: ${m.days} days`}
                      >
                        <div className="text-[9px] opacity-80">{m.short}</div>
                        <div>{m.days}d</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <p className="text-sm font-semibold text-slate-700">Leap Year Range Search</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="range-start-year" className="tv-label">Start Year</label>
              <input
                id="range-start-year"
                type="number"
                min="1"
                max="9999"
                value={startYear}
                onChange={(e) => setStartYear(e.target.value)}
                className="tv-input"
              />
            </div>
            <div>
              <label htmlFor="range-end-year" className="tv-label">End Year</label>
              <input
                id="range-end-year"
                type="number"
                min="1"
                max="9999"
                value={endYear}
                onChange={(e) => setEndYear(e.target.value)}
                className="tv-input"
              />
            </div>
          </div>

          {rangeState.error ? (
            <StatusBadge type="error">{rangeState.error}</StatusBadge>
          ) : rangeState.leapYears ? (
            <div className="mt-4 space-y-3">
              <div className="flex flex-wrap justify-between items-center gap-2 rounded-xl bg-slate-50 border border-slate-100 p-4">
                <div>
                  <span className="text-xs text-slate-400 font-bold block">Leap Years Found</span>
                  <span className="text-2xl font-black text-indigo-700">{rangeState.leapYears.length}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => exportRange('csv')}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" /> CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => exportRange('json')}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" /> JSON
                  </button>
                  <CopyBtn value={rangeState.leapYears.join(', ')} />
                </div>
              </div>

              {rangeState.leapYears.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto">
                  {rangeState.leapYears.map((y) => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => {
                        setInput(String(y));
                        setMode('single');
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:border-indigo-300 hover:text-indigo-600 cursor-pointer"
                    >
                      {y}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-center text-xs text-slate-400">No leap years found in this range.</p>
              )}
            </div>
          ) : null}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-3 text-sm font-semibold text-slate-700">Notable Century &amp; Benchmark Years</p>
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
                className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition-all cursor-pointer ${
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
