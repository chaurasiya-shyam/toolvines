'use client';

import { useRef, type PointerEvent } from 'react';

type Handlers = {
  onMove: (dx: number, dy: number, event: PointerEvent<HTMLElement>) => void;
  onZoom: (factor: number) => void;
  onEnd?: (event: PointerEvent<HTMLElement>, moved: boolean) => void;
};

/** One finger or the mouse moves the photo, two fingers zoom it. */
export function usePhotoGestures({ onMove, onZoom, onEnd }: Handlers) {
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const travelled = useRef(0);

  const spread = () => {
    const [a, b] = [...pointers.current.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const end = (event: PointerEvent<HTMLElement>) => {
    if (!pointers.current.delete(event.pointerId)) return;
    if (pointers.current.size === 0) onEnd?.(event, travelled.current > 6);
  };

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (pointers.current.size === 0) travelled.current = 0;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      const last = pointers.current.get(event.pointerId);
      if (!last) return;
      const before = spread();
      const dx = event.clientX - last.x;
      const dy = event.clientY - last.y;
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      travelled.current += Math.abs(dx) + Math.abs(dy);
      if (pointers.current.size === 1) onMove(dx, dy, event);
      else if (before > 0) onZoom(spread() / before);
    },
    onPointerUp: end,
    onPointerCancel: end,
  };
}
