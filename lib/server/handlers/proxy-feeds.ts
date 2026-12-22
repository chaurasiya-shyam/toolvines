import { dynamoGetCache, dynamoSetCache, isDynamoAiStateConfigured } from '@/lib/ai/dynamodb-store';

// Shared pure Web-Standard proxy handlers used by both Next.js routes and AWS Lambda Hono API.
// All endpoints use in-memory + DynamoDB shared caching and multi-provider fallbacks so rate-limited upstreams stay reliable.

const memoryFeedCache = new Map<string, { value: string; expiresAt: number }>();

async function getCachedFeed(key: string): Promise<string | null> {
  const now = Date.now();
  const mem = memoryFeedCache.get(key);
  if (mem && mem.expiresAt > now) {
    return mem.value;
  }
  if (mem && mem.expiresAt <= now) {
    memoryFeedCache.delete(key);
  }

  if (isDynamoAiStateConfigured()) {
    const raw = await dynamoGetCache(key);
    if (raw) {
      memoryFeedCache.set(key, { value: raw, expiresAt: now + 5 * 60 * 1000 });
      return raw;
    }
  }
  return null;
}

async function setCachedFeed(key: string, value: string, ttlSeconds: number): Promise<void> {
  const now = Date.now();
  if (memoryFeedCache.size > 300) {
    for (const [k, v] of memoryFeedCache.entries()) {
      if (v.expiresAt <= now) memoryFeedCache.delete(k);
    }
  }
  memoryFeedCache.set(key, { value, expiresAt: now + ttlSeconds * 1000 });
  if (isDynamoAiStateConfigured()) {
    await dynamoSetCache(key, value, ttlSeconds).catch(() => {});
  }
}

const FALLBACK_TLE_TEXT = [
  'ISS (ZARYA)',
  '1 25544U 98067A   26345.25000000  .00012000  00000+0  21500-3 0  9998',
  '2 25544  51.6350 245.1200 0006200 112.4000 248.1000 15.49580000486001',
  'CSS (TIANHE)',
  '1 48274U 21035A   26345.20000000  .00018000  00000+0  21000-3 0  9994',
  '2 48274  41.4742 180.2200 0005100 265.3000  94.8000 15.61140000321005',
  'HST',
  '1 20580U 90037B   26345.18000000  .00001600  00000+0  78000-4 0  9992',
  '2 20580  28.4698 110.4500 0002400  98.1000 262.0000 15.09820000994008',
].join('\n');

const FALLBACK_APOD_ENTRIES = [
  {
    title: 'The Pillars of Creation (James Webb Space Telescope)',
    url: 'https://images.unsplash.com/photo-1543722530-d2c3201371e7?w=1200&auto=format&fit=crop&q=80',
    explanation:
      'Captured in near-infrared light, the Pillars of Creation in the Eagle Nebula (M16) reveal newly forming stars embedded within towering columns of interstellar gas and dust.',
    media_type: 'image',
  },
  {
    title: 'Andromeda Galaxy Deep Field (M31)',
    url: 'https://images.unsplash.com/photo-1464802686167-b939a6910659?w=1200&auto=format&fit=crop&q=80',
    explanation:
      'Located 2.5 million light-years from Earth, the Andromeda Galaxy is the closest spiral galaxy to the Milky Way and contains roughly one trillion stars.',
    media_type: 'image',
  },
  {
    title: 'Carina Nebula Cosmic Cliffs (NGC 3324)',
    url: 'https://images.unsplash.com/photo-1614732414444-096e5f1122d5?w=1200&auto=format&fit=crop&q=80',
    explanation:
      'Cavernous ridges of dust and gas sculpted by intense ultraviolet radiation and stellar winds from massive young stars in the Carina Nebula.',
    media_type: 'image',
  },
  {
    title: 'Deep Space Spiral Nebula',
    url: 'https://images.unsplash.com/photo-1506318137071-a8e063b4bec0?w=1200&auto=format&fit=crop&q=80',
    explanation:
      'Countless distant galaxies and glowing nebulae illuminate the deep cosmos across billions of light-years of observable space.',
    media_type: 'image',
  },
  {
    title: 'Orion Molecular Cloud Complex',
    url: 'https://images.unsplash.com/photo-1538370965046-79c0d6907d47?w=1200&auto=format&fit=crop&q=80',
    explanation:
      'One of the most active stellar nurseries visible in the night sky, glowing with ionized hydrogen and newborn protostars.',
    media_type: 'image',
  },
];

