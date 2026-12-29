'use client';

import dynamic from 'next/dynamic';

/** ToolIcon carries an icon for every tool. Client components that show icons on demand use this one. */
export const LazyToolIcon = dynamic(() => import('@/components/ui/ToolIcon').then((mod) => mod.ToolIcon), {
  ssr: false,
  loading: () => <span className="inline-block h-6 w-6 shrink-0" aria-hidden="true" />,
});
