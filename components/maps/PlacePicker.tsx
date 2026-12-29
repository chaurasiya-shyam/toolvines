'use client';

import { useState } from 'react';
import { LocateFixed } from 'lucide-react';
import { CITIES, formatPoint, type Place } from '@/lib/astro/cities';
import { Choice } from '@/components/tools/shared/Controls';

/** Choose a city from the list, or use the device location. The location never leaves the page. */
export function PlacePicker({ place, onChange, label = 'Place' }: { place: Place; onChange: (place: Place) => void; label?: string }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const known = CITIES.some((city) => city.name === place.name);

  const locate = () => {
    if (!navigator.geolocation) return setMessage('This browser cannot share your location. Pick a city instead.');
    setBusy(true);
    setMessage('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBusy(false);
        onChange({ name: 'Your location', lat: coords.latitude, lon: coords.longitude, zone: Intl.DateTimeFormat().resolvedOptions().timeZone });
      },
      () => { setBusy(false); setMessage('Location is off. Pick a city instead.'); },
      { timeout: 10_000, maximumAge: 600_000 },
    );
  };

  return (
    <div className="min-w-0">
      <div className="flex min-w-0 gap-2">
        <select
          aria-label={label}
          value={known ? place.name : ''}
          onChange={(event) => { const city = CITIES.find((c) => c.name === event.target.value); if (city) onChange(city); }}
          className="h-11 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-base text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        >
          {known ? null : <option value="">{place.name === 'Your location' ? 'Your location' : formatPoint(place)}</option>}
          {[...CITIES].sort((a, b) => a.name.localeCompare(b.name)).map((city) => <option key={city.name}>{city.name}</option>)}
        </select>
        <Choice active={false} onClick={locate} label="Use my location"><LocateFixed className="h-4 w-4" />{busy ? 'Finding…' : 'Near me'}</Choice>
      </div>
      {message ? <p role="status" className="mt-2 text-sm text-slate-600 dark:text-slate-300">{message}</p> : null}
    </div>
  );
}

export function Fact({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="min-w-0 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
      <p className="text-sm text-slate-600 dark:text-slate-300">{label}</p>
      <p className="mt-0.5 break-words text-xl font-bold tabular-nums text-slate-900 dark:text-white">{value}</p>
      {note ? <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{note}</p> : null}
    </div>
  );
}

export const CARD = 'min-w-0 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900';
