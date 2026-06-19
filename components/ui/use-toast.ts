/**
 * Compatibility shim — adapts the project's global toast system
 * to the shadcn/ui `useToast` API consumed by ResultsCard, ShareCard, etc.
 */

import { toast as globalToast } from '@/lib/toast';

interface ToastOptions {
  title?: string;
  description?: string;
  variant?: 'default' | 'destructive';
  duration?: number;
}

function toast(opts: ToastOptions | string) {
  if (typeof opts === 'string') {
    globalToast.info(opts);
    return;
  }
  const message = [opts.title, opts.description].filter(Boolean).join(' — ');
  if (opts.variant === 'destructive') {
    globalToast.error(message);
  } else {
    globalToast.success(message);
  }
}

export function useToast() {
  return { toast };
}
