import { Hono } from 'hono';
import { isAllowedAiHost } from '@/lib/ai/http-security';
import { safeEqualToken } from '@/lib/ai/session-token';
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
import {
  handleEngagementComment,
  handleEngagementGet,
  handleEngagementVote,
} from '@/lib/server/handlers/engagement';
import { handleAnalyticsCollect } from '@/lib/server/handlers/analytics';
import {
  handleAdminLogin,
  handleAdminLogout,
  handleAdminModerateComment,
  handleAdminOverview,
  handleAdminSession,
} from '@/lib/server/handlers/admin';
import {
  handleAdminBlogDelete,
  handleAdminBlogGetPost,
  handleAdminBlogList,
  handleAdminBlogSave,
  handleAdminBooksDelete,
  handleAdminBooksSave,
  handleBlogIndexSsr,
  handleBlogPostSsr,
  handleBlogSitemapSsr,
  handlePublicBlogDetail,
  handlePublicBlogList,
} from '@/lib/server/handlers/blog';
import {
  handleAdminSubmissionReview,
  handleAdminSubmissionsList,
  handleBlogSubmissionStatus,
  handleBlogSubmit,
} from '@/lib/server/handlers/blog-submissions';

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
  const verifyOriginAndCors = async (
    c: Parameters<Parameters<Hono['use']>[1]>[0],
    next: () => Promise<void>,
  ) => {
    const expectedSecret = (process.env.ORIGIN_VERIFY_SECRET || '').trim();
    if (expectedSecret) {
      const provided = c.req.header('x-tv-origin-secret') || '';
      if (!safeEqualToken(provided, expectedSecret)) {
        return c.json({ ok: false, message: 'Forbidden direct origin access.' }, 403);
      }
    }

    const corsOrigin = resolveCorsOrigin(c.req.header('origin'));
    if (c.req.method === 'OPTIONS') {
      const headers = new Headers({
        'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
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
  };

  app.use('/api/*', verifyOriginAndCors);
  app.use('/blog', verifyOriginAndCors);
  app.use('/blog/*', verifyOriginAndCors);
  app.use('/sitemaps/blog', verifyOriginAndCors);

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

  app.get('/api/engagement', (c) => handleEngagementGet(c.req.raw));
  app.post('/api/engagement/vote', (c) => handleEngagementVote(c.req.raw));
  app.post('/api/engagement/comment', (c) => handleEngagementComment(c.req.raw));

  app.post('/api/analytics/collect', (c) => handleAnalyticsCollect(c.req.raw));

  app.get('/api/admin/session', (c) => handleAdminSession(c.req.raw));
  app.post('/api/admin/login', (c) => handleAdminLogin(c.req.raw));
  app.post('/api/admin/logout', (c) => handleAdminLogout(c.req.raw));
  app.get('/api/admin/overview', (c) => handleAdminOverview(c.req.raw));
  app.post('/api/admin/comments/moderate', (c) => handleAdminModerateComment(c.req.raw));

  app.get('/api/blog/posts', (c) => handlePublicBlogList(c.req.raw));
  app.get('/api/blog/posts/:slug', (c) => handlePublicBlogDetail(c.req.raw, c.req.param('slug')));

  app.post('/api/blog/submissions', (c) => handleBlogSubmit(c.req.raw));
  app.post('/api/blog/submissions/status', (c) => handleBlogSubmissionStatus(c.req.raw));
  app.get('/api/admin/blog/submissions', (c) => handleAdminSubmissionsList(c.req.raw));
  app.post('/api/admin/blog/submissions', (c) => handleAdminSubmissionReview(c.req.raw));

  app.get('/api/admin/blog/posts', (c) => handleAdminBlogList(c.req.raw));
  app.post('/api/admin/blog/posts', (c) => handleAdminBlogSave(c.req.raw));
  app.get('/api/admin/blog/posts/:slug', (c) => handleAdminBlogGetPost(c.req.raw, c.req.param('slug')));
  app.delete('/api/admin/blog/posts/:slug', (c) => handleAdminBlogDelete(c.req.raw, c.req.param('slug')));
  app.post('/api/admin/blog/books', (c) => handleAdminBooksSave(c.req.raw));
  app.delete('/api/admin/blog/books/:id', (c) => handleAdminBooksDelete(c.req.raw, c.req.param('id')));

  app.get('/blog', (c) => handleBlogIndexSsr(c.req.raw));
  app.get('/blog/', (c) => handleBlogIndexSsr(c.req.raw));
  app.get('/blog/:slug', (c) => handleBlogPostSsr(c.req.raw, c.req.param('slug')));
  app.get('/sitemaps/blog', () => handleBlogSitemapSsr());

  app.notFound((c) => c.json({ ok: false, message: 'API route not found.' }, 404));

  return app;
}

export const apiApp = createApiApp();
