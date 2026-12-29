'use client';

import { useState } from 'react';
import { CARD, Fact } from '@/components/maps/PlacePicker';
import { useNow } from '@/lib/hooks/useNow';

/** United Nations, World Population Prospects 2024, medium estimate. */
const BASE = Date.UTC(2026, 6, 1);
const BASE_PEOPLE = 8_300_700_000;
const YEAR = 365.25 * 86_400_000;
const BIRTHS = 132_500_000;
const DEATHS = 63_400_000;
const HISTORY: [number, number][] = [
  [1930, 2.07], [1940, 2.3], [1950, 2.49], [1960, 3.02], [1970, 3.69], [1980, 4.45], [1990, 5.33], [2000, 6.17], [2010, 7.02], [2020, 7.89], [2026, 8.3],
];
const COUNTRIES: [string, number][] = [
  ['India', 1463.9], ['China', 1416.1], ['United States', 347.3], ['Indonesia', 285.7], ['Pakistan', 255.2], ['Nigeria', 237.5], ['Brazil', 212.8], ['Bangladesh', 175.7], ['Russia', 144.0], ['Ethiopia', 135.5],
];

const whole = (n: number) => Math.round(n).toLocaleString('en-US');
function peopleIn(year: number): number {
  const next = HISTORY.findIndex(([y]) => y >= year);
  if (next <= 0) return HISTORY[0][1];
  const [y0, p0] = HISTORY[next - 1];
  const [y1, p1] = HISTORY[next];
  return p0 * (p1 / p0) ** ((year - y0) / (y1 - y0));
}

export default function WorldPopulationSimulator() {
  const now = useNow(250);
  const [opened, setOpened] = useState<number | null>(null);
  const [born, setBorn] = useState(1995);
  if (now && opened === null) setOpened(now.getTime());

  const at = now?.getTime() ?? 0;
  const people = BASE_PEOPLE + ((BIRTHS - DEATHS) * (at - BASE)) / YEAR;
  const today = now ? (at - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / YEAR : 0;
  const here = now && opened ? (at - opened) / YEAR : 0;
  const then = peopleIn(born);

  return (
    <div className="grid min-w-0 gap-4">
      <section className={`${CARD} text-center`} aria-label="World population now">
        <p className="text-base text-slate-600 dark:text-slate-300">People on Earth right now</p>
        <p className="mt-1 text-4xl font-bold tabular-nums tracking-tight text-indigo-700 dark:text-indigo-300 sm:text-6xl" suppressHydrationWarning>{now ? whole(people) : '8.3 billion'}</p>
        <div className="mt-4 grid grid-cols-2 gap-2 text-left sm:grid-cols-4">
          <Fact label="Born today" value={whole(BIRTHS * today)} />
          <Fact label="Died today" value={whole(DEATHS * today)} />
          <Fact label="Growth today" value={`+${whole((BIRTHS - DEATHS) * today)}`} />
          <Fact label="Born since you opened this" value={whole(BIRTHS * here)} />
        </div>
      </section>

      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <section className={CARD}>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">How the world grew since you were born</h3>
          <label className="mt-3 flex items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-200">
            Birth year
            <input type="range" min={1930} max={2026} value={born} onChange={(e) => setBorn(Number(e.target.value))} className="h-6 min-w-0 flex-1 accent-indigo-600" />
            <span className="w-12 text-right text-lg font-bold tabular-nums">{born}</span>
          </label>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Fact label={`People in ${born}`} value={`${then.toFixed(1)} billion`} />
            <Fact label="Since then" value={`${(8.3 / then).toFixed(1)} times`} note={`${(8.3 - then).toFixed(1)} billion more people`} />
          </div>
          <div className="mt-4 flex h-32 items-end gap-1.5" role="img" aria-label="World population from 2.1 billion in 1930 to 8.3 billion in 2026">
            {HISTORY.map(([year, billions]) => (
              <div key={year} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                <div className={`w-full rounded-t ${year <= born ? 'bg-slate-300 dark:bg-slate-600' : 'bg-indigo-600'}`} style={{ height: `${billions * 12}px` }} />
                <span className="text-xs tabular-nums text-slate-500 dark:text-slate-400">{`’${String(year).slice(2)}`}</span>
              </div>
            ))}
          </div>
        </section>

        <section className={CARD}>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">Ten largest countries</h3>
          <ol className="mt-3 grid gap-2.5">
            {COUNTRIES.map(([name, millions]) => (
              <li key={name} className="text-sm">
                <div className="flex justify-between gap-3 text-slate-800 dark:text-slate-100"><span>{name}</span><span className="tabular-nums">{millions >= 1000 ? `${(millions / 1000).toFixed(2)} billion` : `${Math.round(millions)} million`}</span></div>
                <div className="mt-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-2 rounded-full bg-indigo-600" style={{ width: `${(millions / COUNTRIES[0][1]) * 100}%` }} /></div>
              </li>
            ))}
          </ol>
        </section>
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-300">
        Nobody counts every person each second. These numbers run from the United Nations estimate (World Population Prospects 2024); country figures are for 2025.
      </p>
    </div>
  );
}
