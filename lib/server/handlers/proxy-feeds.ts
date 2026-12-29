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

/** The satellites people look for: the two space stations and Hubble. */
const SATELLITES = [
  { id: 25544, name: 'ISS' },
  { id: 48274, name: 'TIANGONG' },
  { id: 20580, name: 'HUBBLE' },
];

async function fetchOrbit(id: number): Promise<[string, string] | null> {
  const valid = (one?: string, two?: string): [string, string] | null =>
    one?.startsWith('1 ') && two?.startsWith('2 ') ? [one.trim(), two.trim()] : null;
  try {
    const res = await fetch(`https://celestrak.org/NORAD/elements/gp.php?CATNR=${id}&FORMAT=tle`, { signal: AbortSignal.timeout(4000) });
    if (res.ok) {
      const lines = (await res.text()).split('\n').map((line) => line.trim());
      const orbit = valid(lines.find((line) => line.startsWith('1 ')), lines.find((line) => line.startsWith('2 ')));
      if (orbit) return orbit;
    }
  } catch {
    // Try the mirror next.
  }
  try {
    const res = await fetch(`https://tle.ivanstanojevic.me/api/tle/${id}`, { signal: AbortSignal.timeout(4000) });
    if (res.ok) {
      const data = (await res.json()) as { line1?: string; line2?: string };
      return valid(data.line1, data.line2);
    }
  } catch {
    // Reported by the caller.
  }
  return null;
}

/** Current orbits as plain text, three lines for each satellite: name, line 1, line 2. */
export async function handleSatelliteData(): Promise<Response> {
  const cacheKey = 'feed:tle:v2';
  const ok = (body: string) =>
    new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=21600, s-maxage=21600' } });
  const cached = await getCachedFeed(cacheKey);
  if (cached) return ok(cached);

  const orbits = await Promise.all(SATELLITES.map(async ({ id, name }) => ({ name, orbit: await fetchOrbit(id) })));
  const found = orbits.flatMap(({ name, orbit }) => (orbit ? [name, ...orbit] : []));
  if (found.length === 0) {
    return Response.json({ error: 'Satellite data is not available right now.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
  const text = found.join('\n');
  // Keep a partial answer only briefly, so a missing satellite comes back soon.
  if (found.length === SATELLITES.length * 3) await setCachedFeed(cacheKey, text, 21600);
  return ok(text);
}

const inflightWorldBankRequests = new Map<string, Promise<string | null>>();

export async function handleWorldbank(request: Request): Promise<Response> {
  try {
    const { searchParams } = new URL(request.url);
    const cca2 = searchParams.get('cca2')?.toUpperCase() || '';
    const indicator = searchParams.get('indicator') || '';
    const dateRange = searchParams.get('dateRange') || searchParams.get('date') || `2015:${new Date().getUTCFullYear()}`;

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
        const url = `https://api.worldbank.org/v2/country/${encodeURIComponent(cca2)}/indicator/${encodeURIComponent(indicator)}?format=json&per_page=100&date=${encodeURIComponent(dateRange)}`;
        try {
          const res = await fetch(url, { signal: AbortSignal.timeout(7500) });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data) && data.length >= 2 && Array.isArray(data[1])) {
              const serialized = JSON.stringify(data);
              await setCachedFeed(cacheKey, serialized, 86400);
              return serialized;
            }
          }
        } catch (fetchErr) {
          console.warn(
            `[WorldBank Proxy] Fetch failed for ${cca2}/${indicator}:`,
            fetchErr instanceof Error ? fetchErr.message : String(fetchErr),
          );
        }

        // Never invent a figure: the page says the data is unavailable instead.
        return null;
      })().finally(() => {
        inflightWorldBankRequests.delete(cacheKey);
      });
      inflightWorldBankRequests.set(cacheKey, pending);
    }

    const body = await pending;
    if (!body) {
      return Response.json(
        { error: 'World Bank data is not available right now.' },
        { status: 503, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    return new Response(body, {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=86400, s-maxage=86400',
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
