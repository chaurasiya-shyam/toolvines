'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

// Gregorian → Julian Day Number
function gregorianToJDN(y: number, m: number, d: number): number {
  const a = Math.floor((14 - m) / 12);
  const y1 = y + 4800 - a;
  const m1 = m + 12 * a - 3;
  return d + Math.floor((153 * m1 + 2) / 5) + 365 * y1 + Math.floor(y1 / 4) - Math.floor(y1 / 100) + Math.floor(y1 / 400) - 32045;
}

// Julian Day Number → Hijri (tabular calendar)
function jdnToHijri(jdn: number): { year: number; month: number; day: number } {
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

// Hijri → Julian Day Number
function hijriToJDN(hy: number, hm: number, hd: number): number {
  return (
    hd +
    Math.ceil(29.5 * (hm - 1)) +
    (hy - 1) * 354 +
    Math.floor((3 + 11 * hy) / 30) +
    1948440 -
    385
  );
}

// Julian Day Number → Gregorian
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

const HIJRI_MONTHS = [
  'Muharram', 'Safar', "Rabi' al-Awwal", "Rabi' al-Thani",
  'Jumada al-Awwal', 'Jumada al-Thani', 'Rajab', "Sha'ban",
  'Ramadan', 'Shawwal', "Dhu al-Qi'dah", 'Dhu al-Hijjah',
];
const GREG_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function pad2(n: number) { return String(n).padStart(2, '0'); }

function toLocalDateValue(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export default function HijriGregorianConverter() {
  const [mode, setMode] = useState<'greg-to-hijri' | 'hijri-to-greg'>('greg-to-hijri');
  const [gregDate, setGregDate] = useState(toLocalDateValue(new Date()));
  const [hYear, setHYear] = useState('1446');
  const [hMonth, setHMonth] = useState('1');
  const [hDay, setHDay] = useState('1');

  const gregToHijriResult = useMemo(() => {
    if (!gregDate) return null;
    const [y, m, d] = gregDate.split('-').map(Number);
    if (!y || !m || !d) return null;
    try {
      const jdn = gregorianToJDN(y, m, d);
      const h = jdnToHijri(jdn);
      if (h.year < 1 || h.month < 1 || h.day < 1) return null;
      return h;
    } catch { return null; }
  }, [gregDate]);

  const hijriToGregResult = useMemo(() => {
    const hy = parseInt(hYear, 10);
    const hm = parseInt(hMonth, 10);
    const hd = parseInt(hDay, 10);
    if (isNaN(hy) || isNaN(hm) || isNaN(hd)) return null;
    if (hy < 1 || hm < 1 || hm > 12 || hd < 1 || hd > 30) return null;
    try {
      const jdn = hijriToJDN(hy, hm, hd);
      return jdnToGregorian(jdn);
    } catch { return null; }
  }, [hYear, hMonth, hDay]);

  const copyGreg = gregToHijriResult
    ? `${gregToHijriResult.day} ${HIJRI_MONTHS[gregToHijriResult.month - 1]} ${gregToHijriResult.year} AH`
    : '';
  const copyHijri = hijriToGregResult
    ? `${hijriToGregResult.day} ${GREG_MONTHS[hijriToGregResult.month - 1]} ${hijriToGregResult.year}`
    : '';

  return (
    <div className="space-y-4">
      {/* Mode toggle */}
      <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
        {(['greg-to-hijri', 'hijri-to-greg'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`flex-1 py-2.5 text-sm font-semibold transition-all ${
              mode === m ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {m === 'greg-to-hijri' ? '📅 Gregorian → Hijri' : '🌙 Hijri → Gregorian'}
          </button>
        ))}
      </div>

      {mode === 'greg-to-hijri' ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <label className="tv-label" htmlFor="greg-date-input">Gregorian Date</label>
          <input
            id="greg-date-input"
            type="date"
            value={gregDate}
            onChange={(e) => setGregDate(e.target.value)}
            className="tv-input"
          />
          {gregToHijriResult && (
            <div className="mt-5 rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50 to-emerald-50 p-6">
              <p className="text-xs font-medium text-teal-600 uppercase tracking-wide">Hijri Date</p>
              <p className="mt-2 text-4xl font-black text-teal-700">
                {gregToHijriResult.day} {HIJRI_MONTHS[gregToHijriResult.month - 1]}
              </p>
              <p className="mt-1 text-xl font-bold text-teal-600">{gregToHijriResult.year} AH</p>
              <p className="mt-1 text-sm text-teal-500">
                {pad2(gregToHijriResult.day)}/{pad2(gregToHijriResult.month)}/{gregToHijriResult.year}
              </p>
              <div className="mt-3"><CopyBtn value={copyGreg} /></div>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="mb-3 tv-label">Hijri Date</p>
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
              <input id="h-year" type="number" min="1" value={hYear} onChange={(e) => setHYear(e.target.value)} className="tv-input" placeholder="1446" />
            </div>
          </div>
          {hijriToGregResult && (
            <div className="mt-5 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6">
              <p className="text-xs font-medium text-indigo-500 uppercase tracking-wide">Gregorian Date</p>
              <p className="mt-2 text-4xl font-black text-indigo-700">
                {hijriToGregResult.day} {GREG_MONTHS[hijriToGregResult.month - 1]}
              </p>
              <p className="mt-1 text-xl font-bold text-indigo-600">{hijriToGregResult.year}</p>
              <p className="mt-1 text-sm text-indigo-400">
                {pad2(hijriToGregResult.year)}-{pad2(hijriToGregResult.month)}-{pad2(hijriToGregResult.day)}
              </p>
              <div className="mt-3"><CopyBtn value={copyHijri} /></div>
            </div>
          )}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
        Uses the <strong>Tabular Islamic Calendar</strong> (civil) algorithm via Julian Day Number — runs entirely in your browser with no external API.
      </div>
    </div>
  );
}
