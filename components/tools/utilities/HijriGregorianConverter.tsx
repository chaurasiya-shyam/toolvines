'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';

function gregorianToJDN(y: number, m: number, d: number): number {
  const a = Math.floor((14 - m) / 12);
  const y1 = y + 4800 - a;
  const m1 = m + 12 * a - 3;
  return (
    d +
    Math.floor((153 * m1 + 2) / 5) +
    365 * y1 +
    Math.floor(y1 / 4) -
    Math.floor(y1 / 100) +
    Math.floor(y1 / 400) -
    32045
  );
}

function jdnToHijriTabular(jdn: number): { year: number; month: number; day: number } {
  const l = jdn - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  const l1 = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l1) / 5316) * Math.floor((50 * l1) / 17719) +
    Math.floor(l1 / 5670) * Math.floor((43 * l1) / 15238);
  const l2 =
    l1 -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const month = Math.floor((24 * l2) / 709);
  const day = l2 - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;
  return { year, month, day };
}

function hijriToJDNTabular(hy: number, hm: number, hd: number): number {
  return (
    hd +
    Math.ceil(29.5 * (hm - 1)) +
    (hy - 1) * 354 +
    Math.floor((3 + 11 * hy) / 30) +
    1948440 -
    385
  );
}

function jdnToGregorian(jdn: number): { year: number; month: number; day: number } {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);
  return { year, month, day };
}

function getUmmAlQuraParts(dateUtc: Date): { year: number; month: number; day: number } | null {
  try {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
      timeZone: 'UTC',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    });
    const parts = fmt.formatToParts(dateUtc);
    const y = parseInt(parts.find((p) => p.type === 'year')?.value || '', 10);
    const m = parseInt(parts.find((p) => p.type === 'month')?.value || '', 10);
    const d = parseInt(parts.find((p) => p.type === 'day')?.value || '', 10);
    if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d) || y < 1) return null;
    return { year: y, month: m, day: d };
  } catch {
    return null;
  }
}

