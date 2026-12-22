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
  dynamoGetCache,
  dynamoGetRateLimitCount,
  dynamoIncrRateLimit,
  dynamoSetCache,
  dynamoTryReserveBudget,
  isDynamoAiStateConfigured,
  resetDynamoClientForTests,
} from './dynamodb-store';
import { checkAiRateLimit, getAiRateLimitStatus } from './rate-limiter-service';
import { createApiApp } from '../../services/api/src/app';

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
});
