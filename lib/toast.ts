'use client';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
  duration?: number;
}

type ToastSubscriber = (toasts: ToastItem[]) => void;

let subscribers = new Set<ToastSubscriber>();
let toastQueue: ToastItem[] = [];
let counter = 0;

export const toast = {
  subscribe(fn: ToastSubscriber) {
    subscribers.add(fn);
    fn([...toastQueue]);
    return () => {
      subscribers.delete(fn);
    };
  },

  toast(message: string, variant: ToastVariant = 'info', duration = 4000) {
    const id = `toast-${Date.now()}-${++counter}`;
    const item: ToastItem = { id, message, variant, duration };
    // Keep max 5 active toasts
    toastQueue = [...toastQueue.slice(-4), item];
    this.notify();

    if (duration > 0) {
      setTimeout(() => this.dismiss(id), duration);
    }
  },

  success(message: string, duration?: number) {
    this.toast(message, 'success', duration);
  },

  error(message: string, duration?: number) {
    this.toast(message, 'error', duration ?? 6000);
  },

  warning(message: string, duration?: number) {
    this.toast(message, 'warning', duration);
  },

  info(message: string, duration?: number) {
    this.toast(message, 'info', duration);
  },

  dismiss(id: string) {
    toastQueue = toastQueue.filter((t) => t.id !== id);
    this.notify();
  },

  notify() {
    subscribers.forEach((fn) => fn([...toastQueue]));
  },
};
