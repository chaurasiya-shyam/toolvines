'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useConsent } from '@/hooks/useConsent';
import { getAdMode, getTimeZone, isGoogleCmpEnabled } from '@/lib/consent';
import { getAdSenseClientId, shouldRenderAdSenseScript } from '@/lib/ads/config';

const SCRIPT_ID = 'tv-google-adsense-script';

export function AdSenseScript({ indexable = true }: { indexable?: boolean }) {
  const pathname = usePathname();
  const consent = useConsent();
  const clientId = getAdSenseClientId();
  const shouldLoad = shouldRenderAdSenseScript(pathname, indexable);

  useEffect(() => {
    if (!shouldLoad || !clientId || consent === undefined) {
      return;
    }

    if (document.getElementById(SCRIPT_ID)) {
      return;
    }

    const mode = getAdMode(consent, getTimeZone(), isGoogleCmpEnabled());
    if (mode === 'none') {
      return;
    }

    const queue = (window.adsbygoogle = window.adsbygoogle || []) as unknown as { requestNonPersonalizedAds?: 0 | 1 };
    queue.requestNonPersonalizedAds = mode === 'non-personalized' ? 1 : 0;

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
    document.head.appendChild(script);
  }, [shouldLoad, clientId, consent]);

  return null;
}
