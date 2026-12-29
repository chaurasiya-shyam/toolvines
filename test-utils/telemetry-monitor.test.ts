import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  deriveTelemetryToolId,
  isAbortOrCancelError,
  isMonitoredApiUrl,
  isNextRouterPrefetchRequest,
  shouldReportHttpStatus,
} from '@/components/monitoring/TelemetryMonitor';
import { handleTelemetryError } from '@/lib/server/handlers/webhooks';
import { reportApiError } from '@/lib/monitoring/telemetry';
import { CONSENT_KEY } from '@/lib/consent';
import { endpointForUrl } from '@/lib/monitoring/telemetry-policy';
const stores = vi.hoisted(() => ({ configured: vi.fn(() => true), incr: vi.fn(), sns: vi.fn() }));
vi.mock('@/lib/ai/dynamodb-store', () => ({
  isDynamoAiStateConfigured: stores.configured,
  dynamoIncrBy: stores.incr,
  dynamoGetCache: vi.fn(),
  dynamoSetCache: vi.fn(),
}));
vi.mock('@aws-sdk/client-sns', () => ({
  SNSClient: class { send = stores.sns; },
  PublishCommand: class { constructor(readonly input: unknown) {} },
}));

describe('TelemetryMonitor client API scoping', () => {
  test('monitors only ToolVines /api/* and supported external data APIs', () => {
    expect(isMonitoredApiUrl('/api/worldbank?cca2=IN&indicator=SP.DYN.LE00.IN')).toBe(true);
    expect(isMonitoredApiUrl('/api/ai/stream')).toBe(true);
    expect(isMonitoredApiUrl('https://open.er-api.com/v6/latest/USD')).toBe(true);
    expect(isMonitoredApiUrl('https://api.frankfurter.dev/v1/latest?from=USD')).toBe(true);

    // Must ignore HTML pages, subdomain cross-origin links, telemetry/feedback endpoints, analytics, and user-tested URLs
    expect(isMonitoredApiUrl('https://toolvines.com/categories/pdf-tools')).toBe(false);
    expect(isMonitoredApiUrl('https://toolvines.com/cookie-policy')).toBe(false);
    expect(isMonitoredApiUrl('https://image.toolvines.com/tools/image-to-pdf')).toBe(false);
    expect(isMonitoredApiUrl('/categories/finance-calculators')).toBe(false);
    expect(isMonitoredApiUrl('/api/telemetry/error')).toBe(false);
    expect(isMonitoredApiUrl('/api/feedback')).toBe(false);
    expect(isMonitoredApiUrl('/api/engagement?toolId=json-formatter')).toBe(false);
    expect(isMonitoredApiUrl('/api/analytics/collect')).toBe(false);
    expect(isMonitoredApiUrl('/api/admin/session')).toBe(false);
    expect(isMonitoredApiUrl('/api/space-apod?date=2025-01-01')).toBe(false);
    expect(isMonitoredApiUrl('https://api.openai.com/v1/chat/completions')).toBe(false);
    expect(isMonitoredApiUrl('https://httpbin.org/status/500')).toBe(false);
    expect(isMonitoredApiUrl('data:image/png;base64,AAAA')).toBe(false);
  });

  test('detects Next.js router prefetches via Request or init headers and query params', () => {
    expect(isNextRouterPrefetchRequest('/tools/json-formatter?_rsc=123')).toBe(true);
    expect(isNextRouterPrefetchRequest('/_next/static/chunk.js')).toBe(true);
    expect(
      isNextRouterPrefetchRequest(
        new Request('https://toolvines.com/tools/pdf-merger', {
          headers: { 'next-router-segment-prefetch': '/_tree' },
        }),
      ),
    ).toBe(true);
    expect(
      isNextRouterPrefetchRequest('https://toolvines.com/api/worldbank', {
        headers: { Accept: 'application/json' },
      }),
    ).toBe(false);
  });

  test('only flags 404 or 5xx HTTP statuses and skips aborted requests', () => {
    expect(shouldReportHttpStatus(500)).toBe(true);
    expect(shouldReportHttpStatus(502)).toBe(true);
    expect(shouldReportHttpStatus(404)).toBe(true);
    expect(shouldReportHttpStatus(400)).toBe(false);
    expect(shouldReportHttpStatus(403)).toBe(false);
    expect(shouldReportHttpStatus(429)).toBe(false);

    const ctrl = new AbortController();
    ctrl.abort();
    expect(isAbortOrCancelError(new Error('Failed to fetch'), '/api/worldbank', { signal: ctrl.signal })).toBe(true);
    expect(isAbortOrCancelError(new DOMException('The user aborted a request.', 'AbortError'))).toBe(true);
    expect(isAbortOrCancelError(new TypeError('Failed to fetch'))).toBe(false);
  });

  test('derives clean tool/subdomain ID from pathname and hostname', () => {
    expect(deriveTelemetryToolId('/tools/salary-calculator', 'toolvines.com')).toBe('salary-calculator');
    expect(deriveTelemetryToolId('/', 'image.toolvines.com')).toBe('image');
    expect(deriveTelemetryToolId('/', 'toolvines.com')).toBe('site-wide');
  });
});


