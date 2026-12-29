/** Where the Sun is, and when it rises and sets. NOAA formulas, good to about a minute away from the poles. */
const RAD = Math.PI / 180;
const DAY = 86_400_000;

function solar(date: Date) {
  const t = (date.getTime() / DAY + 2440587.5 - 2451545) / 36525;
  const meanLong = (280.46646 + t * (36000.76983 + 0.0003032 * t)) % 360;
  const anomaly = (357.52911 + t * (35999.05029 - 0.0001537 * t)) * RAD;
  const ecc = 0.016708634 - t * 0.000042037;
  const centre =
    Math.sin(anomaly) * (1.914602 - t * 0.004817) + Math.sin(2 * anomaly) * (0.019993 - 0.000101 * t) + Math.sin(3 * anomaly) * 0.000289;
  const omega = (125.04 - 1934.136 * t) * RAD;
  const long = (meanLong + centre - 0.00569 - 0.00478 * Math.sin(omega)) * RAD;
  const tilt = (23.439291 - 0.0130042 * t + 0.00256 * Math.cos(omega)) * RAD;
  const declination = Math.asin(Math.sin(tilt) * Math.sin(long));
  const y = Math.tan(tilt / 2) ** 2;
  const l = meanLong * RAD;
  // Minutes by which a sundial is ahead of the clock.
  const equation =
    (4 / RAD) *
    (y * Math.sin(2 * l) - 2 * ecc * Math.sin(anomaly) + 4 * ecc * y * Math.sin(anomaly) * Math.cos(2 * l) - 0.5 * y * y * Math.sin(4 * l) - 1.25 * ecc * ecc * Math.sin(2 * anomaly));
  return { declination, equation };
}

const wrap = (lon: number) => ((((lon + 180) % 360) + 360) % 360) - 180;

/** The place where the Sun is straight overhead. */
export function sunOverhead(date: Date): { lat: number; lon: number } {
  const { declination, equation } = solar(date);
  const minutes = date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60;
  return { lat: declination / RAD, lon: wrap(180 - (minutes + equation) / 4) };
}

/** Height of the Sun above the horizon, in degrees. */
export function sunHeight(date: Date, lat: number, lon: number): number {
  const sun = sunOverhead(date);
  const cos = Math.sin(lat * RAD) * Math.sin(sun.lat * RAD) + Math.cos(lat * RAD) * Math.cos(sun.lat * RAD) * Math.cos((lon - sun.lon) * RAD);
  return 90 - Math.acos(Math.max(-1, Math.min(1, cos))) / RAD;
}

export type SunTimes = { rise: Date; set: Date; dayMinutes: number } | { always: 'day' | 'night'; dayMinutes: number };

/** Sunrise and sunset for the solar day around `date` at a place. */
export function sunTimes(date: Date, lat: number, lon: number): SunTimes {
  const noonGuess = Math.floor(date.getTime() / DAY + lon / 360) * DAY + DAY / 2 - (lon / 360) * DAY;
  let { declination, equation } = solar(new Date(noonGuess));
  const cosH = (d: number) => Math.cos(90.833 * RAD) / (Math.cos(lat * RAD) * Math.cos(d)) - Math.tan(lat * RAD) * Math.tan(d);
  const first = cosH(declination);
  if (first < -1) return { always: 'day', dayMinutes: 1440 };
  if (first > 1) return { always: 'night', dayMinutes: 0 };
  const event = (sign: -1 | 1) => {
    let at = noonGuess;
    for (let i = 0; i < 3; i++) {
      ({ declination, equation } = solar(new Date(at)));
      const angle = Math.acos(Math.max(-1, Math.min(1, cosH(declination)))) / RAD;
      at = noonGuess - equation * 60_000 + sign * angle * 4 * 60_000;
    }
    return new Date(at);
  };
  const rise = event(-1);
  const set = event(1);
  return { rise, set, dayMinutes: Math.round((set.getTime() - rise.getTime()) / 60_000) };
}

/** 0 = new moon, 0.5 = full moon. */
export function moonAge(date: Date): number {
  const cycle = 29.530588853;
  return (((date.getTime() / DAY - Date.UTC(2000, 0, 6, 18, 14) / DAY) % cycle) + cycle) % cycle / cycle;
}
const MOONS = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
export const moonName = (age: number) => MOONS[Math.round(age * 8) % 8];
