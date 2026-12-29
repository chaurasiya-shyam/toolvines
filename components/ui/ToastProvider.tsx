'use client';

import { createContext, useCallback, useEffect, useState, type ReactNode } from 'react';
import { toast as globalToast, type ToastItem, type ToastVariant } from '@/lib/toast';

interface ToastContextValue {
  toasts: ToastItem[];
  toast: (message: string, variant?: ToastVariant, duration?: number) => void;
  success: (message: string, duration?: number) => void;
  error: (message: string, duration?: number) => void;
  warning: (message: string, duration?: number) => void;
  info: (message: string, duration?: number) => void;
  dismiss: (id: string) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    return globalToast.subscribe((newToasts) => {
      setToasts(newToasts);
    });
  }, []);

  const dismiss = useCallback((id: string) => {
    globalToast.dismiss(id);
  }, []);

  const toast = useCallback(
    (message: string, variant: ToastVariant = 'info', duration = 4000) => {
      globalToast.toast(message, variant, duration);
    },
    []
  );

  const success = useCallback((msg: string, dur?: number) => globalToast.success(msg, dur), []);
  const error = useCallback((msg: string, dur?: number) => globalToast.error(msg, dur), []);
  const warning = useCallback((msg: string, dur?: number) => globalToast.warning(msg, dur), []);
  const info = useCallback((msg: string, dur?: number) => globalToast.info(msg, dur), []);

  return (
    <ToastContext.Provider value={{ toasts, toast, success, error, warning, info, dismiss }}>
      {children}
      <ToastPortal toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

function ToastPortal({ toasts, onDismiss }: { toasts: ToastItem[]; onDismiss: (id: string) => void }) {
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed right-4 top-20 z-[9999] flex flex-col gap-2 sm:top-auto sm:bottom-6 sm:right-6 pointer-events-none"
    >
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <ToastItem item={toast} onDismiss={onDismiss} />
        </div>
      ))}
    </div>
  );
}

const VARIANT_STYLES: Record<ToastVariant, { container: string; icon: string; iconPath: string }> = {
  success: {
    container:
      'bg-emerald-50 border border-emerald-200 text-emerald-800 shadow-emerald-100 dark:bg-emerald-950/40 dark:border-emerald-900 dark:text-emerald-300',
    icon: 'text-emerald-500',
    iconPath:
      'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  },
  error: {
    container: 'bg-red-50 border border-red-200 text-red-800 shadow-red-100 dark:bg-red-950/40 dark:border-red-900 dark:text-red-300',
    icon: 'text-red-500',
    iconPath:
      'M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z',
  },
  warning: {
    container:
      'bg-amber-50 border border-amber-200 text-amber-800 shadow-amber-100 dark:bg-amber-950/40 dark:border-amber-900 dark:text-amber-200',
    icon: 'text-amber-500',
    iconPath:
      'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
  },
  info: {
    container:
      'bg-indigo-50 border border-indigo-200 text-indigo-800 shadow-indigo-100 dark:bg-indigo-950/40 dark:border-indigo-800 dark:text-indigo-300',
    icon: 'text-indigo-500',
    iconPath:
      'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  },
};

function ToastItem({ item, onDismiss }: { item: ToastItem; onDismiss: (id: string) => void }) {
  const styles = VARIANT_STYLES[item.variant];

  return (
    <div
      role={item.variant === 'error' ? 'alert' : 'status'}
      aria-live={item.variant === 'error' ? 'assertive' : 'polite'}
      className={`flex w-full max-w-xs items-start gap-3 rounded-2xl px-4 py-3 shadow-lg transition-all duration-300 animate-in slide-in-from-right-4 fade-in sm:max-w-sm ${styles.container}`}
    >
      <svg
        className={`mt-0.5 h-5 w-5 shrink-0 ${styles.icon}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d={styles.iconPath} />
      </svg>
      <p className="flex-1 text-sm font-medium leading-snug">{item.message}</p>
      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        aria-label="Dismiss notification"
        className="ml-1 mt-0.5 shrink-0 rounded-lg p-0.5 opacity-60 transition hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}
