/**
 * Timezone Coordinates Database and Helper functions
 * Maps major IANA timezone names/cities to [Latitude, Longitude]
 */

export const TIMEZONE_COORDINATES: Record<string, [number, number]> = {
  // Default World Clock Cities
  'America/New_York': [40.7128, -74.0060],
  'Europe/London': [51.5074, -0.1278],
  'Asia/Tokyo': [35.6762, 139.6503],
  'Asia/Dubai': [25.2048, 55.2708],
  'America/Los_Angeles': [37.7749, -122.4194],
  'Asia/Kolkata': [22.5726, 88.3639], // Fits Mumbai / Kolkata
  'Australia/Sydney': [-33.8688, 151.2093],
  'Asia/Singapore': [1.3521, 103.8198],
  'Europe/Paris': [48.8566, 2.3522],
  'America/Sao_Paulo': [-23.5505, -46.6333],

  // Common/Standard IANA timezones
  'UTC': [0, 0],
  'GMT': [0, 0],
  'Africa/Cairo': [30.0444, 31.2357],
  'Africa/Johannesburg': [-26.2041, 28.0473],
  'Africa/Lagos': [6.5244, 3.3792],
  'Africa/Nairobi': [-1.2921, 36.8219],
  'Africa/Casablanca': [33.5731, -7.5898],
  'America/Anchorage': [61.2181, -149.9003],
  'America/Argentina/Buenos_Aires': [-34.6037, -58.3816],
  'America/Bogota': [4.7110, -74.0721],
  'America/Caracas': [10.4806, -66.9036],
  'America/Chicago': [41.8781, -87.6298],
  'America/Denver': [39.7392, -104.9903],
  'America/Phoenix': [33.4484, -112.0740],
  'America/Indianapolis': [39.7684, -86.1581],
  'America/Mexico_City': [19.4326, -99.1332],
  'America/Santiago': [-33.4489, -70.6693],
  'America/Toronto': [43.6532, -79.3832],
  'America/Vancouver': [49.2827, -123.1207],
  'America/Winnipeg': [49.8951, -97.1384],
  'Asia/Baghdad': [33.3128, 44.3615],
  'Asia/Baku': [40.4093, 49.8671],
  'Asia/Bangkok': [13.7563, 100.5018],
  'Asia/Hong_Kong': [22.3193, 114.1694],
  'Asia/Jakarta': [-6.2088, 106.8456],
  'Asia/Jerusalem': [31.7683, 35.2137],
  'Asia/Karachi': [24.8607, 67.0011],
  'Asia/Kabul': [34.5553, 69.2075],
  'Asia/Kathmandu': [27.7172, 85.3240],
  'Asia/Manila': [14.5995, 120.9842],
  'Asia/Riyadh': [24.7136, 46.6753],
  'Asia/Seoul': [37.5665, 126.9780],
  'Asia/Shanghai': [31.2304, 121.4737],
  'Asia/Taipei': [25.0330, 121.5654],
  'Asia/Tashkent': [41.2995, 69.2401],
  'Asia/Vladivostok': [43.1198, 131.8869],
  'Atlantic/Azores': [37.7412, -25.6756],
  'Atlantic/Cape_Verde': [14.9330, -23.5133],
  'Atlantic/Reykjavik': [64.1466, -21.9426],
  'Australia/Adelaide': [-34.9285, 138.6007],
  'Australia/Brisbane': [-27.4698, 153.0251],
  'Australia/Darwin': [-12.4634, 130.8456],
  'Australia/Melbourne': [-37.8136, 144.9631],
  'Australia/Perth': [-31.9505, 115.8605],
  'Europe/Amsterdam': [52.3676, 4.9041],
  'Europe/Athens': [37.9838, 23.7275],
  'Europe/Berlin': [52.5200, 13.4050],
  'Europe/Brussels': [50.8503, 4.3517],
  'Europe/Budapest': [47.4979, 19.0402],
  'Europe/Dublin': [53.3498, -6.2603],
  'Europe/Helsinki': [60.1699, 24.9384],
  'Europe/Istanbul': [41.0082, 28.9784],
  'Europe/Kiev': [50.4501, 30.5234],
  'Europe/Madrid': [40.4168, -3.7037],
  'Europe/Moscow': [55.7558, 37.6173],
  'Europe/Rome': [41.9028, 12.4964],
  'Europe/Stockholm': [59.3293, 18.0686],
  'Europe/Vienna': [48.2082, 16.3738],
  'Europe/Warsaw': [52.2297, 21.0122],
  'Europe/Zurich': [47.3769, 8.5417],
  'Pacific/Auckland': [-36.8485, 174.7633],
  'Pacific/Fiji': [-18.1248, 178.4501],
  'Pacific/Honolulu': [21.3069, -157.8583],
  'Pacific/Guam': [13.4443, 144.7937],
};

