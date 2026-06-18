'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';

// Get IANA offset in hours for a timezone
function getOffsetHours(tz: string, date: Date): number {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const getVal = (type: string) => parseInt(parts.find((p) => p.type === type)?.value || '0', 10);

    const year = getVal('year');
    const month = getVal('month');
    const day = getVal('day');
    let hour = getVal('hour');
    const minute = getVal('minute');
    const second = getVal('second');

    if (hour === 24) hour = 0;

    const localUtc = Date.UTC(year, month - 1, day, hour, minute, second);
    const actualUtc = Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      date.getUTCHours(),
      date.getUTCMinutes(),
      date.getUTCSeconds()
    );

    return (localUtc - actualUtc) / 3600000;
  } catch {
    return 0;
  }
}

// Fallback timezones list if supportedValuesOf is unavailable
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

function sleep_emoji(hour: number): { emoji: string; label: string; color: string } {
  if (hour >= 0 && hour < 6) return { emoji: '😴', label: 'Sleeping', color: 'rose' };
  if (hour >= 6 && hour < 9) return { emoji: '🌅', label: 'Early morning', color: 'amber' };
  if (hour >= 9 && hour < 18) return { emoji: '💼', label: 'Work hours', color: 'emerald' };
  if (hour >= 18 && hour < 21) return { emoji: '🌆', label: 'Evening', color: 'amber' };
  return { emoji: '🌙', label: 'Night', color: 'indigo' };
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

    const now = new Date();
    const fromOffset = getOffsetHours(fromTz, now);
    const toOffset = getOffsetHours(toTz, now);
    const shift = toOffset - fromOffset;

    const departureMinutes = dh * 60 + dm;
    const arrivalLocalMinutes = departureMinutes + fh * 60 + shift * 60;
    const arrivalHour = Math.floor(((arrivalLocalMinutes % 1440) + 1440) % 1440 / 60);
    const arrivalMin = Math.floor(((arrivalLocalMinutes % 1440) + 1440) % 1440 % 60);

    const bodyClockArrivalHour = Math.floor(((departureMinutes + fh * 60) % 1440) / 60);

    const shiftAbs = Math.abs(shift);
    const direction = shift > 0 ? 'east' : shift < 0 ? 'west' : 'same';

    const arrivalInfo = sleep_emoji(arrivalHour);
    const bodyClockInfo = sleep_emoji(bodyClockArrivalHour);

    const tips = [];
    if (shiftAbs >= 5) tips.push('Start adjusting your sleep by 1 hour/day 3 days before departure.');
    if (direction === 'east') tips.push('Go to sleep earlier than usual at your destination.');
    if (direction === 'west') tips.push('Stay up later than usual for the first few nights.');
    if (shiftAbs >= 8) tips.push('Avoid naps longer than 20 minutes on arrival day.');
    tips.push('Drink plenty of water — hydration speeds up circadian adjustment.');
    
    const destName = toTz.split('/').pop()?.replace(/_/g, ' ') || 'destination';
    if (shift > 0) tips.push(`Seek morning sunlight in ${destName} to advance your clock.`);
    else if (shift < 0) tips.push(`Seek evening sunlight at destination to delay your clock.`);

    return {
      shift, shiftAbs, direction,
      arrivalHour, arrivalMin,
      bodyClockArrivalHour,
      arrivalInfo, bodyClockInfo,
      tips, fromOffset, toOffset,
    };
  }, [fromTz, toTz, flightHours, departureTime]);


  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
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
          <div>
            <label className="tv-label" htmlFor="dep-time">Departure Local Time</label>
            <input id="dep-time" type="time" value={departureTime} onChange={(e) => setDepartureTime(e.target.value)} className="tv-input" />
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
          {/* Shift summary */}
          <div className={`rounded-2xl border p-5 ${result.shiftAbs === 0 ? 'border-slate-200 bg-slate-50' : result.shiftAbs <= 3 ? 'border-amber-100 bg-amber-50' : 'border-rose-100 bg-rose-50'}`}>
            <div className="flex items-center gap-3">
              <span className="text-4xl">{result.shiftAbs === 0 ? '✅' : result.shiftAbs <= 3 ? '⚠️' : '🔴'}</span>
              <div>
                <p className="text-lg font-black text-slate-800">
                  {result.shiftAbs === 0 ? 'No Timezone Shift' : `${result.shiftAbs}h Shift ${result.direction === 'east' ? '→ East' : '← West'}`}
                </p>
                <p className="text-sm text-slate-500">
                  {result.shiftAbs === 0
                    ? 'Same timezone — no jet lag!'
                    : result.shiftAbs <= 3
                    ? 'Mild jet lag — adjustment usually takes 2–3 days'
                    : 'Significant jet lag — allow up to 1 day per hour of shift'}
                </p>
              </div>
            </div>
          </div>

          {/* Clock comparison */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold text-slate-400 uppercase">Local Arrival Time</p>
              <p className="mt-1 text-4xl font-black text-slate-800">
                {String(result.arrivalHour).padStart(2, '0')}:{String(result.arrivalMin).padStart(2, '0')}
              </p>
              <div className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold bg-${result.arrivalInfo.color}-100 text-${result.arrivalInfo.color}-700`}>
                {result.arrivalInfo.emoji} {result.arrivalInfo.label}
              </div>
              <p className="mt-1 text-xs text-slate-400">At destination</p>
            </div>

            <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-5">
              <p className="text-xs font-semibold text-indigo-400 uppercase">Your Body Clock Says</p>
              <p className="mt-1 text-4xl font-black text-indigo-700">
                {String(result.bodyClockArrivalHour).padStart(2, '0')}:00
              </p>
              <div className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold bg-${result.bodyClockInfo.color}-100 text-${result.bodyClockInfo.color}-700`}>
                {result.bodyClockInfo.emoji} {result.bodyClockInfo.label}
              </div>
              <p className="mt-1 text-xs text-indigo-400">How your body perceives it</p>
            </div>
          </div>

          {/* Tips */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="mb-3 text-sm font-semibold text-slate-700">✈️ Jet Lag Recovery Tips</p>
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
