'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useConsent } from '@/hooks/useConsent';
import { getAdMode, getTimeZone, isGoogleCmpEnabled } from '@/lib/consent';
import {
  type AdPlacement,
  getAdSenseClientId,
  getAdSenseSlotId,
  shouldRenderAdSlot,
} from '@/lib/ads/config';

interface AdSlotProps {
  placement: AdPlacement;
  size?: string;
  className?: string;
  format?: 'auto' | 'horizontal' | 'rectangle';
}

declare global {
  interface Window {
    adsbygoogle?: Record<string, unknown>[];
  }
}

export function AdSlot({
  placement,
  size = 'auto',
  className = '',
  format = 'auto',
}: AdSlotProps) {
  const pathname = usePathname();
  const pushedKeyRef = useRef<string | null>(null);

  const clientId = getAdSenseClientId();
  const slotId = getAdSenseSlotId(placement);
  const consent = useConsent();
  const canRender = shouldRenderAdSlot(placement, pathname) &&
    getAdMode(consent ?? null, getTimeZone(), isGoogleCmpEnabled()) !== 'none';
  const renderKey = `${pathname || '/'}:${placement}:${slotId}`;

  useEffect(() => {
    if (!canRender || pushedKeyRef.current === renderKey || typeof window === 'undefined') {
      return;
    }
    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
      pushedKeyRef.current = renderKey;
    } catch {
      // Suppress ad-blocker or unloaded script errors quietly without impacting UX
    }
  }, [canRender, renderKey]);

  if (!canRender) {
    return null;
  }

  return (
    <aside
      aria-label="Advertisement"
      className={`ad-slot my-6 overflow-hidden rounded-2xl border border-slate-200/70 bg-slate-50/40 px-3 py-3 text-center dark:border-slate-800/70 dark:bg-slate-900/30 ${className}`.trim()}
      data-ad-placement={placement}
      data-ad-size={size}
    >
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500">
        Advertisement
      </p>
      <div className="min-h-[100px] w-full flex items-center justify-center">
        <ins
          key={renderKey}
          className="adsbygoogle block w-full"
          style={{ display: 'block', minHeight: '90px' }}
          data-ad-client={clientId}
          data-ad-slot={slotId}
          data-ad-format={format}
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  );
}
