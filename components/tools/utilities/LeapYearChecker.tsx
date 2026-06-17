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
  const currentYear = new Date().getFullYear();
  const [input, setInput] = useState(String(currentYear));

  const result = useMemo(() => {
    const y = parseInt(input, 10);
    if (!input.trim() || isNaN(y) || y < 1 || y > 9999) return null;
    return { year: y, isLeap: isLeapYear(y), steps: getSteps(y) };
  }, [input]);

  return (
    <div className="space-y-4">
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
              <p className="mt-1 text-sm text-emerald-500">366 days · Feb 29th exists</p>
            )}
            <div className="mt-3 flex justify-center">
              <CopyBtn value={`${result.year} is ${result.isLeap ? '' : 'NOT '}a leap year`} />
            </div>
          </div>
        )}
      </div>

      {result && (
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
          <div className="mt-4 rounded-xl bg-indigo-50 border border-indigo-100 p-3 text-xs text-indigo-700">
            <strong>Rule:</strong> Leap year if divisible by 4 AND (not divisible by 100 OR divisible by 400).
          </div>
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
                onClick={() => setInput(String(y))}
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