describe('Private-safe aggregate telemetry', () => {
  beforeEach(() => {
    stores.incr.mockReset();
    stores.configured.mockReturnValue(true);
    stores.sns.mockReset();
    vi.stubEnv('TELEMETRY_WEBHOOK_URL', 'https://example.invalid/ops');
    vi.stubEnv('OPS_ALERTS_SNS_TOPIC_ARN', 'arn:aws:sns:ap-south-1:000000000000:test');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ analytics: true, ads: false }));
  });
  afterEach(() => {
    localStorage.removeItem(CONSENT_KEY);
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  const request = (body: unknown) => new Request('https://toolvines.com/api/telemetry/error', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://toolvines.com' },
    body: JSON.stringify(body),
  });

  test('client sends aggregate labels only; no private URL, path, query, message or referrer', async () => {
    expect(endpointForUrl('/api/worldbank?private=SECRET')).toBe('worldbank');
    await reportApiError('PRIVATE_PATH', 'PRIVATE_CODE', 'PRIVATE_ERROR', '/api/worldbank?private=SECRET', 502);
    expect(fetch).toHaveBeenCalledExactlyOnceWith('/api/telemetry/error', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint: 'worldbank', kind: 'http', status: 502 }),
      credentials: 'omit', referrerPolicy: 'no-referrer',
    });
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ analytics: false, ads: false }));
    await reportApiError('x', 'x', 'x', '/api/ai/status', 500);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test('rejects unknown fields, endpoints, malformed payloads and excessive bytes', async () => {
    for (const bad of [
      { endpoint: 'worldbank', kind: 'http', status: 502, url: 'SECRET' },
      { endpoint: 'worldbank', kind: 'network', status: 502 },
      { endpoint: 'worldbank', kind: 'http', status: 429 },
      { endpoint: 'PRIVATE', kind: 'network' },
      ['worldbank'],
    ]) expect((await handleTelemetryError(request(bad))).status).toBe(400);
    expect((await handleTelemetryError(request({ message: 'x'.repeat(1200) }))).status).toBe(413);
    expect(stores.incr).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    expect(stores.sns).not.toHaveBeenCalled();
  });

  test('streams without length are bounded', async () => {
    const stream = new ReadableStream({ start(controller) {
      controller.enqueue(new Uint8Array(1100));
      controller.close();
    } });
    const req = new Request('https://toolvines.com/api/telemetry/error', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://toolvines.com' },
      body: stream, duplex: 'half',
    } as RequestInit);
    expect((await handleTelemetryError(req)).status).toBe(413);
  });

  test('valid event increments only finite aggregate counters and notifies at milestone', async () => {
    stores.incr.mockResolvedValueOnce(1).mockResolvedValueOnce(1)
      .mockResolvedValueOnce(1).mockResolvedValueOnce(3).mockResolvedValueOnce(1);
    stores.sns.mockResolvedValueOnce({});
    const result = await handleTelemetryError(request({ endpoint: 'worldbank', kind: 'http', status: 502 }));
    expect(result.status).toBe(200);
    expect(stores.incr).toHaveBeenCalledTimes(5);
    expect(stores.incr.mock.calls[0][0]).toMatch(/^telemetry_v2_client_rate:.*:[0-9a-f]{24}$/);
    expect(stores.incr.mock.calls.some(([key]) => String(key).includes('127.0.0.1'))).toBe(false);
    expect(stores.incr.mock.calls[3][0]).toMatch(/^telemetry_v2_count:.*:worldbank:http:502$/);
    expect(stores.sns).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledTimes(1);
    const [, init] = vi.mocked(fetch).mock.calls[0];
    expect(JSON.parse(String(init?.body))).toEqual({
      content: expect.stringContaining('worldbank; http; HTTP 502; count today: 3'),
      allowed_mentions: { parse: [] },
    });
  });

  test('one client cannot flood the shared limit or raise an alert alone', async () => {
    const body = { endpoint: 'worldbank', kind: 'http', status: 502 };
    stores.incr.mockResolvedValueOnce(7);
    expect((await handleTelemetryError(request(body))).status).toBe(429);
    stores.incr.mockResolvedValueOnce(1).mockResolvedValueOnce(4);
    const suppressed = await handleTelemetryError(request(body));
    expect(suppressed.status).toBe(200);
    expect(await suppressed.json()).toEqual({ success: true, suppressed: true });
    expect(stores.incr).toHaveBeenCalledTimes(3);
    expect(stores.sns).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  test('shared limit unavailable, exceeded or absent: suppress external alerts', async () => {
    const body = { endpoint: 'ai-status', kind: 'network' };
    stores.incr.mockRejectedValueOnce(new Error('SECRET'));
    expect((await handleTelemetryError(request(body))).status).toBe(503);
    stores.incr.mockResolvedValueOnce(1).mockResolvedValueOnce(1).mockResolvedValueOnce(121);
    expect((await handleTelemetryError(request(body))).status).toBe(429);
    stores.incr.mockResolvedValueOnce(1).mockResolvedValueOnce(1)
      .mockResolvedValueOnce(1).mockResolvedValueOnce(3).mockResolvedValueOnce(21);
    expect((await handleTelemetryError(request(body))).status).toBe(200);
    stores.configured.mockReturnValue(false);
    expect((await handleTelemetryError(request(body))).status).toBe(200);
    expect(fetch).not.toHaveBeenCalled();
    expect(stores.sns).not.toHaveBeenCalled();
  });
});
