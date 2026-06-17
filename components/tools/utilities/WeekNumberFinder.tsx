'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

function getISOWeek(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

function getISOWeekYear(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  return d.getUTCFullYear();
}

function getWeeksInYear(year: number): number {
  // A year has 53 weeks if Jan 1 or Dec 31 is a Thursday
  const jan1 = new Date(year, 0, 1).getDay();
  const dec31 = new Date(year, 11, 31).getDay();
  return jan1 === 4 || dec31 === 4 ? 53 : 52;
}

function toLocalDateInputValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function WeekNumberFinder() {
  const today = new Date();
  const [dateVal, setDateVal] = useState(toLocalDateInputValue(today));

  const result = useMemo(() => {
    if (!dateVal) return null;
    const d = new Date(dateVal + 'T00:00:00');
    if (!isFinite(d.getTime())) return null;
    const week = getISOWeek(d);
    const isoYear = getISOWeekYear(d);
    const totalWeeks = getWeeksInYear(isoYear);
    const weeksLeft = totalWeeks - week;
    const progress = (week / totalWeeks) * 100;
    return { week, isoYear, totalWeeks, weeksLeft, progress, d };
  }, [dateVal]);

  const copyText = result ? `Week ${result.week} of ${result.isoYear} (ISO 8601)` : '';

  // Build a mini calendar strip of 5 weeks around the result
  const calendarWeeks = useMemo(() => {
    if (!result) return [];
    const weeks = [];
    for (let w = Math.max(1, result.week - 2); w <= Math.min(result.totalWeeks, result.week + 2); w++) {
      weeks.push(w);
    }
    return weeks;
  }, [result]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <label className="tv-label" htmlFor="date-input">Select Date</label>
        <div className="flex gap-2">
          <input
            id="date-input"
            type="date"
            value={dateVal}
            onChange={(e) => setDateVal(e.target.value)}
            className="tv-input flex-1"
            aria-label="Date to find week number for"
          />
          <button
            type="button"
            onClick={() => setDateVal(toLocalDateInputValue(today))}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:border-indigo-300 hover:text-indigo-600"
          >
            Today
          </button>
        </div>

        {result && (
          <div className="mt-5">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 text-center">
              <p className="text-xs font-medium text-indigo-500 uppercase tracking-wide">ISO Week Number</p>
              <p className="mt-1 text-8xl font-black text-indigo-700">
                {String(result.week).padStart(2, '0')}
              </p>
              <p className="mt-1 text-sm text-indigo-500">
                of {result.isoYear} · {result.weeksLeft} week{result.weeksLeft !== 1 ? 's' : ''} remaining
              </p>
              <div className="mt-3 flex justify-center">
                <CopyBtn value={copyText} />
              </div>
            </div>

            {/* Progress bar */}
            <div className="mt-4">
              <div className="mb-1 flex justify-between text-xs text-slate-400">
                <span>Week 1</span>
                <span>Week {result.totalWeeks}</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500"
                  style={{ width: `${result.progress}%` }}
                />
              </div>
              <p className="mt-1 text-center text-xs text-slate-400">
                {result.progress.toFixed(1)}% through the year
              </p>
            </div>

            {/* Week strip */}
            <div className="mt-4 flex justify-center gap-2">
              {calendarWeeks.map((w) => (
                <div
                  key={w}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold transition-all ${
                    w === result.week
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                      : 'border border-slate-100 bg-slate-50 text-slate-400'
                  }`}
                >
                  {w}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate600">
        <p className="text-slate-600">
          <span className="font-semibold">ISO 8601</span> week starts on Monday. Week 1 is the week containing the
          first Thursday of the year. Some years have 53 weeks.
        </p>
      </div>
    </div>
  );
}