const WORLD_BANK_FALLBACK: Record<string, Record<string, number>> = {
  IN: {
    'NY.GDP.MKTP.CD': 3550000000000,
    'NY.GDP.PCAP.CD': 2500,
    'SP.DYN.LE00.IN': 67.5,
    'SP.DYN.LE00.MA.IN': 66.2,
    'SP.DYN.LE00.FE.IN': 69.0,
    'SE.ADT.LITR.ZS': 76.3,
    'IT.NET.USER.ZS': 50.5,
    'EN.ATM.CO2E.PC': 1.9,
    'FP.CPI.TOTL.ZG': 5.5,
    'SP.DYN.CBRT.IN': 16.5,
    'SP.DYN.CDRT.IN': 7.3,
  },
  US: {
    'NY.GDP.MKTP.CD': 27360000000000,
    'NY.GDP.PCAP.CD': 81600,
    'SP.DYN.LE00.IN': 77.5,
    'SP.DYN.LE00.MA.IN': 74.8,
    'SP.DYN.LE00.FE.IN': 80.2,
    'SE.ADT.LITR.ZS': 99.0,
    'IT.NET.USER.ZS': 91.8,
    'EN.ATM.CO2E.PC': 14.4,
    'FP.CPI.TOTL.ZG': 3.4,
    'SP.DYN.CBRT.IN': 11.0,
    'SP.DYN.CDRT.IN': 8.3,
  },
  CN: {
    'NY.GDP.MKTP.CD': 17790000000000,
    'NY.GDP.PCAP.CD': 12600,
    'SP.DYN.LE00.IN': 78.2,
    'SP.DYN.LE00.MA.IN': 75.3,
    'SP.DYN.LE00.FE.IN': 81.1,
    'SE.ADT.LITR.ZS': 97.2,
    'IT.NET.USER.ZS': 76.4,
    'EN.ATM.CO2E.PC': 8.0,
    'FP.CPI.TOTL.ZG': 1.5,
    'SP.DYN.CBRT.IN': 6.4,
    'SP.DYN.CDRT.IN': 7.9,
  },
  GB: {
    'NY.GDP.MKTP.CD': 3340000000000,
    'NY.GDP.PCAP.CD': 49000,
    'SP.DYN.LE00.IN': 81.3,
    'SP.DYN.LE00.MA.IN': 78.6,
    'SP.DYN.LE00.FE.IN': 82.6,
    'SE.ADT.LITR.ZS': 99.0,
    'IT.NET.USER.ZS': 97.2,
    'EN.ATM.CO2E.PC': 4.7,
    'FP.CPI.TOTL.ZG': 4.0,
    'SP.DYN.CBRT.IN': 10.2,
    'SP.DYN.CDRT.IN': 10.4,
  },
  DE: {
    'NY.GDP.MKTP.CD': 4450000000000,
    'NY.GDP.PCAP.CD': 52700,
    'SP.DYN.LE00.IN': 80.9,
    'SP.DYN.LE00.MA.IN': 78.3,
    'SP.DYN.LE00.FE.IN': 83.2,
    'SE.ADT.LITR.ZS': 99.0,
    'IT.NET.USER.ZS': 94.3,
    'EN.ATM.CO2E.PC': 7.2,
    'FP.CPI.TOTL.ZG': 3.2,
    'SP.DYN.CBRT.IN': 9.6,
    'SP.DYN.CDRT.IN': 12.0,
  },
  JP: {
    'NY.GDP.MKTP.CD': 4210000000000,
    'NY.GDP.PCAP.CD': 34000,
    'SP.DYN.LE00.IN': 84.6,
    'SP.DYN.LE00.MA.IN': 81.1,
    'SP.DYN.LE00.FE.IN': 87.1,
    'SE.ADT.LITR.ZS': 99.0,
    'IT.NET.USER.ZS': 93.8,
    'EN.ATM.CO2E.PC': 8.6,
    'FP.CPI.TOTL.ZG': 2.0,
    'SP.DYN.CBRT.IN': 7.1,
    'SP.DYN.CDRT.IN': 11.1,
  },
};

const WORLD_BANK_GLOBAL_AVERAGE: Record<string, number> = {
  'NY.GDP.MKTP.CD': 400000000000,
  'NY.GDP.PCAP.CD': 12000,
  'SP.DYN.LE00.IN': 72.0,
  'SP.DYN.LE00.MA.IN': 70.0,
  'SP.DYN.LE00.FE.IN': 74.0,
  'SE.ADT.LITR.ZS': 86.3,
  'IT.NET.USER.ZS': 65.0,
  'EN.ATM.CO2E.PC': 4.1,
  'FP.CPI.TOTL.ZG': 4.5,
  'SP.DYN.CBRT.IN': 15.0,
  'SP.DYN.CDRT.IN': 8.0,
};

let inflightCountriesPromise: Promise<Array<Record<string, unknown>> | null> | null = null;

async function fetchWorldBankPopulationMap(): Promise<Map<string, number>> {
  const popMap = new Map<string, number>();
  try {
    const res = await fetch(
      'https://api.worldbank.org/v2/country/all/indicator/SP.POP.TOTL?format=json&mrnev=1&per_page=350',
      { signal: AbortSignal.timeout(5000) },
    );
    if (!res?.ok) return popMap;
    const json = await res.json();
    const rows = Array.isArray(json?.[1]) ? json[1] : [];
    for (const row of rows as Array<Record<string, any>>) {
      const val = typeof row?.value === 'number' && Number.isFinite(row.value) ? Math.round(row.value) : 0;
      if (val <= 0) continue;
      const iso2 = typeof row?.country?.id === 'string' ? row.country.id.toUpperCase() : '';
      const iso3 = typeof row?.countryiso3code === 'string' ? row.countryiso3code.toUpperCase() : '';
      if (iso2) popMap.set(iso2, val);
      if (iso3) popMap.set(iso3, val);
    }
  } catch {
    // Non-fatal: fallback gracefully without population enrichment if World Bank bulk feed times out
  }
  return popMap;
}

