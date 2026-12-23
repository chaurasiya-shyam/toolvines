'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

const TIMEZONE_COUNTRY_HINTS: Record<string, string> = {
  'Asia/Kolkata': 'IN',
  'Asia/Calcutta': 'IN',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
  'America/Phoenix': 'US',
  'Europe/London': 'GB',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Europe/Berlin': 'DE',
  'Europe/Paris': 'FR',
  'Asia/Tokyo': 'JP',
  'Asia/Singapore': 'SG',
  'America/Sao_Paulo': 'BR',
  'Asia/Dubai': 'AE',
  'Europe/Amsterdam': 'NL',
  'Europe/Madrid': 'ES',
  'Europe/Rome': 'IT',
  'Asia/Seoul': 'KR',
};

function detectClientCountryHint(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TIMEZONE_COUNTRY_HINTS[tz]) {
      return TIMEZONE_COUNTRY_HINTS[tz];
    }
    const lang = (navigator.language || '').trim();
    const parts = lang.split('-');
    const region = parts.length > 1 ? parts[parts.length - 1]?.toUpperCase() : '';
    if (region && /^[A-Z]{2}$/.test(region)) {
      return region;
    }
  } catch {
    // Ignore unsupported Intl/navigator environments
  }
  return 'XX';
}

function detectDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) {
    return 'tablet';
  }
  if (/Mobi|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    return 'mobile';
  }
  if (typeof window !== 'undefined' && window.innerWidth > 0 && window.innerWidth < 768) {
    return 'mobile';
  }
  return 'desktop';
}

export function FirstPartyAnalytics() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const prevPathRef = useRef<string | null>(null);
  const lastSentKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.location?.protocol?.startsWith('http')) {
      return;
    }

    const cleanPath = pathname || window.location.pathname || '/';
    if (cleanPath.startsWith('/admin') || cleanPath.startsWith('/embed/')) {
      prevPathRef.current = cleanPath;
      return;
    }

    const host = window.location.hostname || 'toolvines.com';
    const utmSource = searchParams?.get('utm_source') || undefined;
    const dedupKey = `${host}:${cleanPath}:${utmSource || ''}`;

    if (lastSentKeyRef.current === dedupKey) {
      return;
    }
    lastSentKeyRef.current = dedupKey;

    const referrer =
      prevPathRef.current !== null
        ? `${window.location.origin}${prevPathRef.current}`
        : document.referrer || '';
    prevPathRef.current = cleanPath;

    const domToolId =
      document.querySelector('[data-tv-tool-id]')?.getAttribute('data-tv-tool-id') ||
      (cleanPath.startsWith('/tools/') ? cleanPath.slice('/tools/'.length).split('/')[0] : undefined);

    const payload = {
      type: 'pageview' as const,
      path: cleanPath,
      toolId: domToolId || undefined,
      referrer,
      utmSource,
      device: detectDeviceType(),
      host,
      countryHint: detectClientCountryHint(),
    };

    try {
      void fetch('/api/analytics/collect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
        credentials: 'same-origin',
      }).catch(() => {});
    } catch {
      // Never block UI or surface errors
    }
  }, [pathname, searchParams]);

  return null;
}
