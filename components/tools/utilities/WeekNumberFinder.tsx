'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

// --- ISO Week utilities ---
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
  const jan1 = new Date(year, 0, 1).getDay();
  const dec31 = new Date(year, 11, 31).getDay();
  return jan1 === 4 || dec31 === 4 ? 53 : 52;
}

function getWeekDateRange(week: number, year: number): { start: Date; end: Date } {
  // ISO: Week 1 = week containing first Thursday of year (Mon start)
  const jan4 = new Date(Date.UTC(year, 0, 4)); // Jan 4 is always in week 1
  const dayOfWeek = jan4.getUTCDay() || 7;
  const weekStart = new Date(jan4.getTime() - (dayOfWeek - 1) * 86400000 + (week - 1) * 7 * 86400000);
  const weekEnd = new Date(weekStart.getTime() + 6 * 86400000);
  return { start: weekStart, end: weekEnd };
}

function formatShortDate(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function toLocalDateInputValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function getQuarter(week: number, totalWeeks: number): { q: number; label: string; color: string } {
  const weeksPerQ = totalWeeks / 4;
  if (week <= weeksPerQ) return { q: 1, label: 'Q1', color: 'text-sky-600 bg-sky-50 border-sky-200 dark:text-sky-400 dark:bg-sky-950/40 dark:border-sky-900' };
  if (week <= weeksPerQ * 2) return { q: 2, label: 'Q2', color: 'text-emerald-600 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-900 dark:text-emerald-400' };
  if (week <= weeksPerQ * 3) return { q: 3, label: 'Q3', color: 'text-amber-600 bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:border-amber-900 dark:text-amber-400' };
  return { q: 4, label: 'Q4', color: 'text-violet-600 bg-violet-50 border-violet-200 dark:text-violet-400 dark:bg-violet-950/40 dark:border-violet-900' };
}

export default function WeekNumberFinder() {
  const today = new Date();
  const [dateVal, setDateVal] = useState(toLocalDateInputValue(today));
  const [compareDateVal, setCompareDateVal] = useState('');
  const [showFullYear, setShowFullYear] = useState(false);

  const result = useMemo(() => {
    if (!dateVal) return null;
    const d = new Date(dateVal + 'T00:00:00');
    if (!isFinite(d.getTime())) return null;
    const week = getISOWeek(d);
    const isoYear = getISOWeekYear(d);
    const totalWeeks = getWeeksInYear(isoYear);
    const weeksLeft = totalWeeks - week;
    const progress = (week / totalWeeks) * 100;
    const range = getWeekDateRange(week, isoYear);
    const quarter = getQuarter(week, totalWeeks);
    return { week, isoYear, totalWeeks, weeksLeft, progress, d, range, quarter };
  }, [dateVal]);

  const compareResult = useMemo(() => {
    if (!compareDateVal) return null;
    const d = new Date(compareDateVal + 'T00:00:00');
    if (!isFinite(d.getTime())) return null;
    const week = getISOWeek(d);
    const isoYear = getISOWeekYear(d);
    const totalWeeks = getWeeksInYear(isoYear);
    return { week, isoYear, totalWeeks };
  }, [compareDateVal]);

  // Full year grid: all weeks in the isoYear
  const yearGrid = useMemo(() => {
    if (!result || !showFullYear) return [];
    const rows = [];
    for (let w = 1; w <= result.totalWeeks; w++) {
      const range = getWeekDateRange(w, result.isoYear);
      const q = getQuarter(w, result.totalWeeks);
      rows.push({ week: w, range, quarter: q });
    }
    return rows;
  }, [result, showFullYear]);

  const copyText = result ? `Week ${result.week} of ${result.isoYear} (ISO 8601) — ${formatShortDate(result.range.start)} to ${formatShortDate(result.range.end)}` : '';

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Primary date */}
          <div>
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
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-800 dark:text-slate-400 dark:hover:text-indigo-400"
              >
                Today
              </button>
            </div>
          </div>

          {/* Compare date */}
          <div>
            <label className="tv-label" htmlFor="compare-date-input">Compare With (optional)</label>
            <input
              id="compare-date-input"
              type="date"
              value={compareDateVal}
              onChange={(e) => setCompareDateVal(e.target.value)}
              className="tv-input"
              aria-label="Second date to compare week number"
            />
          </div>
        </div>

        {result && (
          <div className="mt-5">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="text-center">
                  <p className="text-xs font-medium text-indigo-500 uppercase tracking-wide">ISO Week Number</p>
                  <p className="mt-1 text-8xl font-bold text-indigo-700 dark:text-indigo-300">
                    {String(result.week).padStart(2, '0')}
                  </p>
                  <p className="mt-1 text-sm text-indigo-500">
                    of {result.isoYear} · {result.weeksLeft} week{result.weeksLeft !== 1 ? 's' : ''} remaining
                  </p>
                </div>

                <div className="space-y-2 flex-1 min-w-[160px]">
                  {/* Quarter badge */}
                  <div className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-bold ${result.quarter.color}`}>
                    {result.quarter.label} — Quarter {result.quarter.q}
                  </div>

                  {/* Week date range */}
                  <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Week Date Range</p>
                    <p className="mt-1 text-sm font-semibold text-slate-700 dark:text-slate-300">
                      {formatShortDate(result.range.start)} — {formatShortDate(result.range.end)}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Monday to Sunday</p>
                  </div>

                  {/* Compare result */}
                  {compareResult && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-900 dark:bg-amber-950/40">
                      <p className="text-[10px] font-bold text-amber-500 uppercase tracking-wide">Comparison Date</p>
                      <p className="mt-1 text-sm font-semibold text-amber-700 dark:text-amber-300">
                        Week {compareResult.week} of {compareResult.isoYear}
                      </p>
                      <p className="text-xs text-amber-600 dark:text-amber-400">
                        Δ {Math.abs(result.week - compareResult.week)} weeks apart
                        {result.isoYear !== compareResult.isoYear ? ` (different years)` : ''}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 flex justify-center">
                <CopyBtn value={copyText} />
              </div>
            </div>

            {/* Progress bar */}
            <div className="mt-4">
              <div className="mb-1 flex justify-between text-xs text-slate-400">
                <span>Week 1</span>
                <span className="text-indigo-600 font-semibold dark:text-indigo-400">{result.progress.toFixed(1)}% through year</span>
                <span>Week {result.totalWeeks}</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-indigo-500 transition-all duration-500"
                  style={{ width: `${result.progress}%` }}
                />
              </div>
            </div>

            {/* Week strip around result */}
            <div className="mt-4 flex justify-center gap-2 flex-wrap">
              {Array.from({ length: 5 }, (_, i) => result.week - 2 + i)
                .filter(w => w >= 1 && w <= result.totalWeeks)
                .map((w) => (
                  <div
                    key={w}
                    className={`flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold transition-all ${
                      w === result.week
                        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                        : 'border border-slate-100 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-950/40'
                    }`}
                  >
                    {w}
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>

      {/* Full year calendar grid toggle */}
      {result && (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setShowFullYear(v => !v)}
            className="w-full flex items-center justify-between px-5 py-4 text-sm font-bold text-slate-700 hover:bg-slate-50 transition-colors dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <span>Full Year {result.isoYear} Calendar Grid ({result.totalWeeks} weeks)</span>
            <span>{showFullYear ? '▲ Collapse' : '▼ Show All Weeks'}</span>
          </button>

          {showFullYear && (
            <div className="border-t border-slate-100 divide-y divide-slate-50 max-h-96 overflow-y-auto dark:border-slate-800">
              {/* Quarter headers */}
              {yearGrid.map(({ week, range, quarter }) => {
                const isCurrentResult = week === result.week;
                const isCompare = compareResult && week === compareResult.week && result.isoYear === compareResult.isoYear;
                // Show quarter header on first week of each quarter
                const showQHeader = week === 1 ||
                  getQuarter(week - 1, result.totalWeeks).q !== quarter.q;

                return (
                  <div key={week}>
                    {showQHeader && (
                      <div className={`px-5 py-2 text-[10px] font-bold uppercase tracking-widest ${quarter.color} border-b`}>
                        {quarter.label} — Quarter {quarter.q}
                      </div>
                    )}
                    <div className={`flex items-center justify-between px-5 py-2 text-xs transition-colors ${
                      isCurrentResult ? 'bg-indigo-50 border-l-4 border-l-indigo-500 font-bold dark:bg-indigo-950/40' :
                      isCompare ? 'bg-amber-50 border-l-4 border-l-amber-400 dark:bg-amber-950/40' :
                      'hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}>
                      <div className="flex items-center gap-2">
                        <span className={`font-mono font-bold w-8 ${isCurrentResult ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-500 dark:text-slate-400'}`}>
                          W{String(week).padStart(2, '0')}
                        </span>
                        <span className={isCurrentResult ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-600 dark:text-slate-400'}>
                          {formatShortDate(range.start)} – {formatShortDate(range.end)}
                        </span>
                        {isCurrentResult && <span className="text-[10px] font-bold text-indigo-600 bg-indigo-100 px-1.5 py-0.5 rounded dark:text-indigo-400 dark:bg-indigo-950/40">← Your date</span>}
                        {isCompare && <span className="text-[10px] font-bold text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded dark:text-amber-400 dark:bg-amber-950/40">← Compare</span>}
                      </div>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${quarter.color}`}>
                        {quarter.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
        <p>
          <span className="font-semibold">ISO 8601</span> week starts on Monday. Week 1 is the week containing the
          first Thursday of the year. Some years have 53 weeks.
        </p>
      </div>
    </div>
  );
}
