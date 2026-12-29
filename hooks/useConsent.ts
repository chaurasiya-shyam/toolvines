'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { CONSENT_EVENT, CONSENT_KEY, parseConsent, type Consent } from '@/lib/consent';

function subscribe(onChange: () => void) {
  window.addEventListener(CONSENT_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(CONSENT_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

function readRaw(): string {
  try {
    return window.localStorage.getItem(CONSENT_KEY) ?? '';
  } catch {
    return '';
  }
}

/** undefined while prerendering, null until the visitor chooses. */
export function useConsent(): Consent | null | undefined {
  const raw = useSyncExternalStore(subscribe, readRaw, () => undefined);
  return useMemo(() => (raw === undefined ? undefined : parseConsent(raw)), [raw]);
}