const HIJRI_MONTHS = [
  'Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani",
  'Jumada al-Awwal', 'Jumada al-Thani', 'Rajab', "Sha'ban",
  'Ramadan', 'Shawwal', "Dhu al-Qi'dah", 'Dhu al-Hijjah',
];
const GREG_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function toLocalDateValue(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export default function HijriGregorianConverter() {
  const [mode, setMode] = useState<'greg-to-hijri' | 'hijri-to-greg'>('greg-to-hijri');
  const [calendarMethod, setCalendarMethod] = useState<'umalqura' | 'tabular'>('umalqura');
  const [moonOffset, setMoonOffset] = useState<number>(0);
  const [gregDate, setGregDate] = useState(() => toLocalDateValue(new Date()));
  const [hYear, setHYear] = useState('1447');
  const [hMonth, setHMonth] = useState('9');
  const [hDay, setHDay] = useState('1');

  const gregState = useMemo(() => {
    if (!gregDate) return { error: 'Select a valid Gregorian date.' };
    const [y, m, d] = gregDate.split('-').map(Number);
    if (!y || !m || !d) return { error: 'Invalid Gregorian date string.' };
    const utcDate = new Date(Date.UTC(y, m - 1, d + moonOffset));
    const jdn = gregorianToJDN(y, m, d) + moonOffset;
    if (jdn < 1948440) {
      return { error: 'Date precedes the Islamic Hijri epoch (16 July 622 CE / 1 Muharram 1 AH).' };
    }
    const umalqura = calendarMethod === 'umalqura' ? getUmmAlQuraParts(utcDate) : null;
    const h = umalqura || jdnToHijriTabular(jdn);
    const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
    return { hijri: h, weekday, usedUmmAlQura: Boolean(umalqura) };
  }, [gregDate, calendarMethod, moonOffset]);

  const hijriState = useMemo(() => {
    const hy = parseInt(hYear, 10);
    const hm = parseInt(hMonth, 10);
    const hd = parseInt(hDay, 10);
    if (isNaN(hy) || isNaN(hm) || isNaN(hd)) return { error: 'Enter valid numeric Hijri Day, Month, and Year.' };
    if (hy < 1 || hy > 3000) return { error: 'Hijri year must be between 1 and 3000 AH.' };
    if (hm < 1 || hm > 12) return { error: 'Hijri month must be 1–12.' };
    if (hd < 1 || hd > 30) return { error: 'Hijri day must be 1–30 (lunar months never exceed 30 days).' };

    const jdn = hijriToJDNTabular(hy, hm, hd) + moonOffset;
    const greg = jdnToGregorian(jdn);
    const weekday = WEEKDAYS[new Date(Date.UTC(greg.year, greg.month - 1, greg.day)).getUTCDay()];
    return { greg, weekday };
  }, [hYear, hMonth, hDay, moonOffset]);

  const copyGreg =
    gregState.hijri
      ? `${gregState.hijri.day} ${HIJRI_MONTHS[gregState.hijri.month - 1]} ${gregState.hijri.year} AH (${gregState.weekday})`
      : '';
  const copyHijri =
    hijriState.greg
      ? `${hijriState.greg.day} ${GREG_MONTHS[hijriState.greg.month - 1]} ${hijriState.greg.year} (${hijriState.weekday})`
      : '';

  return (
    <div className="space-y-4">
      <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40">
        {(['greg-to-hijri', 'hijri-to-greg'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`flex-1 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
              mode === m ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {m === 'greg-to-hijri' ? 'Gregorian → Hijri' : 'Hijri → Gregorian'}
          </button>
        ))}
      </div>

      {/* Calendar Options Bar */}
      <div className="grid gap-3 sm:grid-cols-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <label htmlFor="hijri-method" className="tv-label text-xs">Calendar Algorithm</label>
          <select
            id="hijri-method"
            value={calendarMethod}
            onChange={(e) => setCalendarMethod(e.target.value as 'umalqura' | 'tabular')}
            className="tv-input text-xs"
          >
            <option value="umalqura">Umm al-Qura (Saudi Civil Standard)</option>
            <option value="tabular">Tabular Islamic (Civil Algorithm)</option>
          </select>
        </div>
        <div>
          <label htmlFor="moon-offset" className="tv-label text-xs">Moon Sighting Adjustment (Days)</label>
          <select
            id="moon-offset"
            value={moonOffset}
            onChange={(e) => setMoonOffset(Number(e.target.value))}
            className="tv-input text-xs"
          >
            {[-2, -1, 0, 1, 2].map((o) => (
              <option key={o} value={o}>{o === 0 ? '0 days (Exact)' : `${o > 0 ? `+${o}` : o} day${Math.abs(o) === 1 ? '' : 's'}`}</option>
            ))}
          </select>
        </div>
      </div>

      {mode === 'greg-to-hijri' ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <label className="tv-label mb-0" htmlFor="greg-date-input">Gregorian Date</label>
            <button
              type="button"
              onClick={() => setGregDate(toLocalDateValue(new Date()))}
              className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer dark:text-indigo-400"
            >
              Today
            </button>
          </div>
          <input id="greg-date-input" type="date" value={gregDate} onChange={(e) => setGregDate(e.target.value)} className="tv-input" />

          {gregState.error ? (
            <StatusBadge type="error">{gregState.error}</StatusBadge>
          ) : gregState.hijri ? (
            <div className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 to-emerald-50 p-6 dark:border-teal-900 dark:from-teal-950/40 dark:to-emerald-950/40">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-teal-600 uppercase tracking-wide dark:text-teal-400">Hijri Date ({gregState.usedUmmAlQura ? 'Umm al-Qura' : 'Tabular'})</p>
                <span className="text-xs font-bold text-teal-700 bg-white/80 rounded-full px-2.5 py-0.5 dark:bg-slate-900 dark:text-teal-300">{gregState.weekday}</span>
              </div>
              <p className="mt-2 text-3xl sm:text-4xl font-bold text-teal-700 dark:text-teal-300">
                {gregState.hijri.day} {HIJRI_MONTHS[gregState.hijri.month - 1]}
              </p>
              <p className="mt-1 text-xl font-bold text-teal-600 dark:text-teal-400">{gregState.hijri.year} AH</p>
              <p className="mt-1 text-sm text-teal-500">
                {pad2(gregState.hijri.day)}/{pad2(gregState.hijri.month)}/{gregState.hijri.year}
              </p>
              <div className="mt-3"><CopyBtn value={copyGreg} /></div>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="tv-label mb-0">Hijri Date Input</p>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: '1 Muharram', m: '1', d: '1' },
                { label: '1 Ramadan', m: '9', d: '1' },
                { label: 'Eid al-Fitr', m: '10', d: '1' },
                { label: 'Eid al-Adha', m: '12', d: '10' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setHMonth(preset.m);
                    setHDay(preset.d);
                  }}
                  className="rounded-lg border border-indigo-100 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="tv-label" htmlFor="h-day">Day</label>
              <input id="h-day" type="number" min="1" max="30" value={hDay} onChange={(e) => setHDay(e.target.value)} className="tv-input" placeholder="1–30" />
            </div>
            <div>
              <label className="tv-label" htmlFor="h-month">Month</label>
              <select id="h-month" value={hMonth} onChange={(e) => setHMonth(e.target.value)} className="tv-input">
                {HIJRI_MONTHS.map((name, i) => (
                  <option key={i} value={i + 1}>{i + 1}. {name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="tv-label" htmlFor="h-year">Year (AH)</label>
              <input id="h-year" type="number" min="1" max="3000" value={hYear} onChange={(e) => setHYear(e.target.value)} className="tv-input" placeholder="1447" />
            </div>
          </div>

          {hijriState.error ? (
            <StatusBadge type="error">{hijriState.error}</StatusBadge>
          ) : hijriState.greg ? (
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-indigo-500 uppercase tracking-wide">Gregorian Date</p>
                <span className="text-xs font-bold text-indigo-700 bg-white/80 rounded-full px-2.5 py-0.5 dark:text-indigo-300 dark:bg-slate-900">{hijriState.weekday}</span>
              </div>
              <p className="mt-2 text-3xl sm:text-4xl font-bold text-indigo-700 dark:text-indigo-300">
                {hijriState.greg.day} {GREG_MONTHS[hijriState.greg.month - 1]}
              </p>
              <p className="mt-1 text-xl font-bold text-indigo-600 dark:text-indigo-400">{hijriState.greg.year}</p>
              <p className="mt-1 text-sm text-indigo-500">
                {pad2(hijriState.greg.year)}-{pad2(hijriState.greg.month)}-{pad2(hijriState.greg.day)}
              </p>
              <div className="mt-3"><CopyBtn value={copyHijri} /></div>
            </div>
          ) : null}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
        Lunar months start at evening crescent sighting and can vary by ±1–2 days locally — use the <strong>Moon Sighting Adjustment</strong> selector above to match regional announcements.
      </div>
    </div>
  );
}
