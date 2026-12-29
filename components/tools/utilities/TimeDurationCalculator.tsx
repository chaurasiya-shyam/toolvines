'use client';

import { useMemo, useState, useEffect } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { getCalendarBreakdown, zonedWallClockToDate } from '@/lib/utilities/utility-helpers';

const ALL_TZS = typeof Intl !== 'undefined' && typeof Intl.supportedValuesOf === 'function'
  ? Intl.supportedValuesOf('timeZone')
  : ['UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 'Asia/Kolkata', 'Asia/Tokyo', 'Asia/Singapore', 'Australia/Sydney'];

function formatDuration(ms: number) {
  const absMs = Math.abs(ms);
  const totalSec = Math.floor(absMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return {
    days,
    hours,
    minutes,
    seconds,
    totalSec,
    totalMin: Math.floor(totalSec / 60),
    totalHours: Number((totalSec / 3600).toFixed(4)),
    totalDays: Number((totalSec / 86400).toFixed(4)),
  };
}

function toLocalDateTimeValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface DurationHistoryItem {
  id: string;
  start: string;
  end: string;
  tz: string;
  desc: string;
  result: string;
}

const HIST_KEY = 'tv_time_duration_history_v2';

const UNIT_STYLES = [
  'bg-indigo-50 border-indigo-100 dark:bg-indigo-950/40 dark:border-indigo-900',
  'bg-violet-50 border-violet-100 dark:bg-violet-950/40 dark:border-violet-900',
  'bg-purple-50 border-purple-100 dark:bg-purple-950/40 dark:border-purple-900',
  'bg-fuchsia-50 border-fuchsia-100 dark:bg-fuchsia-950/40 dark:border-fuchsia-900',
];

export default function TimeDurationCalculator() {
  const [mode, setMode] = useState<'diff' | 'math'>('diff');
  const [start, setStart] = useState(() => {
    const now = new Date();
    return toLocalDateTimeValue(new Date(now.getTime() - 86400000));
  });
  const [end, setEnd] = useState(() => toLocalDateTimeValue(new Date()));
  const [tz, setTz] = useState('local');

  const [mathStart, setMathStart] = useState(() => toLocalDateTimeValue(new Date()));
  const [op, setOp] = useState<'add' | 'sub'>('add');
  const [addDays, setAddDays] = useState('0');
  const [addHours, setAddHours] = useState('2');
  const [addMins, setAddMins] = useState('30');
  const [addSecs, setAddSecs] = useState('0');

  const [history, setHistory] = useState<DurationHistoryItem[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(HIST_KEY);
        if (saved) setHistory(JSON.parse(saved));
      } catch {
        // ignore
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const persistHistory = (items: DurationHistoryItem[]) => {
    setHistory(items);
    try {
      localStorage.setItem(HIST_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  };

  const diffResult = useMemo(() => {
    const sDate = zonedWallClockToDate(start, tz);
    const eDate = zonedWallClockToDate(end, tz);
    if (!sDate || !eDate) return null;

    const ms = eDate.getTime() - sDate.getTime();
    const dur = formatDuration(ms);
    const calendar = getCalendarBreakdown(sDate, eDate);
    return { ...dur, negative: ms < 0, sDate, eDate, calendar };
  }, [start, end, tz]);

  const mathResult = useMemo(() => {
    const sDate = zonedWallClockToDate(mathStart, tz);
    if (!sDate) return null;
    const d = parseInt(addDays, 10) || 0;
    const h = parseInt(addHours, 10) || 0;
    const m = parseInt(addMins, 10) || 0;
    const s = parseInt(addSecs, 10) || 0;
    const offsetMs = (d * 86400 + h * 3600 + m * 60 + s) * 1000;
    return new Date(op === 'add' ? sDate.getTime() + offsetMs : sDate.getTime() - offsetMs);
  }, [mathStart, tz, op, addDays, addHours, addMins, addSecs]);

  const saveCurrentDiff = () => {
    if (!diffResult) return;
    const desc = `${start.replace('T', ' ')} -> ${end.replace('T', ' ')} (${tz})`;
    const result = `${diffResult.days}d ${diffResult.hours}h ${diffResult.minutes}m`;
    const next: DurationHistoryItem[] = [
      { id: String(Date.now()), start, end, tz, desc, result },
      ...history.filter((h) => h.desc !== desc),
    ].slice(0, 8);
    persistHistory(next);
  };

  const diffCopyText = diffResult
    ? `${diffResult.days}d ${diffResult.hours}h ${diffResult.minutes}m ${diffResult.seconds}s (${diffResult.calendar.years}y ${diffResult.calendar.months}mo ${diffResult.calendar.days}d, ${diffResult.calendar.workdays} workdays)`
    : '';

  return (
    <div className="space-y-4">
      <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40">
        {(['diff', 'math'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`flex-1 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              mode === m ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {m === 'diff' ? 'Time Difference' : 'Add / Subtract Time'}
          </button>
        ))}
      </div>

      {mode === 'diff' ? (
        <>
          <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr_200px] items-end">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between mb-1">
                <label className="tv-label mb-0" htmlFor="start-dt">Start Date &amp; Time</label>
                <button
                  type="button"
                  onClick={() => setStart(toLocalDateTimeValue(new Date()))}
                  className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer dark:text-indigo-400"
                >
                  Now
                </button>
              </div>
              <input id="start-dt" type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} className="tv-input" />
            </div>

            <button
              type="button"
              onClick={() => {
                const prevStart = start;
                setStart(end);
                setEnd(prevStart);
              }}
              aria-label="Swap start and end dates"
              className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer self-center dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between mb-1">
                <label className="tv-label mb-0" htmlFor="end-dt">End Date &amp; Time</label>
                <button
                  type="button"
                  onClick={() => setEnd(toLocalDateTimeValue(new Date()))}
                  className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer dark:text-indigo-400"
                >
                  Now
                </button>
              </div>
              <input id="end-dt" type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} className="tv-input" />
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <label className="tv-label" htmlFor="tz-select">Timezone</label>
              <select id="tz-select" value={tz} onChange={(e) => setTz(e.target.value)} className="tv-input text-xs">
                <option value="local">Local (Browser)</option>
                <option value="UTC">UTC</option>
                {ALL_TZS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          {!diffResult ? (
            <StatusBadge type="error">Enter valid start and end timestamps to calculate duration.</StatusBadge>
          ) : (
            <>
              {diffResult.negative && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                  End date precedes start date — showing absolute duration.
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Duration Breakdown</p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={saveCurrentDiff}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
                    >
                      Save to History
                    </button>
                    <CopyBtn value={diffCopyText} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: 'Days', value: diffResult.days },
                    { label: 'Hours', value: diffResult.hours },
                    { label: 'Minutes', value: diffResult.minutes },
                    { label: 'Seconds', value: diffResult.seconds },
                  ].map((u, idx) => (
                    <div key={u.label} className={`rounded-xl border p-4 text-center ${UNIT_STYLES[idx]}`}>
                      <p className="text-3xl sm:text-4xl font-bold text-indigo-700 dark:text-indigo-300">{u.value}</p>
                      <p className="text-xs font-semibold text-slate-500 mt-1 dark:text-slate-400">{u.label}</p>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3 text-center text-xs sm:grid-cols-4">
                  <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950/40">
                    <p className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      {diffResult.calendar.years}y {diffResult.calendar.months}mo {diffResult.calendar.days}d
                    </p>
                    <p className="text-slate-400 mt-0.5">Calendar Span</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950/40">
                    <p className="font-mono font-bold text-emerald-700 dark:text-emerald-300">{diffResult.calendar.workdays.toLocaleString('en-US')}</p>
                    <p className="text-slate-400 mt-0.5">Weekdays (Mon–Fri)</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950/40">
                    <p className="font-mono font-bold text-slate-700 dark:text-slate-300">{diffResult.totalHours.toLocaleString('en-US')}</p>
                    <p className="text-slate-400 mt-0.5">Total Hours</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950/40">
                    <p className="font-mono font-bold text-slate-700 dark:text-slate-300">{diffResult.totalSec.toLocaleString('en-US')}</p>
                    <p className="text-slate-400 mt-0.5">Total Seconds</p>
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between mb-1">
                <label className="tv-label mb-0" htmlFor="math-start-dt">Reference Date &amp; Time ({tz})</label>
                <button
                  type="button"
                  onClick={() => setMathStart(toLocalDateTimeValue(new Date()))}
                  className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer dark:text-indigo-400"
                >
                  Now
                </button>
              </div>
              <input id="math-start-dt" type="datetime-local" value={mathStart} onChange={(e) => setMathStart(e.target.value)} className="tv-input" />
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <p className="tv-label">Operation</p>
              <div className="flex gap-2 mt-1">
                {(['add', 'sub'] as const).map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    onClick={() => setOp(choice)}
                    className={`flex-1 py-2.5 rounded-xl font-bold text-sm border transition-all cursor-pointer ${
                      op === choice ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-400 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-800'
                    }`}
                  >
                    {choice === 'add' ? 'Add Time' : 'Subtract Time'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Offset Duration</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { id: 'add-days', label: 'Days', val: addDays, set: setAddDays },
                { id: 'add-hours', label: 'Hours', val: addHours, set: setAddHours },
                { id: 'add-mins', label: 'Minutes', val: addMins, set: setAddMins },
                { id: 'add-secs', label: 'Seconds', val: addSecs, set: setAddSecs },
              ].map((item) => (
                <div key={item.id}>
                  <label htmlFor={item.id} className="tv-label text-xs">{item.label}</label>
                  <input
                    id={item.id}
                    type="number"
                    min="0"
                    value={item.val}
                    onChange={(e) => item.set(e.target.value)}
                    className="tv-input font-mono"
                    placeholder="0"
                  />
                </div>
              ))}
            </div>
          </div>

          {mathResult && (
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <div className="flex justify-between items-center mb-2">
                <p className="text-xs font-medium text-indigo-600 uppercase tracking-wider dark:text-indigo-400">Calculated Result</p>
                <CopyBtn value={`${mathResult.toLocaleString('en-US')} (${mathResult.toISOString()})`} />
              </div>
              <p className="font-mono text-2xl font-bold text-indigo-700 dark:text-indigo-300">{mathResult.toLocaleString('en-US')}</p>
              <p className="text-xs text-slate-500 mt-1 dark:text-slate-400">UTC ISO: {mathResult.toISOString()}</p>
            </div>
          )}
        </>
      )}

      {history.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex justify-between items-center mb-3">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Saved Calculations (Click to Restore)</p>
            <button
              type="button"
              onClick={() => persistHistory([])}
              className="text-xs text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
            >
              Clear History
            </button>
          </div>
          <div className="space-y-1.5">
            {history.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setMode('diff');
                  setStart(item.start);
                  setEnd(item.end);
                  setTz(item.tz);
                }}
                className="w-full text-left flex items-center justify-between text-xs p-2 rounded-lg border border-slate-100 bg-slate-50 hover:border-indigo-200 hover:bg-indigo-50 cursor-pointer dark:border-slate-800 dark:bg-slate-950/40 dark:hover:bg-indigo-950/40"
              >
                <span className="text-slate-600 font-mono truncate max-w-[65%] dark:text-slate-400">{item.desc}</span>
                <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{item.result}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
