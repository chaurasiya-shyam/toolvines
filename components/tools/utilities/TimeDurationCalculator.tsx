'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

function formatDuration(ms: number) {
  if (ms < 0) ms = -ms;
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds, totalSec, totalMin: Math.floor(totalSec / 60), totalHours: +(totalSec / 3600).toFixed(4) };
}

function toLocalDateTimeValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function TimeDurationCalculator() {
  const now = new Date();
  const [start, setStart] = useState(toLocalDateTimeValue(new Date(now.getTime() - 86400000)));
  const [end, setEnd] = useState(toLocalDateTimeValue(now));

  const result = useMemo(() => {
    if (!start || !end) return null;
    const s = new Date(start);
    const e = new Date(end);
    if (!isFinite(s.getTime()) || !isFinite(e.getTime())) return null;
    const ms = e.getTime() - s.getTime();
    const negative = ms < 0;
    const dur = formatDuration(Math.abs(ms));
    return { ...dur, negative, ms: Math.abs(ms) };
  }, [start, end]);

  const copyText = result
    ? `${result.days}d ${result.hours}h ${result.minutes}m ${result.seconds}s (${result.totalHours} hours total)`
    : '';

  const units = result
    ? [
        { label: 'Days', value: result.days, color: 'indigo' },
        { label: 'Hours', value: result.hours, color: 'violet' },
        { label: 'Minutes', value: result.minutes, color: 'purple' },
        { label: 'Seconds', value: result.seconds, color: 'fuchsia' },
      ]
    : [];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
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
      </div>

      {result && (
        <>
          {result.negative && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-700">
              ⚠️ End is before start — showing absolute duration
            </div>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-700">Duration Breakdown</p>
              <CopyBtn value={copyText} />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {units.map((u) => (
                <div
                  key={u.label}
                  className={`rounded-xl border p-4 text-center bg-${u.color}-50 border-${u.color}-100`}
                >
                  <p className={`text-4xl font-black text-${u.color}-700`}>{u.value}</p>
                  <p className={`text-xs font-medium text-${u.color}-500 mt-1`}>{u.label}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3 text-center text-sm">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="font-black text-slate-700">{result.totalHours.toLocaleString()}</p>
                <p className="text-xs text-slate-400">Total Hours</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="font-black text-slate-700">{result.totalMin.toLocaleString()}</p>
                <p className="text-xs text-slate-400">Total Minutes</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="font-black text-slate-700">{result.totalSec.toLocaleString()}</p>
                <p className="text-xs text-slate-400">Total Seconds</p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
