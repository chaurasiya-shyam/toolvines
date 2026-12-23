'use client';

import type { ReactNode } from 'react';
import { useConsent } from '@/hooks/useConsent';

/** Renders analytics scripts only after the visitor has opted in. */
export function ConsentGate({ children }: { children: ReactNode }) {
  return useConsent()?.analytics ? <>{children}</> : null;
}
