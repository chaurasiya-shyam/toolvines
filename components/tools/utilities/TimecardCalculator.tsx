'use client';

import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { getLocalCurrencySymbol } from '@/lib/currency-detection';

const WORK_WEEK_TYPES = {
  standard: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  middleEast: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'],
  sixDay: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  allWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
};

const WORK_WEEK_LABELS: Record<keyof typeof WORK_WEEK_TYPES, string> = {
  standard: 'Mon - Fri (Standard)',
  middleEast: 'Sun - Thu (Middle East)',
  sixDay: 'Mon - Sat (6-Day Workweek)',
  allWeek: '7-Day Full Week',
};

const CURRENCIES = [
  { symbol: '$', label: 'USD ($)' },
  { symbol: '₹', label: 'INR (₹)' },
  { symbol: '£', label: 'GBP (£)' },
  { symbol: '€', label: 'EUR (€)' },
  { symbol: '¥', label: 'JPY/CNY (¥)' },
];

interface DayEntry {
  clockIn: string;
  clockOut: string;
  breakMins: number;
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
  const [workWeekType, setWorkWeekType] = useState<keyof typeof WORK_WEEK_TYPES>(() => {
    if (typeof window === 'undefined') return 'standard';
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (tz.includes('Riyadh') || tz.includes('Cairo') || tz.includes('Jerusalem') || tz.includes('Dubai')) {
        return 'middleEast';
      }
    } catch {}
    return 'standard';
  });

  const activeDays = WORK_WEEK_TYPES[workWeekType];

  const [entries, setEntries] = useState<Record<string, DayEntry>>(() => {
    const allPossibleDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    return Object.fromEntries(allPossibleDays.map((d) => [d, { clockIn: '09:00', clockOut: '17:00', breakMins: 0 }]));
  });

  const [rate, setRate] = useState('25');
  const [currencySymbol, setCurrencySymbol] = useState('₹');

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrencySymbol(getLocalCurrencySymbol());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Overtime states
  const [enableOvertime, setEnableOvertime] = useState(false);
  const [dailyOtThreshold, setDailyOtThreshold] = useState('8');
  const [weeklyOtThreshold, setWeeklyOtThreshold] = useState('40');
  const [otMultiplier, setOtMultiplier] = useState('1.5');

  const update = (day: string, field: 'clockIn' | 'clockOut', value: string) => {
    setEntries((prev) => ({ ...prev, [day]: { ...prev[day], [field]: value } }));
  };

  const updateBreak = (day: string, value: string) => {
    const v = parseInt(value, 10);
    setEntries((prev) => ({ ...prev, [day]: { ...prev[day], breakMins: isNaN(v) || v < 0 ? 0 : v } }));
  };

  const dayResults = useMemo(() => {
    return activeDays.map((day) => {
      const { clockIn, clockOut, breakMins } = entries[day];
      const inMin = parseTime(clockIn);
      const outMin = parseTime(clockOut);
      if (inMin === null || outMin === null || outMin <= inMin) return { day, minutes: 0, error: outMin !== null && inMin !== null && outMin <= inMin };
      const worked = outMin - inMin - (breakMins || 0);
      return { day, minutes: Math.max(0, worked), error: false };
    });
  }, [activeDays, entries]);

  const totalMinutes = dayResults.reduce((sum, r) => sum + r.minutes, 0);
  const totalHours = totalMinutes / 60;

  const overtimeCalc = useMemo(() => {
    let totalRegularMinutes = 0;
    let totalOtMinutes = 0;
    const dailyLimit = parseFloat(dailyOtThreshold) || 8;
    const weeklyLimit = parseFloat(weeklyOtThreshold) || 40;
    const multiplier = parseFloat(otMultiplier) || 1.5;

    dayResults.forEach((res) => {
      if (res.error) return;
      const dayMinutes = res.minutes;
      const dayHours = dayMinutes / 60;
      
      if (enableOvertime && dayHours > dailyLimit) {
        totalRegularMinutes += dailyLimit * 60;
        totalOtMinutes += (dayHours - dailyLimit) * 60;
      } else {
        totalRegularMinutes += dayMinutes;
      }
    });

    let finalRegularHours = totalRegularMinutes / 60;
    let finalOtHours = totalOtMinutes / 60;

    if (enableOvertime && finalRegularHours > weeklyLimit) {
      const extraWeeklyHours = finalRegularHours - weeklyLimit;
      finalRegularHours = weeklyLimit;
      finalOtHours += extraWeeklyHours;
    }

    const hourlyRate = parseFloat(rate) || 0;
    const regularPay = hourlyRate * finalRegularHours;
    const otPay = hourlyRate * finalOtHours * multiplier;
    const grossPay = regularPay + otPay;

    return {
      regularHours: finalRegularHours,
      otHours: finalOtHours,
      regularPay,
      otPay,
      grossPay,
      multiplier,
    };
  }, [dayResults, enableOvertime, dailyOtThreshold, weeklyOtThreshold, otMultiplier, rate]);

  const copyText = `Total Time: ${minutesToHM(totalMinutes)} (${totalHours.toFixed(2)} hrs)${
    enableOvertime ? ` [Reg: ${overtimeCalc.regularHours.toFixed(2)} hrs, OT: ${overtimeCalc.otHours.toFixed(2)} hrs]` : ''
  } · Gross Pay: ${currencySymbol}${overtimeCalc.grossPay.toFixed(2)}`;

  return (
    <div className="space-y-4">
      {/* Configuration Inputs */}
      <div className="grid gap-4 sm:grid-cols-2 rounded-2xl border border-slate-200 bg-white p-5">
        <div>
          <label className="tv-label" htmlFor="workweek-select">Work Week Type</label>
          <select
            id="workweek-select"
            value={workWeekType}
            onChange={(e) => setWorkWeekType(e.target.value as keyof typeof WORK_WEEK_TYPES)}
            className="tv-input"
          >
            {Object.entries(WORK_WEEK_LABELS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="tv-label" htmlFor="rate-input">Hourly Rate</label>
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
          <div>
            <label className="tv-label" htmlFor="currency-select">Currency</label>
            <select
              id="currency-select"
              value={currencySymbol}
              onChange={(e) => setCurrencySymbol(e.target.value)}
              className="tv-input"
            >
              {CURRENCIES.map((c) => (
                <option key={c.symbol} value={c.symbol}>{c.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Weekly Timecard entries */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-4 text-sm font-semibold text-slate-700">Daily Hours Entry</p>
        
        {/* Column Headers */}
        <div className="grid grid-cols-[80px_1fr_1fr_1fr_80px] gap-2 px-4 mb-2 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">
          <div className="text-left">Day</div>
          <div>In</div>
          <div>Out</div>
          <div>Break (m)</div>
          <div className="text-right">Worked</div>
        </div>

        <div className="space-y-2">
          {activeDays.map((day, i) => {
            const res = dayResults[i];
            return (
              <div
                key={day}
                className="grid grid-cols-[80px_1fr_1fr_1fr_80px] items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-4 py-2"
              >
                <span className="text-sm font-semibold text-slate-700 text-left">{day.slice(0, 3)}</span>
                <div>
                  <label className="sr-only">{day} Clock In</label>
                  <input
                    type="time"
                    value={entries[day].clockIn}
                    onChange={(e) => update(day, 'clockIn', e.target.value)}
                    className="tv-input py-1.5 text-sm text-center"
                    aria-label={`${day} clock in`}
                  />
                </div>
                <div>
                  <label className="sr-only">{day} Clock Out</label>
                  <input
                    type="time"
                    value={entries[day].clockOut}
                    onChange={(e) => update(day, 'clockOut', e.target.value)}
                    className="tv-input py-1.5 text-sm text-center"
                    aria-label={`${day} clock out`}
                  />
                </div>
                <div>
                  <label className="sr-only">{day} Break Minutes</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={entries[day].breakMins || ''}
                    onChange={(e) => updateBreak(day, e.target.value)}
                    className="tv-input py-1.5 text-sm text-center"
                    aria-label={`${day} break minutes`}
                  />
                </div>
                <div className="text-right font-mono">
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

      {/* Overtime Settings Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center gap-3">
          <input
            id="enable-overtime"
            type="checkbox"
            checked={enableOvertime}
            onChange={(e) => setEnableOvertime(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <label htmlFor="enable-overtime" className="text-sm font-semibold text-slate-700">
            Enable Overtime Calculations
          </label>
        </div>

        {enableOvertime && (
          <div className="grid gap-3 grid-cols-3">
            <div>
              <label className="tv-label text-xs" htmlFor="daily-ot-threshold">Daily OT Threshold (hrs)</label>
              <input
                id="daily-ot-threshold"
                type="number"
                min="1"
                max="24"
                value={dailyOtThreshold}
                onChange={(e) => setDailyOtThreshold(e.target.value)}
                className="tv-input text-xs"
              />
            </div>
            <div>
              <label className="tv-label text-xs" htmlFor="weekly-ot-threshold">Weekly OT Threshold (hrs)</label>
              <input
                id="weekly-ot-threshold"
                type="number"
                min="1"
                max="168"
                value={weeklyOtThreshold}
                onChange={(e) => setWeeklyOtThreshold(e.target.value)}
                className="tv-input text-xs"
              />
            </div>
            <div>
              <label className="tv-label text-xs" htmlFor="ot-multiplier">OT Rate Multiplier</label>
              <input
                id="ot-multiplier"
                type="number"
                min="1"
                step="0.1"
                value={otMultiplier}
                onChange={(e) => setOtMultiplier(e.target.value)}
                className="tv-input text-xs"
              />
            </div>
          </div>
        )}
      </div>

      {/* Summary card */}
      <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 print:border-none print:bg-white print:p-0">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm font-semibold text-indigo-700">Weekly Summary</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-600 shadow-sm transition-all hover:bg-indigo-600 hover:text-white"
            >
              🖨️ Print / PDF
            </button>
            <CopyBtn value={copyText} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium text-indigo-500">Total Hours</p>
            <p className="mt-1 text-2xl font-black text-indigo-700">{totalHours.toFixed(2)} hrs</p>
            <p className="text-[10px] text-slate-400">({minutesToHM(totalMinutes)})</p>
          </div>
          {enableOvertime ? (
            <>
              <div>
                <p className="text-xs font-medium text-indigo-500">Regular / Overtime</p>
                <p className="mt-1 text-base font-black text-indigo-700">
                  Reg: {overtimeCalc.regularHours.toFixed(2)} hrs
                </p>
                <p className="text-xs font-bold text-indigo-600">
                  OT: {overtimeCalc.otHours.toFixed(2)} hrs
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-emerald-600">Total Gross Pay</p>
                <p className="mt-1 text-2xl font-black text-emerald-700">
                  {currencySymbol}{overtimeCalc.grossPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                <p className="text-[10px] text-emerald-600">
                  OT Pay: {currencySymbol}{overtimeCalc.otPay.toFixed(2)}
                </p>
              </div>
            </>
          ) : (
            <>
              <div>
                <p className="text-xs font-medium text-indigo-500">Decimal Hours</p>
                <p className="mt-1 text-2xl font-black text-indigo-700">{totalHours.toFixed(2)} hrs</p>
              </div>
              <div>
                <p className="text-xs font-medium text-emerald-600">Gross Pay</p>
                <p className="mt-1 text-2xl font-black text-emerald-700">
                  {currencySymbol}{overtimeCalc.grossPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
            </>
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
