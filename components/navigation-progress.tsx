'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { Sparkles, Loader2 } from 'lucide-react';

type NavigationProgressContextValue = {
  isNavigating: boolean;
  label: string;
  startNavigation: (customLabel?: string) => void;
  stopNavigation: () => void;
};

const NavigationProgressContext = createContext<NavigationProgressContextValue | null>(null);

function normalizeUrl(url: URL) {
  return `${url.pathname}${url.search}`;
}

export function triggerNavigationProgress(label?: string) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('tv:start-navigation', { detail: { label: label || 'Opening...' } }));
  }
}

export function NavigationProgressProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [navState, setNavState] = useState<{ isNavigating: boolean; label: string }>({
    isNavigating: false,
    label: 'Opening...',
  });
  const watchdogTimerRef = useRef<number | null>(null);
  const prevPathRef = useRef<string>(pathname);

  const clearWatchdog = useCallback(() => {
    if (watchdogTimerRef.current !== null) {
      window.clearTimeout(watchdogTimerRef.current);
      watchdogTimerRef.current = null;
    }
  }, []);

  const startNavigation = useCallback((customLabel?: string) => {
    clearWatchdog();
    setNavState({
      isNavigating: true,
      label: customLabel || 'Opening...',
    });
    // Safety watchdog: auto-dismiss after 8 seconds in case target doesn't update pathname
    watchdogTimerRef.current = window.setTimeout(() => {
      setNavState((prev) => ({ ...prev, isNavigating: false }));
      watchdogTimerRef.current = null;
    }, 8000);
  }, [clearWatchdog]);

  const stopNavigation = useCallback(() => {
    clearWatchdog();
    setNavState((prev) => ({ ...prev, isNavigating: false }));
  }, [clearWatchdog]);

  // Listen to custom navigation events, browser history, and link clicks with capture phase
  useEffect(() => {
    function handleCustomEvent(e: Event) {
      const customEvent = e as CustomEvent<{ label?: string }>;
      const label = customEvent?.detail?.label || 'Opening...';
      startNavigation(label);
    }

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
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:') || anchor.hasAttribute('download')) {
        return;
      }

      if (anchor.target && anchor.target !== '_self') {
        return;
      }

      try {
        const nextUrl = new URL(anchor.href, window.location.href);
        if (nextUrl.origin !== window.location.origin) {
          return;
        }

        const currentUrl = normalizeUrl(new URL(window.location.href));
        const targetUrl = normalizeUrl(nextUrl);
        if (targetUrl === currentUrl) {
          return;
        }

        startNavigation('Opening...');
      } catch (e) {
        // Ignore URL parsing errors
      }
    }

    function handlePopState() {
      startNavigation('Opening...');
    }

    function handlePageShow() {
      stopNavigation();
    }

    window.addEventListener('tv:start-navigation', handleCustomEvent);
    document.addEventListener('click', handleDocumentClick, true);
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      window.removeEventListener('tv:start-navigation', handleCustomEvent);
      document.removeEventListener('click', handleDocumentClick, true);
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [startNavigation, stopNavigation]);

  // When pathname or search params actually change, the new route has mounted -> dismiss HUD smoothly
  useEffect(() => {
    if (prevPathRef.current !== pathname) {
      prevPathRef.current = pathname;
      const timer = window.setTimeout(() => {
        setNavState((prev) => ({ ...prev, isNavigating: false }));
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [pathname, searchParams]);

  const value = useMemo(
    () => ({
      isNavigating: navState.isNavigating,
      label: navState.label,
      startNavigation,
      stopNavigation,
    }),
    [navState.isNavigating, navState.label, startNavigation, stopNavigation]
  );

  return (
    <NavigationProgressContext.Provider value={value}>
      {/* 3D Plasma Route Progress Bar */}
      <div
        aria-hidden="true"
        className={`tv-route-progress ${navState.isNavigating ? 'tv-route-progress--active' : ''}`}
      />

      {/* Floating 3D Holographic HUD Capsule */}
      {navState.isNavigating && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-5 left-1/2 -translate-x-1/2 z-[999999] pointer-events-none animate-in fade-in zoom-in-95 slide-in-from-top-4 duration-150"
        >
          <div className="flex items-center gap-3 rounded-full border-2 border-indigo-500/60 dark:border-indigo-400/60 bg-white/95 dark:bg-slate-900/95 px-5 py-2 text-xs font-black text-slate-900 dark:text-white shadow-[0_12px_36px_rgba(79,70,229,0.35),0_0_20px_rgba(6,182,212,0.3)] backdrop-blur-2xl">
            <div className="relative flex h-3 w-3 items-center justify-center">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-80" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-600 dark:bg-cyan-400" />
            </div>
            
            <Loader2 className="h-3.5 w-3.5 text-indigo-600 dark:text-cyan-400 animate-spin" />

            <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-500 dark:from-indigo-300 dark:via-purple-300 dark:to-cyan-300 bg-clip-text text-transparent tracking-wide font-extrabold">
              {navState.label}
            </span>

            <Sparkles className="h-3.5 w-3.5 text-amber-500 animate-pulse" />
          </div>
        </div>
      )}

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

