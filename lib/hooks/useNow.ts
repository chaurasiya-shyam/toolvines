'use client';

import { useEffect, useState } from 'react';

/** The current time, refreshed every `every` ms. Null until the page is live, so saved pages never show an old time. */
export function useNow(every: number): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, every);
    return () => { clearTimeout(first); clearInterval(timer); };
  }, [every]);
  return now;
}
