import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { transliterateToDevanagari } from './text/devanagari-transliterate';
import { createResilientTileLayer, MAP_TILE_THEMES } from './maps/leaflet-tiles';
import {
  handleGeocodingReverse,
  handleNetworkGeolocate,
  handleSpaceApod,
  handleSpaceLaunches,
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

    layer._tvSwitchTheme('voyager');
    expect(layer._url).toBe(MAP_TILE_THEMES.voyager.url);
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
});
