'use client';

import { usePathname } from 'next/navigation';

export function SkipToMainLink() {
  const path = usePathname();
  const hindi = path === '/hi' || path?.startsWith('/hi/');
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-99999 focus:rounded-xl focus:bg-indigo-600 focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-white focus:shadow-lg focus:outline-none"
    >
      {hindi ? 'मुख्य सामग्री पर जाएं' : 'Skip to Main Content'}
    </a>
  );
}
