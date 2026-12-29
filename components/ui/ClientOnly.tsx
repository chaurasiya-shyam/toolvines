'use client';

import { useSyncExternalStore, type ReactNode } from 'react';

const subscribe = () => () => undefined;

/**
 * Renders children only in the browser. For tools whose first result depends on the
 * current time, the visitor's time zone or random values, which cannot be prebuilt.
 */
export function ClientOnly({ children }: { children: ReactNode }) {
  const isBrowser = useSyncExternalStore(subscribe, () => true, () => false);
  if (isBrowser) return <>{children}</>;
  return (
    <div role="status" className="flex min-h-[560px] items-center justify-center text-sm text-slate-500 dark:text-slate-400">
      Loading tool…
    </div>
  );
}
