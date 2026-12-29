'use client';

import { useMemo, useState } from 'react';
import { Moon, Plus, Sun, X } from 'lucide-react';
import { WorldMap } from '@/components/maps/WorldMap';
import { CARD } from '@/components/maps/PlacePicker';
import { Choice } from '@/components/tools/shared/Controls';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { useNow } from '@/lib/hooks/useNow';
import { CITIES } from '@/lib/astro/cities';
import { CITY_SEARCH_MAP, getCoordinatesForTimezone } from './timezone-coordinates';

type Clock = { name: string; tz: string };
const SAVED = 'tv_world_clock_cities';
const START: Clock[] = [
  { name: 'London', tz: 'Europe/London' }, { name: 'New York', tz: 'America/New_York' }, { name: 'San Francisco', tz: 'America/Los_Angeles' },
  { name: 'Dubai', tz: 'Asia/Dubai' }, { name: 'Singapore', tz: 'Asia/Singapore' }, { name: 'Tokyo', tz: 'Asia/Tokyo' }, { name: 'Sydney', tz: 'Australia/Sydney' },
];

function zoneWorks(tz: unknown): tz is string {
  try {
    new Intl.DateTimeFormat('en', { timeZone: String(tz) });
    return typeof tz === 'string' && tz !== '';
  } catch {
    return false;
  }
}
function readSaved(): Clock[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(SAVED) ?? 'null');
    if (Array.isArray(saved)) return saved.filter((c) => typeof c?.name === 'string' && zoneWorks(c?.tz)).map((c) => ({ name: c.name.replace(/\s*\(Local\)$/, ''), tz: c.tz }));
  } catch { /* storage is blocked or damaged: start fresh */ }
  return START;
}

/** Minutes ahead of UTC at this moment, summer time included. */
export function offsetMinutes(tz: string, at: Date): number {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(at).map((p) => [p.type, Number(p.value)]));
  return Math.round((Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) - Math.floor(at.getTime() / 60_000) * 60_000) / 60_000);
}
/** "5 h 30 min behind" */
export function gapText(minutes: number): string {
  if (minutes === 0) return 'Same time as you';
  const hours = Math.floor(Math.abs(minutes) / 60);
  const rest = Math.abs(minutes) % 60;
  return `${[hours ? `${hours} h` : '', rest ? `${rest} min` : ''].filter(Boolean).join(' ')} ${minutes > 0 ? 'ahead' : 'behind'}`;
}
function placeOf(clock: Clock, at: Date) {
  const city = CITIES.find((c) => c.name.split(',')[0] === clock.name) ?? CITIES.find((c) => c.zone === clock.tz);
  if (city) return { lat: city.lat, lon: city.lon };
  const [lat, lon] = getCoordinatesForTimezone(clock.tz, at);
  return { lat, lon };
}

