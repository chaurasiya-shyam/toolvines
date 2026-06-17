'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const;

interface DayEntry {
  clockIn: string;
  clockOut: string;
}

function parseTime(t: string): number | null {
  if (!t) return null;
  const [h, m] = t.split(':').map(Number);
  if (isNaN(h) || isNaN(m)) return null;
  return h * 60 + m;
}

function minutesToHM(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

export default function TimecardCalculator() {
  const [entries, setEntries] = useState<Record<string, DayEntry>>(
    Object.fromEntries(DAYS.map((d) => [d, { clockIn: '09:00', clockOut: '17:00' }])),
  );
  const [rate, setRate] = useState('25');

  const update = (day: string, field: 'clockIn' | 'clockOut', value: string) => {
    setEntries((prev) => ({ ...prev, [day]: { ...prev[day], [field]: value } }));
  };

  const dayResults = useMemo(() => {
    return DAYS.map((day) => {
      const { clockIn, clockOut } = entries[day];
      const inMin = parseTime(clockIn);
      const outMin = parseTime(clockOut);
      if (inMin === null || outMin === null || outMin <= inMin) return { day, minutes: 0, error: outMin !== null && inMin !== null && outMin <= inMin };
      return { day, minutes: outMin - inMin, error: false };
    });
  }, [entries]);

  const totalMinutes = dayResults.reduce((sum, r) => sum + r.minutes, 0);
  const totalHours = totalMinutes / 60;
  const hourlyRate = parseFloat(rate);
  const grossPay = !isNaN(hourlyRate) && hourlyRate >= 0 ? hourlyRate * totalHours : null;

  const copyText = `Total: ${minutesToHM(totalMinutes)} (${totalHours.toFixed(2)} hrs)${grossPay !== null ? ` · Gross Pay: $${grossPay.toFixed(2)}` : ''}`;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-4 text-sm font-semibold text-slate-700">Weekly Timecard</p>
        <div className="space-y-2">
          {DAYS.map((day, i) => {
            const res = dayResults[i];
            return (
              <div
                key={day}
                className="grid grid-cols-[100px_1fr_1fr_80px] items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-4 py-2"
              >
                <span className="text-sm font-semibold text-slate-700">{day.slice(0, 3)}</span>
                <div>
                  <label className="sr-only">{day} Clock In</label>
                  <input
                    type="time"
                    value={entries[day].clockIn}
                    onChange={(e) => update(day, 'clockIn', e.target.value)}
                    className="tv-input py-1.5 text-sm"
                    aria-label={`${day} clock in`}
                  />
                </div>
                <div>
                  <label className="sr-only">{day} Clock Out</label>
                  <input
                    type="time"
                    value={entries[day].clockOut}
                    onChange={(e) => update(day, 'clockOut', e.target.value)}
                    className="tv-input py-1.5 text-sm"
                    aria-label={`${day} clock out`}
                  />
                </div>
                <div className="text-right">
                  {res.error ? (
                    <span className="text-xs font-medium text-rose-500">Invalid</span>
                  ) : (
                    <span className="text-sm font-semibold text-indigo-600">
                      {minutesToHM(res.minutes)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Hourly rate */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <label className="tv-label" htmlFor="rate-input">Hourly Rate ($)</label>
        <input
          id="rate-input"
          type="number"
          min="0"
          step="0.01"
          value={rate}
          onChange={(e) => setRate(e.target.value)}
          className="tv-input"
          placeholder="25.00"
        />
      </div>

      {/* Summary card */}
      <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm font-semibold text-indigo-700">Weekly Summary</p>
          <CopyBtn value={copyText} />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium text-indigo-500">Total Time</p>
            <p className="mt-1 text-2xl font-black text-indigo-700">{minutesToHM(totalMinutes)}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-indigo-500">Decimal Hours</p>
            <p className="mt-1 text-2xl font-black text-indigo-700">{totalHours.toFixed(2)}</p>
          </div>
          {grossPay !== null && (
            <div>
              <p className="text-xs font-medium text-emerald-600">Gross Pay</p>
              <p className="mt-1 text-2xl font-black text-emerald-700">
                ${grossPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
            </div>
          )}
        </div>
        {/* Per-day bar chart */}
        <div className="mt-5 space-y-1.5">
          {dayResults.map((r) => {
            const pct = totalMinutes > 0 ? (r.minutes / totalMinutes) * 100 : 0;
            return (
              <div key={r.day} className="flex items-center gap-2 text-xs">
                <span className="w-8 font-medium text-indigo-500">{r.day.slice(0, 3)}</span>
                <div className="flex-1 overflow-hidden rounded-full bg-indigo-100">
                  <div
                    className="h-2 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-16 text-right font-semibold text-indigo-600">{minutesToHM(r.minutes)}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
