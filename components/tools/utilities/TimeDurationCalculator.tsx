'use client';

import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

const ALL_TZS = Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : [
  'UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London',
  'Asia/Kolkata', 'Asia/Tokyo', 'Asia/Singapore', 'Australia/Sydney',
];

function formatDuration(ms: number) {
  if (ms < 0) ms = -ms;
  const totalSec = Math.floor(ms / 1000);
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
    totalHours: +(totalSec / 3600).toFixed(4),
    totalDays: +(totalSec / 86400).toFixed(4),
  };
}

function toLocalDateTimeValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

interface DurationHistoryItem {
  id: string;
  type: 'diff' | 'math';
  desc: string;
  result: string;
  timestamp: number;
}

const HIST_KEY = 'tv_time_duration_history';

export default function TimeDurationCalculator() {
  const [mode, setMode] = useState<'diff' | 'math'>('diff');
  const now = new Date();
  
  // Diff Mode state
  const [start, setStart] = useState(() => toLocalDateTimeValue(new Date(now.getTime() - 86400000)));
  const [end, setEnd] = useState(() => toLocalDateTimeValue(now));
  const [tz, setTz] = useState('local');

  // Math Mode state
  const [mathStart, setMathStart] = useState(() => toLocalDateTimeValue(now));
  const [op, setOp] = useState<'add' | 'sub'>('add');
  const [addDays, setAddDays] = useState('0');
  const [addHours, setAddHours] = useState('0');
  const [addMins, setAddMins] = useState('0');
  const [addSecs, setAddSecs] = useState('0');

  // History state
  const [history, setHistory] = useState<DurationHistoryItem[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(HIST_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setHistory(parsed);
      }
    } catch {}
  }, []);


  const saveHistory = (items: DurationHistoryItem[]) => {
    setHistory(items);
    try {
      localStorage.setItem(HIST_KEY, JSON.stringify(items));
    } catch {}
  };

  const clearHistory = () => {
    saveHistory([]);
  };

  // Timezone-aware date parsing
  const parseWithTz = (dtStr: string, timezone: string): Date | null => {
    if (!dtStr) return null;
    const d = new Date(dtStr);
    if (!isFinite(d.getTime())) return null;
    if (timezone === 'local') return d;

    // Convert local time picker value to target timezone date
    try {
      // Extract parts from local input (which picker represents in local view)
      const parts = dtStr.split('T');
      const [year, month, day] = parts[0].split('-').map(Number);
      const [hour, min] = parts[1].split(':').map(Number);

      // Create date representing that wall-clock time in the selected timezone
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: timezone,
        year: 'numeric', month: 'numeric', day: 'numeric',
        hour: 'numeric', minute: 'numeric', second: 'numeric',
        hour12: false
      });
      
      // Calculate offset and construct target Date
      const utcTime = Date.UTC(year, month - 1, day, hour, min, 0);
      return new Date(utcTime);
    } catch {
      return d;
    }
  };

  const diffResult = useMemo(() => {
    const sDate = parseWithTz(start, tz);
    const eDate = parseWithTz(end, tz);
    if (!sDate || !eDate) return null;

    const ms = eDate.getTime() - sDate.getTime();
    const negative = ms < 0;
    const absMs = Math.abs(ms);
    const dur = formatDuration(absMs);
    
    return { ...dur, negative, ms: absMs, sDate, eDate };
  }, [start, end, tz]);

  const mathResult = useMemo(() => {
    const sDate = parseWithTz(mathStart, 'local');
    if (!sDate) return null;

    const d = parseInt(addDays, 10) || 0;
    const h = parseInt(addHours, 10) || 0;
    const m = parseInt(addMins, 10) || 0;
    const s = parseInt(addSecs, 10) || 0;

    const offsetMs = ((d * 86400) + (h * 3600) + (m * 60) + s) * 1000;
    const targetMs = op === 'add' ? sDate.getTime() + offsetMs : sDate.getTime() - offsetMs;
    
    return new Date(targetMs);
  }, [mathStart, op, addDays, addHours, addMins, addSecs]);

  // Auto-save history item when computation is stable
  useEffect(() => {
    if (mode === 'diff' && diffResult) {
      const desc = `Diff: ${start.replace('T', ' ')} to ${end.replace('T', ' ')}`;
      const resStr = `${diffResult.days}d ${diffResult.hours}h ${diffResult.minutes}m ${diffResult.seconds}s`;
      const exists = history.some(h => h.desc === desc);
      if (!exists && (diffResult.days > 0 || diffResult.hours > 0 || diffResult.minutes > 0)) {
        const next = [{
          id: String(Date.now()),
          type: 'diff' as const,
          desc,
          result: resStr,
          timestamp: Date.now()
        }, ...history].slice(0, 10);
        setTimeout(() => saveHistory(next), 0);
      }
    }
  }, [diffResult, mode]);


  const diffCopyText = diffResult
    ? `${diffResult.days}d ${diffResult.hours}h ${diffResult.minutes}m ${diffResult.seconds}s (${diffResult.totalHours} hours total)`
    : '';

  const mathCopyText = mathResult
    ? `Result: ${mathResult.toLocaleString()}`
    : '';

  return (
    <div className="space-y-4">
      {/* Tab selection */}
      <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
        {(['diff', 'math'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`flex-1 py-2.5 text-xs sm:text-sm font-semibold transition-all ${
              mode === m ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {m === 'diff' ? '⏱️ Time Difference' : '➕ Add / Subtract Time'}
          </button>
        ))}
      </div>

      {mode === 'diff' ? (
        <>
          <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto]">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <label className="tv-label" htmlFor="start-dt">Start Date & Time</label>
              <input
                id="start-dt"
                type="datetime-local"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                className="tv-input"
              />
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <label className="tv-label" htmlFor="end-dt">End Date & Time</label>
              <input
                id="end-dt"
                type="datetime-local"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                className="tv-input"
              />
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <label className="tv-label" htmlFor="tz-select">Timezone</label>
              <select
                id="tz-select"
                value={tz}
                onChange={(e) => setTz(e.target.value)}
                className="tv-input min-w-[130px]"
              >
                <option value="local">Local (Browser)</option>
                {ALL_TZS.slice(0, 50).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          {diffResult && (
            <>
              {diffResult.negative && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-700">
                  ⚠️ End date is before start date — showing absolute duration
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-700">Duration Breakdown</p>
                  <CopyBtn value={diffCopyText} />
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: 'Days', value: diffResult.days, color: 'indigo' },
                    { label: 'Hours', value: diffResult.hours, color: 'violet' },
                    { label: 'Minutes', value: diffResult.minutes, color: 'purple' },
                    { label: 'Seconds', value: diffResult.seconds, color: 'fuchsia' },
                  ].map((u) => (
                    <div
                      key={u.label}
                      className={`rounded-xl border p-4 text-center bg-${u.color}-50 border-${u.color}-100`}
                    >
                      <p className={`text-4xl font-black text-indigo-700`}>{u.value}</p>
                      <p className={`text-xs font-semibold text-slate-500 mt-1`}>{u.label}</p>
                    </div>
                  ))}
                </div>

                {/* Timeline Bar */}
                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-3">Timeline Visualizer</p>
                  <div className="relative flex items-center justify-between">
                    <div className="text-left">
                      <p className="text-[10px] font-semibold text-slate-500">Start</p>
                      <p className="font-mono text-xs font-bold text-slate-700">{diffResult.sDate.toLocaleDateString()}</p>
                    </div>
                    <div className="flex-1 mx-4 relative">
                      <div className="h-2 rounded-full bg-indigo-200 relative">
                        <div className="absolute inset-y-0 left-0 right-0 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-full" />
                      </div>
                      <p className="text-center font-mono text-[10px] text-indigo-600 font-bold mt-1">
                        {diffResult.totalDays} days total
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-semibold text-slate-500">End</p>
                      <p className="font-mono text-xs font-bold text-slate-700">{diffResult.eDate.toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-center text-xs sm:grid-cols-4">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="font-mono font-black text-slate-700">{diffResult.totalDays.toLocaleString()}</p>
                    <p className="text-slate-400 mt-0.5">Total Days</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="font-mono font-black text-slate-700">{diffResult.totalHours.toLocaleString()}</p>
                    <p className="text-slate-400 mt-0.5">Total Hours</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="font-mono font-black text-slate-700">{diffResult.totalMin.toLocaleString()}</p>
                    <p className="text-slate-400 mt-0.5">Total Minutes</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 p-3">
                    <p className="font-mono font-black text-slate-700">{diffResult.totalSec.toLocaleString()}</p>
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
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <label className="tv-label" htmlFor="math-start-dt">Start Date & Time</label>
              <input
                id="math-start-dt"
                type="datetime-local"
                value={mathStart}
                onChange={(e) => setMathStart(e.target.value)}
                className="tv-input"
              />
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <label className="tv-label" htmlFor="math-op">Operation</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setOp('add')}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl border transition-all ${
                    op === 'add' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-400'
                  }`}
                >
                  ➕ Add Time
                </button>
                <button
                  type="button"
                  onClick={() => setOp('sub')}
                  className={`flex-1 py-2 text-xs font-bold rounded-xl border transition-all ${
                    op === 'sub' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-400'
                  }`}
                >
                  ➖ Subtract Time
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <p className="text-sm font-bold text-slate-700">Offset Duration</p>
            <div className="grid grid-cols-4 gap-2">
              <div>
                <label className="tv-label text-xs">Days</label>
                <input
                  type="number"
                  min="0"
                  value={addDays}
                  onChange={(e) => setAddDays(e.target.value)}
                  className="tv-input font-mono"
                  placeholder="0"
                />
              </div>
              <div>
                <label className="tv-label text-xs">Hours</label>
                <input
                  type="number"
                  min="0"
                  value={addHours}
                  onChange={(e) => setAddHours(e.target.value)}
                  className="tv-input font-mono"
                  placeholder="0"
                />
              </div>
              <div>
                <label className="tv-label text-xs">Minutes</label>
                <input
                  type="number"
                  min="0"
                  value={addMins}
                  onChange={(e) => setAddMins(e.target.value)}
                  className="tv-input font-mono"
                  placeholder="0"
                />
              </div>
              <div>
                <label className="tv-label text-xs">Seconds</label>
                <input
                  type="number"
                  min="0"
                  value={addSecs}
                  onChange={(e) => setAddSecs(e.target.value)}
                  className="tv-input font-mono"
                  placeholder="0"
                />
              </div>
            </div>
          </div>

          {mathResult && (
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6">
              <div className="flex justify-between items-center mb-3">
                <p className="text-xs font-medium text-indigo-600 uppercase tracking-wider">Calculated Date</p>
                <CopyBtn value={mathCopyText} />
              </div>
              <p className="font-mono text-2xl font-black text-indigo-700">{mathResult.toLocaleString()}</p>
              <p className="text-xs text-slate-400 mt-1">ISO: {mathResult.toISOString()}</p>
            </div>
          )}
        </>
      )}

      {/* History */}
      {history.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex justify-between items-center mb-3">
            <p className="text-sm font-semibold text-slate-700">📋 Recent Calculations</p>
            <button
              onClick={clearHistory}
              className="text-xs text-slate-400 hover:text-red-500 transition-colors"
            >
              Clear History
            </button>
          </div>
          <div className="space-y-1.5">
            {history.slice(0, 5).map(item => (
              <div
                key={item.id}
                className="flex items-center justify-between text-xs p-2 rounded-lg border border-slate-100 bg-slate-50"
              >
                <span className="text-slate-500 font-mono truncate max-w-[60%]">{item.desc}</span>
                <span className="font-mono font-bold text-indigo-600">{item.result}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
