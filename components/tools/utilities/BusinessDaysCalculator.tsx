'use client';

import { useCallback, useState } from 'react';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { trackError } from '@/lib/analytics/tool-events';

const SUPPORTED_COUNTRIES = [
  { code: 'US', name: 'United States' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'CA', name: 'Canada' },
  { code: 'AU', name: 'Australia' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'IN', name: 'India' },
  { code: 'JP', name: 'Japan' },
  { code: 'SG', name: 'Singapore' },
  { code: 'NZ', name: 'New Zealand' },
  { code: 'ZA', name: 'South Africa' },
  { code: 'BR', name: 'Brazil' },
  { code: 'MX', name: 'Mexico' },
  { code: 'ES', name: 'Spain' },
  { code: 'IT', name: 'Italy' },
  { code: 'NL', name: 'Netherlands' },
  { code: 'SE', name: 'Sweden' },
  { code: 'NO', name: 'Norway' },
  { code: 'DK', name: 'Denmark' },
  { code: 'PL', name: 'Poland' },
  { code: 'IL', name: 'Israel' },
  { code: 'EG', name: 'Egypt' },
  { code: 'SA', name: 'Saudi Arabia' },
  { code: 'AE', name: 'United Arab Emirates' },
];

const WEEKEND_REGISTRY: Record<string, number[]> = {
  IL: [5, 6], // Friday, Saturday
  EG: [5, 6], // Friday, Saturday
  SA: [5, 6], // Friday, Saturday
};

