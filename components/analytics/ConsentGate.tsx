'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useConsent } from '@/hooks/useConsent';
import { isAdExcludedRoute } from '@/lib/ads/config';

/** Third-party scripts are limited to opted-in public content. */
export function ConsentGate({ children }: { children: ReactNode }) {
  const consent = useConsent();
  const pathname = usePathname();
  const allowed = Boolean(consent?.analytics) && !isAdExcludedRoute(pathname);
  const mounted = useRef(false);
  useLayoutEffect(() => {
    if (allowed) mounted.current = true;
    // Scripts cannot be reliably unloaded in a single page app.
    if (!allowed && mounted.current) window.location.reload();
  }, [allowed]);
  return allowed ? <>{children}</> : null;
}
