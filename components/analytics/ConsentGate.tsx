'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useConsent } from '@/hooks/useConsent';
import { isAdExcludedRoute } from '@/lib/ads/config';
import { markOptionalScriptStarted, requestCleanDocument } from '@/lib/optional-script-session';

/** Third-party scripts are limited to opted-in public content. */
export function ConsentGate({ children }: { children: ReactNode }) {
  const consent = useConsent();
  const pathname = usePathname();
  const allowed = Boolean(consent?.analytics) && !isAdExcludedRoute(pathname);
  const mounted = useRef(false);
  useLayoutEffect(() => {
    if (allowed) {
      mounted.current = true;
      markOptionalScriptStarted();
    }
    // Withdrawal on a public page requires a clean document too; workspace
    // transitions are blocked synchronously by SensitiveWorkspaceGate.
    if (!allowed && mounted.current && !isAdExcludedRoute(pathname)) requestCleanDocument();
  }, [allowed, pathname]);
  return allowed ? <>{children}</> : null;
}
