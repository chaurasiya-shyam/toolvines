import { describe, expect, test, vi, beforeEach, afterEach } from 'vitest';

const { sendMock } = vi.hoisted(() => ({
  sendMock: vi.fn(),
}));

vi.mock('@aws-sdk/client-dynamodb', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@aws-sdk/client-dynamodb')>();
  return {
    ...actual,
    DynamoDBClient: vi.fn(function MockDynamoClient() {
      return { send: sendMock };
    }),
  };
});

import {
  dynamoAdjustBy,
  dynamoBatchGetItems,
  dynamoGetCache,
  dynamoGetRateLimitCount,
  dynamoIncrCounters,
  dynamoIncrRateLimit,
  dynamoSetCache,
  dynamoTryReserveBudget,
  isDynamoAiStateConfigured,
  resetDynamoClientForTests,
} from './dynamodb-store';
import { checkAiRateLimit, getAiRateLimitStatus } from './rate-limiter-service';
import { createApiApp } from '../../services/api/src/app';
import { resetEngagementLocalStateForTests } from '../server/handlers/engagement';
import { resetAnalyticsLocalStateForTests } from '../server/handlers/analytics';

describe('DynamoDB AI state store & Hono Lambda API', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    resetDynamoClientForTests();
    process.env.DYNAMODB_AI_TABLE = 'tv-ai-state-test';
    process.env.BEDROCK_ENABLED = 'false';
    process.env.GEMINI_API_KEY = '';
    process.env.GROQ_API_KEY = '';
    delete process.env.ORIGIN_VERIFY_SECRET;
    delete process.env.ALLOWED_AI_HOSTS;
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    resetDynamoClientForTests();
  });

  test('detects DynamoDB configuration and ignores expired cached items', async () => {
    expect(isDynamoAiStateConfigured()).toBe(true);

    const pastSeconds = Math.floor(Date.now() / 1000) - 60;
    sendMock.mockResolvedValueOnce({
      Item: {
        pk: { S: 'ai_cache:expired' },
        value: { S: '{"data":"old"}' },
        expiresAt: { N: String(pastSeconds) },
      },
    });
    expect(await dynamoGetCache('ai_cache:expired')).toBeNull();

    const futureSeconds = Math.floor(Date.now() / 1000) + 3600;
    sendMock.mockResolvedValueOnce({
      Item: {
        pk: { S: 'ai_cache:fresh' },
        value: { S: '{"data":"ok"}' },
        expiresAt: { N: String(futureSeconds) },
      },
    });
    expect(await dynamoGetCache('ai_cache:fresh')).toBe('{"data":"ok"}');

    sendMock.mockResolvedValueOnce({});
    expect(await dynamoSetCache('ai_cache:new', '{"data":"x"}', 300)).toBe(true);
  });

  test('rate limiter uses atomic DynamoDB counter when DYNAMODB_AI_TABLE is set', async () => {
    sendMock.mockResolvedValueOnce({
      Attributes: { reqCount: { N: '4' } },
    });
    const incrResult = await checkAiRateLimit('203.0.113.42');
    expect(incrResult.allowed).toBe(true);
    expect(incrResult.remaining).toBe(16);

    sendMock.mockResolvedValueOnce({
      Item: {
        reqCount: { N: '20' },
        expiresAt: { N: String(Math.floor(Date.now() / 1000) + 3600) },
      },
    });
    const statusResult = await getAiRateLimitStatus('203.0.113.42');
    expect(statusResult.allowed).toBe(false);
    expect(statusResult.remaining).toBe(0);

    sendMock.mockResolvedValueOnce({ Attributes: { reqCount: { N: '1' } } });
    expect(await dynamoIncrRateLimit('rate_limit:k', 60)).toBe(1);
  });

  test('Hono API enforces origin-verify secret, exposes /api/health & /api/og, and allows ALLOWED_AI_HOSTS', async () => {
    process.env.ORIGIN_VERIFY_SECRET = 'super-secret-token';
    process.env.ALLOWED_AI_HOSTS = 'd123staging.cloudfront.net';
    const app = createApiApp();

    const blockedRes = await app.request('/api/health');
    expect(blockedRes.status).toBe(403);

    const healthRes = await app.request('/api/health', {
      headers: { 'x-tv-origin-secret': 'super-secret-token' },
    });
    expect(healthRes.status).toBe(200);
    const healthJson = await healthRes.json();
    expect(healthJson.ok).toBe(true);
    expect(healthJson.dynamoStateConfigured).toBe(true);

    sendMock.mockResolvedValueOnce({ Item: undefined });
    const statusRes = await app.request('/api/ai/status', {
      headers: {
        'x-tv-origin-secret': 'super-secret-token',
        Origin: 'https://d123staging.cloudfront.net',
      },
    });
    expect(statusRes.status).toBe(200);
    expect(statusRes.headers.get('access-control-allow-origin')).toBe('https://d123staging.cloudfront.net');
    const statusJson = await statusRes.json();
    expect(statusJson.stateBackend).toBe('dynamodb');

    const ogRes = await app.request('/api/og?title=GST%20Calculator', {
      headers: { 'x-tv-origin-secret': 'super-secret-token' },
    });
    expect(ogRes.status).toBe(200);
    expect(ogRes.headers.get('content-type')).toContain('image/svg+xml');
    const svgText = await ogRes.text();
    expect(svgText).toContain('GST CALCULATOR');

    sendMock.mockResolvedValueOnce({ Item: undefined });
    expect(await dynamoGetRateLimitCount('rate_limit:none')).toBeNull();
  });

  test('dynamoTryReserveBudget and dynamoAdjustBy use hardware-enforced conditional expressions', async () => {
    sendMock.mockResolvedValueOnce({
      Attributes: { reqCount: { N: '5000' } },
    });
    const okReserve = await dynamoTryReserveBudget('ai_global_usd:2026-12-18', 5000, 12_000_000, 86400);
    expect(okReserve.allowed).toBe(true);
    expect(okReserve.newValue).toBe(5000);
    const updateInput = sendMock.mock.calls[0]?.[0]?.input;
    expect(updateInput.ConditionExpression).toContain('attribute_not_exists(reqCount) OR reqCount <= :maxBefore');
    expect(updateInput.ExpressionAttributeValues[':maxBefore'].N).toBe(String(12_000_000 - 5000));

    sendMock.mockRejectedValueOnce(
      Object.assign(new Error('Conditional check failed'), { name: 'ConditionalCheckFailedException' }),
    );
    const blockedReserve = await dynamoTryReserveBudget('ai_global_usd:2026-12-18', 5000, 12_000_000, 86400);
    expect(blockedReserve.allowed).toBe(false);

    sendMock.mockResolvedValueOnce({
      Attributes: { reqCount: { N: '3200' } },
    });
    const adjusted = await dynamoAdjustBy('ai_global_usd:2026-12-18', -1800, 86400);
    expect(adjusted).toBe(3200);
    const decInput = sendMock.mock.calls[2]?.[0]?.input;
    expect(decInput.ConditionExpression).toBe('reqCount >= :absDelta');
  });

  test('dynamoSetCache gzip-compresses oversized payloads cleanly and skips uncompressible payloads over 385KB', async () => {
    const bigJson = JSON.stringify(
      Array.from({ length: 250 }, (_, i) => ({
        name: { common: `Country ${i}` },
        cca2: 'IN',
        population: 1400000000,
        translations: { eng: 'Country long description payload padding '.repeat(25) },
      })),
    );
    expect(Buffer.byteLength(bigJson, 'utf8')).toBeGreaterThan(200_000);

    sendMock.mockResolvedValueOnce({});
    const ok = await dynamoSetCache('feed:countries:merged_v1', bigJson, 86400);
    expect(ok).toBe(true);
    const putInput = sendMock.mock.calls[0]?.[0]?.input;
    const storedStr: string = putInput.Item.value.S;
    expect(storedStr.startsWith('__gz__:')).toBe(true);
    expect(Buffer.byteLength(storedStr, 'utf8')).toBeLessThan(385_000);

    sendMock.mockResolvedValueOnce({
      Item: {
        pk: { S: 'feed:countries:merged_v1' },
        value: { S: storedStr },
        expiresAt: { N: String(Math.floor(Date.now() / 1000) + 3600) },
      },
    });
    expect(await dynamoGetCache('feed:countries:merged_v1')).toBe(bigJson);

    // High-entropy random payload exceeding ~466KB stays > 385KB even after gzip and is skipped safely
    const { randomBytes } = await import('node:crypto');
    const incompressible = randomBytes(350_000).toString('base64');
    sendMock.mockClear();
    expect(await dynamoSetCache('feed:too-big', incompressible, 60)).toBe(false);
    expect(sendMock).not.toHaveBeenCalled();
  });

  test('dynamoBatchGetItems decodes expired/fresh/gzip values and numeric counters; dynamoIncrCounters batches atomically', async () => {
    const futureTtl = String(Math.floor(Date.now() / 1000) + 3600);
    const expiredTtl = String(Math.floor(Date.now() / 1000) - 60);

    sendMock.mockResolvedValueOnce({
      Responses: {
        'tv-ai-state-test': [
          {
            pk: { S: 'engagement:cnt:json-formatter:likes' },
            reqCount: { N: '12' },
            expiresAt: { N: futureTtl },
          },
          {
            pk: { S: 'analytics:day:2026-12-22' },
            metric__pageviews: { N: '45' },
            ch__google: { N: '22' },
            expiresAt: { N: futureTtl },
          },
          {
            pk: { S: 'expired:key' },
            value: { S: 'stale' },
            expiresAt: { N: expiredTtl },
          },
        ],
      },
      UnprocessedKeys: {},
    });

    const batch = await dynamoBatchGetItems([
      'engagement:cnt:json-formatter:likes',
      'analytics:day:2026-12-22',
      'expired:key',
    ]);

    expect(batch['engagement:cnt:json-formatter:likes']?.reqCount).toBe(12);
    expect(batch['analytics:day:2026-12-22']?.numericAttributes.metric__pageviews).toBe(45);
    expect(batch['analytics:day:2026-12-22']?.numericAttributes.ch__google).toBe(22);
    expect(batch['expired:key']).toBeUndefined();

    sendMock.mockResolvedValueOnce({});
    const okIncr = await dynamoIncrCounters(
      'analytics:day:2026-12-22',
      { metric__pageviews: 1, ch__google: 1, 'bad key!': 9 },
      86400,
    );
    expect(okIncr).toBe(true);
    const incrInput = sendMock.mock.calls[1]?.[0]?.input;
    expect(incrInput.UpdateExpression).toContain('ADD #c0 :v0, #c1 :v1');
    expect(incrInput.ExpressionAttributeNames).toEqual({
      '#c0': 'metric__pageviews',
      '#c1': 'ch__google',
    });
  });

  test('admin login refuses when the authoritative throttle fails; logout checks origin', async () => {
    process.env.ADMIN_ANALYTICS_SECRET = 'owner-test-secret-999';
    const app = createApiApp();
    sendMock.mockRejectedValueOnce(new Error('Shared counter unavailable'));
    const login = await app.request('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://toolvines.com' },
      body: JSON.stringify({ token: process.env.ADMIN_ANALYTICS_SECRET }),
    });
    expect(login.status).toBe(503);
    expect(login.headers.get('set-cookie')).toBeNull();
    const logout = await app.request('/api/admin/logout', {
      method: 'POST', headers: { Origin: 'https://untrusted.example' },
    });
    expect(logout.status).toBe(403);
  });

  test('Hono API handles engagement votes/comments, traffic analytics, and secret-protected admin overview', async () => {
    delete process.env.DYNAMODB_AI_TABLE;
    delete process.env.ORIGIN_VERIFY_SECRET;
    process.env.ADMIN_ANALYTICS_SECRET = 'owner-super-secret-999';
    resetEngagementLocalStateForTests();
    resetAnalyticsLocalStateForTests();

    const app = createApiApp();

    // 1. Anonymous visitor upvotes & gives 5 stars, then flips to dislike + 4 stars using same cookie
    const vote1 = await app.request('/api/engagement/vote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://toolvines.com' },
      body: JSON.stringify({ toolId: 'json-formatter', reaction: 'like', stars: 5 }),
    });
    expect(vote1.status).toBe(200);
    const setCookie = vote1.headers.get('set-cookie') || '';
    expect(setCookie).toContain('tv_vid=');
    const vote1Json = await vote1.json();
    expect(vote1Json.summary.likes).toBe(1);
    expect(vote1Json.summary.dislikes).toBe(0);
    expect(vote1Json.summary.starCount).toBe(1);
    expect(vote1Json.summary.avgRating).toBe(5);

    const cookiePair = setCookie.split(';')[0] || '';
    const vote2 = await app.request('/api/engagement/vote', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://toolvines.com',
        Cookie: cookiePair,
      },
      body: JSON.stringify({ toolId: 'json-formatter', reaction: 'dislike', stars: 4 }),
    });
    expect(vote2.status).toBe(200);
    const vote2Json = await vote2.json();
    expect(vote2Json.summary.likes).toBe(0);
    expect(vote2Json.summary.dislikes).toBe(1);
    expect(vote2Json.summary.starCount).toBe(1);
    expect(vote2Json.summary.avgRating).toBe(4);

    // 2. Rejects spam URLs in comments, sanitizes HTML tags, and saves valid comments
    const spamComment = await app.request('/api/engagement/comment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://toolvines.com' },
      body: JSON.stringify({
        toolId: 'json-formatter',
        body: 'Check out https://spam.example.com for cheap stuff',
      }),
    });
    expect(spamComment.status).toBe(400);

    const goodComment = await app.request('/api/engagement/comment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://toolvines.com' },
      body: JSON.stringify({
        toolId: 'json-formatter',
        author: '<b>Shyam</b>',
        body: 'Super clean formatter! <script>alert(1)</script> Fast offline.',
      }),
    });
    expect(goodComment.status).toBe(201);
    const commentJson = await goodComment.json();
    expect(commentJson.comment.author).toBe('Shyam');
    expect(commentJson.comment.body).not.toContain('<script>');
    // New comments stay private until an admin approves them.
    expect(commentJson.summary.totalComments).toBe(0);
    expect(commentJson.summary.comments).toEqual([]);

    // 3. Collects traffic sources (Google, AI assistant, tool completion) and skips bots
    const collectGoogle = await app.request('/api/analytics/collect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://toolvines.com' },
      body: JSON.stringify({
        type: 'pageview',
        path: '/tools/json-formatter',
        toolId: 'json-formatter',
        referrer: 'https://www.google.com/search?q=json+formatter',
        device: 'desktop',
        countryHint: 'IN',
        host: 'toolvines.com',
      }),
    });
    expect(collectGoogle.status).toBe(200);

    const collectAi = await app.request('/api/analytics/collect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://toolvines.com' },
      body: JSON.stringify({
        type: 'pageview',
        path: '/tools/pdf-merger',
        toolId: 'pdf-merger',
        referrer: 'https://chatgpt.com/',
        device: 'mobile',
        countryHint: 'US',
        host: 'pdf.toolvines.com',
      }),
    });
    expect(collectAi.status).toBe(200);

    const collectComplete = await app.request('/api/analytics/collect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://toolvines.com' },
      body: JSON.stringify({
        type: 'tool_completed',
        path: '/tools/json-formatter',
        toolId: 'json-formatter',
      }),
    });
    expect(collectComplete.status).toBe(200);

    // 4. Enforces Admin secret login and moderation
    const unauthOverview = await app.request('/api/admin/overview');
    expect(unauthOverview.status).toBe(401);

    const badLogin = await app.request('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://toolvines.com' },
      body: JSON.stringify({ token: 'wrong-password' }),
    });
    expect(badLogin.status).toBe(401);

    const okLogin = await app.request('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://toolvines.com' },
      body: JSON.stringify({ token: 'owner-super-secret-999' }),
    });
    expect(okLogin.status).toBe(200);
    const adminCookie = (okLogin.headers.get('set-cookie') || '').split(';')[0] || '';
    expect(adminCookie).toContain('tv_admin=');

    const overviewRes = await app.request('/api/admin/overview?days=7', {
      headers: { Cookie: adminCookie },
    });
    expect(overviewRes.status).toBe(200);
    const overview = await overviewRes.json();
    expect(overview.totals.pageviews).toBe(2);
    expect(overview.totals.completions).toBe(1);
    expect(overview.channels.some((c: { key: string; visits: number }) => c.key === 'google' && c.visits === 1)).toBe(true);
    expect(overview.channels.some((c: { key: string; visits: number }) => c.key === 'ai_search' && c.visits === 1)).toBe(true);
    expect(overview.topTools.some((t: { toolId: string; avgRating: number }) => t.toolId === 'json-formatter' && t.avgRating === 4)).toBe(true);

    // Moderate (hide) comment and confirm GET /api/engagement hides it
    const modRes = await app.request('/api/admin/comments/moderate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://toolvines.com',
        Cookie: adminCookie,
      },
      body: JSON.stringify({
        toolId: 'json-formatter',
        commentId: commentJson.comment.id,
        action: 'hide',
      }),
    });
    expect(modRes.status).toBe(200);

    const afterHideGet = await app.request('/api/engagement?toolId=json-formatter');
    const afterHideJson = await afterHideGet.json();
    expect(afterHideJson.summary.comments.length).toBe(0);
  });
});
