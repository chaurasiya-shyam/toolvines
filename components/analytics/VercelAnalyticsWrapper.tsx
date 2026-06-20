'use client';

import React, { useState, useEffect } from 'react';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';

export function VercelAnalyticsWrapper() {
  const [consent, setConsent] = useState<boolean | null>(null);

  useEffect(() => {
    const checkConsent = () => {
      if (typeof window !== 'undefined') {
        const val = localStorage.getItem('tv_cookie_consent');
        setConsent(val === 'accepted');
      }
    };
    checkConsent();
    window.addEventListener('cookie-consent-changed', checkConsent);
    return () => window.removeEventListener('cookie-consent-changed', checkConsent);
  }, []);

  if (consent !== true) {
    return null;
  }

  return (
    <>
      <Analytics />
      <SpeedInsights />
    </>
  );
}
