'use client';

import { useEffect } from 'react';

export function MouseSpotlight() {
  useEffect(() => {
    let animationFrameId: number | null = null;

    const handlePointerMove = (e: PointerEvent) => {
      if (animationFrameId !== null) return;

      animationFrameId = window.requestAnimationFrame(() => {
        animationFrameId = null;

        const cards = document.querySelectorAll<HTMLElement>(
          '.card-spotlight, .tactile-card-3d, .interactive-mesh-card'
        );

        cards.forEach((card) => {
          const rect = card.getBoundingClientRect();
          const isNear =
            e.clientX >= rect.left - 80 &&
            e.clientX <= rect.right + 80 &&
            e.clientY >= rect.top - 80 &&
            e.clientY <= rect.bottom + 80;

          if (isNear) {
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            card.style.setProperty('--mouse-x', `${x}px`);
            card.style.setProperty('--mouse-y', `${y}px`);
          }
        });
      });
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      if (animationFrameId !== null) window.cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return null;
}
