import type { ReactNode } from 'react';

interface Card3DTiltProps {
  children: ReactNode;
  className?: string;
  /** Kept so existing callers do not change. Values above 6 lift a little more. */
  intensity?: number;
  disabled?: boolean;
}

/** Hover lift in CSS only. Pages show dozens of cards, so this must not cost any JavaScript or extra layers. */
export function Card3DTilt({ children, className = '', intensity = 10, disabled = false }: Card3DTiltProps) {
  const lift = disabled
    ? ''
    : `transition-transform duration-200 ease-out active:scale-[0.98] motion-reduce:transform-none ${intensity > 6 ? 'hover:-translate-y-1' : 'hover:-translate-y-0.5'}`;
  return <div className={`${lift} ${className}`}>{children}</div>;
}
