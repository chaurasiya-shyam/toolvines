/** Planet facts from NASA fact sheets, and positions from JPL's approximate elements (1800 to 2050). */
export type Planet = {
  id: string; name: string; color: string; size: number; diameterKm: number; dayHours: number; yearDays: number; moons: number; temperature: string; gravity: number; fact: string;
  /** a (au), e, mean longitude, longitude of perihelion, each with its change per century */
  el: [number, number, number, number, number, number, number, number];
};
export const PLANETS: Planet[] = [
  { id: 'mercury', name: 'Mercury', color: '#a8a29e', size: 5, diameterKm: 4879, dayHours: 4222.6, yearDays: 87.969, moons: 0, temperature: '−180 to 430 °C', gravity: 0.38, fact: 'The smallest planet, and the fastest around the Sun.', el: [0.38709927, 0.00000037, 0.20563593, 0.00001906, 252.2503235, 149472.67411175, 77.45779628, 0.16047689] },
  { id: 'venus', name: 'Venus', color: '#e9c46a', size: 7, diameterKm: 12104, dayHours: 2802, yearDays: 224.701, moons: 0, temperature: 'About 465 °C', gravity: 0.91, fact: 'The hottest planet. Thick clouds trap the heat.', el: [0.72333566, 0.0000039, 0.00677672, -0.00004107, 181.9790995, 58517.81538729, 131.60246718, 0.00268329] },
  { id: 'earth', name: 'Earth', color: '#3b82f6', size: 7, diameterKm: 12756, dayHours: 24, yearDays: 365.256, moons: 1, temperature: '15 °C on average', gravity: 1, fact: 'The only place we know with life.', el: [1.00000261, 0.00000562, 0.01671123, -0.00004392, 100.46457166, 35999.37244981, 102.93768193, 0.32327364] },
  { id: 'mars', name: 'Mars', color: '#ef6c4a', size: 6, diameterKm: 6792, dayHours: 24.7, yearDays: 686.98, moons: 2, temperature: 'About −65 °C', gravity: 0.38, fact: 'Home to the tallest known volcano, Olympus Mons.', el: [1.52371034, 0.00001847, 0.0933941, 0.00007882, -4.55343205, 19140.30268499, -23.94362959, 0.44441088] },
  { id: 'jupiter', name: 'Jupiter', color: '#d6a16b', size: 13, diameterKm: 142984, dayHours: 9.9, yearDays: 4332.59, moons: 95, temperature: 'About −110 °C', gravity: 2.36, fact: 'Heavier than all the other planets together.', el: [5.202887, -0.00011607, 0.04838624, -0.00013253, 34.39644051, 3034.74612775, 14.72847983, 0.21252668] },
  { id: 'saturn', name: 'Saturn', color: '#e6c98f', size: 11, diameterKm: 120536, dayHours: 10.7, yearDays: 10759.22, moons: 274, temperature: 'About −140 °C', gravity: 0.92, fact: 'Its rings are mostly pieces of ice.', el: [9.53667594, -0.0012506, 0.05386179, -0.00050991, 49.95424423, 1222.49362201, 92.59887831, -0.41897216] },
  { id: 'uranus', name: 'Uranus', color: '#7dd3d8', size: 9, diameterKm: 51118, dayHours: 17.2, yearDays: 30688.5, moons: 28, temperature: 'About −195 °C', gravity: 0.89, fact: 'It spins on its side.', el: [19.18916464, -0.00196176, 0.04725744, -0.00004397, 313.23810451, 428.48202785, 170.9542763, 0.40805281] },
  { id: 'neptune', name: 'Neptune', color: '#4f6fe0', size: 9, diameterKm: 49528, dayHours: 16.1, yearDays: 60182, moons: 16, temperature: 'About −200 °C', gravity: 1.12, fact: 'It has the strongest winds of any planet.', el: [30.06992276, 0.00026291, 0.00859048, 0.00005105, -55.12002969, 218.45945325, 44.96476227, -0.32241464] },
];
const RAD = Math.PI / 180;
/** Position seen from above the solar system, in distances of Earth from the Sun (au). */
export function planetPosition(planet: Planet, date: Date): { x: number; y: number; r: number } {
  const t = (date.getTime() / 86_400_000 + 2440587.5 - 2451545) / 36525;
  const [a0, da, e0, de, l0, dl, w0, dw] = planet.el;
  const a = a0 + da * t;
  const e = e0 + de * t;
  const w = w0 + dw * t;
  const m = ((l0 + dl * t - w) % 360) * RAD;
  let E = m;
  for (let i = 0; i < 6; i++) E -= (E - e * Math.sin(E) - m) / (1 - e * Math.cos(E));
  const px = a * (Math.cos(E) - e);
  const py = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const c = Math.cos(w * RAD);
  const s = Math.sin(w * RAD);
  return { x: px * c - py * s, y: px * s + py * c, r: Math.hypot(px, py) };
}
