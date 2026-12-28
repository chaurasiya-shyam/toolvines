'use client';

import { useLayoutEffect, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { isAdExcludedRoute } from '@/lib/ads/config';
import { hasOptionalScriptsStarted, requestCleanDocument } from '@/lib/optional-script-session';

/**
 * Hold the workspace DOM out of an already opted-in public document until a
 * full reload creates a clean page. Direct requests still server-render normally.
 */
export function SensitiveWorkspaceGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const blocked = typeof window !== 'undefined' &&
    isAdExcludedRoute(pathname) && hasOptionalScriptsStarted();

  useLayoutEffect(() => {
    if (blocked) requestCleanDocument();
  }, [blocked]);

  if (blocked) {
    return <p role="status" aria-live="polite" className="p-6 text-center">Opening a private workspace… / निजी कार्यक्षेत्र खुल रहा है…</p>;
  }
  return <>{children}</>;
}
