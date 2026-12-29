import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { transliterateToDevanagari } from './text/devanagari-transliterate';
import {
  handleSatelliteData,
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

  test('handleSatelliteData reads CelesTrak, uses the mirror when it fails, and never makes up an orbit', async () => {
    const one = '1 25544U 98067A   26363.44199439  .00005721  00000+0  10797-3 0  9994';
    const two = '2 25544  51.6327  53.6515 0006433 180.3438 179.7547 15.50043346602025';
    global.fetch = vi.fn().mockRejectedValue(new Error('offline')) as unknown as typeof fetch;
    expect((await handleSatelliteData()).status).toBe(503);

    global.fetch = vi.fn(async (input: RequestInfo | URL) =>
      String(input).includes('celestrak')
        ? new Response('blocked', { status: 403 })
        : new Response(JSON.stringify({ line1: one, line2: two }), { status: 200 }),
    ) as unknown as typeof fetch;
    const res = await handleSatelliteData();
    expect(res.status).toBe(200);
    expect((await res.text()).split('\n').slice(0, 3)).toEqual(['ISS', one, two]);
  });

  test('handleWorldbank shares one request for a burst and reports an outage instead of inventing figures', async () => {
    const fetchSpy = vi.fn().mockRejectedValue(new DOMException('timeout', 'TimeoutError'));
    global.fetch = fetchSpy as unknown as typeof fetch;
    const url = 'https://toolvines.com/api/worldbank?cca2=IN&indicator=SP.DYN.LE00.FE.IN';
    const [first, second] = await Promise.all([handleWorldbank(new Request(url)), handleWorldbank(new Request(url))]);
    expect(first.status).toBe(503);
    expect(second.status).toBe(503);
    expect(first.headers.get('Cache-Control')).toBe('no-store');
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const rows = [{ page: 1 }, [{ date: '2024', value: 72.2 }]];
    global.fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(rows), { status: 200 })) as unknown as typeof fetch;
    const answer = await handleWorldbank(new Request(url));
    expect(await answer.json()).toEqual(rows);
  });
});
