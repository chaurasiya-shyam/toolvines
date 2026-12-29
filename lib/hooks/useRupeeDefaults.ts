import { useEffect, useRef } from 'react';
import { getLocalCurrencySymbol } from '@/lib/currency-detection';

/**
 * Tool example values are written for US dollars. For a visitor who sees rupees, `apply`
 * swaps in realistic Indian amounts once, before they type anything.
 */
export function useRupeeDefaults(apply: () => void) {
  const applyRef = useRef(apply);
  useEffect(() => {
    if (getLocalCurrencySymbol() !== '₹') return;
    const timer = setTimeout(() => applyRef.current(), 0);
    return () => clearTimeout(timer);
  }, []);
}
