import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { transliterateToDevanagari } from './text/devanagari-transliterate';
import { createResilientTileLayer, MAP_TILE_THEMES } from './maps/leaflet-tiles';
import {
  handleCountries,
  handleGeocodingReverse,
  handleNetworkGeolocate,
  handleSatelliteData,
  handleSpaceApod,
  handleSpaceLaunches,
  handleWorldbank,
} from './server/handlers/proxy-feeds';

describe('Resilient API feeds, map tiles, and offline transliteration', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
    delete process.env.DYNAMODB_AI_TABLE;
    delete process.env.AI_STATE_DYNAMODB_TABLE;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('transliterateToDevanagari converts common Latin phonetic words without network', () => {
    expect(transliterateToDevanagari('')).toBe('');
    expect(transliterateToDevanagari('namaste')).toBe('नमस्ते');
    expect(transliterateToDevanagari('bharat 2026!')).toBe('भरत 2026!');
  });

  test('createResilientTileLayer switches automatically to fallback URL after 3 tile errors', () => {
    const handlers: Record<string, () => void> = {};
    const mockLayer: any = {
      _url: MAP_TILE_THEMES.dark.url,
      on(evt: string, fn: () => void) {
        handlers[evt] = fn;
        return this;
      },
      setUrl(url: string) {
        this._url = url;
      },
      options: {},
      addTo: vi.fn(),
    };
    const mockL = {
      tileLayer: vi.fn(() => mockLayer),
    };

    const layer = createResilientTileLayer(mockL, {}, 'dark', 'satellite');
    expect(layer._url).toBe(MAP_TILE_THEMES.dark.url);

    handlers.tileerror();
    handlers.tileerror();
    expect(layer._url).toBe(MAP_TILE_THEMES.dark.url);

    handlers.tileerror();
    expect(layer._url).toBe(MAP_TILE_THEMES.satellite.url);

    layer._tvSwitchTheme('street');
    expect(layer._url).toBe(MAP_TILE_THEMES.street.url);
  });

  test('handleGeocodingReverse validates coords and normalizes BigDataCloud -> Photon fallback', async () => {
    const badRes = await handleGeocodingReverse(
      new Request('https://toolvines.com/api/geocoding/reverse?lat=999&lon=10'),
    );
    expect(badRes.status).toBe(400);

    global.fetch = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          city: 'Bengaluru',
          principalSubdivision: 'Karnataka',
          countryName: 'India',
          countryCode: 'IN',
        }),
        { status: 200 },
      ),
    );

    const bdcRes = await handleGeocodingReverse(
      new Request('https://toolvines.com/api/geocoding/reverse?lat=12.9716&lon=77.5946'),
    );
    expect(bdcRes.status).toBe(200);
    const json = await bdcRes.json();
    expect(json.display_name).toBe('Bengaluru, Karnataka, India');
    expect(json.source).toBe('bigdatacloud');
  });

  test('handleSpaceLaunches fetches SpaceDevs 2.3.0 and normalizes launch payload', async () => {
    global.fetch = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          results: [
            {
              id: 'launch-1',
              name: 'Falcon 9 | Starlink',
              mission: { name: 'Starlink Group', description: 'Orbital broadband deployment.' },
              launch_service_provider: { name: 'SpaceX' },
              rocket: { configuration: { name: 'Falcon 9 Block 5' } },
              pad: { location: { name: 'Kennedy Space Center, FL' } },
              net: '2026-12-20T12:00:00Z',
              slug: 'falcon-9-starlink',
            },
          ],
        }),
        { status: 200 },
      ),
    );

    const res = await handleSpaceLaunches();
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.source).toBe('thespacedevs-2.3.0');
    expect(data.launches[0].provider.name).toBe('SpaceX');
  });

  test('handleSpaceApod falls back to NASA Image Library when APOD DEMO_KEY returns 429', async () => {
    global.fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response('Rate limited', { status: 429 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            collection: {
              items: [
                {
                  data: [{ title: 'Carina Deep Field', description: 'JWST infrared view' }],
                  links: [{ href: 'https://images-assets.nasa.gov/image/carina.jpg' }],
                },
              ],
            },
          }),
          { status: 200 },
        ),
      );

    const res = await handleSpaceApod(
      new Request('https://toolvines.com/api/space-apod?date=2026-06-15'),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.title).toBe('Carina Deep Field');
    expect(json.source).toBe('nasa-image-library');
  });

  test('handleNetworkGeolocate blocks private IPs against SSRF and geolocates public IP', async () => {
    const privateRes = await handleNetworkGeolocate(
      new Request('https://toolvines.com/api/network/geolocate?host=127.0.0.1'),
    );
    expect(privateRes.status).toBe(422);

    global.fetch = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          cityName: 'Mumbai',
          countryName: 'India',
          latitude: 19.076,
          longitude: 72.8777,
        }),
        { status: 200 },
      ),
    );

    const pubRes = await handleNetworkGeolocate(
      new Request('https://toolvines.com/api/network/geolocate?host=1.1.1.1'),
    );
    expect(pubRes.status).toBe(200);
    const json = await pubRes.json();
    expect(json.city).toBe('Mumbai, India');
    expect(json.source).toBe('freeipapi');
  });

  test('handleSpaceApod parses NASA Science APOD archive cleanly without requiring an API key', async () => {
    const sampleHtml = `
      <html>
        <head>
          <meta property="og:title" content="APOD: 2025 January 1 - Alpha Centauri - NASA Science" />
          <meta property="og:image" content="https://assets.science.nasa.gov/dynamicimage/alpha.jpg" />
        </head>
        <body>
          <p>Discover the cosmos! Each day a different image...</p>
          <p>Alpha Centauri is the closest star system to the Sun, located just over four light-years away in the southern constellation Centaurus.</p>
        </body>
      </html>
    `;
    const mockedUrlRes = new Response(sampleHtml, { status: 200 });
    Object.defineProperty(mockedUrlRes, 'url', {
      value: 'https://science.nasa.gov/image-article/apod-2025-january-1-alpha-centauri/',
    });
    global.fetch = vi.fn().mockResolvedValueOnce(mockedUrlRes);

    const res = await handleSpaceApod(
      new Request('https://toolvines.com/api/space-apod?date=2025-01-01'),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.title).toBe('Alpha Centauri');
    expect(json.url).toBe('https://assets.science.nasa.gov/dynamicimage/alpha.jpg');
    expect(json.source).toBe('nasa-science-apod');
  });

  test('handleCountries and handleSatelliteData serve keyless open-source mirrors', async () => {
    global.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('worldbank.org')) {
        return new Response(
          JSON.stringify([
            { page: 1 },
            [{ country: { id: 'IN' }, countryiso3code: 'IND', value: 1463865525 }],
          ]),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify([{ name: { common: 'India' }, cca2: 'IN', cca3: 'IND', area: 3287263 }]),
        { status: 200 },
      );
    }) as unknown as typeof fetch;
    const cRes = await handleCountries(new Request('https://toolvines.com/api/countries?limit=10'));
    expect(cRes.status).toBe(200);
    const countries = await cRes.json();
    expect(countries[0].population).toBe(1463865525);
    expect(countries[0].flags.png).toBe('https://flagcdn.com/w320/in.png');

    global.fetch = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          member: [
            {
              name: 'ISS (ZARYA)',
              line1: '1 25544U 98067A   26345.25000000  .00012000  00000+0  21500-3 0  9998',
              line2: '2 25544  51.6350 245.1200 0006200 112.4000 248.1000 15.49580000486001',
            },
          ],
        }),
        { status: 200 },
      ),
    );
    const tleRes = await handleSatelliteData();
    expect(tleRes.status).toBe(200);
    const tleText = await tleRes.text();
    expect(tleText).toContain('ISS (ZARYA)');
  });

  test('handleWorldbank deduplicates burst requests and short-caches fallback on timeout', async () => {
    const fetchSpy = vi.fn().mockRejectedValue(new DOMException('The operation was aborted due to timeout', 'TimeoutError'));
    global.fetch = fetchSpy as unknown as typeof fetch;

    const reqUrl = 'https://toolvines.com/api/worldbank?cca2=IN&indicator=SP.DYN.LE00.FE.IN';
    const [r1, r2] = await Promise.all([
      handleWorldbank(new Request(reqUrl)),
      handleWorldbank(new Request(reqUrl)),
    ]);
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const payload = await r1.json();
    expect(Array.isArray(payload)).toBe(true);
    expect(payload[1][0].value).toBe(69.0);

    // Subsequent call within 15-minute memory fallback window avoids hammering timed-out upstream again
    const r3 = await handleWorldbank(new Request(reqUrl));
    expect(r3.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