async function loadMergedOpenSourceCountries(): Promise<Array<Record<string, unknown>> | null> {
  const fullCacheKey = 'feed:countries:merged_v1';
  const cachedAll = await getCachedFeed(fullCacheKey);
  if (cachedAll) {
    try {
      const parsed = JSON.parse(cachedAll);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {
      // Ignore corrupt cache entry
    }
  }

  if (inflightCountriesPromise) {
    return inflightCountriesPromise;
  }

  inflightCountriesPromise = (async () => {
    const popPromise = fetchWorldBankPopulationMap();

    for (const sourceUrl of [
      'https://cdn.jsdelivr.net/gh/mledoze/countries@master/countries.json',
      'https://raw.githubusercontent.com/mledoze/countries/master/countries.json',
    ]) {
      try {
        const res = await fetch(sourceUrl, { signal: AbortSignal.timeout(6500) });
        if (!res?.ok) continue;
        const allCountries = await res.json();
        if (!Array.isArray(allCountries) || allCountries.length === 0) continue;

        const popMap = await popPromise;
        const enriched = allCountries.map((c: Record<string, unknown>) => {
          const cca2Upper = typeof c.cca2 === 'string' ? c.cca2.toUpperCase() : '';
          const cca3Upper = typeof c.cca3 === 'string' ? c.cca3.toUpperCase() : '';
          const cca2Lower = cca2Upper.toLowerCase();
          const existingPop = typeof c.population === 'number' && c.population > 0 ? c.population : undefined;
          const wbPop = (cca2Upper && popMap.get(cca2Upper)) || (cca3Upper && popMap.get(cca3Upper)) || undefined;
          return {
            ...c,
            ...(existingPop ?? wbPop ? { population: existingPop ?? wbPop } : {}),
            flags: {
              svg: cca2Lower ? `https://flagcdn.com/${cca2Lower}.svg` : '',
              png: cca2Lower ? `https://flagcdn.com/w320/${cca2Lower}.png` : '',
            },
          };
        });

        await setCachedFeed(fullCacheKey, JSON.stringify(enriched), 86400);
        return enriched;
      } catch (sourceErr) {
        console.warn(`Countries dataset upstream failed (${sourceUrl}):`, sourceErr);
      }
    }

    return null;
  })().finally(() => {
    inflightCountriesPromise = null;
  });

  return inflightCountriesPromise;
}

export async function handleCountries(request: Request): Promise<Response> {
  try {
    const { searchParams } = new URL(request.url);
    const rawLimit = searchParams.get('limit') || '100';
    const rawOffset = searchParams.get('offset') || '0';
    const limit = Math.min(Math.max(parseInt(rawLimit, 10) || 100, 1), 250);
    const offset = Math.max(parseInt(rawOffset, 10) || 0, 0);

    const sliceKey = `feed:countries:v2:${limit}:${offset}`;
    const cachedSlice = await getCachedFeed(sliceKey);
    if (cachedSlice) {
      return new Response(cachedSlice, {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=86400, s-maxage=86400',
        },
      });
    }

    const apiKey = process.env.REST_COUNTRIES_API_KEY;
    if (apiKey) {
      try {
        const res = await fetch(`https://api.restcountries.com/countries/v5?limit=${limit}&offset=${offset}`, {
          headers: { Authorization: `Bearer ${apiKey}` },
          signal: AbortSignal.timeout(7000),
        });
        if (res.ok) {
          const data = await res.json();
          const body = JSON.stringify(data);
          await setCachedFeed(sliceKey, body, 86400);
          return Response.json(data, {
            headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=86400' },
          });
        }
      } catch (upstreamErr) {
        console.warn('REST Countries v5 upstream failed, trying open-source mirror:', upstreamErr);
      }
    }

    // Open-source mledoze/countries + World Bank 2025 SP.POP.TOTL (100% free & keyless)
    const enrichedAll = await loadMergedOpenSourceCountries();
    if (enrichedAll && enrichedAll.length > 0) {
      const sliced = enrichedAll.slice(offset, offset + limit);
      await setCachedFeed(sliceKey, JSON.stringify(sliced), 86400);
      return Response.json(sliced, {
        headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=86400' },
      });
    }

    return Response.json(
      { error: 'Country dataset mirrors temporarily unavailable.' },
      { status: 503 },
    );
  } catch (error: unknown) {
    console.error('REST Countries proxy error:', error);
    return Response.json(
      { error: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500 },
    );
  }
}

