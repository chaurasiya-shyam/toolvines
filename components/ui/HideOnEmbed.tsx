'use client';

import React from 'react';
import { usePathname } from 'next/navigation';

export function HideOnEmbed({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isEmbed = pathname?.startsWith('/embed/');

  if (isEmbed) {
    return null;
  }

  return <>{children}</>;
}
