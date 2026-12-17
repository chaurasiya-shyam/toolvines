'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { ArrowLeftRight } from 'lucide-react';
import { getTimezoneOffsetHours, wrapCircadianShift } from '@/lib/utilities/utility-helpers';

const FALLBACK_TIMEZONES = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Sao_Paulo',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Africa/Johannesburg',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Dhaka',
  'Asia/Bangkok',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Seoul',
  'Australia/Sydney',
  'Pacific/Auckland',
  'Pacific/Honolulu',
];

const BADGE_CLASSES: Record<'rose' | 'amber' | 'emerald' | 'indigo', string> = {
  rose: 'bg-rose-100 text-rose-700',
  amber: 'bg-amber-100 text-amber-700',
  emerald: 'bg-emerald-100 text-emerald-700',
  indigo: 'bg-indigo-100 text-indigo-700',
};

function sleepPhase(hour: number): { emoji: string; label: string; color: keyof typeof BADGE_CLASSES } {
  if (hour >= 0 && hour < 6) return { emoji: '😴', label: 'Deep Sleep', color: 'rose' };
  if (hour >= 6 && hour < 9) return { emoji: '🌅', label: 'Early Morning', color: 'amber' };
  if (hour >= 9 && hour < 18) return { emoji: '💼', label: 'Active Daytime', color: 'emerald' };
  if (hour >= 18 && hour < 21) return { emoji: '🌆', label: 'Evening', color: 'amber' };
  return { emoji: '🌙', label: 'Wind-Down Night', color: 'indigo' };
}

