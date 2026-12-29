'use client';

import { useEffect, useMemo, useState } from 'react';
import { WorldMap } from '@/components/maps/WorldMap';
import { CARD, Fact, PlacePicker } from '@/components/maps/PlacePicker';
import { Choice, Group } from '@/components/tools/shared/Controls';
import { readExpiredCache, writeCache, TV_CACHE_KEYS } from '@/lib/apiCache';
import { CITIES, nearestCity, type Place } from '@/lib/astro/cities';
import { nextPasses, readOrbits, whereIs } from '@/lib/astro/satellites';
import { useNow } from '@/lib/hooks/useNow';

const NAMES: Record<string, { short: string; long: string; about: string }> = {
  ISS: { short: 'Space Station', long: 'International Space Station', about: 'A crew lives here all year. It goes around Earth about every 93 minutes.' },
  TIANGONG: { short: 'Chinese station', long: 'Tiangong space station', about: 'China’s own space station, with a crew of three.' },
  HUBBLE: { short: 'Hubble', long: 'Hubble Space Telescope', about: 'It has taken pictures of distant galaxies since 1990.' },
};

export default function SatelliteTracker() {
  const now = useNow(1000);
  const [feed, setFeed] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [id, setId] = useState('ISS');
  const [view, setView] = useState<'flat' | 'globe'>('flat');
  const [place, setPlace] = useState<Place>(CITIES[0]);

  useEffect(() => {
    let alive = true;
    const key = `${TV_CACHE_KEYS.SATELLITE_TLES}_v2`;
    fetch('/api/satellite-data')
      .then(async (response) => {
        const text = response.ok ? await response.text() : '';
        if (readOrbits(text).length === 0) throw new Error('unavailable');
        writeCache(key, text);
        if (alive) setFeed(text);
      })
      .catch(() => {
        const saved = readExpiredCache<string>(key);
        if (!alive) return;
        if (saved) setFeed(saved);
        else setFailed(true);
      });
    return () => { alive = false; };
  }, [attempt]);

  const orbits = useMemo(() => (feed ? readOrbits(feed).filter((orbit) => NAMES[orbit.id]) : []), [feed]);
  const orbit = orbits.find((o) => o.id === id) ?? orbits[0];
  const info = NAMES[orbit?.id ?? id];
  const spot = orbit && now ? whereIs(orbit.record, now) : null;
  const minute = now ? Math.floor(now.getTime() / 60_000) : 0;

  const path = useMemo(() => {
    if (!orbit || !minute) return [];
    return Array.from({ length: 94 }, (_, i) => whereIs(orbit.record, new Date((minute + i) * 60_000))).filter((p) => p !== null);
  }, [orbit, minute]);
  const tenMinutes = Math.floor(minute / 10);
  const passes = useMemo(() => (orbit && tenMinutes ? nextPasses(orbit.record, place, new Date(tenMinutes * 600_000)) : []), [orbit, place, tenMinutes]);

  const near = spot ? nearestCity(spot) : null;
  const zone = place.zone;
  const when = (date: Date) => date.toLocaleString('en-IN', { timeZone: zone, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  const old = orbit && now ? Math.abs(now.getTime() - orbit.epoch.getTime()) > 7 * 86_400_000 : false;

  if (failed) {
    return (
      <div className={`${CARD} text-center`}>
        <p className="text-base text-slate-700 dark:text-slate-200">Live satellite positions are not available right now.</p>
        <Choice active={false} className="mt-3" onClick={() => { setFailed(false); setAttempt((n) => n + 1); }}>Try again</Choice>
      </div>
    );
  }

  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <div className={CARD}>
        <div className="mb-3 flex flex-wrap gap-2">
          {(orbits.length ? orbits.map((o) => o.id) : Object.keys(NAMES)).map((key) => <Choice key={key} active={key === (orbit?.id ?? id)} onClick={() => setId(key)}>{NAMES[key].short}</Choice>)}
        </div>
        <WorldMap
          view={view}
          label={spot && near ? `${info.long} is ${Math.round(near.km)} km from ${near.city.name}` : 'World map'}
          center={spot && view === 'globe' ? { lat: Math.round(spot.lat / 5) * 5, lon: Math.round(spot.lon / 5) * 5 } : undefined}
          night={minute ? new Date(minute * 60_000) : undefined}
          lines={path.length ? [{ points: path, color: '#d9480f', dashed: true }] : []}
          markers={[{ lat: place.lat, lon: place.lon, color: '#0f7a55', label: place.name.split(',')[0] }, ...(spot ? [{ lat: spot.lat, lon: spot.lon, color: '#d9480f', label: info.short }] : [])]}
        />
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">The dashed line is its path for the next hour and a half. {info.about}</p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Fact label="Nearest city" value={near ? near.city.name.split(',')[0] : '…'} note={near ? `${Math.round(near.km).toLocaleString('en-IN')} km away` : undefined} />
          <Fact label="Height" value={spot ? `${Math.round(spot.heightKm)} km` : '…'} />
          <Fact label="Speed" value={spot ? `${Math.round(spot.speedKmh / 100) / 10}k km/h` : '…'} />
          <Fact label="Latitude, longitude" value={spot ? `${spot.lat.toFixed(1)}, ${spot.lon.toFixed(1)}` : '…'} />
        </div>
        {old ? <p className="mt-2 text-sm text-amber-800 dark:text-amber-300">The orbit data is more than a week old, so the position may be off.</p> : null}
      </div>

      <div className={`grid gap-5 ${CARD}`}>
        <Group title="When does it pass over you?"><PlacePicker place={place} onChange={setPlace} /></Group>
        {passes.length ? (
          <ul className="grid gap-2">
            {passes.map((pass) => (
              <li key={pass.start.getTime()} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
                <p className="font-semibold text-slate-900 dark:text-white">{when(pass.start)}</p>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Look {pass.direction}. {Math.max(1, Math.round((pass.end.getTime() - pass.start.getTime()) / 60_000))} min, {pass.highest > 60 ? 'almost overhead' : pass.highest > 30 ? 'high in the sky' : 'low in the sky'}.
                </p>
                <p className={`text-sm font-medium ${pass.canSee ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-500 dark:text-slate-400'}`}>{pass.canSee ? 'You can see it with your own eyes if the sky is clear' : 'Not visible to the eye: it is daytime, or no sunlight reaches it'}</p>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-slate-600 dark:text-slate-300">{orbit ? 'It does not pass over this place in the next three days.' : 'Working out the next passes…'}</p>}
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
