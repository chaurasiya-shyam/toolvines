import { describe, expect, it } from 'vitest';
import { moonAge, moonName, sunHeight, sunOverhead, sunTimes } from './sun';
import { PLANETS, planetPosition } from './planets';
import { CITIES, distanceKm, opposite } from './cities';

const clock = (date: Date, zone: string) => date.toLocaleTimeString('en-GB', { timeZone: zone, hour: '2-digit', minute: '2-digit' });
const minutes = (text: string) => Number(text.slice(0, 2)) * 60 + Number(text.slice(3));
const near = (actual: string, expected: string) => expect(Math.abs(minutes(actual) - minutes(expected))).toBeLessThanOrEqual(2);

describe('sun', () => {
  it('matches published sunrise and sunset times', () => {
    const delhi = sunTimes(new Date('2025-06-21T06:00:00Z'), 28.61, 77.21);
    if (!('rise' in delhi)) throw new Error('expected a sunrise');
    near(clock(delhi.rise, 'Asia/Kolkata'), '05:24');
    near(clock(delhi.set, 'Asia/Kolkata'), '19:22');
    const london = sunTimes(new Date('2025-12-21T12:00:00Z'), 51.51, -0.13);
    if (!('rise' in london)) throw new Error('expected a sunrise');
    near(clock(london.rise, 'Europe/London'), '08:04');
    near(clock(london.set, 'Europe/London'), '15:53');
  });
  it('knows polar day and night', () => {
    expect(sunTimes(new Date('2025-06-21T12:00:00Z'), 75, 20)).toMatchObject({ always: 'day' });
    expect(sunTimes(new Date('2025-12-21T12:00:00Z'), 75, 20)).toMatchObject({ always: 'night' });
  });
  it('puts the Sun over the tropic in June and the equator in March', () => {
    expect(sunOverhead(new Date('2025-06-21T02:42:00Z')).lat).toBeCloseTo(23.44, 1);
    expect(Math.abs(sunOverhead(new Date('2025-03-20T09:01:00Z')).lat)).toBeLessThan(0.05);
    const sun = sunOverhead(new Date('2025-06-21T12:00:00Z'));
    expect(sunHeight(new Date('2025-06-21T12:00:00Z'), sun.lat, sun.lon)).toBeCloseTo(90, 3);
  });
  it('names the moon', () => {
    expect(moonName(moonAge(new Date('2025-01-13T22:27:00Z')))).toBe('Full moon');
    expect(moonName(moonAge(new Date('2025-01-29T12:36:00Z')))).toBe('New moon');
  });
});

describe('planets', () => {
  it('has the great conjunction of December 2020', () => {
    const when = new Date('2020-12-21T18:00:00Z');
    const at = (id: string) => planetPosition(PLANETS.find((p) => p.id === id)!, when);
    const earth = at('earth');
    const angle = (id: string) => Math.atan2(at(id).y - earth.y, at(id).x - earth.x) * (180 / Math.PI);
    expect(Math.abs(angle('jupiter') - angle('saturn'))).toBeLessThan(0.3);
  });
  it('keeps Earth one au from the Sun, closest in early January', () => {
    const earth = PLANETS[2];
    expect(planetPosition(earth, new Date('2025-01-04T12:00:00Z')).r).toBeCloseTo(0.9833, 3);
    expect(planetPosition(earth, new Date('2025-07-04T12:00:00Z')).r).toBeCloseTo(1.0167, 3);
  });
});

describe('places', () => {
  it('finds the far side and distances', () => {
    expect(opposite({ lat: 40.7128, lon: -74.006 })).toEqual({ lat: -40.7128, lon: 105.994 });
    expect(distanceKm({ lat: 40, lon: -74 }, opposite({ lat: 40, lon: -74 }))).toBeCloseTo(Math.PI * 6371, 0);
    expect(distanceKm(CITIES[0], CITIES[1])).toBeGreaterThan(1100);
  });
  it('uses time zones the browser knows', () => {
    for (const city of CITIES) expect(() => new Intl.DateTimeFormat('en', { timeZone: city.zone })).not.toThrow();
  });
});