// Build a simplified city-only mapping for faster fallbacks
const CITY_COORDINATES: Record<string, [number, number]> = {};
Object.entries(TIMEZONE_COORDINATES).forEach(([key, coords]) => {
  const city = key.split('/').pop();
  if (city) {
    CITY_COORDINATES[city.toLowerCase().replace(/_/g, ' ')] = coords;
  }
});

function getOffsetMinutes(tz: string, date: Date): number {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
    });
    const parts = formatter.formatToParts(date);
    const getVal = (type: string) => parseInt(parts.find((p) => p.type === type)?.value || '0', 10);
    const year = getVal('year');
    const month = getVal('month');
    const day = getVal('day');
    let hour = getVal('hour');
    const minute = getVal('minute');
    if (hour === 24) hour = 0;

    const localUtc = Date.UTC(year, month - 1, day, hour, minute);
    const actualUtc = Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      date.getUTCHours(),
      date.getUTCMinutes()
    );
    return Math.round((localUtc - actualUtc) / 60000);
  } catch {
    return 0;
  }
}

/**
 * Resolves a [Latitude, Longitude] coordinate for any IANA timezone string.
 * Uses exact database matching, partial city-name matching, and intelligent UTC offset estimation.
 */
export function getCoordinatesForTimezone(tz: string, date: Date = new Date()): [number, number] {
  // 1. Check exact timezone ID match
  if (TIMEZONE_COORDINATES[tz]) {
    return TIMEZONE_COORDINATES[tz];
  }

  // 2. Check city-only match
  const parts = tz.split('/');
  const cityPart = parts[parts.length - 1]?.toLowerCase().replace(/_/g, ' ') || '';
  if (CITY_COORDINATES[cityPart]) {
    return CITY_COORDINATES[cityPart];
  }

  // 3. Fallback based on timezone offset & geographical continent hints
  const offsetMin = getOffsetMinutes(tz, date);
  const offsetHrs = offsetMin / 60;

  // Approximate longitude: 1 hour offset corresponds to 15 degrees longitude
  let lon = offsetHrs * 15;
  if (lon > 180) lon = 180;
  if (lon < -180) lon = -180;

  // Approximate latitude based on continent names
  let lat = 15.0; // Equator-ish default
  const region = parts[0]?.toLowerCase() || '';

  if (region === 'europe') {
    lat = 48.0;
  } else if (region === 'america') {
    // Determine North or South America based on offset
    lat = lon < -50 ? 38.0 : -15.0;
  } else if (region === 'asia') {
    lat = 30.0;
  } else if (region === 'africa') {
    lat = 0.0;
  } else if (region === 'australia') {
    lat = -25.0;
  } else if (region === 'pacific') {
    lat = -10.0;
  } else if (region === 'atlantic') {
    lat = 30.0;
  } else if (region === 'antarctica') {
    lat = -75.0;
  }

  return [lat, lon];
}
