import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import {
  acquireInFlightLock,
  checkGlobalAiBudget,
  checkShortBurstLimit,
  checkSubnetDailyLimit,
  COMMUNITY_DAILY_POOL_FULL_MESSAGE,
  estimateCostMicroUsd,
  estimateMaxRequestMicroUsd,
  extractSubnetPrefix,
  getGlobalDailyRequestCap,
  getGlobalDailyUsdCapMicro,
  reconcileGlobalAiSpend,
  recordGlobalAiSpend,
  releaseInFlightLock,
  resetCostGuardMemoryForTests,
  resetGlobalBudgetCountersForTests,
  tryReserveGlobalAiBudget,
} from './cost-guard';
import { createSignedAiSessionCookie, extractSignedAiSessionId } from './session-token';
import {
  aiProcessRequestSchema,
  checkBodySizeLimit,
  MAX_AI_BODY_BYTES,
  resolveClientIp,
} from './http-security';
import { MAX_AI_TOTAL_CONTEXT_CHARS } from './task-specs';
import {
  checkAiRateLimit,
  checkSessionRateLimit,
  resetRateLimitMemoryForTests,
} from './rate-limiter-service';

describe('AI Cost-Guard, Anti-Abuse & Usage Shield', () => {
  const originalUsdCap = process.env.AI_GLOBAL_DAILY_USD_CAP;
  const originalReqCap = process.env.AI_GLOBAL_DAILY_REQ_CAP;
  const originalSubnetCap = process.env.AI_SUBNET_DAILY_LIMIT;

  beforeEach(() => {
    resetCostGuardMemoryForTests();
    resetGlobalBudgetCountersForTests();
    resetRateLimitMemoryForTests();
  });

  afterEach(() => {
    process.env.AI_GLOBAL_DAILY_USD_CAP = originalUsdCap;
    process.env.AI_GLOBAL_DAILY_REQ_CAP = originalReqCap;
    process.env.AI_SUBNET_DAILY_LIMIT = originalSubnetCap;
  });

  test('estimateCostMicroUsd prices Nova Lite ~17x cheaper than Claude Haiku 4.5', () => {
    expect(estimateCostMicroUsd('apac.amazon.nova-lite-v1:0', 'bedrock', 0, 0)).toBe(0);
    const novaCost = estimateCostMicroUsd('apac.amazon.nova-lite-v1:0', 'bedrock', 1000, 1000);
    const haikuCost = estimateCostMicroUsd('in.anthropic.claude-haiku-4-5-20251001-v1:0', 'bedrock', 1000, 1000);
    expect(novaCost).toBe(300); // $0.0003
    expect(haikuCost).toBe(6000); // $0.0060
    expect(haikuCost).toBeGreaterThan(novaCost * 15);
  });

  test('extractSubnetPrefix collapses IPv4 /24 and IPv6 /48 cleanly', () => {
    expect(extractSubnetPrefix('203.0.113.42')).toBe('v4:203.0.113.0/24');
    expect(extractSubnetPrefix('203.0.113.99')).toBe('v4:203.0.113.0/24');
    expect(extractSubnetPrefix('2001:db8:abcd:0012::1')).toBe('v6:2001:db8:abcd::/48');
    expect(extractSubnetPrefix('localhost')).toBe('host:localhost');
  });

  test('checkShortBurstLimit blocks rapid automated requests within 1 minute', async () => {
    for (let i = 1; i <= 5; i++) {
      const res = await checkShortBurstLimit('203.0.113.10', 5);
      expect(res.allowed).toBe(true);
      expect(res.count).toBe(i);
    }
    const sixth = await checkShortBurstLimit('203.0.113.10', 5);
    expect(sixth.allowed).toBe(false);
    expect(sixth.count).toBe(6);
    expect(sixth.retryAfterSec).toBeGreaterThanOrEqual(1);
  });

  test('checkSubnetDailyLimit tracks rotated IPs within the same /24 subnet', async () => {
    process.env.AI_SUBNET_DAILY_LIMIT = '3';
    expect((await checkSubnetDailyLimit('198.51.100.1')).allowed).toBe(true);
    expect((await checkSubnetDailyLimit('198.51.100.2')).allowed).toBe(true);
    expect((await checkSubnetDailyLimit('198.51.100.3')).allowed).toBe(true);
    const fourth = await checkSubnetDailyLimit('198.51.100.250');
    expect(fourth.allowed).toBe(false);
    expect(fourth.count).toBe(4);
  });

  test('checkGlobalAiBudget trips circuit breaker once daily USD cap is met', async () => {
    process.env.AI_GLOBAL_DAILY_USD_CAP = '0.005'; // 5,000 microUSD
    expect((await checkGlobalAiBudget()).exceeded).toBe(false);

    await recordGlobalAiSpend({
      tool: 'sql-query-generator',
      provider: 'bedrock',
      model: 'in.anthropic.claude-haiku-4-5-20251001-v1:0',
      inputTokens: 1000,
      outputTokens: 1000,
    }); // 6,000 microUSD

    const after = await checkGlobalAiBudget();
    expect(after.exceeded).toBe(true);
    expect(after.spentMicroUsd).toBeGreaterThanOrEqual(6000);
  });

  test('acquireInFlightLock rejects concurrent identical runs until released', () => {
    expect(acquireInFlightLock('req:1', 5000)).toBe(true);
    expect(acquireInFlightLock('req:1', 5000)).toBe(false);
    releaseInFlightLock('req:1');
    expect(acquireInFlightLock('req:1', 5000)).toBe(true);
  });

  test('signed tv_ai_sid cookies verify authentic tokens and reject tampered tokens', () => {
    const { id, cookieHeader } = createSignedAiSessionCookie();
    const pair = cookieHeader.split(';')[0];

    const validReq = new Request('https://toolvines.com/api/ai/process', {
      headers: { cookie: `other=1; ${pair}` },
    });
    expect(extractSignedAiSessionId(validReq)).toBe(id);

    const tamperedReq = new Request('https://toolvines.com/api/ai/process', {
      headers: { cookie: `${pair.slice(0, -4)}AAAA` },
    });
    expect(extractSignedAiSessionId(tamperedReq)).toBeNull();
  });

  test('resolveClientIp trusts rightmost X-Forwarded-For hop and prioritizes edge viewer IP', () => {
    const spoofedXff = new Request('https://toolvines.com/api/ai/process', {
      headers: { 'x-forwarded-for': '1.2.3.4, 203.0.113.77' },
    });
    expect(resolveClientIp(spoofedXff)).toBe('203.0.113.77');

    const edgeHeader = new Request('https://toolvines.com/api/ai/process', {
      headers: {
        'cloudfront-viewer-address': '198.51.100.44:52310',
        'x-forwarded-for': '1.2.3.4, 203.0.113.77',
      },
    });
    expect(resolveClientIp(edgeHeader)).toBe('198.51.100.44');
  });

  test('http-security schema enforces total context ceiling, body size limit, and spam rejection', () => {
    const oversizedBodyReq = new Request('https://toolvines.com/api/ai/process', {
      method: 'POST',
      headers: { 'content-length': String(MAX_AI_BODY_BYTES + 1) },
    });
    expect(checkBodySizeLimit(oversizedBodyReq)).toBe(false);

    const oversizedContext = aiProcessRequestSchema.safeParse({
      tool: 'sql-query-generator',
      prompt: 'a'.repeat(18000),
      initialDraft: 'b'.repeat(15000),
      messages: [{ role: 'user', content: 'c'.repeat(4000) }], // 37,000 > MAX_AI_TOTAL_CONTEXT_CHARS
    });
    expect(oversizedContext.success).toBe(false);
    expect(MAX_AI_TOTAL_CONTEXT_CHARS).toBe(36000);

    const spamPayload = aiProcessRequestSchema.safeParse({
      tool: 'ai-email-writer',
      prompt: `Write email ${'x'.repeat(260)}`,
    });
    expect(spamPayload.success).toBe(false);
  });

  test('weighted credits deduct 2 credits for haiku tasks and enforce session quota', async () => {
    const r1 = await checkAiRateLimit('203.0.113.55', 2);
    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(18);

    const s1 = await checkSessionRateLimit('sid-abc123456789', 5);
    expect(s1.allowed).toBe(true);
    expect(s1.remaining).toBe(15);
  });

  test('reserves more headroom for multibyte text and a more expensive fallback model', () => {
    const base = { provider: 'bedrock', model: 'nova-micro', maxOutputTokens: 400 };
    const ascii = new TextEncoder().encode('a'.repeat(200)).byteLength;
    const hindi = new TextEncoder().encode('अ'.repeat(200)).byteLength;
    expect(estimateMaxRequestMicroUsd({ ...base, inputBytes: hindi })).toBeGreaterThan(estimateMaxRequestMicroUsd({ ...base, inputBytes: ascii }));
    expect(estimateMaxRequestMicroUsd({ ...base, inputBytes: hindi, fallbackModel: 'claude-haiku' })).toBeGreaterThan(estimateMaxRequestMicroUsd({ ...base, inputBytes: hindi }));
  });

  test('retains admission on ambiguous provider outcome or missing usage; reconciles actual usage above 350', async () => {
    const first = await tryReserveGlobalAiBudget({ tool: 'sql-query-generator', provider: 'bedrock', model: 'claude-haiku', inputBytes: 900, maxOutputTokens: 900 });
    expect(first.allowed).toBe(true);
    const saved = (await checkGlobalAiBudget()).spentMicroUsd;
    const args = { tool: 'sql-query-generator', provider: 'bedrock', model: 'claude-haiku', dateStr: first.dateStr, reservedMicroUsd: first.reservedMicroUsd };
    expect(await reconcileGlobalAiSpend({ ...args, failed: true })).toBe(first.reservedMicroUsd);
    expect(await reconcileGlobalAiSpend(args)).toBe(first.reservedMicroUsd);
    expect((await checkGlobalAiBudget()).spentMicroUsd).toBe(saved);
    const cost = await reconcileGlobalAiSpend({ ...args, inputTokens: 1000, outputTokens: 500 });
    expect(cost).toBe(3500);
    expect((await checkGlobalAiBudget()).spentMicroUsd).toBe(cost);
  });

  test('a refused attempt releases its reservation and request slot; Gemini and Groq usage is priced', async () => {
    const before = await checkGlobalAiBudget();
    const held = await tryReserveGlobalAiBudget({ tool: 'sql-query-generator', provider: 'gemini', model: 'gemini-2.5-flash-lite', inputBytes: 900, maxOutputTokens: 900 });
    expect(held.allowed).toBe(true);
    const args = { tool: 'sql-query-generator', provider: 'gemini', model: 'gemini-2.5-flash-lite', dateStr: held.dateStr, reservedMicroUsd: held.reservedMicroUsd };
    expect(await reconcileGlobalAiSpend({ ...args, notBilled: true })).toBe(0);
    const after = await checkGlobalAiBudget();
    expect(after.spentMicroUsd).toBe(before.spentMicroUsd);
    expect(after.requestsToday).toBe(before.requestsToday);
    // A failed attempt is never treated as unbilled.
    const again = await tryReserveGlobalAiBudget({ tool: 'sql-query-generator', provider: 'gemini', model: 'gemini-2.5-flash-lite', inputBytes: 900, maxOutputTokens: 900 });
    expect(await reconcileGlobalAiSpend({ ...args, reservedMicroUsd: again.reservedMicroUsd, failed: true, notBilled: true })).toBe(again.reservedMicroUsd);
    // Measured usage at list price: 1000 in × $0.10 + 500 out × $0.40 per 1M.
    expect(estimateCostMicroUsd('gemini-2.5-flash-lite', 'gemini', 1000, 500)).toBe(300);
    expect(estimateCostMicroUsd('gemini-2.5-flash', 'gemini', 1000, 500)).toBe(1550);
    expect(estimateCostMicroUsd('openai/gpt-oss-120b', 'groq', 1000, 500)).toBe(685);
    expect(estimateCostMicroUsd('openai/gpt-oss-20b', 'groq', 1000, 500)).toBe(350);
  });

  test('defaults global cloud cap to $12/day and prevents concurrent spikes from overshooting', async () => {
    delete process.env.AI_GLOBAL_DAILY_USD_CAP;
    delete process.env.AI_GLOBAL_DAILY_REQ_CAP;
    expect(getGlobalDailyUsdCapMicro()).toBe(12_000_000);
    expect(getGlobalDailyRequestCap()).toBe(8000);

    // Simulate a 1,000-request simultaneous attack against a $0.25 cap
    process.env.AI_GLOBAL_DAILY_USD_CAP = '0.25';
    const burstResults = await Promise.all(
      Array.from({ length: 1000 }, (_, idx) =>
        tryReserveGlobalAiBudget({
          tool: 'sql-query-generator',
          provider: 'bedrock',
          model: 'global.anthropic.claude-haiku-4-5-20251001-v1:0',
          inputChars: 800 + (idx % 50),
          maxOutputTokens: 600,
        }),
      ),
    );

    const allowed = burstResults.filter((r) => r.allowed);
    const rejected = burstResults.filter((r) => !r.allowed);
    expect(allowed.length).toBeGreaterThan(0);
    expect(rejected.length).toBeGreaterThan(900);
    expect(rejected[0].reason).toBe(COMMUNITY_DAILY_POOL_FULL_MESSAGE);
    expect(rejected[0].reason).toContain('00:00 UTC');

    const status = await checkGlobalAiBudget();
    expect(status.spentMicroUsd).toBeLessThanOrEqual(250_000);

    // Reconciling a request with lower actual usage refunds unused headroom
    const first = allowed[0];
    const beforeReconcile = status.spentMicroUsd;
    await reconcileGlobalAiSpend({
      tool: 'sql-query-generator',
      dateStr: first.dateStr,
      reservedMicroUsd: first.reservedMicroUsd,
      provider: 'bedrock',
      model: 'global.anthropic.claude-haiku-4-5-20251001-v1:0',
      inputTokens: 120,
      outputTokens: 60,
    });
    const afterReconcile = (await checkGlobalAiBudget()).spentMicroUsd;
    expect(afterReconcile).toBeLessThan(beforeReconcile);
  });
});
