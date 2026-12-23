'use client';

import { useState, useEffect, useCallback } from 'react';
import { readToolQuery, useToolPreset } from '@/lib/tool-preset';
import { trackError } from '@/lib/analytics/tool-events';

export function useToolState<T extends Record<string, any>>(
  toolId: string,
  initialState: T
) {
  const preset = useToolPreset();
  const [state, setState] = useState<T>(() => {
    try {
      const params = readToolQuery(preset);
      const hydrated: Partial<T> = {};
      let hasKeys = false;

      Object.keys(initialState).forEach((key) => {
        const val = params.get(key);
        if (val !== null) {
          hasKeys = true;
          const defaultVal = initialState[key];
          if (typeof defaultVal === 'number') {
            const num = Number(val);
            if (!isNaN(num)) {
              hydrated[key as keyof T] = num as any;
            }
          } else if (typeof defaultVal === 'boolean') {
            hydrated[key as keyof T] = (val === 'true') as any;
          } else {
            hydrated[key as keyof T] = val as any;
          }
        }
      });

      return hasKeys ? { ...initialState, ...hydrated } : initialState;
    } catch (err) {
      // Offline fallback reporting
      console.warn(`[useToolState] URL hydration fallback:`, err);
      return initialState;
    }
  });

  // Update state and sync with URL query parameters
  const updateState = useCallback((updates: Partial<T> | ((prev: T) => T)) => {
    setState((prev) => {
      return typeof updates === 'function' ? updates(prev) : { ...prev, ...updates };
    });
  }, []);

  // Sync state changes with URL query parameters safely in an effect
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const params = new URLSearchParams(window.location.search);
      let changed = false;

      Object.entries(state).forEach(([key, val]) => {
        const currentVal = params.get(key);
        if (val !== undefined && val !== null && val !== '') {
          const stringVal = String(val);
          if (currentVal !== stringVal) {
            params.set(key, stringVal);
            changed = true;
          }
        } else {
          if (params.has(key)) {
            params.delete(key);
            changed = true;
          }
        }
      });

      if (changed) {
        const newUrl = `${window.location.pathname}?${params.toString()}`;
        window.history.replaceState(null, '', newUrl);
      }
    } catch (err) {
      trackError(
        toolId,
        `Failed to update URL parameters: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }, [state, toolId]);

  // Get current shareable URL
  const getShareUrl = useCallback(() => {
    if (typeof window === 'undefined') return '';
    return window.location.href;
  }, []);

  return [state, updateState, getShareUrl] as const;
}
