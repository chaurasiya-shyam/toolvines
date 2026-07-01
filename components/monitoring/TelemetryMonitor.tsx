'use client';

import { useEffect } from 'react';
import { reportApiError } from '@/lib/monitoring/telemetry';

export function TelemetryMonitor() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const originalFetch = window.fetch;

    window.fetch = async function (input: RequestInfo | URL, init?: RequestInit) {
      const url = typeof input === 'string' ? input : (input instanceof URL ? input.toString() : input.url);

      // Exclude self-reporting loop triggers and direct discord webhooks if any
      if (
        url.includes('/api/telemetry/error') || 
        url.includes('/api/feedback') || 
        url.includes('discord.com/api/webhooks') ||
        url.includes('date.nager.at') ||
        url.includes('openholidaysapi.org') ||
        url.includes('openstreetmap.org')
      ) {
        return originalFetch.apply(this, [input, init]);
      }

      try {
        const response = await originalFetch.apply(this, [input, init]);

        if (!response.ok) {
          const isTrackingUrl = 
            url.includes('clarity') || 
            url.includes('google-analytics') || 
            url.includes('doubleclick') || 
            url.includes('analytics');

          if (!isTrackingUrl) {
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
        const isTrackingUrl = 
          url.includes('clarity') || 
          url.includes('google-analytics') || 
          url.includes('doubleclick') || 
          url.includes('analytics');

        if (!isTrackingUrl) {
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