const INDIAN_HOLIDAY_REGISTRY: Record<number, { date: string; name: string }[]> = {
  2024: [
    { date: '2024-01-26', name: 'Republic Day' },
    { date: '2024-03-08', name: 'Maha Shivratri' },
    { date: '2024-03-25', name: 'Holi' },
    { date: '2024-03-29', name: 'Good Friday' },
    { date: '2024-04-11', name: 'Eid-ul-Fitr' },
    { date: '2024-04-21', name: 'Mahavir Jayanti' },
    { date: '2024-05-23', name: 'Buddha Purnima' },
    { date: '2024-06-17', name: 'Eid-ul-Zuha (Bakrid)' },
    { date: '2024-07-17', name: 'Muharram' },
    { date: '2024-08-15', name: 'Independence Day' },
    { date: '2024-08-26', name: 'Janmashtami' },
    { date: '2024-09-16', name: 'Milad-un-Nabi (Eid-e-Milad)' },
    { date: '2024-10-02', name: 'Mahatma Gandhi Birthday' },
    { date: '2024-10-12', name: 'Dussehra' },
    { date: '2024-10-31', name: 'Diwali (Deepavali)' },
    { date: '2024-11-15', name: 'Guru Nanak Birthday' },
    { date: '2024-12-25', name: 'Christmas Day' },
  ],
  2025: [
    { date: '2025-01-26', name: 'Republic Day' },
    { date: '2025-02-26', name: 'Maha Shivaratri' },
    { date: '2025-03-14', name: 'Holi' },
    { date: '2025-03-31', name: 'Id-ul-Fitr' },
    { date: '2025-04-10', name: 'Mahavir Jayanti' },
    { date: '2025-04-18', name: 'Good Friday' },
    { date: '2025-05-12', name: 'Buddha Purnima' },
    { date: '2025-06-07', name: 'Id-ul-Zuha (Bakrid)' },
    { date: '2025-07-06', name: 'Muharram' },
    { date: '2025-08-15', name: 'Independence Day' },
    { date: '2025-08-16', name: 'Janmashtami' },
    { date: '2025-08-27', name: 'Ganesh Chaturthi' },
    { date: '2025-09-05', name: 'Milad-un-Nabi (Id-e-Milad)' },
    { date: '2025-10-02', name: 'Mahatma Gandhi Birthday / Dussehra' },
    { date: '2025-10-20', name: 'Diwali (Deepavali)' },
    { date: '2025-11-05', name: 'Guru Nanak Birthday' },
    { date: '2025-12-25', name: 'Christmas Day' },
  ],
  2026: [
    { date: '2026-01-26', name: 'Republic Day' },
    { date: '2026-03-04', name: 'Holi' },
    { date: '2026-03-21', name: 'Id-ul-Fitr' },
    { date: '2026-03-26', name: 'Ram Navami' },
    { date: '2026-03-31', name: 'Mahavir Jayanti' },
    { date: '2026-04-03', name: 'Good Friday' },
    { date: '2026-05-01', name: 'Buddha Purnima' },
    { date: '2026-05-27', name: 'Id-ul-Zuha (Bakrid)' },
    { date: '2026-06-26', name: 'Muharram' },
    { date: '2026-08-15', name: 'Independence Day' },
    { date: '2026-08-26', name: 'Id-e-Milad' },
    { date: '2026-09-04', name: 'Janmashtami' },
    { date: '2026-10-02', name: 'Mahatma Gandhi Birthday' },
    { date: '2026-10-20', name: 'Dussehra' },
    { date: '2026-11-08', name: 'Diwali (Deepavali)' },
    { date: '2026-11-24', name: 'Guru Nanak Birthday' },
    { date: '2026-12-25', name: 'Christmas Day' },
  ],
  2027: [
    { date: '2027-01-26', name: 'Republic Day' },
    { date: '2027-03-06', name: 'Maha Shivaratri' },
    { date: '2027-03-10', name: 'Id-ul-Fitr' },
    { date: '2027-03-22', name: 'Holi' },
    { date: '2027-03-26', name: 'Good Friday' },
    { date: '2027-04-15', name: 'Rama Navami' },
    { date: '2027-05-17', name: 'Bakrid (Eid-ul-Adha)' },
    { date: '2027-06-16', name: 'Muharram' },
    { date: '2027-08-15', name: 'Independence Day' },
    { date: '2027-08-25', name: 'Janmashtami' },
    { date: '2027-10-02', name: 'Mahatma Gandhi Birthday' },
    { date: '2027-10-09', name: 'Dussehra' },
    { date: '2027-10-29', name: 'Diwali (Deepavali)' },
    { date: '2027-11-14', name: 'Guru Nanak Birthday' },
    { date: '2027-12-25', name: 'Christmas Day' },
  ],
  2028: [
    { date: '2028-01-26', name: 'Republic Day' },
    { date: '2028-02-23', name: 'Maha Shivaratri' },
    { date: '2028-02-27', name: 'Id-ul-Fitr' },
    { date: '2028-03-11', name: 'Holi' },
    { date: '2028-04-03', name: 'Rama Navami' },
    { date: '2028-04-14', name: 'Good Friday' },
    { date: '2028-05-06', name: 'Bakrid (Eid-ul-Adha)' },
    { date: '2028-06-04', name: 'Muharram' },
    { date: '2028-08-13', name: 'Janmashtami' },
    { date: '2028-08-15', name: 'Independence Day' },
    { date: '2028-10-02', name: 'Mahatma Gandhi Birthday' },
    { date: '2028-09-28', name: 'Dussehra' },
    { date: '2028-10-18', name: 'Diwali (Deepavali)' },
    { date: '2028-11-02', name: 'Guru Nanak Birthday' },
    { date: '2028-12-25', name: 'Christmas Day' },
  ]
};

function getWeekendDays(countryCode: string): number[] {
  return WEEKEND_REGISTRY[countryCode] || [0, 6]; // Default to Sunday (0) and Saturday (6)
}

function toLocalDateValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function toUtcDateValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

interface HolidayDate {
  date: string;
  name: string;
}