function fmtHM(totalMins: number): string {
  const mod = ((Math.round(totalMins) % 1440) + 1440) % 1440;
  const h = Math.floor(mod / 60);
  const m = mod % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export default function FlightJetlagOptimizer() {
  const [fromTz, setFromTz] = useState(() => {
    if (typeof window === 'undefined') return 'America/New_York';
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York';
    } catch {
      return 'America/New_York';
    }
  });
  const [toTz, setToTz] = useState('Asia/Tokyo');
  const [flightHours, setFlightHours] = useState('13');
  const [departureTime, setDepartureTime] = useState('10:00');
  const [habitualWake, setHabitualWake] = useState('07:00');

  const allTimezones = useMemo(() => {
    try {
      return Intl.supportedValuesOf('timeZone');
    } catch {
      return FALLBACK_TIMEZONES;
    }
  }, []);

  const result = useMemo(() => {
    const fh = parseFloat(flightHours);
    if (isNaN(fh) || fh < 0.5 || fh > 24) return null;
    if (!departureTime) return null;
    const [dh, dm] = departureTime.split(':').map(Number);
    if (isNaN(dh) || isNaN(dm)) return null;
    const [wh, wm] = habitualWake.split(':').map(Number);
    const wakeMinsHome = (isNaN(wh) ? 7 : wh) * 60 + (isNaN(wm) ? 0 : wm);

    const now = new Date();
    const fromOffset = getTimezoneOffsetHours(fromTz, now);
    const toOffset = getTimezoneOffsetHours(toTz, now);
    const civilShift = Number((toOffset - fromOffset).toFixed(2));
    const circadianShift = wrapCircadianShift(civilShift);

    const departureMinutes = dh * 60 + dm;
    const flightMins = Math.round(fh * 60);
    const arrivalLocalTotal = departureMinutes + flightMins + civilShift * 60;
    const dayDiff = Math.floor(arrivalLocalTotal / 1440);
    const arrivalMod = ((arrivalLocalTotal % 1440) + 1440) % 1440;
    const arrivalHour = Math.floor(arrivalMod / 60);
    const arrivalMin = Math.floor(arrivalMod % 60);

    const bodyTotal = departureMinutes + flightMins;
    const bodyMod = ((bodyTotal % 1440) + 1440) % 1440;
    const bodyClockHour = Math.floor(bodyMod / 60);
    const bodyClockMin = Math.floor(bodyMod % 60);

    const shiftAbs = Math.abs(circadianShift);
    const direction = circadianShift > 0 ? 'east' : circadianShift < 0 ? 'west' : 'same';

    const arrivalInfo = sleepPhase(arrivalHour);
    const bodyClockInfo = sleepPhase(bodyClockHour);

    const recoveryDays = Math.max(0, Math.min(7, Math.ceil(shiftAbs / (direction === 'east' ? 1 : 1.5))));
    const schedule: { day: string; lightWindow: string; caffeineCutoff: string; targetBed: string }[] = [];
    const totalDays = Math.max(1, recoveryDays);
    for (let d = 0; d <= Math.min(5, totalDays); d++) {
      const progress = totalDays > 0 ? d / totalDays : 1;
      const bodyShiftProgress = circadianShift * (1 - progress);
      const targetWakeDest = wakeMinsHome + bodyShiftProgress * 60;
      const lightStart = direction === 'east' ? targetWakeDest + 30 : targetWakeDest + 480;
      const lightEnd = lightStart + 150;
      const bedTime = targetWakeDest + 16 * 60;
      schedule.push({
        day: d === 0 ? 'Arrival Day' : `Day +${d}`,
        lightWindow: `${fmtHM(lightStart)}–${fmtHM(lightEnd)}`,
        caffeineCutoff: fmtHM(bedTime - 8 * 60),
        targetBed: fmtHM(bedTime),
      });
    }

    const tips: string[] = [];
    if (shiftAbs >= 5) tips.push('Shift sleep by 1 hour/day starting 2–3 days before departure.');
    if (direction === 'east') {
      tips.push('Eastward advance: seek bright morning light after landing and dim screens 2 hours before local bedtime.');
    } else if (direction === 'west') {
      tips.push('Westward delay: seek late afternoon/early evening light and stay awake until local dusk.');
    }
    if (shiftAbs >= 8) tips.push('Cap any arrival-day recovery nap to 20–30 minutes before mid-afternoon.');
    tips.push('Skip alcohol and heavy caffeine within 8 hours of your target destination bedtime.');

    const summaryText = [
      `Flight: ${fromTz} -> ${toTz} (${fh}h flight)`,
      `Civil Clock Difference: ${civilShift >= 0 ? `+${civilShift}h` : `${civilShift}h`} · Shortest Circadian Shift: ${shiftAbs}h (${direction})`,
      `Local Arrival Time: ${fmtHM(arrivalMod)}${dayDiff !== 0 ? ` (${dayDiff > 0 ? `+${dayDiff}` : dayDiff}d)` : ''}`,
      `Body Clock Perceives: ${fmtHM(bodyMod)} (${bodyClockInfo.label})`,
      `Schedule:\n${schedule.map((s) => `- ${s.day}: Seek light ${s.lightWindow}, Caffeine cutoff ${s.caffeineCutoff}, Target bed ${s.targetBed}`).join('\n')}`,
    ].join('\n');

    return {
      civilShift,
      circadianShift,
      shiftAbs,
      direction,
      arrivalHour,
      arrivalMin,
      dayDiff,
      bodyClockHour,
      bodyClockMin,
      arrivalInfo,
      bodyClockInfo,
      recoveryDays,
      schedule,
      tips,
      summaryText,
    };
  }, [fromTz, toTz, flightHours, departureTime, habitualWake]);

  const swapTimezones = () => {
    setFromTz(toTz);
    setToTz(fromTz);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Flight &amp; Circadian Parameters</p>
          <button
            type="button"
            onClick={swapTimezones}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" /> Swap Timezones
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="tv-label" htmlFor="from-tz">Departure Timezone</label>
            <select id="from-tz" value={fromTz} onChange={(e) => setFromTz(e.target.value)} className="tv-input">
              {allTimezones.map((tz) => <option key={tz} value={tz}>{tz.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <div>
            <label className="tv-label" htmlFor="to-tz">Arrival Timezone</label>
            <select id="to-tz" value={toTz} onChange={(e) => setToTz(e.target.value)} className="tv-input">
              {allTimezones.map((tz) => <option key={tz} value={tz}>{tz.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="tv-label" htmlFor="dep-time">Departure Local Time</label>
              <input id="dep-time" type="time" value={departureTime} onChange={(e) => setDepartureTime(e.target.value)} className="tv-input" />
            </div>
            <div>
              <label className="tv-label" htmlFor="wake-time">Normal Wake Time</label>
              <input id="wake-time" type="time" value={habitualWake} onChange={(e) => setHabitualWake(e.target.value)} className="tv-input" />
            </div>
          </div>
          <div>
            <label className="tv-label" htmlFor="flight-hrs">Flight Duration (hours)</label>
            <input
              id="flight-hrs"
              type="number"
              min="0.5"
              max="24"
              step="0.5"
              value={flightHours}
              onChange={(e) => setFlightHours(e.target.value)}
              className="tv-input"
              placeholder="e.g. 13"
            />
          </div>
        </div>
      </div>

      {result && (
        <>
          <div className={`rounded-2xl border p-5 ${result.shiftAbs === 0 ? 'border-slate-200 bg-slate-50' : result.shiftAbs <= 3 ? 'border-amber-100 bg-amber-50' : 'border-rose-100 bg-rose-50'}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-lg font-black text-slate-800">
                  {result.shiftAbs === 0
                    ? 'No Circadian Shift'
                    : `${result.shiftAbs}h Circadian Shift (${result.direction === 'east' ? 'Advance East' : 'Delay West'})`}
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Civil clock difference: {result.civilShift >= 0 ? `+${result.civilShift}h` : `${result.civilShift}h`} · Estimated adaptation: {result.recoveryDays} days
                </p>
              </div>
              <CopyBtn value={result.summaryText} />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold text-slate-400 uppercase">Local Arrival Time</p>
              <div className="mt-1 flex items-baseline gap-2">
                <p className="text-4xl font-black text-slate-800">
                  {String(result.arrivalHour).padStart(2, '0')}:{String(result.arrivalMin).padStart(2, '0')}
                </p>
                {result.dayDiff !== 0 && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                    {result.dayDiff > 0 ? `+${result.dayDiff} day` : `${result.dayDiff} day`}
                  </span>
                )}
              </div>
              <div className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${BADGE_CLASSES[result.arrivalInfo.color]}`}>
                {result.arrivalInfo.emoji} {result.arrivalInfo.label}
              </div>
              <p className="mt-1 text-xs text-slate-400">At {toTz.replace(/_/g, ' ')}</p>
            </div>

            <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-5">
              <p className="text-xs font-semibold text-indigo-400 uppercase">Your Body Clock Says</p>
              <p className="mt-1 text-4xl font-black text-indigo-700">
                {String(result.bodyClockHour).padStart(2, '0')}:{String(result.bodyClockMin).padStart(2, '0')}
              </p>
              <div className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${BADGE_CLASSES[result.bodyClockInfo.color]}`}>
                {result.bodyClockInfo.emoji} {result.bodyClockInfo.label}
              </div>
              <p className="mt-1 text-xs text-indigo-500">Home biological rhythm at landing</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="mb-3 text-sm font-semibold text-slate-700">Day-by-Day Circadian Schedule (Destination Time)</p>
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs divide-y divide-slate-100">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-3 py-2 text-left font-bold text-slate-600">Day</th>
                    <th className="px-3 py-2 text-left font-bold text-slate-600">Bright Light Window</th>
                    <th className="px-3 py-2 text-left font-bold text-slate-600">Caffeine Cutoff</th>
                    <th className="px-3 py-2 text-left font-bold text-slate-600">Target Sleep</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {result.schedule.map((row) => (
                    <tr key={row.day}>
                      <td className="px-3 py-2 font-bold text-slate-800">{row.day}</td>
                      <td className="px-3 py-2 font-mono text-amber-700">{row.lightWindow}</td>
                      <td className="px-3 py-2 font-mono text-slate-600">{row.caffeineCutoff}</td>
                      <td className="px-3 py-2 font-mono font-bold text-indigo-700">{row.targetBed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="mb-3 text-sm font-semibold text-slate-700">Jet Lag Recovery Strategy</p>
            <ul className="space-y-2">
              {result.tips.map((tip, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-600">{i + 1}</span>
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      {result === null && flightHours && (
        <StatusBadge type="error">Enter a flight duration between 0.5 and 24 hours.</StatusBadge>
      )}
    </div>
  );
}
