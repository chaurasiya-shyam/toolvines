import { ecfToLookAngles, eciToEcf, eciToGeodetic, geodeticToEcf, gstime, propagate, twoline2satrec } from 'satellite.js';
import type { SatRec } from 'satellite.js';
import { sunHeight } from './sun';

const RAD = Math.PI / 180;
export type Orbit = { id: string; record: SatRec; epoch: Date };
export type Spot = { lat: number; lon: number; heightKm: number; speedKmh: number };
export type Pass = { start: Date; end: Date; highest: number; direction: string; canSee: boolean };

/** Three lines for each satellite: name, line 1, line 2. */
export function readOrbits(text: string): Orbit[] {
  const lines = text.split('\n').map((line) => line.trim()).filter(Boolean);
  const orbits: Orbit[] = [];
  for (let i = 0; i + 2 < lines.length; i += 3) {
    if (!lines[i + 1].startsWith('1 ') || !lines[i + 2].startsWith('2 ')) continue;
    const record = twoline2satrec(lines[i + 1], lines[i + 2]);
    if (record.error) continue;
    orbits.push({ id: lines[i], record, epoch: new Date((record.jdsatepoch - 2440587.5) * 86_400_000) });
  }
  return orbits;
}

export function whereIs(record: SatRec, at: Date): Spot | null {
  const state = propagate(record, at);
  if (!state || typeof state.position === 'boolean' || typeof state.velocity === 'boolean' || !state.position || !state.velocity) return null;
  const place = eciToGeodetic(state.position, gstime(at));
  const { x, y, z } = state.velocity;
  return { lat: place.latitude / RAD, lon: ((place.longitude / RAD + 540) % 360) - 180, heightKm: place.height, speedKmh: Math.hypot(x, y, z) * 3600 };
}

const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

/** The next times it climbs at least 10° above the horizon at a place. */
export function nextPasses(record: SatRec, place: { lat: number; lon: number }, from: Date, hours = 72, limit = 6): Pass[] {
  const observer = { latitude: place.lat * RAD, longitude: place.lon * RAD, height: 0 };
  // Touching the converter once also rejects a broken place early.
  geodeticToEcf(observer);
  const passes: Pass[] = [];
  let current: Pass | null = null;
  for (let step = 0; step <= (hours * 3600) / 20 && passes.length < limit; step++) {
    const at = new Date(from.getTime() + step * 20_000);
    const state = propagate(record, at);
    if (!state || typeof state.position === 'boolean' || !state.position) break;
    const look = ecfToLookAngles(observer, eciToEcf(state.position, gstime(at)));
    const elevation = look.elevation / RAD;
    if (elevation >= 10) {
      current ??= { start: at, end: at, highest: 0, direction: COMPASS[Math.round(((look.azimuth / RAD + 360) % 360) / 45) % 8], canSee: false };
      current.end = at;
      current.highest = Math.max(current.highest, elevation);
      if (!current.canSee && sunHeight(at, place.lat, place.lon) < -6) {
        // Visible when the ground is dark but the satellite, much higher up, is still in sunlight.
        const spot = whereIs(record, at);
        if (spot) current.canSee = sunHeight(at, spot.lat, spot.lon) > -Math.acos(6371 / (6371 + spot.heightKm)) / RAD;
      }
    } else if (current) {
      passes.push(current);
      current = null;
    }
  }
  return passes;
}
