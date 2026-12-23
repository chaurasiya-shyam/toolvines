'use client';

import { useEffect } from 'react';
import { reportApiError } from '@/lib/monitoring/telemetry';

const MONITORED_EXTERNAL_API_HOSTS = new Set([
  'open.er-api.com',
  'api.frankfurter.dev',
  'api.wheretheiss.at',
  'll.thespacedevs.com',
  'fdo.rocketlaunch.live',
  'cloudflare-dns.com',
  'freeipapi.com',
  'ipwho.is',
]);

const EXCLUDED_INTERNAL_API_PREFIXES = [
  '/api/telemetry/',
  '/api/feedback',
  '/api/space-apod',
  '/api/og',
  '/api/engagement',
  '/api/analytics/',
  '/api/admin/',
];

function extractRequestMethod(input: RequestInfo | URL, init?: RequestInit): string {
  const rawMethod =
    init?.method ||
    (typeof Request !== 'undefined' && input instanceof Request ? input.method : 'GET');
  return String(rawMethod || 'GET').toUpperCase();
}

function hasNextRouterHeader(headersSource?: HeadersInit): boolean {
  if (!headersSource) return false;
  try {
    const headers = new Headers(headersSource);
    return (
      headers.has('next-router-prefetch') ||
      headers.has('next-router-segment-prefetch') ||
      headers.has('next-router-state-tree') ||
      headers.has('rsc') ||
      headers.has('x-nextjs-data')
    );
  } catch {
    return false;
  }
}

export function isAbortOrCancelError(err: unknown, input?: RequestInfo | URL, init?: RequestInit): boolean {
  if (init?.signal?.aborted) return true;
  if (typeof Request !== 'undefined' && input instanceof Request && input.signal?.aborted) {
    return true;
  }
  if (err && typeof err === 'object') {
    const name = 'name' in err ? String((err as { name?: unknown }).name || '') : '';
    const message = 'message' in err ? String((err as { message?: unknown }).message || '') : '';
    if (name === 'AbortError' || /abort|cancell?ed/i.test(message)) {
      return true;
    }
  }
  return false;
}

export function isNextRouterPrefetchRequest(input: RequestInfo | URL, init?: RequestInit): boolean {
  if (hasNextRouterHeader(init?.headers)) return true;
  if (typeof Request !== 'undefined' && input instanceof Request && hasNextRouterHeader(input.headers)) {
    return true;
  }
  const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
  return url.includes('_rsc=') || url.includes('/_next/');
}

export function isMonitoredApiUrl(rawUrl: string, origin = 'https://toolvines.com'): boolean {
  if (!rawUrl || rawUrl.startsWith('data:') || rawUrl.startsWith('blob:')) {
    return false;
  }
  try {
    const parsed = new URL(rawUrl, origin);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase();
    const isToolVinesOrigin =
      hostname === 'toolvines.com' ||
      hostname.endsWith('.toolvines.com') ||
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      parsed.origin === origin;

    if (isToolVinesOrigin) {
      if (!parsed.pathname.startsWith('/api/')) {
        return false;
      }
      return !EXCLUDED_INTERNAL_API_PREFIXES.some((prefix) => parsed.pathname.startsWith(prefix));
    }

    return MONITORED_EXTERNAL_API_HOSTS.has(hostname);
  } catch {
    return false;
  }
}

export function shouldReportHttpStatus(status: number): boolean {
  // Only treat missing API routes (404) and upstream/server failures (5xx) as ops alerts.
  // Validation (400), auth/origin (401/403), and rate-limit/credit shield (429) are expected controls.
  return status === 404 || status >= 500;
}

export function deriveTelemetryToolId(pathname: string, hostname = ''): string {
  const cleaned = pathname.replace(/\/+$/, '');
  const lastSegment = cleaned.split('/').filter(Boolean).pop();
  if (lastSegment) return lastSegment;
  if (hostname.endsWith('.toolvines.com') && hostname !== 'www.toolvines.com') {
    const sub = hostname.slice(0, hostname.length - '.toolvines.com'.length);
    if (sub) return sub;
  }
  return 'site-wide';
}

export function TelemetryMonitor() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const originalFetch = window.fetch;
    let isPageUnloading = false;
    const reportedKeys = new Set<string>();

    const handlePageHide = () => {
      isPageUnloading = true;
    };
    const handlePageShow = () => {
      isPageUnloading = false;
    };

    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);

    window.fetch = async function (input: RequestInfo | URL, init?: RequestInit) {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      const method = extractRequestMethod(input, init);

      if (
        method === 'HEAD' ||
        method === 'OPTIONS' ||
        isNextRouterPrefetchRequest(input, init) ||
        !isMonitoredApiUrl(url, window.location.origin)
      ) {
        return originalFetch.apply(this, [input, init]);
      }

      try {
        const response = await originalFetch.apply(this, [input, init]);

        if (!response.ok && shouldReportHttpStatus(response.status)) {
          const toolId = deriveTelemetryToolId(window.location.pathname, window.location.hostname);
          const dedupKey = `HTTP:${toolId}:${response.status}:${url.split('?')[0]}`;
          if (!reportedKeys.has(dedupKey)) {
            reportedKeys.add(dedupKey);
            reportApiError(
              toolId,
              'API_HTTP_ERROR',
              `HTTP response status ${response.status}: ${response.statusText}`,
              url,
              response.status,
            );
          }
        }

        return response;
      } catch (err: unknown) {
        const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
        if (!isPageUnloading && !isOffline && !isAbortOrCancelError(err, input, init)) {
          const toolId = deriveTelemetryToolId(window.location.pathname, window.location.hostname);
          const msg = err instanceof Error ? err.message : String(err);
          const dedupKey = `NET:${toolId}:${url.split('?')[0]}`;
          if (!reportedKeys.has(dedupKey)) {
            reportedKeys.add(dedupKey);
            reportApiError(toolId, 'API_NETWORK_FAILURE', msg, url);
          }
        }

        throw err;
      }
    };

    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handlePageHide);
      window.removeEventListener('pageshow', handlePageShow);
      window.fetch = originalFetch;
    };
  }, []);

  return null;
}
