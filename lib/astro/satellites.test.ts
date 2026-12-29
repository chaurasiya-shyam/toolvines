import { describe, expect, it } from 'vitest';
import { nextPasses, readOrbits, whereIs } from './satellites';

const FEED = `ISS
1 25544U 98067A   26363.44199439  .00005721  00000+0  10797-3 0  9994
2 25544  51.6327  53.6515 0006433 180.3438 179.7547 15.50043346602025
broken
nonsense
nonsense`;
const at = new Date('2026-12-30T00:00:00Z');

describe('satellites', () => {
  const [iss, ...rest] = readOrbits(FEED);
  it('reads orbits and skips broken ones', () => {
    expect(iss.id).toBe('ISS');
    expect(rest).toHaveLength(0);
    expect(iss.epoch.toISOString().slice(0, 10)).toBe('2026-12-29');
  });
  it('puts the space station at a sensible height, speed and place', () => {
    const spot = whereIs(iss.record, at)!;
    expect(spot.heightKm).toBeGreaterThan(400);
    expect(spot.heightKm).toBeLessThan(440);
    expect(spot.speedKmh).toBeGreaterThan(27000);
    expect(spot.speedKmh).toBeLessThan(28000);
    expect(Math.abs(spot.lat)).toBeLessThan(52);
    expect(Math.abs(spot.lon)).toBeLessThanOrEqual(180);
  });
  it('finds passes over Delhi that last a few minutes', () => {
    const passes = nextPasses(iss.record, { lat: 28.61, lon: 77.21 }, at);
    expect(passes.length).toBeGreaterThan(2);
    for (const pass of passes) {
      expect(pass.highest).toBeGreaterThanOrEqual(10);
      expect(pass.end.getTime() - pass.start.getTime()).toBeLessThan(8 * 60_000);
    }
  });
});
