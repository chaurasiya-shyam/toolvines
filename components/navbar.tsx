'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ChevronDown, Command, Menu, Search, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { categories, toolHasCategory, tools } from '@/lib/catalog';
import { useNavigationProgress } from '@/components/navigation-progress';
import { useFocusTrap } from '@/lib/hooks/useFocusTrap';
import { getAbsoluteUrl, getCategoryLink, getToolLink, getSiteUrl } from '@/lib/site-url';

const navigationGroups = [
  'pdf-tools',
  'image-tools',
  'document-tools',
  'developer-tools',
  'calculators',
  'utilities',
];

const primaryGroupIds = ['pdf-tools', 'image-tools', 'document-tools', 'developer-tools'];
const RECENT_KEY = 'tv-recent-searches';

const pinnedToolsByCategory: Record<string, string[]> = {
  'pdf-tools': ['pdf-merger', 'pdf-page-extractor', 'pdf-splitter'],
  'image-tools': ['qr-code-generator', 'image-resizer', 'image-compressor', 'universal-image-converter'],
  'document-tools': ['word-counter-pro', 'doc-text-cleaner', 'case-converter', 'text-diff-checker'],
  'developer-tools': ['json-formatter', 'json-validator', 'jwt-decoder', 'base64-encoder-decoder'],
  'calculators': ['age-calculator', 'bmi-calculator', 'pregnancy-due-date-calculator'],
  'utilities': ['unix-timestamp-converter', 'world-clock', 'days-countdown-timer', 'business-days-calculator'],
};

