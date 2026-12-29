'use client';

import { useEffect, useRef } from 'react';

/** The result can land below the settings. When it is ready and off screen, bring it into view. */
export function useRevealResult<T extends HTMLElement = HTMLDivElement>(result: unknown) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!result || !ref.current) return;
    const { top } = ref.current.getBoundingClientRect();
    if (top < 0 || top > window.innerHeight - 160) {
      ref.current.scrollIntoView?.({ behavior: 'smooth', block: window.innerWidth < 1024 ? 'start' : 'center' });
    }
  }, [result]);
  return ref;
}
