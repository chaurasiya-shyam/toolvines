'use client';

import { useEffect } from 'react';
import { reportApiError } from '@/lib/monitoring/telemetry';

function isTrackingUrl(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    lower.includes('clarity') ||
    lower.includes('google-analytics') ||
    lower.includes('doubleclick') ||
    lower.includes('analytics') ||
    lower.includes('google.com/g/collect') ||
    lower.includes('/g/collect') ||
    lower.includes('googletagmanager') ||
    lower.includes('googleadservices') ||
    lower.includes('vitals') ||
    lower.includes('/va/') ||
    lower.includes('speed-insights')
  );
}

export function TelemetryMonitor() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const originalFetch = window.fetch;

    window.fetch = async function (input: RequestInfo | URL, init?: RequestInit) {
      const url = typeof input === 'string' ? input : (input instanceof URL ? input.toString() : input.url);

      // Exclude Next.js internal RSC and prefetch/asset requests, self-reporting loops, etc.
      if (
        url.includes('_rsc=') ||
        url.includes('/_next/') ||
        url.includes('/api/telemetry/error') || 
        url.includes('/api/feedback') || 
        url.includes('discord.com/api/webhooks') ||
        url.includes('date.nager.at') ||
        url.includes('openholidaysapi.org') ||
        url.includes('openstreetmap.org') ||
        url.includes('/api/space-apod')
      ) {
        return originalFetch.apply(this, [input, init]);
      }

      try {
        const response = await originalFetch.apply(this, [input, init]);

        if (!response.ok) {
          if (!isTrackingUrl(url)) {
            const pagePath = window.location.pathname;
            const toolId = pagePath.split('/').pop() || 'site-wide';

            reportApiError(
              toolId,
              'API_HTTP_ERROR',
              `HTTP response status ${response.status}: ${response.statusText}`,
              url,
              response.status
            );
          }
        }

        return response;
      } catch (err: any) {
        if (!isTrackingUrl(url)) {
          const pagePath = window.location.pathname;
          const toolId = pagePath.split('/').pop() || 'site-wide';

          reportApiError(
            toolId,
            'API_NETWORK_FAILURE',
            err.message || String(err),
            url
          );
        }

        // Re-throw so original calling code works identically
        throw err;
      }
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  return null;
}
