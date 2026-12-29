'use client';

import { useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { WorldMap, type MapPoint } from '@/components/maps/WorldMap';
import { CARD, Fact, PlacePicker } from '@/components/maps/PlacePicker';
import { Choice } from '@/components/tools/shared/Controls';
import { CITIES, formatPoint, nearestCity, opposite, type Place } from '@/lib/astro/cities';

export default function AntipodeFinder() {
  const [place, setPlace] = useState<Place>(CITIES[0]);
  const far = opposite(place);
  const near = nearestCity(far);
  const pick = (point: MapPoint) => setPlace({ name: 'Chosen place', ...point });

  return (
    <div className="grid min-w-0 gap-4">
      <div className={`${CARD} grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]`}>
        <PlacePicker place={place} onChange={setPlace} label="Start from" />
        <Choice active={false} onClick={() => setPlace({ name: 'Far side', ...far })}><ArrowLeftRight className="h-4 w-4" />Swap sides</Choice>
      </div>
      <div className="grid min-w-0 gap-4 md:grid-cols-2">
        <section className={CARD} aria-label="Your side of Earth">
          <h3 className="mb-2 text-base font-semibold text-slate-900 dark:text-white">{place.name}</h3>
          <WorldMap view="globe" label={`Globe facing ${place.name}`} center={place} onPick={pick} markers={[{ lat: place.lat, lon: place.lon, color: '#0f7a55', label: 'You' }]} />
          <p className="mt-2 text-sm tabular-nums text-slate-600 dark:text-slate-300">{formatPoint(place)}</p>
        </section>
        <section className={CARD} aria-label="The opposite side of Earth">
          <h3 className="mb-2 text-base font-semibold text-slate-900 dark:text-white">Straight through the Earth</h3>
          <WorldMap view="globe" label={`Globe facing the opposite point, ${formatPoint(far)}`} center={far} markers={[{ lat: far.lat, lon: far.lon, color: '#d9480f', label: 'Opposite side' }]} />
          <p className="mt-2 text-sm tabular-nums text-slate-600 dark:text-slate-300">{formatPoint(far)}</p>
        </section>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <Fact label="Nearest big city on the other side" value={near.city.name} note={`About ${Math.round(near.km).toLocaleString('en-IN')} km from the exact point`} />
        <Fact label="Straight through the Earth" value="12,742 km" note="On average" />
        <Fact label="Over the surface" value="20,015 km" note="The longest trip on Earth" />
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-300">Drag a globe to turn it. Tap the first globe to start from somewhere else.</p>
    </div>
  );
}
