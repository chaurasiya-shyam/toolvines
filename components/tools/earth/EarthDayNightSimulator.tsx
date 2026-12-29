'use client';

import { useEffect, useMemo, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { WorldMap, type MapPoint } from '@/components/maps/WorldMap';
import { CARD, Fact, PlacePicker } from '@/components/maps/PlacePicker';
import { Choice, Group } from '@/components/tools/shared/Controls';
import { CITIES, nearestCity, type Place } from '@/lib/astro/cities';
import { sunHeight, sunOverhead, sunTimes } from '@/lib/astro/sun';
import { useNow } from '@/lib/hooks/useNow';

const YEAR = new Date().getFullYear();
const SEASONS = [
  { label: '21 March', month: 2, day: 21 }, { label: '21 June', month: 5, day: 21 }, { label: '23 September', month: 8, day: 23 }, { label: '21 December', month: 11, day: 21 },
];

export default function EarthDayNightSimulator() {
  const now = useNow(15_000);
  /** null = follow the clock. */
  const [chosen, setChosen] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [view, setView] = useState<'flat' | 'globe'>('flat');
  const [place, setPlace] = useState<Place>(CITIES[0]);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setChosen((at) => (at ?? Date.now()) + 10 * 60_000), 80);
    return () => clearInterval(timer);
  }, [playing]);

  const time = useMemo(() => (chosen !== null ? new Date(chosen) : now), [chosen, now]);
  const zone = place.zone ?? 'UTC';
  const clock = (date: Date) => date.toLocaleTimeString('en-IN', { timeZone: zone, hour: 'numeric', minute: '2-digit' });

  const pick = (point: MapPoint) => {
    const near = nearestCity(point);
    setPlace(near.km < 250 ? near.city : { name: 'Chosen place', ...point, zone: near.km < 900 ? near.city.zone : 'UTC' });
  };
  const setClock = (minutes: number) => {
    const base = time ?? new Date();
    const local = new Date(base.toLocaleString('en-US', { timeZone: zone }));
    setChosen(base.getTime() + (minutes - local.getHours() * 60 - local.getMinutes()) * 60_000);
  };

  const sun = time ? sunOverhead(time) : null;
  const times = time ? sunTimes(time, place.lat, place.lon) : null;
  const up = time ? sunHeight(time, place.lat, place.lon) : 0;
  const localTime = time ? new Date(time.toLocaleString('en-US', { timeZone: zone })) : null;

  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
      <div className={CARD}>
        <WorldMap
          view={view}
          label={`World map showing day and night${time ? ` at ${time.toUTCString()}` : ''}`}
          center={place}
          night={time ?? undefined}
          onPick={pick}
          markers={[...(sun ? [{ ...sun, color: '#f59e0b', kind: 'sun' as const }] : []), { lat: place.lat, lon: place.lon, color: '#0f7a55', label: place.name.split(',')[0] }]}
        />
        <div className="mt-4 flex items-center gap-3">
          <Choice active={playing} label={playing ? 'Pause' : 'Play the day'} onClick={() => setPlaying((p) => !p)}>{playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</Choice>
          <input
            type="range" min={0} max={1439} step={5} aria-label="Time of day"
            value={localTime ? localTime.getHours() * 60 + localTime.getMinutes() : 720}
            onChange={(event) => { setPlaying(false); setClock(Number(event.target.value)); }}
            className="h-6 min-w-0 flex-1 accent-indigo-600"
          />
          <Choice active={chosen === null} onClick={() => { setPlaying(false); setChosen(null); }}>Now</Choice>
        </div>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {time ? `${time.toLocaleDateString('en-IN', { timeZone: zone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, ${clock(time)} in ${place.name.split(',')[0]}. The yellow dot is where the Sun is straight overhead.` : 'Getting the time…'}
        </p>
      </div>

      <div className={`grid gap-5 ${CARD}`}>
        <Group title="Place"><PlacePicker place={place} onChange={setPlace} /><p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Or tap the map.</p></Group>
        {times ? (
          <div className="grid grid-cols-2 gap-2">
            <Fact label="Sunrise" value={'rise' in times ? clock(times.rise) : times.always === 'day' ? 'No sunset' : 'No sunrise'} />
            <Fact label="Sunset" value={'set' in times ? clock(times.set) : times.always === 'day' ? 'No sunset' : 'No sunrise'} />
            <Fact label="Daylight" value={`${Math.floor(times.dayMinutes / 60)} h ${times.dayMinutes % 60} min`} />
            <Fact label="Right now" value={up > -0.83 ? 'Day' : up > -6 ? 'Twilight' : 'Night'} />
          </div>
        ) : null}
        <Group title="Jump to a season">
          <div className="grid grid-cols-2 gap-2">
            {SEASONS.map((s) => {
              const at = Date.UTC(YEAR, s.month, s.day, 6, 30);
              return <Choice key={s.label} active={chosen !== null && new Date(chosen).getUTCMonth() === s.month} onClick={() => { setPlaying(false); setChosen(at); }}>{s.label}</Choice>;
            })}
          </div>
        </Group>
        <Group title="View">
          <div className="grid grid-cols-2 gap-2">
            <Choice active={view === 'flat'} onClick={() => setView('flat')}>Flat map</Choice>
            <Choice active={view === 'globe'} onClick={() => setView('globe')}>Globe</Choice>
          </div>
        </Group>
      </div>
    </div>
  );
}
