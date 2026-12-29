'use client';

import { useRupeeDefaults } from '@/lib/hooks/useRupeeDefaults';
import { useMemo, useState, useEffect } from 'react';
import { Copy, Download, RotateCcw } from 'lucide-react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { getLocalCurrencySymbol } from '@/lib/currency-detection';
import { triggerDownload } from '@/lib/tool-utils';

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

const ALL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const LS_TIMECARD_KEY = 'tv_weekly_timecard_v2';

function createDefaultEntries(inTime = '09:00', outTime = '17:00', breakMins = 0): Record<string, DayEntry> {
  return Object.fromEntries(ALL_DAYS.map((d) => [d, { clockIn: inTime, clockOut: outTime, breakMins }]));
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
    } catch {
      // ignore
    }
    return 'standard';
  });

  const activeDays = WORK_WEEK_TYPES[workWeekType];
  const [entries, setEntries] = useState<Record<string, DayEntry>>(() => createDefaultEntries());
  const [allowOvernight, setAllowOvernight] = useState(true);
  const [rate, setRate] = useState('25');
  const [currencySymbol, setCurrencySymbol] = useState('$');

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrencySymbol(getLocalCurrencySymbol());
      try {
        const saved = localStorage.getItem(LS_TIMECARD_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed === 'object') {
            setEntries((prev) => ({ ...prev, ...parsed }));
          }
        }
      } catch {
        // ignore
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const persistEntries = (next: Record<string, DayEntry>) => {
    setEntries(next);
    try {
      localStorage.setItem(LS_TIMECARD_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const [enableOvertime, setEnableOvertime] = useState(false);
  useRupeeDefaults(() => setRate((current) => (current === '25' ? '250' : current)));
  const [dailyOtThreshold, setDailyOtThreshold] = useState('8');
  const [weeklyOtThreshold, setWeeklyOtThreshold] = useState('40');
  const [otMultiplier, setOtMultiplier] = useState('1.5');

  const update = (day: string, field: 'clockIn' | 'clockOut', value: string) => {
    persistEntries({ ...entries, [day]: { ...entries[day], [field]: value } });
  };

  const updateBreak = (day: string, value: string) => {
    const v = parseInt(value, 10);
    persistEntries({ ...entries, [day]: { ...entries[day], breakMins: isNaN(v) || v < 0 ? 0 : v } });
  };

  const dayResults = useMemo(() => {
    return activeDays.map((day) => {
      const { clockIn, clockOut, breakMins } = entries[day];
      const inMin = parseTime(clockIn);
      const outMin = parseTime(clockOut);
      if (inMin === null || outMin === null) {
        return { day, minutes: 0, overnight: false, error: 'Missing time' };
      }
      let span = outMin - inMin;
      let overnight = false;
      if (span < 0) {
        if (allowOvernight) {
          span += 1440;
          overnight = true;
        } else {
          return { day, minutes: 0, overnight: false, error: 'Clock Out precedes In' };
        }
      }
      if (breakMins > span) {
        return { day, minutes: 0, overnight, error: 'Break > shift' };
      }
      return { day, minutes: Math.max(0, span - (breakMins || 0)), overnight, error: '' };
    });
  }, [activeDays, entries, allowOvernight]);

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
      const dayHours = res.minutes / 60;
      if (enableOvertime && dayHours > dailyLimit) {
        totalRegularMinutes += dailyLimit * 60;
        totalOtMinutes += (dayHours - dailyLimit) * 60;
      } else {
        totalRegularMinutes += res.minutes;
      }
    });

    let finalRegularHours = totalRegularMinutes / 60;
    let finalOtHours = totalOtMinutes / 60;

    if (enableOvertime && finalRegularHours > weeklyLimit) {
      const extra = finalRegularHours - weeklyLimit;
      finalRegularHours = weeklyLimit;
      finalOtHours += extra;
    }

    const hourlyRate = parseFloat(rate) || 0;
    const regularPay = hourlyRate * finalRegularHours;
    const otPay = hourlyRate * finalOtHours * multiplier;
    return {
      regularHours: finalRegularHours,
      otHours: finalOtHours,
      regularPay,
      otPay,
      grossPay: regularPay + otPay,
    };
  }, [dayResults, enableOvertime, dailyOtThreshold, weeklyOtThreshold, otMultiplier, rate]);

  const copyText = `Total Time: ${minutesToHM(totalMinutes)} (${totalHours.toFixed(2)} hrs)${
    enableOvertime ? ` [Reg: ${overtimeCalc.regularHours.toFixed(2)}h, OT: ${overtimeCalc.otHours.toFixed(2)}h]` : ''
  } · Gross Pay: ${currencySymbol}${overtimeCalc.grossPay.toFixed(2)}`;

  const copyMondayToAll = () => {
    const template = entries[activeDays[0]] || { clockIn: '09:00', clockOut: '17:00', breakMins: 0 };
    const next = { ...entries };
    activeDays.forEach((d) => {
      next[d] = { ...template };
    });
    persistEntries(next);
  };

  const exportCsv = () => {
    const header = 'Day,Clock In,Clock Out,Break (min),Worked Hours,Note';
    const lines = activeDays.map((day, idx) => {
      const e = entries[day];
      const r = dayResults[idx];
      return `${day},${e.clockIn},${e.clockOut},${e.breakMins},${(r.minutes / 60).toFixed(2)},${r.error || (r.overnight ? 'Overnight (+1d)' : 'Regular')}`;
    });
    lines.push(`TOTAL,,,,${totalHours.toFixed(2)},Gross ${currencySymbol}${overtimeCalc.grossPay.toFixed(2)}`);
    triggerDownload(new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8' }), 'weekly-timecard.csv');
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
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
            <input id="rate-input" type="number" min="0" step="0.01" value={rate} onChange={(e) => setRate(e.target.value)} className="tv-input" placeholder="25.00" />
          </div>
          <div>
            <label className="tv-label" htmlFor="currency-select">Currency</label>
            <select id="currency-select" value={currencySymbol} onChange={(e) => setCurrencySymbol(e.target.value)} className="tv-input">
              {CURRENCIES.map((c) => (
                <option key={c.symbol} value={c.symbol}>{c.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Daily Hours Entry</p>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 cursor-pointer mr-2 dark:text-slate-400">
              <input type="checkbox" checked={allowOvernight} onChange={(e) => setAllowOvernight(e.target.checked)} className="rounded" />
              Overnight Shifts
            </label>
            <button
              type="button"
              onClick={copyMondayToAll}
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
            >
              <Copy className="h-3 w-3" /> Copy First Day to All
            </button>
            <button
              type="button"
              onClick={() => persistEntries(createDefaultEntries())}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3 w-3" /> Reset 9–5
            </button>
          </div>
        </div>

        <div className="hidden sm:grid sm:grid-cols-[80px_1fr_1fr_1fr_90px] gap-2 px-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">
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
                className="grid grid-cols-1 sm:grid-cols-[80px_1fr_1fr_1fr_90px] items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-950/40"
              >
                <div className="flex items-center justify-between sm:block">
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">{day.slice(0, 3)}</span>
                  <span className="sm:hidden font-mono text-sm font-bold text-indigo-600 dark:text-indigo-400">
                    {res.error ? res.error : minutesToHM(res.minutes)}
                  </span>
                </div>
                <div>
                  <input type="time" value={entries[day].clockIn} onChange={(e) => update(day, 'clockIn', e.target.value)} className="tv-input py-1.5 text-sm text-center" aria-label={`${day} clock in`} />
                </div>
                <div>
                  <input type="time" value={entries[day].clockOut} onChange={(e) => update(day, 'clockOut', e.target.value)} className="tv-input py-1.5 text-sm text-center" aria-label={`${day} clock out`} />
                </div>
                <div>
                  <input type="number" min="0" placeholder="0" value={entries[day].breakMins || ''} onChange={(e) => updateBreak(day, e.target.value)} className="tv-input py-1.5 text-sm text-center" aria-label={`${day} break minutes`} />
                </div>
                <div className="hidden sm:block text-right font-mono">
                  {res.error ? (
                    <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">{res.error}</span>
                  ) : (
                    <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                      {minutesToHM(res.minutes)}{res.overnight ? ' 🌙' : ''}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <input id="enable-overtime" type="checkbox" checked={enableOvertime} onChange={(e) => setEnableOvertime(e.target.checked)} className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-700 dark:text-indigo-400" />
          <label htmlFor="enable-overtime" className="text-sm font-semibold text-slate-700 dark:text-slate-300">Enable Overtime Calculations</label>
        </div>

        {enableOvertime && (
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-3">
            <div>
              <label className="tv-label text-xs" htmlFor="daily-ot-threshold">Daily OT Threshold (hrs)</label>
              <input id="daily-ot-threshold" type="number" min="1" max="24" value={dailyOtThreshold} onChange={(e) => setDailyOtThreshold(e.target.value)} className="tv-input text-xs" />
            </div>
            <div>
              <label className="tv-label text-xs" htmlFor="weekly-ot-threshold">Weekly OT Threshold (hrs)</label>
              <input id="weekly-ot-threshold" type="number" min="1" max="168" value={weeklyOtThreshold} onChange={(e) => setWeeklyOtThreshold(e.target.value)} className="tv-input text-xs" />
            </div>
            <div>
              <label className="tv-label text-xs" htmlFor="ot-multiplier">OT Rate Multiplier</label>
              <input id="ot-multiplier" type="number" min="1" step="0.1" value={otMultiplier} onChange={(e) => setOtMultiplier(e.target.value)} className="tv-input text-xs" />
            </div>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">Weekly Summary</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-600 shadow-sm hover:bg-indigo-600 hover:text-white cursor-pointer dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-400"
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-600 shadow-sm hover:bg-indigo-600 hover:text-white cursor-pointer dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-400"
            >
              Print / PDF
            </button>
            <CopyBtn value={copyText} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium text-indigo-500">Total Hours</p>
            <p className="mt-1 text-2xl font-bold text-indigo-700 dark:text-indigo-300">{totalHours.toFixed(2)} hrs</p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">({minutesToHM(totalMinutes)})</p>
          </div>
          {enableOvertime ? (
            <>
              <div>
                <p className="text-xs font-medium text-indigo-500">Regular / Overtime</p>
                <p className="mt-1 text-base font-bold text-indigo-700 dark:text-indigo-300">Reg: {overtimeCalc.regularHours.toFixed(2)}h</p>
                <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">OT: {overtimeCalc.otHours.toFixed(2)}h</p>
              </div>
              <div>
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Total Gross Pay</p>
                <p className="mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                  {currencySymbol}{overtimeCalc.grossPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
            </>
          ) : (
            <>
              <div>
                <p className="text-xs font-medium text-indigo-500">Decimal Hours</p>
                <p className="mt-1 text-2xl font-bold text-indigo-700 dark:text-indigo-300">{totalHours.toFixed(2)} hrs</p>
              </div>
              <div>
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Gross Pay</p>
                <p className="mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                  {currencySymbol}{overtimeCalc.grossPay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