export default function WorldClock() {
  const now = useNow(1000);
  const [chosen, setChosen] = useState<Clock[] | null>(null);
  const [hour12, setHour12] = useState(true);
  const [search, setSearch] = useState('');
  /** Minutes away from now. 0 follows the clock. */
  const [shift, setShift] = useState(0);

  // `now` is set only in the browser, so saved cities are never read while the page is being built.
  const live = now !== null;
  const saved = useMemo(() => (live ? readSaved() : START), [live]);
  const clocks = chosen ?? saved;
  const save = (next: Clock[]) => {
    setChosen(next);
    try { localStorage.setItem(SAVED, JSON.stringify(next)); } catch { /* the list still works until the page closes */ }
  };

  const home = useMemo(() => (live ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC'), [live]);
  const at = now ? new Date(now.getTime() + shift * 60_000) : null;
  const time = (tz: string, seconds = false) => at?.toLocaleTimeString('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', second: seconds ? '2-digit' : undefined, hour12 }) ?? '--:--';
  const day = (tz: string) => at?.toLocaleDateString('en-GB', { timeZone: tz, weekday: 'short', day: 'numeric', month: 'short' }) ?? '';
  const hourIn = (tz: string) => (at ? Number(new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }).format(at)) : 12);

  const found = useMemo(() => {
    const words = search.trim().toLowerCase();
    if (!words) return [];
    const hits: Clock[] = Object.entries(CITY_SEARCH_MAP).filter(([name]) => name.toLowerCase().includes(words)).map(([name, tz]) => ({ name, tz }));
    hits.sort((a, b) => Number(b.name.toLowerCase().startsWith(words)) - Number(a.name.toLowerCase().startsWith(words)));
    let zones: string[] = [];
    try { zones = Intl.supportedValuesOf('timeZone'); } catch { /* old browser: city names still work */ }
    for (const tz of zones) {
      const name = tz.split('/').pop()!.replace(/_/g, ' ');
      if (name.toLowerCase().includes(words) && !hits.some((h) => h.name.toLowerCase() === name.toLowerCase())) hits.push({ name, tz });
    }
    return hits.slice(0, 6);
  }, [search]);
  const add = (clock: Clock) => {
    if (!clocks.some((c) => c.name === clock.name && c.tz === clock.tz)) save([...clocks, clock]);
    setSearch('');
  };

  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
      <div className={`${CARD} grid gap-4`}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm text-slate-600 dark:text-slate-300">Your time</p>
            <p className="text-4xl font-bold tabular-nums tracking-tight text-slate-900 dark:text-white">{time(home, shift === 0)}</p>
            <p className="text-sm text-slate-600 dark:text-slate-300">{day(home)}</p>
          </div>
          <div className="flex gap-2">
            <Choice active={hour12} onClick={() => setHour12(true)}>AM/PM</Choice>
            <Choice active={!hour12} onClick={() => setHour12(false)}>24 hour</Choice>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <label className="min-w-0 flex-1 text-sm font-medium text-slate-700 dark:text-slate-200">
            Check another time
            <input type="range" min={-720} max={1440} step={15} value={shift} onChange={(e) => setShift(Number(e.target.value))} className="block h-8 w-full accent-indigo-600" />
          </label>
          <Choice active={shift === 0} onClick={() => setShift(0)}>Now</Choice>
        </div>
        <WorldMap
          view="flat"
          label="World map showing day, night and your cities"
          night={at ? new Date(Math.floor(at.getTime() / 60_000) * 60_000) : undefined}
          markers={at ? clocks.map((c) => ({ ...placeOf(c, at), color: '#0f7a55', label: clocks.length <= 8 ? c.name : undefined })) : []}
        />
      </div>

      <div className={`${CARD} grid gap-3`}>
        <div className="relative">
          <input
            type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Add a city" aria-label="Add a city"
            onKeyDown={(e) => { if (e.key === 'Enter' && found[0]) add(found[0]); if (e.key === 'Escape') setSearch(''); }}
            className="h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
          {search.trim() ? (
            <ul className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
              {found.map((clock) => (
                <li key={`${clock.name}${clock.tz}`}>
                  <button type="button" onClick={() => add(clock)} className="flex min-h-11 w-full items-center gap-2 px-3 text-left text-base hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800">
                    <Plus className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />{clock.name}<span className="ml-auto text-sm tabular-nums text-slate-500 dark:text-slate-400">{time(clock.tz)}</span>
                  </button>
                </li>
              ))}
              {found.length === 0 ? <li className="p-3 text-sm text-slate-600 dark:text-slate-300">No city found. Try a larger city nearby.</li> : null}
            </ul>
          ) : null}
        </div>
        <ul className="divide-y divide-slate-100 dark:divide-slate-800" aria-label="Your cities">
          {clocks.map((clock) => {
            const hour = hourIn(clock.tz);
            const light = hour >= 6 && hour < 18;
            return (
              <li key={`${clock.name}${clock.tz}`} className="flex items-center gap-3 py-2.5">
                {light ? <Sun aria-label="Day" className="h-5 w-5 shrink-0 text-amber-500" /> : <Moon aria-label="Night" className="h-5 w-5 shrink-0 text-slate-400" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900 dark:text-white">{clock.name}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{at ? gapText(offsetMinutes(clock.tz, at) - offsetMinutes(home, at)) : ''}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-bold tabular-nums text-slate-900 dark:text-white">{time(clock.tz)}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-300">{day(clock.tz)}</p>
                </div>
                <button type="button" aria-label={`Remove ${clock.name}`} onClick={() => save(clocks.filter((c) => c !== clock))} className="grid h-11 w-9 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"><X className="h-4 w-4" /></button>
              </li>
            );
          })}
        </ul>
        {clocks.length === 0 ? <p className="text-sm text-slate-600 dark:text-slate-300">Add a city to see its time.</p> : (
          <CopyBtn value={clocks.map((c) => `${c.name}: ${time(c.tz)}, ${day(c.tz)}`).join('\n')} />
        )}
      </div>
    </div>
  );
}