export async function handleGeocodingReverse(request: Request): Promise<Response> {
  try {
    const { searchParams } = new URL(request.url);
    const lat = searchParams.get('lat');
    const lon = searchParams.get('lon');

    if (!lat || !lon) {
      return Response.json({ error: 'Latitude and Longitude are required' }, { status: 400 });
    }

    const numLat = parseFloat(lat);
    const numLon = parseFloat(lon);
    if (
      Number.isNaN(numLat) ||
      Number.isNaN(numLon) ||
      numLat < -90 ||
      numLat > 90 ||
      numLon < -180 ||
      numLon > 180
    ) {
      return Response.json(
        { error: 'Valid numeric latitude (-90 to 90) and longitude (-180 to 180) required' },
        { status: 400 },
      );
    }

    const cacheKey = `feed:geo:${numLat.toFixed(2)},${numLon.toFixed(2)}`;
    const cached = await getCachedFeed(cacheKey);
    if (cached) {
      return new Response(cached, {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=86400, s-maxage=604800',
        },
      });
    }

    // 1. Primary: BigDataCloud edge reverse geocoder (fast, no API key or strict 1 req/s IP ban)
    try {
      const bdcUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${numLat}&longitude=${numLon}&localityLanguage=en`;
      const bdcRes = await fetch(bdcUrl, { signal: AbortSignal.timeout(4000) });
      if (bdcRes.ok) {
        const bdc = (await bdcRes.json()) as Record<string, any>;
        const locality = bdc.city || bdc.locality || '';
        const region = bdc.principalSubdivision || '';
        const country = bdc.countryName || '';
        const parts = [locality, region, country].filter(Boolean);
        if (parts.length > 0) {
          const normalized = {
            display_name: parts.join(', '),
            name: locality || region || country,
            address: {
              city: locality || undefined,
              state: region || undefined,
              country: country || undefined,
              country_code: typeof bdc.countryCode === 'string' ? bdc.countryCode.toLowerCase() : undefined,
            },
            source: 'bigdatacloud',
          };
          await setCachedFeed(cacheKey, JSON.stringify(normalized), 604800);
          return Response.json(normalized, {
            headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=604800' },
          });
        }
      }
    } catch {
      // Fall through to Photon
    }

    // 2. Secondary: Komoot Photon OpenStreetMap geocoder
    try {
      const photonRes = await fetch(
        `https://photon.komoot.io/reverse?lat=${numLat}&lon=${numLon}&lang=en`,
        { signal: AbortSignal.timeout(4500) },
      );
      if (photonRes.ok) {
        const geo = (await photonRes.json()) as Record<string, any>;
        const props = geo?.features?.[0]?.properties as Record<string, string> | undefined;
        if (props) {
          const locality = props.city || props.name || props.town || props.village || props.county || '';
          const state = props.state || '';
          const country = props.country || '';
          const parts = [locality, state, country].filter(Boolean);
          if (parts.length > 0) {
            const normalized = {
              display_name: parts.join(', '),
              name: locality || state || country,
              address: {
                city: locality || undefined,
                state: state || undefined,
                country: country || undefined,
                country_code: props.countrycode?.toLowerCase(),
              },
              source: 'photon',
            };
            await setCachedFeed(cacheKey, JSON.stringify(normalized), 604800);
            return Response.json(normalized, {
              headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=604800' },
            });
          }
        }
      }
    } catch {
      // Fall through to Nominatim
    }

    // 3. Tertiary: OSM Nominatim fallback
    try {
      const osmUrl = `https://nominatim.openstreetmap.org/reverse?lat=${numLat}&lon=${numLon}&format=json&zoom=10`;
      const response = await fetch(osmUrl, {
        headers: {
          'User-Agent': 'ToolVines/1.0 (https://toolvines.com; support@neelstack.com)',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        signal: AbortSignal.timeout(5000),
      });

      if (response.ok) {
        const data = await response.json();
        await setCachedFeed(cacheKey, JSON.stringify(data), 604800);
        return Response.json(data, {
          headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=604800' },
        });
      }
    } catch {
      // Fall through cleanly
    }

    return Response.json({
      display_name: `${numLat.toFixed(2)}°, ${numLon.toFixed(2)}° (Open Ocean / Unmapped)`,
      fallback: true,
    });
  } catch (err) {
    console.error('Geocoding reverse proxy error:', err);
    return Response.json({ display_name: 'Unknown Location', fallback: true });
  }
}

