'use client';

import type { ReactNode } from 'react';

export function StickyActionBar({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200/80 bg-white/95 p-4 shadow-[0_-8px_30px_rgba(0,0,0,0.06)] backdrop-blur-md md:sticky md:bottom-3 md:left-auto md:right-auto md:z-10 md:border-t-0 md:bg-transparent md:p-0 md:shadow-none md:backdrop-blur-none dark:border-slate-800 dark:bg-slate-900 ${className}`}
    >
      <div className="mx-auto flex w-full max-w-7xl justify-end gap-3 md:max-w-none">
        {children}
      </div>
    </div>
  );
}
