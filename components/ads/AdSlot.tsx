'use client';

interface AdSlotProps {
  placement: 'sidebar-top' | 'below-tool' | 'footer-banner';
  size?: string;
}

export function AdSlot({ placement, size = 'auto' }: AdSlotProps) {
  const adsEnabled = process.env.NEXT_PUBLIC_ADS_ENABLED === 'true';

  if (!adsEnabled) {
    // Hidden in Phase 7 - zero impact on CLS
    return null;
  }

  return (
    <div
      className="ad-slot my-6 flex items-center justify-center border border-dashed border-slate-200 bg-slate-50/50 p-4 text-center text-xs font-semibold text-slate-400 dark:border-slate-800 dark:bg-slate-900/50 rounded-xl"
      style={{ minHeight: '100px' }}
      data-ad-placement={placement}
      data-ad-size={size}
    >
      <span>Advertisement ({placement})</span>
    </div>
  );
}