export default function BusinessDaysCalculator() {
  const today = new Date();
  const [startDate, setStartDate] = useState(toLocalDateValue(today));
  const [endDate, setEndDate] = useState(toLocalDateValue(new Date(today.getTime() + 30 * 86400000)));
  const [country, setCountry] = useState(() => {
    if (typeof window === 'undefined') return 'US';
    try {
      const locale = navigator.language;
      const parsedCountry = locale.split('-')[1]?.toUpperCase();
      if (parsedCountry && SUPPORTED_COUNTRIES.some((c) => c.code === parsedCountry)) {
        return parsedCountry;
      }
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      if (tz.includes('Kolkata')) return 'IN';
      if (tz.includes('London')) return 'GB';
      if (tz.includes('Sydney')) return 'AU';
      if (tz.includes('Singapore')) return 'SG';
      if (tz.includes('Jerusalem') || tz.includes('Tel_Aviv')) return 'IL';
      if (tz.includes('Riyadh')) return 'SA';
      if (tz.includes('Cairo')) return 'EG';
      if (tz.includes('Dubai')) return 'AE';
    } catch {}
    return 'US';
  });
  const [excludeHolidays, setExcludeHolidays] = useState(true);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ businessDays: number; totalDays: number; holidays: HolidayDate[]; weekends: number } | null>(null);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');

  const calculate = useCallback(async () => {
    setError('');
    setWarning('');
    setResult(null);
    if (!startDate) {
      setError('Start date required: The start date field is empty. Please select a valid start date using the calendar input.');
      return;
    }
    if (!endDate) {
      setError('End date required: The end date field is empty. Please select a valid end date using the calendar input.');
      return;
    }
    const s = new Date(startDate + 'T00:00:00Z');
    const e = new Date(endDate + 'T00:00:00Z');
    if (!isFinite(s.getTime()) || !isFinite(e.getTime())) {
      setError('Invalid date formatting: The entered dates are not recognized. Please check standard date inputs.');
      return;
    }
    if (s > e) {
      setError('Invalid date range: The selected end date occurs before the start date. Please choose an end date that is equal to or after the start date.');
      return;
    }

    let holidays: HolidayDate[] = [];
    if (excludeHolidays) {
      setLoading(true);
      try {
        const years = new Set([s.getUTCFullYear(), e.getUTCFullYear()]);
        let apiFailed = false;
        const results = await Promise.all(
          [...years].map(async (y) => {
            const cacheKey = `tv_holidays_${country}_${y}`;
            if (typeof window !== 'undefined') {
              try {
                const cached = localStorage.getItem(cacheKey);
                if (cached) {
                  const { data, timestamp } = JSON.parse(cached);
                  if (Date.now() - timestamp < 2592000000) { // 30 days
                    return data;
                  }
                }
              } catch (e) {
                console.warn('Failed to parse cached holidays', e);
              }
            }

            // Check local fallback registry if country is IN
            if (country === 'IN' && INDIAN_HOLIDAY_REGISTRY[y]) {
              const localHolidays = INDIAN_HOLIDAY_REGISTRY[y];
              if (typeof window !== 'undefined') {
                localStorage.setItem(cacheKey, JSON.stringify({ data: localHolidays, timestamp: Date.now() }));
              }
              return localHolidays;
            }

            // Try Nager.Date API
            try {
              const r = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${y}/${country}`);
              if (r.ok) {
                const text = await r.text();
                if (text && text.trim()) {
                  const data = JSON.parse(text);
                  const mapped = data.map((h: { date: string; name: string }) => ({
                    date: h.date,
                    name: h.name,
                  }));
                  if (typeof window !== 'undefined') {
                    localStorage.setItem(cacheKey, JSON.stringify({ data: mapped, timestamp: Date.now() }));
                  }
                  return mapped;
                }
              }
            } catch (err) {
              console.warn('Nager.Date fetch failed, trying Open Holidays API...', err);
            }

            // Try Open Holidays API
            try {
              const fallbackUrl = `https://openholidaysapi.org/PublicHolidays?countryIsoCode=${country}&validFrom=${y}-01-01&validTo=${y}-12-31`;
              const r = await fetch(fallbackUrl);
              if (r.ok) {
                const text = await r.text();
                if (text && text.trim()) {
                  const data = JSON.parse(text);
                  const mapped = data.map((h: any) => ({
                    date: h.startDate,
                    name: h.name?.[0]?.text || h.name || 'Public Holiday',
                  }));
                  if (typeof window !== 'undefined') {
                    localStorage.setItem(cacheKey, JSON.stringify({ data: mapped, timestamp: Date.now() }));
                  }
                  return mapped;
                }
              }
            } catch (err) {
              console.warn('Open Holidays API fetch failed', err);
            }

            // Fallback to expired cache
            if (typeof window !== 'undefined') {
              try {
                const cached = localStorage.getItem(cacheKey);
                if (cached) {
                  const { data } = JSON.parse(cached);
                  return data;
                }
              } catch (e) {}
            }

            // If everything fails, track error and return empty array
            apiFailed = true;
            trackError('business-days-calculator', `Failed to fetch holidays for ${country} in ${y}`);
            return [];
          }),
        );
        holidays = results.flat();
        if (apiFailed) {
          setWarning('Public holiday data is unavailable for the selected country. Calculation is based on weekends only.');
        }
      } catch (err: any) {
        setError(`Failed to fetch public holidays: ${err?.message || 'Network error'}. Business days calculated excluding weekends only.`);
        holidays = [];
      } finally {
        setLoading(false);
      }
    }

    const holidaySet = new Set(holidays.map((h) => h.date));
    let businessDays = 0;
    let weekends = 0;
    const appliedHolidays: HolidayDate[] = [];

    const cur = new Date(s);
    const weekendDaysList = getWeekendDays(country);
    while (cur <= e) {
      const day = cur.getUTCDay();
      const dateStr = toUtcDateValue(cur);
      const isWeekend = weekendDaysList.includes(day);
      const isHoliday = holidaySet.has(dateStr);
      if (isWeekend) {
        weekends++;
      } else if (isHoliday) {
        const h = holidays.find((h) => h.date === dateStr);
        if (h) appliedHolidays.push(h);
      } else {
        businessDays++;
      }
      cur.setUTCDate(cur.getUTCDate() + 1);
    }

    const totalDays = Math.round((e.getTime() - s.getTime()) / 86400000) + 1;
    setResult({ businessDays, totalDays, holidays: appliedHolidays, weekends });
  }, [startDate, endDate, country, excludeHolidays]);

  const copyText = result
    ? `${result.businessDays} business days (${startDate} to ${endDate}, ${country}${excludeHolidays ? ', excl. holidays' : ''})`
    : '';

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="tv-label" htmlFor="biz-start">Start Date</label>
            <input id="biz-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="tv-input" />
          </div>
          <div>
            <label className="tv-label" htmlFor="biz-end">End Date</label>
            <input id="biz-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="tv-input" />
          </div>
        </div>

        <div className="mt-4">
          <label className="tv-label" htmlFor="country-select">Country (for public holidays)</label>
          <select id="country-select" value={country} onChange={(e) => setCountry(e.target.value)} className="tv-input">
            {SUPPORTED_COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <input
            id="exclude-holidays"
            type="checkbox"
            checked={excludeHolidays}
            onChange={(e) => setExcludeHolidays(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 dark:border-slate-700 dark:text-indigo-400"
          />
          <label htmlFor="exclude-holidays" className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Exclude public holidays (via date.nager.at — free API)
          </label>
        </div>

        <div className="mt-4">
          <ActionBtn variant="primary" onClick={calculate} loading={loading}>
            Calculate Business Days
          </ActionBtn>
        </div>

        {warning && <div className="mt-4"><StatusBadge type="info">{warning}</StatusBadge></div>}
        {error && <div className="mt-4"><StatusBadge type="error">{error}</StatusBadge></div>}
      </div>

      {result && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Business Days', value: result.businessDays, color: 'emerald' },
              { label: 'Total Days', value: result.totalDays, color: 'indigo' },
              { label: 'Weekends', value: result.weekends, color: 'amber' },
              { label: 'Holidays Excl.', value: result.holidays.length, color: 'rose' },
            ].map((s) => (
              <div key={s.label} className={`rounded-xl border p-4 text-center bg-${s.color}-50 border-${s.color}-100`}>
                <p className={`text-3xl font-bold text-${s.color}-700`}>{s.value}</p>
                <p className={`mt-1 text-xs font-medium text-${s.color}-500`}>{s.label}</p>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <CopyBtn value={copyText} />
          </div>

          {result.holidays.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <p className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">Excluded Public Holidays ({result.holidays.length})</p>
              <div className="max-h-48 space-y-1 overflow-y-auto">
                {result.holidays.map((h) => (
                  <div key={h.date} className="flex items-center justify-between rounded-lg bg-rose-50 px-3 py-1.5 dark:bg-rose-950/40">
                    <span className="text-xs font-semibold text-rose-700 dark:text-rose-300">{h.date}</span>
                    <span className="text-xs text-rose-500">{h.name}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
        Holiday data powered by <strong>date.nager.at</strong> — 100% free, no API key required. Supports 100+ countries.
      </div>
    </div>
  );
}
