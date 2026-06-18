'use client';

import { useContext } from 'react';
import { ToastContext } from '@/components/ui/ToastProvider';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
  duration?: number;
}

// No-op fallback used when the hook is called outside a ToastProvider
// (e.g. in unit tests). In production the provider is always present.
const noop = () => {};
const noopToast = (_msg: string, _variant?: ToastVariant, _duration?: number) => {};
const fallback = {
  toasts: [] as ToastItem[],
  toast: noopToast,
  success: noop,
  error: noop,
  warning: noop,
  info: noop,
  dismiss: noop,
};

export function useToast() {
  const ctx = useContext(ToastContext);
  return ctx ?? fallback;
}

