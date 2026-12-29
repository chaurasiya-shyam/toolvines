export type City = { name: string; lat: number; lon: number; zone: string };
export const CITIES: City[] = [
  ['New Delhi, India', 28.61, 77.21, 'Asia/Kolkata'], ['Mumbai, India', 19.08, 72.88, 'Asia/Kolkata'], ['Bengaluru, India', 12.97, 77.59, 'Asia/Kolkata'],
  ['Kolkata, India', 22.57, 88.36, 'Asia/Kolkata'], ['Chennai, India', 13.08, 80.27, 'Asia/Kolkata'], ['Hyderabad, India', 17.39, 78.49, 'Asia/Kolkata'],
  ['Kathmandu, Nepal', 27.72, 85.32, 'Asia/Kathmandu'], ['Dhaka, Bangladesh', 23.81, 90.41, 'Asia/Dhaka'], ['Karachi, Pakistan', 24.86, 67.01, 'Asia/Karachi'],
  ['Colombo, Sri Lanka', 6.93, 79.86, 'Asia/Colombo'], ['Dubai, UAE', 25.2, 55.27, 'Asia/Dubai'], ['Riyadh, Saudi Arabia', 24.71, 46.68, 'Asia/Riyadh'],
  ['Istanbul, Türkiye', 41.01, 28.98, 'Europe/Istanbul'], ['Moscow, Russia', 55.76, 37.62, 'Europe/Moscow'], ['London, United Kingdom', 51.51, -0.13, 'Europe/London'],
  ['Paris, France', 48.86, 2.35, 'Europe/Paris'], ['Berlin, Germany', 52.52, 13.41, 'Europe/Berlin'], ['Madrid, Spain', 40.42, -3.7, 'Europe/Madrid'],
  ['Rome, Italy', 41.9, 12.5, 'Europe/Rome'], ['Cairo, Egypt', 30.04, 31.24, 'Africa/Cairo'], ['Lagos, Nigeria', 6.52, 3.38, 'Africa/Lagos'],
  ['Nairobi, Kenya', -1.29, 36.82, 'Africa/Nairobi'], ['Cape Town, South Africa', -33.92, 18.42, 'Africa/Johannesburg'], ['New York, United States', 40.71, -74.01, 'America/New_York'],
  ['Chicago, United States', 41.88, -87.63, 'America/Chicago'], ['Denver, United States', 39.74, -104.99, 'America/Denver'], ['Los Angeles, United States', 34.05, -118.24, 'America/Los_Angeles'],
  ['Anchorage, United States', 61.22, -149.9, 'America/Anchorage'], ['Honolulu, United States', 21.31, -157.86, 'Pacific/Honolulu'], ['Toronto, Canada', 43.65, -79.38, 'America/Toronto'],
  ['Mexico City, Mexico', 19.43, -99.13, 'America/Mexico_City'], ['Bogotá, Colombia', 4.71, -74.07, 'America/Bogota'], ['Lima, Peru', -12.05, -77.04, 'America/Lima'],
  ['São Paulo, Brazil', -23.55, -46.63, 'America/Sao_Paulo'], ['Buenos Aires, Argentina', -34.6, -58.38, 'America/Argentina/Buenos_Aires'], ['Reykjavík, Iceland', 64.15, -21.94, 'Atlantic/Reykjavik'],
  ['Beijing, China', 39.9, 116.41, 'Asia/Shanghai'], ['Hong Kong', 22.32, 114.17, 'Asia/Hong_Kong'], ['Tokyo, Japan', 35.68, 139.69, 'Asia/Tokyo'],
  ['Seoul, South Korea', 37.57, 126.98, 'Asia/Seoul'], ['Singapore', 1.35, 103.82, 'Asia/Singapore'], ['Bangkok, Thailand', 13.76, 100.5, 'Asia/Bangkok'],
  ['Jakarta, Indonesia', -6.21, 106.85, 'Asia/Jakarta'], ['Manila, Philippines', 14.6, 120.98, 'Asia/Manila'], ['Perth, Australia', -31.95, 115.86, 'Australia/Perth'],
  ['Sydney, Australia', -33.87, 151.21, 'Australia/Sydney'], ['Auckland, New Zealand', -36.85, 174.76, 'Pacific/Auckland'], ['Tromsø, Norway', 69.65, 18.96, 'Europe/Oslo'],
].map(([name, lat, lon, zone]) => ({ name, lat, lon, zone }) as City);

export type Place = { name: string; lat: number; lon: number; zone?: string };

const RAD = Math.PI / 180;
export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const h = Math.sin(((b.lat - a.lat) * RAD) / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(((b.lon - a.lon) * RAD) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export const nearestCity = (place: { lat: number; lon: number }) =>
  CITIES.map((city) => ({ city, km: distanceKm(place, city) })).reduce((a, b) => (b.km < a.km ? b : a));
export const opposite = ({ lat, lon }: { lat: number; lon: number }) => ({ lat: lat === 0 ? 0 : -lat, lon: lon > 0 ? lon - 180 : lon + 180 });
export const formatPoint = ({ lat, lon }: { lat: number; lon: number }) =>
  `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? 'N' : 'S'}, ${Math.abs(lon).toFixed(2)}° ${lon >= 0 ? 'E' : 'W'}`;