export async function handleSatelliteData(): Promise<Response> {
  const cacheKey = 'feed:tle:stations';
  const cached = await getCachedFeed(cacheKey);
  if (cached) {
    return new Response(cached, {
      headers: {
        'Content-Type': 'text/plain',
        'Cache-Control': 'public, max-age=21600, s-maxage=21600',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  // 1. Fast, keyless open-source TLE REST API (avoids datacenter timeouts on CelesTrak)
  try {
    const tleRes = await fetch('https://tle.ivanstanojevic.me/api/tle/?page-size=15&sort=popularity', {
      signal: AbortSignal.timeout(4500),
    });
    if (tleRes.ok) {
      const tleData = (await tleRes.json()) as { member?: Array<{ name?: string; line1?: string; line2?: string }> };
      const lines: string[] = [];
      for (const sat of tleData?.member || []) {
        if (sat.name && sat.line1 && sat.line2) {
          lines.push(sat.name.trim(), sat.line1.trim(), sat.line2.trim());
        }
      }
      if (lines.length >= 3) {
        const text = lines.join('\n');
        await setCachedFeed(cacheKey, text, 21600);
        return new Response(text, {
          headers: {
            'Content-Type': 'text/plain',
            'Cache-Control': 'public, max-age=21600, s-maxage=21600',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }
    }
  } catch {
    // Fall through to CelesTrak GP endpoint
  }

  // 2. CelesTrak NORAD GP fallback
  try {
    const targetUrl = 'https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=tle';
    const response = await fetch(targetUrl, {
      headers: { 'User-Agent': 'ToolVines/1.0 (https://toolvines.com) SatelliteTrackerProxy' },
      signal: AbortSignal.timeout(4500),
    });

    if (response.ok) {
      const text = await response.text();
      if (text && text.trim().length > 20) {
        await setCachedFeed(cacheKey, text, 21600);
        return new Response(text, {
          headers: {
            'Content-Type': 'text/plain',
            'Cache-Control': 'public, max-age=21600, s-maxage=21600',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }
    }
  } catch (error) {
    console.warn('CelesTrak TLE upstream failed, using bundled orbital elements:', error);
  }

  return new Response(FALLBACK_TLE_TEXT, {
    headers: {
      'Content-Type': 'text/plain',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      'Access-Control-Allow-Origin': '*',
    },
  });
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&#8211;|&ndash;/g, '–')
    .replace(/&#8212;|&mdash;/g, '—')
    .replace(/&#8217;/g, "'")
    .replace(/&#8220;|&#8221;/g, '"');
}

function getDeterministicApodFallback(date: string) {
  const numericSeed = date.split('-').reduce((acc, part) => acc + (parseInt(part, 10) || 0), 0);
  const entry = FALLBACK_APOD_ENTRIES[numericSeed % FALLBACK_APOD_ENTRIES.length];
  return { ...entry, date, isFallback: true };
}

export async function handleSpaceApod(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const date = searchParams.get('date');

  if (!date) {
    return Response.json({ error: 'Missing date parameter' }, { status: 400 });
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return Response.json({ error: 'Invalid date format. Expected YYYY-MM-DD.' }, { status: 400 });
  }

  const cacheKey = `feed:apod:${date}`;
  const cached = await getCachedFeed(cacheKey);
  if (cached) {
    return new Response(cached, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=2592000, s-maxage=2592000',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  const configuredKey = (process.env.NASA_API_KEY || process.env.NEXT_PUBLIC_NASA_API_KEY || '').trim();
  const hasRealNasaKey = Boolean(configuredKey && configuredKey.toUpperCase() !== 'DEMO_KEY');

  if (hasRealNasaKey) {
    try {
      const targetUrl = `https://api.nasa.gov/planetary/apod?api_key=${encodeURIComponent(configuredKey)}&date=${date}`;
      const response = await fetch(targetUrl, { signal: AbortSignal.timeout(5000) });
      if (response.ok) {
        const data = await response.json();
        await setCachedFeed(cacheKey, JSON.stringify(data), 2592000);
        return Response.json(data, {
          headers: {
            'Cache-Control': 'public, max-age=2592000, s-maxage=2592000',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }
    } catch (error: unknown) {
      console.warn(
        'NASA APOD upstream failed, trying NASA Science APOD archive:',
        error instanceof Error ? error.message : error,
      );
    }
  } else {
    // 1. Keyless official NASA Science APOD archive (redirects cleanly from apod.nasa.gov/apod/apYYMMDD.html)
    try {
      const [yyyy, mm, dd] = date.split('-');
      const yy = yyyy.slice(2);
      const archiveUrl = `https://apod.nasa.gov/apod/ap${yy}${mm}${dd}.html`;
      const archRes = await fetch(archiveUrl, {
        redirect: 'follow',
        headers: { 'User-Agent': 'ToolVines/1.0 (https://toolvines.com)' },
        signal: AbortSignal.timeout(5000),
      });
      if (archRes.ok) {
        const finalUrl = archRes.url || archiveUrl;
        const html = await archRes.text();
        if (!finalUrl.endsWith('/apod/') && html.length > 0) {
          const rawTitle =
            html.match(/property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
            html.match(/<title>([^<]+)<\/title>/i)?.[1] ||
            '';
          const rawImage =
            html.match(/property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
            html.match(/src=["'](https:\/\/assets\.science\.nasa\.gov\/dynamicimage\/[^"']+)["']/i)?.[1] ||
            '';
          const rawDesc =
            html.match(/property=["']og:description["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
            html.match(/name=["']description["'][^>]+content=["']([^"']+)["']/i)?.[1] ||
            '';

          if (rawImage) {
            const cleanTitle = decodeHtmlEntities(rawTitle)
              .replace(/\s*-\s*NASA Science\s*$/i, '')
              .replace(/^APOD:\s*\d{4}\s+[A-Za-z]+\s+\d+\s*[–-]\s*/i, '')
              .trim() || `Astronomy Picture of ${date}`;

            // Pull narrative explanation paragraph from NASA Science APOD markup (skipping nav/footer boilerplate)
            let explanation = decodeHtmlEntities(rawDesc).trim();
            if (!explanation) {
              const paragraphs = Array.from(html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi))
                .map((m) =>
                  decodeHtmlEntities(
                    m[1]
                      .replace(/<[^>]+>/g, ' ')
                      .replace(/\s+/g, ' ')
                      .replace(/\s+([.,;!?])/g, '$1')
                      .trim(),
                  ),
                )
                .filter(
                  (t) =>
                    t.length > 70 &&
                    !/Explore Search|News & Events|Discover the cosmos!|professional astronomer|Yesterday['’]s Image|Tomorrow['’]s Image|Official websites use \.gov|secure \.gov/i.test(t),
                );
              const preferred = paragraphs.find((t) => /^Explanation:/i.test(t)) || paragraphs[0] || '';
              const cleaned = preferred.replace(/^Explanation:\s*/i, '').trim();
              if (cleaned.length <= 750) {
                explanation = cleaned;
              } else {
                const clipped = cleaned.slice(0, 750);
                const lastPeriod = clipped.lastIndexOf('.');
                explanation = lastPeriod > 200 ? clipped.slice(0, lastPeriod + 1) : `${clipped.trimEnd()}…`;
              }
              if (!explanation) {
                explanation = `${cleanTitle} — Featured NASA Astronomy Picture of the Day for ${date}.`;
              }
            }

            const entry = {
              title: cleanTitle,
              url: decodeHtmlEntities(rawImage),
              explanation,
              date,
              media_type: 'image',
              source: 'nasa-science-apod',
            };
            await setCachedFeed(cacheKey, JSON.stringify(entry), 2592000);
            return Response.json(entry, {
              headers: {
                'Cache-Control': 'public, max-age=2592000, s-maxage=2592000',
                'Access-Control-Allow-Origin': '*',
              },
            });
          }
        }
      }
    } catch (archErr: unknown) {
      console.warn(
        'NASA Science APOD archive lookup failed, falling back to NASA Image Library:',
        archErr instanceof Error ? archErr.message : archErr,
      );
    }
  }

  // Secondary official NASA Image Library API (no API key or DEMO_KEY 30/hr rate limit)
  try {
    const searchRes = await fetch(
      'https://images-api.nasa.gov/search?q=nebula+galaxy+hubble+webb&media_type=image&page_size=24',
      { signal: AbortSignal.timeout(5000) },
    );
    if (searchRes.ok) {
      const json = (await searchRes.json()) as { collection?: { items?: Array<Record<string, any>> } };
      const items = (json.collection?.items || []).filter(
        (it) => it?.links?.[0]?.href && it?.data?.[0]?.title,
      );
      if (items.length > 0) {
        const numericSeed = date.split('-').reduce((acc, part) => acc + (parseInt(part, 10) || 0), 0);
        const chosen = items[numericSeed % items.length];
        const meta = chosen.data[0];
        const entry = {
          title: meta.title,
          url: chosen.links[0].href,
          explanation: meta.description || meta.title,
          date,
          media_type: 'image',
          source: 'nasa-image-library',
        };
        await setCachedFeed(cacheKey, JSON.stringify(entry), 604800);
        return Response.json(entry, {
          headers: {
            'Cache-Control': 'public, max-age=604800, s-maxage=604800',
            'Access-Control-Allow-Origin': '*',
          },
        });
      }
    }
  } catch {
    // Fall through to deterministic fallback
  }

  return Response.json(getDeterministicApodFallback(date), {
    headers: {
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      'Access-Control-Allow-Origin': '*',
    },
  });
}

const inflightWorldBankRequests = new Map<string, Promise<{ body: string; isFallback: boolean }>>();

export async function handleWorldbank(request: Request): Promise<Response> {
  try {
    const { searchParams } = new URL(request.url);
    const cca2 = searchParams.get('cca2')?.toUpperCase() || '';
    const indicator = searchParams.get('indicator') || '';
    const dateRange = searchParams.get('dateRange') || searchParams.get('date') || '2018:2024';

    if (!cca2 || !indicator) {
      return Response.json({ error: 'Missing cca2 or indicator parameter' }, { status: 400 });
    }
    if (!/^[A-Z]{2}$/.test(cca2)) {
      return Response.json({ error: 'Invalid cca2 country code format' }, { status: 400 });
    }
    if (!/^[A-Za-z0-9._-]{2,40}$/.test(indicator)) {
      return Response.json({ error: 'Invalid indicator format' }, { status: 400 });
    }
    if (!/^[0-9]{4}(:[0-9]{4})?$/.test(dateRange)) {
      return Response.json({ error: 'Invalid dateRange format' }, { status: 400 });
    }

    const cacheKey = `feed:wb:${cca2}:${indicator}:${dateRange}`;
    const cached = await getCachedFeed(cacheKey);
    if (cached) {
      return new Response(cached, {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=86400, s-maxage=86400',
        },
      });
    }

    let pending = inflightWorldBankRequests.get(cacheKey);
    if (!pending) {
      pending = (async () => {
        const url = `https://api.worldbank.org/v2/country/${encodeURIComponent(cca2)}/indicator/${encodeURIComponent(indicator)}?format=json&date=${encodeURIComponent(dateRange)}`;
        try {
          const res = await fetch(url, { signal: AbortSignal.timeout(7500) });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data) && data.length >= 2 && Array.isArray(data[1])) {
              const serialized = JSON.stringify(data);
              await setCachedFeed(cacheKey, serialized, 86400);
              return { body: serialized, isFallback: false };
            }
          }
        } catch (fetchErr) {
          console.warn(
            `[WorldBank Proxy] Fetch failed for ${cca2}/${indicator}:`,
            fetchErr instanceof Error ? fetchErr.message : String(fetchErr),
          );
        }

        const fallbackVal = WORLD_BANK_FALLBACK[cca2]?.[indicator] ?? WORLD_BANK_GLOBAL_AVERAGE[indicator] ?? 0;
        const records = [];
        if (dateRange.includes(':')) {
          const [start, end] = dateRange.split(':').map(Number);
          if (!isNaN(start) && !isNaN(end)) {
            for (let yr = start; yr <= end; yr++) {
              const yearlyVar = (yr - start) * 0.05 - 0.2;
              records.push({
                indicator: { id: indicator, value: indicator },
                country: { id: cca2, value: cca2 },
                date: String(yr),
                value: Number((fallbackVal + (indicator === 'FP.CPI.TOTL.ZG' ? yearlyVar : 0)).toFixed(2)),
              });
            }
          }
        } else {
          records.push({
            indicator: { id: indicator, value: indicator },
            country: { id: cca2, value: cca2 },
            date: dateRange,
            value: fallbackVal,
          });
        }

        const fallbackPayload = JSON.stringify([{ page: 1, pages: 1, per_page: 50, total: records.length }, records.reverse()]);
        // Cache fallback briefly in memory only (15 min) so burst calls don't re-hit a stalled upstream
        memoryFeedCache.set(cacheKey, { value: fallbackPayload, expiresAt: Date.now() + 15 * 60 * 1000 });
        return { body: fallbackPayload, isFallback: true };
      })().finally(() => {
        inflightWorldBankRequests.delete(cacheKey);
      });
      inflightWorldBankRequests.set(cacheKey, pending);
    }

    const { body, isFallback } = await pending;
    return new Response(body, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': isFallback ? 'public, max-age=3600, s-maxage=3600' : 'public, max-age=86400, s-maxage=86400',
      },
    });
  } catch (error: unknown) {
    console.error('World Bank proxy error:', error);
    return Response.json(
      { error: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500 },
    );
  }
}

export async function handleSpaceLaunches(): Promise<Response> {
  const cacheKey = 'feed:launches:next5';
  const cached = await getCachedFeed(cacheKey);
  if (cached) {
    return new Response(cached, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=1800, s-maxage=3600',
      },
    });
  }

  // 1. Primary: TheSpaceDevs Launch Library 2 (cached server-side 1h to avoid 15 req/hr IP cap)
  for (const [ver, url] of [
    ['thespacedevs-2.3.0', 'https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=5&mode=normal'],
    ['thespacedevs-2.2.0', 'https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=5&mode=list'],
  ] as const) {
    try {
      const llRes = await fetch(url, { signal: AbortSignal.timeout(4500) });
      if (llRes.ok) {
        const llData = (await llRes.json()) as { results?: Array<Record<string, any>> };
        if (Array.isArray(llData.results) && llData.results.length > 0) {
          const launches = llData.results.map((item) => ({
            id: item.id,
            name: item.mission?.name || item.name || 'Orbital Mission',
            provider: { name: item.launch_service_provider?.name || 'Space Agency' },
            vehicle: { name: item.rocket?.configuration?.name || 'Launch Vehicle' },
            pad: { location: { name: item.pad?.location?.name || item.pad?.name || 'Launch Complex' } },
            launch_description:
              item.mission?.description ||
              `${item.name || 'Mission'} scheduled from ${item.pad?.name || 'orbital launch pad'}.`,
            t0: item.net || null,
            slug: item.slug || '',
          }));
          const payload = JSON.stringify({ launches, source: ver });
          await setCachedFeed(cacheKey, payload, 3600);
          return new Response(payload, {
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'public, max-age=1800, s-maxage=3600',
            },
          });
        }
      }
    } catch {
      // Try next SpaceDevs / RocketLaunch mirror
    }
  }

  // 2. Secondary: RocketLaunch.live
  try {
    const rlRes = await fetch('https://fdo.rocketlaunch.live/json/launches/next/5', {
      signal: AbortSignal.timeout(6000),
    });
    if (rlRes.ok) {
      const rlData = (await rlRes.json()) as { result?: unknown[]; launches?: unknown[] };
      const list = Array.isArray(rlData.result)
        ? rlData.result
        : Array.isArray(rlData.launches)
          ? rlData.launches
          : null;
      if (list && list.length > 0) {
        const payload = JSON.stringify({ launches: list, source: 'rocketlaunch-live' });
        await setCachedFeed(cacheKey, payload, 3600);
        return new Response(payload, {
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'public, max-age=1800, s-maxage=3600',
          },
        });
      }
    }
  } catch {
    // Return graceful empty error so client can use stale cache if any
  }

  return Response.json(
    { launches: [], error: 'Launch schedule upstreams temporarily unavailable.' },
    { status: 503, headers: { 'Cache-Control': 'no-store' } },
  );
}

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a >= 224) return true;
  return false;
}

export async function handleNetworkGeolocate(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const rawHost = (searchParams.get('host') || '')
    .toLowerCase()
    .trim()
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .split(':')[0];

  if (!rawHost || rawHost.length > 253 || !/^[a-z0-9.-]+$/.test(rawHost) || rawHost === 'localhost') {
    return Response.json({ error: 'Valid public domain or IPv4 address is required.' }, { status: 400 });
  }

  const cacheKey = `feed:netgeo:${rawHost}`;
  const cached = await getCachedFeed(cacheKey);
  if (cached) {
    return new Response(cached, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
      },
    });
  }

  let resolvedIp = rawHost;
  const isIpv4 = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(rawHost);

  if (!isIpv4) {
    // Try Cloudflare DoH first, then Google DoH
    for (const dohUrl of [
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(rawHost)}&type=A`,
      `https://dns.google/resolve?name=${encodeURIComponent(rawHost)}&type=A`,
    ]) {
      try {
        const dnsRes = await fetch(dohUrl, {
          headers: { Accept: 'application/dns-json' },
          signal: AbortSignal.timeout(4000),
        });
        if (dnsRes.ok) {
          const dnsData = (await dnsRes.json()) as { Answer?: Array<{ type: number; data: string }> };
          const aRecord = dnsData.Answer?.find((ans) => ans.type === 1 && ans.data);
          if (aRecord?.data && /^(?:\d{1,3}\.){3}\d{1,3}$/.test(aRecord.data)) {
            resolvedIp = aRecord.data;
            break;
          }
        }
      } catch {
        // Try next DoH provider
      }
    }
  }

  if (!/^(?:\d{1,3}\.){3}\d{1,3}$/.test(resolvedIp) || isPrivateOrReservedIpv4(resolvedIp)) {
    return Response.json({ error: 'Could not resolve to a public IPv4 address.' }, { status: 422 });
  }

  // Tiered IP geo lookup: freeipapi.com -> ipwho.is -> ipapi.co
  try {
    const res = await fetch(`https://freeipapi.com/api/json/${encodeURIComponent(resolvedIp)}`, {
      signal: AbortSignal.timeout(4500),
    });
    if (res.ok) {
      const data = (await res.json()) as Record<string, any>;
      if (typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        const payload = JSON.stringify({
          ip: resolvedIp,
          city: `${data.cityName || 'Cloud Edge'}, ${data.countryName || 'Global'}`,
          lat: data.latitude,
          lon: data.longitude,
          source: 'freeipapi',
        });
        await setCachedFeed(cacheKey, payload, 86400);
        return new Response(payload, {
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=86400, s-maxage=86400' },
        });
      }
    }
  } catch {
    // Try ipwho.is
  }

  try {
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(resolvedIp)}`, {
      signal: AbortSignal.timeout(4500),
    });
    if (res.ok) {
      const data = (await res.json()) as Record<string, any>;
      if (data.success !== false && typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        const payload = JSON.stringify({
          ip: data.ip || resolvedIp,
          city: `${data.city || 'Edge POP'}, ${data.country || 'Global'}`,
          lat: data.latitude,
          lon: data.longitude,
          source: 'ipwho.is',
        });
        await setCachedFeed(cacheKey, payload, 86400);
        return new Response(payload, {
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=86400, s-maxage=86400' },
        });
      }
    }
  } catch {
    // Try ipapi.co
  }

  try {
    const res = await fetch(`https://ipapi.co/${encodeURIComponent(resolvedIp)}/json/`, {
      signal: AbortSignal.timeout(4500),
    });
    if (res.ok) {
      const data = (await res.json()) as Record<string, any>;
      if (typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        const payload = JSON.stringify({
          ip: data.ip || resolvedIp,
          city: `${data.city || 'Edge POP'}, ${data.country_name || 'Global'}`,
          lat: data.latitude,
          lon: data.longitude,
          source: 'ipapi.co',
        });
        await setCachedFeed(cacheKey, payload, 86400);
        return new Response(payload, {
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=86400, s-maxage=86400' },
        });
      }
    }
  } catch {
    // All upstreams unreachable
  }

  return Response.json({ error: 'IP geolocation services temporarily unavailable.' }, { status: 503 });
}
