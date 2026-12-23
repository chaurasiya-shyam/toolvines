import { describe, expect, test } from 'vitest';
import {
  deriveTelemetryToolId,
  isAbortOrCancelError,
  isMonitoredApiUrl,
  isNextRouterPrefetchRequest,
  shouldReportHttpStatus,
} from '@/components/monitoring/TelemetryMonitor';
import { handleTelemetryError, isActionableTelemetryAlert } from '@/lib/server/handlers/webhooks';

describe('TelemetryMonitor client API scoping', () => {
  test('monitors only ToolVines /api/* and supported external data APIs', () => {
    expect(isMonitoredApiUrl('/api/worldbank?cca2=IN&indicator=SP.DYN.LE00.IN')).toBe(true);
    expect(isMonitoredApiUrl('/api/ai/stream')).toBe(true);
    expect(isMonitoredApiUrl('https://open.er-api.com/v6/latest/USD')).toBe(true);
    expect(isMonitoredApiUrl('https://api.wheretheiss.at/v1/satellites/25544')).toBe(true);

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

describe('Server telemetry SNS noise suppression', () => {
  test('suppresses legacy page prefetch network failures and client validation 4xx on AI endpoints', async () => {
    expect(
      isActionableTelemetryAlert({
        errorType: 'API_NETWORK_FAILURE',
        url: 'https://toolvines.com/categories/pdf-tools',
        message: 'Failed to fetch',
      }),
    ).toBe(false);

    expect(
      isActionableTelemetryAlert({
        errorType: 'API_NETWORK_FAILURE',
        url: 'https://image.toolvines.com/tools/image-to-pdf',
        message: 'Failed to fetch',
      }),
    ).toBe(false);

    expect(
      isActionableTelemetryAlert({
        errorType: 'API_HTTP_ERROR',
        statusCode: 400,
        url: '/api/ai/stream',
        message: 'HTTP response status 400',
      }),
    ).toBe(false);

    expect(
      isActionableTelemetryAlert({
        errorType: 'API_HTTP_ERROR',
        statusCode: 502,
        url: 'https://toolvines.com/api/worldbank',
        message: 'HTTP response status 502',
      }),
    ).toBe(true);

    const res = await handleTelemetryError(
      new Request('https://toolvines.com/api/telemetry/error', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolId: 'salary-calculator',
          errorType: 'API_NETWORK_FAILURE',
          url: 'https://toolvines.com/categories/finance-calculators',
          message: 'Failed to fetch',
        }),
      }),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.suppressed).toBe(true);
  });
});
