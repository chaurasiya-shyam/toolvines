'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

type NavigationProgressContextValue = {
  isNavigating: boolean;
  startNavigation: () => void;
};

const NavigationProgressContext = createContext<NavigationProgressContextValue | null>(null);

function normalizeUrl(url: URL) {
  return `${url.pathname}${url.search}`;
}

export function NavigationProgressProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isNavigating, setIsNavigating] = useState(false);
  const stopTimerRef = useRef<number | null>(null);
  const watchdogTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (stopTimerRef.current !== null) {
      window.clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }

    if (watchdogTimerRef.current !== null) {
      window.clearTimeout(watchdogTimerRef.current);
      watchdogTimerRef.current = null;
    }
  }, []);

  const startNavigation = useCallback(() => {
    clearTimers();
    setIsNavigating(true);
    watchdogTimerRef.current = window.setTimeout(() => {
      setIsNavigating(false);
      watchdogTimerRef.current = null;
    }, 10000);
  }, [clearTimers]);

  useEffect(() => {
    function handleDocumentClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }

      const anchor = target.closest('a[href]');
      if (!(anchor instanceof HTMLAnchorElement)) {
        return;
      }

      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#') || anchor.hasAttribute('download')) {
        return;
      }

      if (anchor.target && anchor.target !== '_self') {
        return;
      }

      const nextUrl = new URL(anchor.href, window.location.href);
      if (nextUrl.origin !== window.location.origin) {
        return;
      }

      const currentUrl = normalizeUrl(new URL(window.location.href));
      const targetUrl = normalizeUrl(nextUrl);
      if (targetUrl === currentUrl) {
        return;
      }

      startNavigation();
    }

    function handlePopState() {
      startNavigation();
    }

    function handlePageShow() {
      clearTimers();
      setIsNavigating(false);
    }

    document.addEventListener('click', handleDocumentClick);
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      document.removeEventListener('click', handleDocumentClick);
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [clearTimers, startNavigation]);

  useEffect(() => {
    if (!isNavigating) {
      return;
    }

    stopTimerRef.current = window.setTimeout(() => {
      setIsNavigating(false);
      stopTimerRef.current = null;
    }, 120);

    return () => {
      if (stopTimerRef.current !== null) {
        window.clearTimeout(stopTimerRef.current);
        stopTimerRef.current = null;
      }
    };
  }, [pathname, isNavigating]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsNavigating(false);
    return () => {
      clearTimers();
    };
  }, [clearTimers]);

  const value = useMemo(
    () => ({
      isNavigating,
      startNavigation,
    }),
    [isNavigating, startNavigation]
  );

  return (
    <NavigationProgressContext.Provider value={value}>
      <div
        aria-hidden="true"
        className={`tv-route-progress ${isNavigating ? 'tv-route-progress--active' : ''}`}
      />
      {children}
    </NavigationProgressContext.Provider>
  );
}

export function useNavigationProgress() {
  const context = useContext(NavigationProgressContext);
  if (!context) {
    throw new Error('useNavigationProgress must be used within NavigationProgressProvider');
  }

  return context;
}