export function Navbar() {
  const pathname = usePathname();
  const { isNavigating, startNavigation } = useNavigationProgress();
  const [isOpen, setIsOpen] = useState(false);
  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [menuTop, setMenuTop] = useState(64);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState('');
  
  const mobileMenuRef = useFocusTrap(isOpen, () => setIsOpen(false));
  const paletteRef = useFocusTrap(paletteOpen, () => setPaletteOpen(false));

  const navRef = useRef<HTMLElement | null>(null);
  const [recent, setRecent] = useState<string[]>([]);

  // Sync recent searches from localStorage after mount (avoids SSR hydration mismatch)
  useEffect(() => {
    try {
      const stored = localStorage.getItem(RECENT_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as string[];
        if (Array.isArray(parsed)) {
          setTimeout(() => {
            setRecent(parsed.slice(0, 6));
          }, 0);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const menuGroups = navigationGroups
    .map((groupId) => {
      const category = categories.find((item) => item.id === groupId);
      if (!category) {
        return null;
      }

      const pinned = pinnedToolsByCategory[groupId] ?? [];
      const categoryTools = tools.filter((tool) => toolHasCategory(tool, groupId));
      const ranked = [...categoryTools].sort((a, b) => {
        const aPinned = pinned.includes(a.id) ? 1 : 0;
        const bPinned = pinned.includes(b.id) ? 1 : 0;
        if (aPinned !== bPinned) {
          return bPinned - aPinned;
        }

        return a.name.localeCompare(b.name);
      });

      const items = ranked
        .slice(0, 4)
        .map((tool) => ({ label: tool.name, href: getToolLink(tool.id, isMounted), available: tool.available !== false }));

      return {
        id: category.id,
        label: category.name,
        href: getCategoryLink(category.id, isMounted),
        items,
      };
    })
    .filter((group): group is NonNullable<typeof group> => Boolean(group));

  const primaryGroups = menuGroups.filter((group) => primaryGroupIds.includes(group.id));
  const secondaryGroups = menuGroups.filter((group) => !primaryGroupIds.includes(group.id));

  const popularSearches = useMemo(() => {
    return ['image resizer', 'pdf merger', 'json formatter', 'word counter', 'bmi calculator'];
  }, []);

  const filteredTools = useMemo(() => {
    if (!query.trim()) {
      return tools.slice(0, 8);
    }

    const lower = query.toLowerCase();
    return tools
      .filter((tool) => tool.name.toLowerCase().includes(lower) || tool.keywords.some((keyword) => keyword.includes(lower)))
      .slice(0, 10);
  }, [query]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsOpen(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const navElement = navRef.current;
    if (!navElement) {
      return;
    }

    const updateMenuTop = () => {
      const height = Math.round(navElement.getBoundingClientRect().height);
      if (height > 0) {
        setMenuTop(height);
      }
    };

    updateMenuTop();
    const observer = new ResizeObserver(updateMenuTop);
    observer.observe(navElement);
    window.addEventListener('resize', updateMenuTop);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateMenuTop);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousHtmlOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const openShortcut = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
      if (openShortcut) {
        event.preventDefault();
        setPaletteOpen((previous) => !previous);
      }

      if (event.key === 'Escape') {
        setIsOpen(false);
        setPaletteOpen(false);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  function isRouteActive(href: string) {
    let path = href;
    if (href.startsWith('http://') || href.startsWith('https://')) {
      try {
        const url = new URL(href);
        const siteUrl = getSiteUrl();
        const siteHost = new URL(siteUrl).host;
        const currentHost = isMounted && typeof window !== 'undefined' ? window.location.host : siteHost;

        if (url.host !== currentHost && url.host !== siteHost) {
          return false;
        }
        path = url.pathname;
      } catch {
        path = href;
      }
    }
    if (path === '/') {
      return pathname === '/';
    }

    return pathname === path || pathname.startsWith(`${path}/`);
  }

  function getDesktopNavLinkClass(href: string) {
    const active = isRouteActive(href);
    return `inline-flex items-center whitespace-nowrap border-b-2 px-2 py-2 text-sm font-semibold transition-colors xl:px-1.5 2xl:px-2 ${isNavigating ? 'cursor-progress opacity-70' : 'cursor-pointer'
      } ${active ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-600 hover:border-indigo-200 hover:text-indigo-600'}`;
  }

  function getMobileNavLinkClass(href: string) {
    const active = isRouteActive(href);
    return `flex min-h-11 items-center rounded-lg border-l-2 px-2 text-sm font-semibold transition-colors ${isNavigating ? 'cursor-progress opacity-70' : ''
      } ${active
        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
        : 'border-transparent text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700'
      }`;
  }

  function handleNavigationClick(
    event: React.MouseEvent<HTMLAnchorElement>,
    options?: {
      closeMenu?: boolean;
      closePalette?: boolean;
      recentValue?: string;
    }
  ) {
    if (isNavigating) {
      event.preventDefault();
      return;
    }

    if (options?.recentValue) {
      saveRecent(options.recentValue);
    }

    if (options?.closeMenu) {
      setIsOpen(false);
    }

    if (options?.closePalette) {
      setPaletteOpen(false);
    }

    startNavigation();
  }

  function saveRecent(value: string) {
    if (!value.trim()) {
      return;
    }

    const next = [value, ...recent.filter((item) => item !== value)].slice(0, 6);
    setRecent(next);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  }

  const mobileMenu =
    isMounted && isOpen
      ? createPortal(
        <div
          ref={mobileMenuRef}
          className="fixed inset-x-0 bottom-0 z-40 xl:hidden"
          style={{ top: menuTop }}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close mobile navigation"
            className="absolute inset-0 bg-slate-900/30"
            style={{ animation: 'tv-mobile-backdrop-in 180ms ease-out' }}
          />
          <div className="absolute inset-0 overflow-y-auto border-t border-slate-200 bg-white" style={{ animation: 'tv-mobile-panel-in 220ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
            <div className="sticky top-0 z-10 flex items-center border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
              <p className="text-sm font-semibold text-slate-800">Navigation</p>
            </div>
            <div className="space-y-4 px-4 pt-4" style={{ paddingBottom: 'max(2rem, env(safe-area-inset-bottom))' }}>
              <Link href={getAbsoluteUrl('/tools', undefined, isMounted)} onClick={(event) => handleNavigationClick(event, { closeMenu: true })} aria-disabled={isNavigating} className={getMobileNavLinkClass(getAbsoluteUrl('/tools', undefined, isMounted))}>
                All Tools
              </Link>
              <Link href={getAbsoluteUrl('/categories', undefined, isMounted)} onClick={(event) => handleNavigationClick(event, { closeMenu: true })} aria-disabled={isNavigating} className={getMobileNavLinkClass(getAbsoluteUrl('/categories', undefined, isMounted))}>
                Categories
              </Link>
              <Link href={getAbsoluteUrl('/contact', undefined, isMounted)} onClick={(event) => handleNavigationClick(event, { closeMenu: true })} aria-disabled={isNavigating} className={getMobileNavLinkClass(getAbsoluteUrl('/contact', undefined, isMounted))}>
                Contact
              </Link>
              {menuGroups.map((group) => {
                const isExpanded = expandedGroupId === group.id;
                return (
                  <div key={group.id} className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setExpandedGroupId(isExpanded ? null : group.id)}
                      aria-expanded={isExpanded}
                      aria-controls={`mobile-category-panel-${group.id}`}
                      className="flex min-h-12 w-full items-center justify-between px-4 py-3 text-sm font-bold text-slate-700 bg-slate-50/50 hover:bg-slate-50 border-b border-transparent transition-all"
                      style={{ borderBottomColor: isExpanded ? '#e2e8f0' : 'transparent' }}
                    >
                      <span>{group.label}</span>
                      <ChevronDown
                        className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isExpanded && (
                      <div
                        id={`mobile-category-panel-${group.id}`}
                        className="p-3 bg-white space-y-1 animate-in fade-in duration-200"
                      >
                        <Link
                          href={group.href}
                          onClick={(event) => handleNavigationClick(event, { closeMenu: true })}
                          className="flex min-h-10 items-center px-3 text-xs font-semibold text-indigo-600 hover:bg-indigo-50/50 rounded-lg"
                        >
                          View Category Page →
                        </Link>
                        <div className="grid gap-1.5 pt-1">
                          {group.items.map((item) => {
                            if (!item.available) {
                              return (
                                <div key={item.label} className="flex min-h-10 items-center justify-between px-3 text-xs text-slate-400">
                                  <span>{item.label}</span>
                                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-semibold text-amber-700">Coming Soon</span>
                                </div>
                              );
                            }

                            return (
                              <Link
                                key={item.label}
                                href={item.href}
                                onClick={(event) => handleNavigationClick(event, { closeMenu: true })}
                                aria-disabled={isNavigating}
                                className="flex min-h-10 items-center rounded-lg px-3 text-xs text-slate-700 hover:bg-indigo-50/40 hover:text-indigo-700 transition"
                              >
                                {item.label}
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setPaletteOpen(true);
                }}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 py-2.5 text-sm font-semibold text-slate-700"
              >
                <Search className="h-4 w-4" />
                Open Search
              </button>
            </div>
          </div>
        </div>,
        document.body
      )
      : null;

  return (
    <>
      <nav ref={navRef} className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 shadow-[0_6px_24px_-20px_rgba(15,23,42,0.6)] backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex min-h-16 items-center justify-between gap-3 py-2 xl:h-18 xl:py-0">
            <Link
              href={getAbsoluteUrl('/', undefined, isMounted)}
              onClick={(event) => handleNavigationClick(event)}
              aria-disabled={isNavigating}
              className={`shrink-0 pr-2 flex items-center gap-3 text-base font-bold text-slate-900 sm:text-lg xl:text-xl ${isNavigating ? 'cursor-progress opacity-70' : ''}`}
            >
              <Image src="/logo.png" alt="ToolVines logo" width={36} height={36} className="h-9 w-9 rounded-xl shadow-lg shadow-indigo-500/25" />
              <span className="whitespace-nowrap">ToolVines</span>
            </Link>

            <div className="hidden min-w-0 flex-1 items-center justify-center gap-1 xl:flex 2xl:gap-3">
              {primaryGroups.map((group) => (
                <div key={group.label} className="group relative">
                  {(() => {
                    const groupActive = isRouteActive(group.href);
                    return (
                      <Link
                        href={group.href}
                        onClick={(event) => handleNavigationClick(event)}
                        aria-disabled={isNavigating}
                        className={`inline-flex items-center gap-1 whitespace-nowrap border-b-2 px-2 py-2 text-sm font-semibold transition-colors xl:px-1.5 2xl:px-2 ${isNavigating ? 'cursor-progress opacity-70' : 'cursor-pointer'
                          } ${groupActive
                            ? 'border-indigo-600 text-indigo-700'
                            : 'border-transparent text-slate-600 hover:border-indigo-200 hover:text-indigo-600'
                          }`}
                      >
                        {group.label}
                        <ChevronDown className="h-4 w-4" />
                      </Link>
                    );
                  })()}
                  <div className="invisible absolute left-0 top-full z-20 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-2.5 opacity-0 shadow-2xl shadow-slate-900/10 transition-all group-hover:visible group-hover:opacity-100 2xl:mt-3 2xl:w-64 2xl:p-3">
                    <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500 2xl:pb-2 2xl:text-xs">Top Tools</p>
                    {group.items.map((item) => {
                      if (!item.available) {
                        return (
                          <div
                            key={item.label}
                            className="flex cursor-not-allowed items-center justify-between rounded-xl px-3 py-2 text-sm text-slate-400"
                          >
                            <span>{item.label}</span>
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">Coming Soon</span>
                          </div>
                        );
                      }

                      return (
                        (() => {
                          const active = isRouteActive(item.href);
                          return (
                            <Link
                              key={item.label}
                              href={item.href}
                              onClick={(event) => handleNavigationClick(event)}
                              aria-disabled={isNavigating}
                              className={`block cursor-pointer rounded-xl px-2.5 py-1.5 text-[13px] transition-colors 2xl:px-3 2xl:py-2 2xl:text-sm ${active
                                ? 'bg-indigo-50 text-indigo-700'
                                : 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'
                                }`}
                            >
                              {item.label}
                            </Link>
                          );
                        })()
                      );
                    })}
                  </div>
                </div>
              ))}

              {secondaryGroups.length > 0 && (
                <div className="group relative shrink-0">
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 whitespace-nowrap border-b-2 border-transparent px-1 py-2 text-sm font-semibold text-slate-600 transition-colors hover:border-indigo-200 hover:text-indigo-600"
                  >
                    More
                    <ChevronDown className="h-4 w-4" />
                  </button>
                  <div className="invisible absolute left-0 top-full z-20 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-2.5 opacity-0 shadow-2xl shadow-slate-900/10 transition-all group-hover:visible group-hover:opacity-100 2xl:mt-3 2xl:w-64 2xl:p-3">
                    {secondaryGroups.map((group) => (
                      (() => {
                        const active = isRouteActive(group.href);
                        return (
                          <Link
                            key={group.id}
                            href={group.href}
                            onClick={(event) => handleNavigationClick(event)}
                            aria-disabled={isNavigating}
                            className={`block cursor-pointer rounded-xl px-2.5 py-1.5 text-[13px] font-semibold transition-colors 2xl:px-3 2xl:py-2 2xl:text-sm ${active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                              }`}
                          >
                            {group.label}
                          </Link>
                        );
                      })()
                    ))}
                  </div>
                </div>
              )}

              <Link href={getAbsoluteUrl('/tools', undefined, isMounted)} onClick={(event) => handleNavigationClick(event)} aria-disabled={isNavigating} className={getDesktopNavLinkClass(getAbsoluteUrl('/tools', undefined, isMounted))}>
                All Tools
              </Link>
              <Link href={getAbsoluteUrl('/categories', undefined, isMounted)} onClick={(event) => handleNavigationClick(event)} aria-disabled={isNavigating} className={getDesktopNavLinkClass(getAbsoluteUrl('/categories', undefined, isMounted))}>
                Categories
              </Link>
              <Link href={getAbsoluteUrl('/contact', undefined, isMounted)} onClick={(event) => handleNavigationClick(event)} aria-disabled={isNavigating} className={getDesktopNavLinkClass(getAbsoluteUrl('/contact', undefined, isMounted))}>
                Contact
              </Link>
            </div>

            <div className="hidden shrink-0 items-center xl:flex">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="inline-flex min-h-11 w-64 cursor-pointer items-center justify-between rounded-full border border-slate-300 bg-slate-50/80 px-3 py-2.5 text-sm text-slate-600 hover:border-indigo-300"
              >
                <span className="inline-flex items-center gap-2">
                  <Search className="h-4 w-4 text-slate-600" />
                  Search tools...
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-semibold text-slate-600">
                  <Command className="h-3 w-3" />K
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="min-h-11 min-w-11 shrink-0 rounded-xl p-2 text-slate-600 hover:bg-slate-100 xl:hidden flex items-center justify-center"
              aria-label="Open search modal"
            >
              <Search className="h-5 w-5" />
            </button>

            <button
              onClick={() => setIsOpen(!isOpen)}
              className="min-h-11 min-w-11 shrink-0 rounded-xl p-2 transition-colors hover:bg-slate-100 xl:hidden"
              aria-label={isOpen ? 'Close navigation' : 'Open navigation'}
            >
              {isOpen ? <X className="h-6 w-6 text-slate-700" /> : <Menu className="h-6 w-6 text-slate-700" />}
            </button>
          </div>

        </div>
      </nav >
      {mobileMenu}

      {
        paletteOpen ? (
          <div
            ref={paletteRef}
            className="fixed inset-0 z-70 bg-slate-900/40 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
          >
            <div className="mx-auto mt-8 w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl sm:mt-20">
              <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
                <Search className="h-4 w-4 text-slate-600" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search tools and categories"
                  className="tv-input h-11 border-0 bg-transparent px-0 shadow-none focus:ring-0"
                  autoFocus
                />
                <button type="button" onClick={() => setPaletteOpen(false)} className="tv-icon-btn h-9 min-w-9 border-slate-200 bg-transparent text-slate-600 hover:bg-slate-100">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="max-h-[60vh] space-y-4 overflow-y-auto p-4">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Recent Searches</p>
                  <div className="flex flex-wrap gap-2">
                    {(recent.length > 0 ? recent : popularSearches).map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setQuery(item)}
                        className="min-h-11 rounded-full border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700 cursor-pointer"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Popular Searches</p>
                  <div className="flex flex-wrap gap-2">
                    {popularSearches.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setQuery(item)}
                        className="min-h-11 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700 cursor-pointer"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Tool Results</p>
                  <div className="space-y-2">
                    {filteredTools.map((tool) => {
                      if (tool.available === false) {
                        return (
                          <div key={tool.id} className="block cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 p-3 opacity-80">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-sm font-semibold text-slate-700">{tool.name}</p>
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">Coming Soon</span>
                            </div>
                            <p className="mt-1 text-xs text-slate-500">{tool.description}</p>
                          </div>
                        );
                      }

                      return (
                        <Link
                          key={tool.id}
                          href={getToolLink(tool.id, isMounted)}
                          onClick={(event) =>
                            handleNavigationClick(event, {
                              closePalette: true,
                              recentValue: query || tool.name.toLowerCase(),
                            })
                          }
                          aria-disabled={isNavigating}
                          className={`block rounded-xl border border-slate-200 bg-slate-50 p-3 ${isNavigating ? 'cursor-progress opacity-70' : 'cursor-pointer hover:border-indigo-200 hover:bg-indigo-50'
                            }`}
                        >
                          <p className="text-sm font-semibold text-slate-900">{tool.name}</p>
                          <p className="mt-1 text-xs text-slate-600">{tool.description}</p>
                        </Link>
                      );
                    })}
                    {filteredTools.length === 0 ? <p className="text-sm text-slate-500">No ToolVines tools found for that search.</p> : null}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Categories</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {categories.map((category) => (
                      <Link
                        key={category.id}
                        href={getCategoryLink(category.id, isMounted)}
                        onClick={(event) =>
                          handleNavigationClick(event, {
                            closePalette: true,
                            recentValue: query || category.name.toLowerCase(),
                          })
                        }
                        aria-disabled={isNavigating}
                        className={`rounded-xl border border-slate-200 bg-white p-3 ${isNavigating ? 'cursor-progress opacity-70' : 'hover:border-indigo-200 hover:bg-indigo-50'
                          }`}
                      >
                        <p className="text-sm font-semibold text-slate-900">{category.name}</p>
                        <p className="mt-1 text-xs text-slate-600">{category.description}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div >
        ) : null
      }
    </>
  );
}
