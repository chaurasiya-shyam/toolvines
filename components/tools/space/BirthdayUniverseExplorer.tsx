'use client';

import { dayString } from '@/lib/today';
import { useState } from 'react';
import { CARD, Fact } from '@/components/maps/PlacePicker';
import { PLANETS } from '@/lib/astro/planets';
import { moonAge, moonName } from '@/lib/astro/sun';
import { useNow } from '@/lib/hooks/useNow';

const DAY = 86_400_000;
const MOON = ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'];

export default function BirthdayUniverseExplorer() {
  const now = useNow(60_000);
  const [birthday, setBirthday] = useState('2000-01-01');
  const born = Date.parse(`${birthday}T12:00:00Z`);
  const days = now && Number.isFinite(born) ? Math.floor((now.getTime() - born) / DAY) : NaN;
  const ready = days >= 0 && days < 47_500;
  const phase = Number.isFinite(born) ? moonAge(new Date(born)) : 0;
  const showDate = (time: number) => new Date(time).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

  return (
    <div className="grid min-w-0 gap-4">
      <div className={CARD}>
        <label className="grid gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100 sm:max-w-xs">
          Your date of birth
          <input
            type="date" value={birthday} min="1900-01-01" max={now ? dayString(now) : undefined} onChange={(e) => setBirthday(e.target.value)}
            className="h-12 rounded-xl border border-slate-300 bg-white px-3 text-lg font-normal dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </label>
        {ready ? (
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Fact label="Days you have lived" value={days.toLocaleString('en-IN')} />
            <Fact label="Trips around the Sun" value={(days / 365.256).toFixed(2)} />
            <Fact label="Distance travelled around the Sun" value={`${((days * 2.573) / 1000).toFixed(1)} billion km`} />
            <Fact label="Moon on the day you were born" value={`${MOON[Math.round(phase * 8) % 8]} ${moonName(phase)}`} />
          </div>
        ) : <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{now ? 'Enter a date between 1900 and today.' : 'Working it out…'}</p>}
      </div>

      {ready ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Your age on each planet">
          {PLANETS.map((planet) => {
            const age = days / planet.yearDays;
            const next = born + Math.ceil(age + 1e-9) * planet.yearDays * DAY;
            return (
              <li key={planet.id} className={CARD}>
                <p className="flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-white"><span aria-hidden className="h-5 w-5 rounded-full" style={{ background: planet.color }} />{planet.name}</p>
                <p className="mt-2 text-3xl font-bold tabular-nums text-slate-900 dark:text-white">{age < 10 ? age.toFixed(2) : age.toFixed(1)}</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">years old</p>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Next birthday there: {showDate(next)}</p>
              </li>
            );
          })}
        </ul>
      ) : null}
      <p className="text-sm text-slate-600 dark:text-slate-300">A year is one trip around the Sun. Mercury needs 88 days, Neptune about 165 of our years.</p>
    </div>
  );
}
