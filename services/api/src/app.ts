import { Hono } from 'hono';
import { isAllowedAiHost } from '@/lib/ai/http-security';
import { getBedrockRegion, isBedrockConfigured } from '@/lib/ai/providers/bedrock-provider';
import { getDynamoAiTableName, isDynamoAiStateConfigured } from '@/lib/ai/dynamodb-store';
import { handleAiProcess, handleAiStatus, handleAiStream } from '@/lib/server/handlers/ai';
import { handleOgSvg } from '@/lib/server/handlers/og';
import {
  handleCountries,
  handleGeocodingReverse,
  handleNetworkGeolocate,
  handleSatelliteData,
  handleSpaceApod,
  handleSpaceLaunches,
  handleWorldbank,
} from '@/lib/server/handlers/proxy-feeds';
import { handleFeedback, handleTelemetryError } from '@/lib/server/handlers/webhooks';

function resolveCorsOrigin(requestOrigin: string | undefined): string | null {
  if (!requestOrigin) return null;
  try {
    const parsed = new URL(requestOrigin);
    if (isAllowedAiHost(parsed.hostname)) {
      return parsed.origin;
    }
  } catch {
    return null;
  }
  return null;
}

export function createApiApp(): Hono {
  const app = new Hono();

  // Origin-verify enforcement so direct *.lambda-url calls bypassing CloudFront are rejected.
  app.use('/api/*', async (c, next) => {
    const expectedSecret = (process.env.ORIGIN_VERIFY_SECRET || '').trim();
    if (expectedSecret) {
      const provided = c.req.header('x-tv-origin-secret') || '';
      if (provided !== expectedSecret) {
        return c.json({ ok: false, message: 'Forbidden direct origin access.' }, 403);
      }
    }

    const corsOrigin = resolveCorsOrigin(c.req.header('origin'));
    if (c.req.method === 'OPTIONS') {
      const headers = new Headers({
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Max-Age': '86400',
      });
      if (corsOrigin) {
        headers.set('Access-Control-Allow-Origin', corsOrigin);
        headers.set('Access-Control-Allow-Credentials', 'true');
        headers.set('Vary', 'Origin');
      }
      return new Response(null, { status: 204, headers });
    }

    await next();

    if (corsOrigin && !c.res.headers.has('Access-Control-Allow-Origin')) {
      c.res.headers.set('Access-Control-Allow-Origin', corsOrigin);
      c.res.headers.set('Access-Control-Allow-Credentials', 'true');
      c.res.headers.append('Vary', 'Origin');
    }
  });

  app.get('/api/health', (c) =>
    c.json(
      {
        ok: true,
        service: 'toolvines-api',
        bedrockEnabled: isBedrockConfigured(),
        bedrockRegion: getBedrockRegion(),
        dynamoStateConfigured: isDynamoAiStateConfigured(),
        dynamoTable: getDynamoAiTableName() || null,
        guardrailConfigured: Boolean((process.env.BEDROCK_GUARDRAIL_ID || '').trim()),
        timestamp: new Date().toISOString(),
      },
      200,
      { 'Cache-Control': 'no-store' },
    ),
  );

  app.get('/api/ai/status', (c) => handleAiStatus(c.req.raw));
  app.post('/api/ai/process', (c) => handleAiProcess(c.req.raw));
  app.post('/api/ai/stream', (c) => handleAiStream(c.req.raw));

  app.get('/api/countries', (c) => handleCountries(c.req.raw));
  app.get('/api/geocoding/reverse', (c) => handleGeocodingReverse(c.req.raw));
  app.get('/api/satellite-data', () => handleSatelliteData());
  app.get('/api/space-apod', (c) => handleSpaceApod(c.req.raw));
  app.get('/api/space/launches', () => handleSpaceLaunches());
  app.get('/api/network/geolocate', (c) => handleNetworkGeolocate(c.req.raw));
  app.get('/api/worldbank', (c) => handleWorldbank(c.req.raw));

  app.post('/api/feedback', (c) => handleFeedback(c.req.raw));
  app.post('/api/telemetry/error', (c) => handleTelemetryError(c.req.raw));
  app.get('/api/og', (c) => handleOgSvg(c.req.raw));

  app.notFound((c) => c.json({ ok: false, message: 'API route not found.' }, 404));

  return app;
}

export const apiApp = createApiApp();
