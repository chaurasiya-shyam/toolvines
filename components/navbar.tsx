'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, Command, Menu, Search, X, CornerDownLeft, ArrowRight, Star, Sun, Moon, Monitor, Share2, LayoutGrid, Tags, MessageSquare, FileText } from 'lucide-react';
import { createPortal } from 'react-dom';
import { categories, toolHasCategory, tools } from '@/lib/catalog';
import { useNavigationProgress, triggerNavigationProgress } from '@/components/navigation-progress';
import { useFocusTrap } from '@/lib/hooks/useFocusTrap';
import { getAbsoluteUrl, getCategoryLink, getToolLink, getSiteUrl } from '@/lib/site-url';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { ToolIcon } from '@/components/ui/ToolIcon';


interface SearchResultItem {
  id: string;
  name: string;
  description: string;
  icon: string;
  type: 'tool' | 'category';
  score: number;
  url: string;
  beta?: boolean;
  categoryId?: string;
}

// Escapes regex characters
function escapeRegExp(string: string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Highlight matching query portions case-insensitively
function HighlightedText({ text, query }: { text: string; query: string }) {
  if (!query) return <span>{text}</span>;

  const escaped = escapeRegExp(query.trim());
  if (!escaped) return <span>{text}</span>;

  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);

  return (
    <span>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <strong key={i} className="text-indigo-650 dark:text-indigo-400 font-extrabold bg-indigo-50 dark:bg-indigo-950/40 px-0.5 rounded">
            {part}
          </strong>
        ) : (
          part
        )
      )}
    </span>
  );
}

const navigationGroups = [
  'pdf-tools',
  'image-tools',
  'annotation-tools',
  'document-tools',
  'developer-tools',
  'calculators',
  'utilities',
];

const primaryGroupIds = ['pdf-tools', 'image-tools'];
const RECENT_KEY = 'tv-recent-searches';

const categoryThemeColors: Record<string, { active: string; hover: string }> = {
  'pdf-tools': {
    active: 'border-rose-600 dark:border-rose-500 text-rose-600 dark:text-rose-400',
    hover: 'hover:border-rose-300 dark:hover:border-rose-500 hover:text-rose-600 dark:hover:text-rose-400',
  },
  'image-tools': {
    active: 'border-cyan-600 dark:border-cyan-500 text-cyan-600 dark:text-cyan-400',
    hover: 'hover:border-cyan-300 dark:hover:border-cyan-500 hover:text-cyan-600 dark:hover:text-cyan-400',
  },
  'document-tools': {
    active: 'border-amber-600 dark:border-amber-500 text-amber-600 dark:text-amber-400',
    hover: 'hover:border-amber-300 dark:hover:border-amber-500 hover:text-amber-600 dark:hover:text-amber-400',
  },
  'ai-tools': {
    active: 'border-fuchsia-600 dark:border-fuchsia-500 text-fuchsia-600 dark:text-fuchsia-400',
    hover: 'hover:border-fuchsia-300 dark:hover:border-fuchsia-500 hover:text-fuchsia-600 dark:hover:text-fuchsia-400',
  },
  'calculators': {
    active: 'border-emerald-600 dark:border-emerald-500 text-emerald-600 dark:text-emerald-400',
    hover: 'hover:border-emerald-300 dark:hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400',
  },
  'developer-tools': {
    active: 'border-indigo-600 dark:border-indigo-500 text-indigo-600 dark:text-indigo-400',
    hover: 'hover:border-indigo-300 dark:hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400',
  },
  'utilities': {
    active: 'border-blue-600 dark:border-blue-500 text-blue-600 dark:text-blue-400',
    hover: 'hover:border-blue-300 dark:hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400',
  },
};

const pinnedToolsByCategory: Record<string, string[]> = {
  'pdf-tools': ['pdf-merger', 'pdf-page-extractor', 'pdf-splitter'],
  'image-tools': ['qr-code-generator', 'image-resizer', 'image-compressor', 'universal-image-converter'],
  'annotation-tools': ['annotation-viewer'],
  'document-tools': ['word-counter-pro', 'doc-text-cleaner', 'case-converter', 'text-diff-checker'],
  'developer-tools': ['json-formatter', 'json-validator', 'jwt-decoder', 'base64-encoder-decoder'],
  'calculators': ['age-calculator', 'bmi-calculator', 'pregnancy-due-date-calculator'],
  'utilities': ['unix-timestamp-converter', 'world-clock', 'days-countdown-timer', 'business-days-calculator'],
};

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isNavigating, startNavigation } = useNavigationProgress();

  const safeNavigate = useCallback((url: string) => {
    if (typeof window !== 'undefined') {
      try {
        const fullUrl = url.startsWith('/') ? new URL(url, window.location.origin).href : url;
        const targetUrl = new URL(fullUrl);
        
        // If host is different (e.g. subdomain mismatch), ALWAYS use native window.location.href
        if (targetUrl.host !== window.location.host) {
          window.location.href = targetUrl.href;
          return;
        }

        // Also check if pathname corresponds to a tool that has a subdomainSlug
        const toolMatch = targetUrl.pathname.match(/^\/tools\/([^/]+)/);
        if (toolMatch && toolMatch[1]) {
          const tool = tools.find((t) => t.id === toolMatch[1]);
          if (tool && tool.subdomainSlug) {
            // This tool has a dedicated subdomain — perform native navigation to avoid 301 SPA router crash
            const subdomainUrl = getToolLink(tool.id, true);
            window.location.href = subdomainUrl;
            return;
          }
        }

        // Also check if pathname corresponds to a category that has a subdomain
        const catMatch = targetUrl.pathname.match(/^\/categories\/([^/]+)/);
        if (catMatch && catMatch[1]) {
          const category = categories.find((c) => c.id === catMatch[1]);
          if (category && category.subdomain) {
            // This category has a dedicated subdomain — perform native navigation
            const subdomainUrl = getCategoryLink(category.id, true);
            window.location.href = subdomainUrl;
            return;
          }
        }

        triggerNavigationProgress('Opening...');
        router.push(targetUrl.pathname + targetUrl.search + targetUrl.hash);
        return;
      } catch (e) {
        console.error('[safeNavigate] Navigation error:', e);
      }
    }
    triggerNavigationProgress('Opening...');
    window.location.href = url;
  }, [router]);

  const [isOpen, setIsOpen] = useState(false);
  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const [menuTop, setMenuTop] = useState(64);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  
  const mobileMenuRef = useFocusTrap(isOpen, () => setIsOpen(false));
  const paletteRef = useFocusTrap(paletteOpen, () => setPaletteOpen(false));

  const navRef = useRef<HTMLElement | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const loadFavorites = useCallback(() => {
    try {
      const stored = localStorage.getItem('tv_favorites');
      if (stored) {
        const parsed = JSON.parse(stored) as string[];
        if (Array.isArray(parsed)) {
          setFavorites(parsed);
        }
      } else {
        setFavorites([]);
      }
    } catch {
      // ignore
    }
  }, []);

  const applyTheme = useCallback((newTheme: 'light' | 'dark') => {
    if (typeof window === 'undefined') return;
    const root = document.documentElement;
    if (newTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, []);

  const handleThemeChange = (newTheme: 'light' | 'dark') => {
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    applyTheme(newTheme);
  };

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      if (navigator.share) {
        navigator.share({
          title: 'ToolVines',
          text: 'Powerful free browser-only productivity tools',
          url: window.location.href,
        }).catch(() => {});
      } else {
        navigator.clipboard.writeText(window.location.href);
        alert('Copied link to clipboard!');
      }
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadFavorites();
    const saved = localStorage.getItem('theme') as 'light' | 'dark' | null;
    if (saved) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTheme(saved);
      applyTheme(saved);
    } else {
      const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const initialTheme = isDark ? 'dark' : 'light';
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTheme(initialTheme);
      applyTheme(initialTheme);
    }
    window.addEventListener('storage', loadFavorites);
    return () => window.removeEventListener('storage', loadFavorites);
  }, [loadFavorites, applyTheme]);

  // Reset modals and overlays when returning via browser back button / BFCache
  useEffect(() => {
    function handlePageShow() {
      setPaletteOpen(false);
      setIsOpen(false);
    }
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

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
        .map((tool) => ({
          label: tool.name,
          href: getToolLink(tool.id, isMounted),
          available: tool.available !== false,
          beta: tool.beta,
        }));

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

  // Search logic and scoring
  const searchResults = useMemo((): SearchResultItem[] => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return [];

    const items: SearchResultItem[] = [];

    // Filter accessible tools
    const accessibleTools = tools.filter((t) => t.available !== false);

    // Search Tools
    accessibleTools.forEach((tool) => {
      let score = 0;
      const nameLower = tool.name.toLowerCase();
      const descLower = tool.description.toLowerCase();
      const categoryLower = tool.category.toLowerCase();

      // 1. Exact Name Match
      if (nameLower === normalized) {
        score += 1000;
      }
      // 2. Starts With Name
      else if (nameLower.startsWith(normalized)) {
        score += 800;
      }
      // 3. Contains Name
      else if (nameLower.includes(normalized)) {
        score += 600;
      }

      // 4. Keyword matches
      if (tool.keywords && Array.isArray(tool.keywords)) {
        tool.keywords.forEach((keyword) => {
          const kwLower = keyword.toLowerCase();
          if (kwLower === normalized) {
            score += 400;
          } else if (kwLower.startsWith(normalized)) {
            score += 300;
          } else if (kwLower.includes(normalized)) {
            score += 200;
          }
        });
      }

      // 5. Category matches
      if (categoryLower.includes(normalized)) {
        score += 100;
      }

      // 6. Description matches
      if (descLower.includes(normalized)) {
        score += 50;
      }

      if (score > 0) {
        items.push({
          id: tool.id,
          name: tool.name,
          description: tool.description,
          icon: tool.icon || '⚙️',
          type: 'tool',
          categoryId: tool.categoryId,
          score,
          url: getToolLink(tool.id),
          beta: tool.beta,
        });
      }
    });

    // Search Categories
    categories.forEach((cat) => {
      let score = 0;
      const nameLower = cat.name.toLowerCase();
      const descLower = cat.description.toLowerCase();

      if (nameLower === normalized) {
        score += 500;
      } else if (nameLower.startsWith(normalized)) {
        score += 400;
      } else if (nameLower.includes(normalized)) {
        score += 300;
      }

      if (descLower.includes(normalized)) {
        score += 50;
      }

      if (score > 0) {
        items.push({
          id: cat.id,
          name: `${cat.name} Category`,
          description: cat.description,
          icon: cat.icon || '📁',
          type: 'category',
          score,
          url: getCategoryLink(cat.id),
        });
      }
    });

    // Sort by score descending, and alphabetically for ties
    return items
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
      .slice(0, 10);
  }, [query]);

  const saveRecent = useCallback((value: string) => {
    if (!value.trim()) {
      return;
    }

    setRecent((prevRecent) => {
      const next = [value, ...prevRecent.filter((item) => item !== value)].slice(0, 6);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      return next;
    });
  }, []);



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
    const handleResize = () => {
      if (window.innerWidth >= 1280) {
        setIsOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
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

    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [isOpen]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const openShortcut = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
      if (openShortcut) {
        event.preventDefault();
        setPaletteOpen((previous) => {
          if (!previous) {
            setQuery('');
            setActiveIndex(-1);
          }
          return !previous;
        });
        return;
      }

      if (event.key === 'Escape') {
        setIsOpen(false);
        setPaletteOpen(false);
        setActiveIndex(-1);
        return;
      }

      if (paletteOpen) {
        const itemsCount = searchResults.length;
        if (itemsCount === 0) return;

        if (event.key === 'ArrowDown') {
          event.preventDefault();
          setActiveIndex((prev) => (prev + 1) % itemsCount);
        } else if (event.key === 'ArrowUp') {
          event.preventDefault();
          setActiveIndex((prev) => (prev - 1 + itemsCount) % itemsCount);
        } else if (event.key === 'Enter') {
          const index = activeIndex >= 0 ? activeIndex : 0;
          if (searchResults[index]) {
            event.preventDefault();
            const item = searchResults[index];
            if (item.type === 'tool') {
              safeNavigate(getToolLink(item.id));
            } else {
              safeNavigate(getCategoryLink(item.id));
            }
            setPaletteOpen(false);
            saveRecent(query || item.name.toLowerCase());
            setQuery('');
            setActiveIndex(-1);
          }
        } else if (event.key === 'Tab') {
          if (activeIndex >= 0 && searchResults[activeIndex]) {
            event.preventDefault();
            const item = searchResults[activeIndex];
            if (item.type === 'tool') {
              safeNavigate(getToolLink(item.id));
            } else {
              safeNavigate(getCategoryLink(item.id));
            }
            setPaletteOpen(false);
            saveRecent(query || item.name.toLowerCase());
            setQuery('');
            setActiveIndex(-1);
          }
        }
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen, searchResults, activeIndex, query, router, isMounted, saveRecent, safeNavigate]);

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
    return `inline-flex items-center whitespace-nowrap border-b-2 px-2 py-2 text-sm font-semibold transition-colors xl:px-1.5 2xl:px-2 cursor-pointer ${
      active
        ? 'border-indigo-600 dark:border-indigo-500 text-indigo-700 dark:text-indigo-400'
        : 'border-transparent text-slate-700 dark:text-slate-300 hover:border-indigo-200 dark:hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400'
    }`;
  }

  function getMobileNavLinkClass(href: string) {
    const active = isRouteActive(href);
    return `flex min-h-11 items-center rounded-lg border-l-2 px-2 text-sm font-semibold transition-colors ${
      active
        ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400'
        : 'border-transparent text-slate-700 dark:text-slate-350 hover:border-indigo-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 hover:text-indigo-700 dark:hover:text-indigo-400'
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
    if (options?.recentValue) {
      saveRecent(options.recentValue);
    }

    if (options?.closeMenu) {
      setIsOpen(false);
    }

    if (options?.closePalette) {
      setPaletteOpen(false);
    }

    const anchor = event.currentTarget;
    const href = anchor.getAttribute('href');
    if (!href) return;

    try {
      const targetUrl = new URL(href, window.location.href);

      // If cross-origin or subdomain mismatch, perform direct window navigation
      if (targetUrl.origin !== window.location.origin) {
        event.preventDefault();
        triggerNavigationProgress('Opening...');
        window.location.href = targetUrl.href;
        return;
      }

      // If clicking the current route or logo on home, scroll to top smoothly and do not show loading HUD
      const currentNorm = `${window.location.pathname}${window.location.search}`.replace(/\/$/, '') || '/';
      const targetNorm = `${targetUrl.pathname}${targetUrl.search}`.replace(/\/$/, '') || '/';
      if (currentNorm === targetNorm) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // Check dedicated subdomain tool
      const toolMatch = targetUrl.pathname.match(/^\/tools\/([^/]+)/);
      if (toolMatch && toolMatch[1]) {
        const tool = tools.find((t) => t.id === toolMatch[1]);
        if (tool && tool.subdomainSlug) {
          event.preventDefault();
          triggerNavigationProgress('Opening...');
          window.location.href = getToolLink(tool.id, true);
          return;
        }
      }

      // Check dedicated subdomain category
      const catMatch = targetUrl.pathname.match(/^\/categories\/([^/]+)/);
      if (catMatch && catMatch[1]) {
        const category = categories.find((c) => c.id === catMatch[1]);
        if (category && category.subdomain) {
          event.preventDefault();
          triggerNavigationProgress('Opening...');
          window.location.href = getCategoryLink(category.id, true);
          return;
        }
      }

      startNavigation();
    } catch {
      startNavigation();
    }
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
            className="absolute inset-0 bg-slate-900/30 dark:bg-slate-950/50"
            style={{ animation: 'tv-mobile-backdrop-in 180ms ease-out' }}
          />
          <div className="absolute inset-0 overflow-y-auto border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900" style={{ animation: 'tv-mobile-panel-in 220ms cubic-bezier(0.22, 1, 0.36, 1)' }}>
            <div className="sticky top-0 z-10 flex items-center border-b border-slate-200 dark:border-slate-850 bg-white/95 dark:bg-slate-900/95 px-4 py-3 backdrop-blur">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-250">Navigation</p>
            </div>
            <div className="space-y-4 px-4 pt-4" style={{ paddingBottom: 'max(2rem, env(safe-area-inset-bottom))' }}>
              {/* Starred Bookmarks Section */}
              {isMounted && favorites.length > 0 && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 p-4 space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-400" /> Starred Bookmarks
                  </h3>
                  <div className="grid gap-2 grid-cols-2">
                    {favorites.map((toolId) => {
                      const tool = tools.find((t) => t.id === toolId);
                      if (!tool) return null;
                      return (
                        <Link
                          key={tool.id}
                          href={getToolLink(tool.id)}
                          onClick={(event) => handleNavigationClick(event, { closeMenu: true })}
                          className="flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 p-2 text-xs font-semibold text-slate-700 dark:text-slate-350 hover:border-indigo-300 dark:hover:border-indigo-800 transition"
                        >
                          <ToolIcon toolId={tool.id} categoryId={tool.categoryId} size="xs" />
                          <span className="truncate">{tool.name}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              <Link href={getAbsoluteUrl('/tools', undefined, isMounted)} prefetch={false} onClick={(event) => handleNavigationClick(event, { closeMenu: true })} className={`${getMobileNavLinkClass(getAbsoluteUrl('/tools', undefined, isMounted))} flex items-center gap-2.5`}>
                <LayoutGrid className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                All Tools
              </Link>
              <Link href={getAbsoluteUrl('/categories', undefined, isMounted)} prefetch={false} onClick={(event) => handleNavigationClick(event, { closeMenu: true })} className={`${getMobileNavLinkClass(getAbsoluteUrl('/categories', undefined, isMounted))} flex items-center gap-2.5`}>
                <Tags className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                Categories
              </Link>
              <Link href={getAbsoluteUrl('/contact', undefined, isMounted)} prefetch={false} onClick={(event) => handleNavigationClick(event, { closeMenu: true })} className={`${getMobileNavLinkClass(getAbsoluteUrl('/contact', undefined, isMounted))} flex items-center gap-2.5`}>
                <MessageSquare className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                Contact
              </Link>
              {menuGroups.map((group) => {
                const isExpanded = expandedGroupId === group.id;
                return (
                  <div key={group.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/20 shadow-xs overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setExpandedGroupId(isExpanded ? null : group.id)}
                      aria-expanded={isExpanded}
                      aria-controls={`mobile-category-panel-${group.id}`}
                      className="flex min-h-12 w-full items-center justify-between px-4 py-3 text-sm font-bold text-slate-700 dark:text-slate-300 bg-slate-50/50 dark:bg-slate-950/40 hover:bg-slate-50 dark:hover:bg-slate-900/60 border-b border-transparent transition-all"
                      style={{ borderBottomColor: isExpanded ? 'var(--border)' : 'transparent' }}
                    >
                      <div className="flex items-center gap-2">
                        <CategoryIcon categoryId={group.id} size="sm" />
                        <span>{group.label}</span>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isExpanded && (
                      <div
                        id={`mobile-category-panel-${group.id}`}
                        className="p-3 bg-white dark:bg-slate-900/50 space-y-1 animate-in fade-in duration-200"
                      >
                        <Link
                          href={group.href}
                          onClick={(event) => handleNavigationClick(event, { closeMenu: true })}
                          className="flex min-h-10 items-center px-3 text-xs font-semibold text-indigo-650 dark:text-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/20 rounded-lg"
                        >
                          View Category Page →
                        </Link>
                        <div className="grid gap-1.5 pt-1">
                          {group.items.map((item) => {
                            if (!item.available) {
                              return (
                                <div key={item.label} className="flex min-h-10 items-center justify-between px-3 text-xs text-slate-400 dark:text-slate-500">
                                  <span>{item.label}</span>
                                  <span className="rounded-full bg-amber-100 dark:bg-amber-950/30 px-2 py-0.5 text-[9px] font-semibold text-amber-700 dark:text-amber-400">Coming Soon</span>
                                </div>
                              );
                            }

                            return (
                              <Link
                                key={item.label}
                                href={item.href}
                                onClick={(event) => handleNavigationClick(event, { closeMenu: true })}
                                className="flex min-h-10 items-center justify-between rounded-lg px-3 text-xs text-slate-700 dark:text-slate-350 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/25 hover:text-indigo-700 dark:hover:text-indigo-400 transition"
                              >
                                <span>{item.label}</span>
                                {item.beta && (
                                  <span className="rounded-full bg-amber-100 dark:bg-amber-950/50 px-1.5 py-0.5 text-[8px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                                    Beta
                                  </span>
                                )}
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
              {/* Glassmorphic Mobile Search Button */}
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  setPaletteOpen(true);
                }}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-indigo-200/80 dark:border-indigo-900/50 backdrop-blur-md bg-indigo-50/50 dark:bg-indigo-950/30 py-2.5 text-sm font-extrabold text-indigo-700 dark:text-indigo-300 hover:border-indigo-400 hover:shadow-md transition-all cursor-pointer"
              >
                <Search className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                Open Search (⌘K)
              </button>

              {/* Mobile Actions: Share & Theme Switcher */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleShare}
                  className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-cyan-200/80 dark:border-cyan-900/50 backdrop-blur-md bg-cyan-50/50 dark:bg-cyan-950/30 py-2.5 text-xs font-black text-cyan-700 dark:text-cyan-300 hover:border-cyan-400 transition-all cursor-pointer"
                >
                  <Share2 className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
                  Share Page
                </button>
                <div className="flex items-center justify-between gap-1 rounded-xl border border-amber-200/80 dark:border-amber-900/50 backdrop-blur-md bg-amber-50/50 dark:bg-amber-950/30 p-1 flex-1">
                  {(['light', 'dark'] as const).map((t) => {
                    const Icon = t === 'light' ? Sun : Moon;
                    const isActive = theme === t;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => handleThemeChange(t)}
                        className={`flex h-9 w-9 items-center justify-center rounded-lg transition-all cursor-pointer flex-1 ${
                          isActive
                            ? t === 'light'
                              ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-md scale-105'
                              : 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md scale-105'
                            : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                        }`}
                        title={`${t.charAt(0).toUpperCase() + t.slice(1)} Mode`}
                      >
                        <Icon className="h-4 w-4" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )
      : null;

  return (
    <>
      <nav ref={navRef} className={`${isOpen ? 'fixed inset-x-0' : 'sticky'} top-0 z-50 min-h-[64px] xl:min-h-[72px] border-b border-slate-200/90 dark:border-slate-800/80 bg-white/95 dark:bg-slate-950/90 shadow-[0_4px_20px_-12px_rgba(15,23,42,0.06)] dark:shadow-[0_6px_24px_-20px_rgba(0,0,0,0.8)] backdrop-blur-xl transition-colors`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex min-h-16 items-center justify-between gap-3 py-2 xl:h-18 xl:py-0">
            <Link
              href={getAbsoluteUrl('/', undefined, isMounted)}
              prefetch={false}
              onClick={(event) => handleNavigationClick(event)}
              className="group shrink-0 pr-2 flex items-center gap-3 text-lg font-bold text-slate-900 dark:text-slate-50 sm:text-xl xl:text-[22px] cursor-pointer"
            >
              <div className="relative shrink-0 transition-all duration-300 ease-out group-hover:scale-108 group-hover:-rotate-3 group-active:scale-95">
                <Image
                  src={theme === 'dark' ? '/icon-light.svg' : '/icon.svg'}
                  alt="ToolVines logo"
                  width={42}
                  height={42}
                  className="h-[42px] w-[42px] drop-shadow-sm transition-all duration-300 group-hover:drop-shadow-md"
                  priority
                />
              </div>
              <span className="whitespace-nowrap select-none tracking-tight transition-transform duration-300 group-hover:translate-x-0.5">
                <span className="font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-600 dark:from-blue-400 dark:to-cyan-400">Tool</span>
                <span className="font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-700 via-violet-600 to-purple-700 dark:from-indigo-400 dark:to-violet-400">Vines</span>
              </span>
            </Link>

            <div className="hidden min-w-0 flex-1 items-center justify-center gap-1 xl:flex 2xl:gap-3">
              {primaryGroups.map((group) => (
                <div key={group.label} className="group relative">
                  {(() => {
                    const groupActive = isRouteActive(group.href);
                    const theme = categoryThemeColors[group.id] ?? {
                      active: 'border-indigo-600 dark:border-indigo-500 text-indigo-700 dark:text-indigo-400',
                      hover: 'hover:border-indigo-200 dark:hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400',
                    };
                    return (
                      <Link
                        href={group.href}
                        prefetch={false}
                        onClick={(event) => handleNavigationClick(event)}
                        className={`inline-flex items-center gap-1 whitespace-nowrap border-b-2 px-2 py-2 text-sm font-semibold transition-colors xl:px-1.5 2xl:px-2 cursor-pointer ${
                          groupActive
                            ? theme.active
                            : `border-transparent text-slate-700 dark:text-slate-300 ${theme.hover}`
                        }`}
                      >
                        {group.label}
                        <ChevronDown className="h-4 w-4" />
                      </Link>
                    );
                  })()}
                  <div className="invisible absolute left-0 top-full z-20 mt-2 w-60 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 opacity-0 shadow-2xl shadow-slate-900/10 dark:shadow-black/30 transition-all group-hover:visible group-hover:opacity-100 2xl:mt-3 2xl:w-64 2xl:p-3">
                    <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 2xl:pb-2 2xl:text-xs">Top Tools</p>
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
                              prefetch={false}
                              onClick={(event) => handleNavigationClick(event)}
                              className={`flex items-center justify-between cursor-pointer rounded-xl px-2.5 py-1.5 text-[13px] transition-colors 2xl:px-3 2xl:py-2 2xl:text-sm ${active
                                ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400'
                                : 'text-slate-600 dark:text-slate-350 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 hover:text-indigo-700 dark:hover:text-indigo-400'
                                }`}
                            >
                              <span>{item.label}</span>
                              {item.beta && (
                                <span className="rounded-full bg-amber-100 dark:bg-amber-950/50 px-1.5 py-0.5 text-[8px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider scale-90">
                                  Beta
                                </span>
                              )}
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
                    className="inline-flex items-center gap-1 whitespace-nowrap border-b-2 border-transparent px-1 py-2 text-sm font-semibold text-slate-600 dark:text-slate-350 transition-colors hover:border-indigo-200 hover:text-indigo-600 dark:hover:text-indigo-400"
                  >
                    More
                    <ChevronDown className="h-4 w-4" />
                  </button>
                  <div className="invisible absolute left-0 top-full z-20 mt-2 w-60 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 opacity-0 shadow-2xl shadow-slate-900/10 dark:shadow-black/30 transition-all group-hover:visible group-hover:opacity-100 2xl:mt-3 2xl:w-64 2xl:p-3">
                    {secondaryGroups.map((group) => (
                      (() => {
                        const active = isRouteActive(group.href);
                        return (
                          <Link
                            key={group.id}
                            href={group.href}
                            prefetch={false}
                            onClick={(event) => handleNavigationClick(event)}
                            className={`block cursor-pointer rounded-xl px-2.5 py-1.5 text-[13px] font-semibold transition-colors 2xl:px-3 2xl:py-2 2xl:text-sm ${active ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400' : 'text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/20 hover:text-indigo-700 dark:hover:text-indigo-400'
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

              {isMounted && favorites.length > 0 && (
                <div className="group relative shrink-0">
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent px-1.5 py-2 text-sm font-semibold text-slate-600 dark:text-slate-350 hover:border-indigo-200 dark:hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
                  >
                    <Star className="h-4 w-4 text-amber-500 fill-amber-400" />
                    Bookmarks
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  </button>
                  <div className="invisible absolute left-0 top-full z-20 mt-2 w-60 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 opacity-0 shadow-2xl shadow-slate-900/10 dark:shadow-black/30 transition-all group-hover:visible group-hover:opacity-100 2xl:mt-3 2xl:w-64 2xl:p-3">
                    <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Favorite Tools</p>
                    <div className="space-y-0.5 max-h-60 overflow-y-auto">
                      {favorites.map((toolId) => {
                        const tool = tools.find((t) => t.id === toolId);
                        if (!tool) return null;
                        return (
                          <Link
                            key={tool.id}
                            href={getToolLink(tool.id)}
                            onClick={(event) => handleNavigationClick(event)}
                            className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-[13px] hover:bg-indigo-50 dark:hover:bg-indigo-950/20 text-slate-600 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-indigo-400 transition-colors"
                          >
                            <ToolIcon toolId={tool.id} categoryId={tool.categoryId} size="xs" />
                            <span className="truncate">{tool.name}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              <Link href={getAbsoluteUrl('/tools', undefined, isMounted)} prefetch={false} onClick={(event) => handleNavigationClick(event)} className={getDesktopNavLinkClass(getAbsoluteUrl('/tools', undefined, isMounted))}>
                All Tools
              </Link>
              <Link href={getAbsoluteUrl('/categories', undefined, isMounted)} prefetch={false} onClick={(event) => handleNavigationClick(event)} className={getDesktopNavLinkClass(getAbsoluteUrl('/categories', undefined, isMounted))}>
                Categories
              </Link>
              <Link href={getAbsoluteUrl('/contact', undefined, isMounted)} prefetch={false} onClick={(event) => handleNavigationClick(event)} className={getDesktopNavLinkClass(getAbsoluteUrl('/contact', undefined, isMounted))}>
                Contact
              </Link>
            </div>

            {/* Navbar Header Right Controls: Search, Share & Theme Switcher */}
            <div className="hidden shrink-0 items-center gap-3.5 xl:flex">
              {/* Glassmorphic Search Trigger Button */}
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="inline-flex min-h-11 w-64 cursor-pointer items-center justify-between rounded-full border border-indigo-200/80 dark:border-indigo-900/50 backdrop-blur-md bg-white/80 dark:bg-slate-900/80 px-3.5 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:border-indigo-400 dark:hover:border-indigo-500 hover:shadow-md hover:shadow-indigo-500/15 hover:scale-[1.02] transition-all"
              >
                <span className="inline-flex items-center gap-2 font-semibold">
                  <Search className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  Search tools...
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 px-2 py-0.5 text-[10px] font-black text-white shadow-xs">
                  <Command className="h-3 w-3" />K
                </span>
              </button>

              {/* Glassmorphic Share Button */}
              <button
                type="button"
                onClick={handleShare}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-cyan-200/80 dark:border-cyan-900/50 backdrop-blur-md bg-white/80 dark:bg-slate-900/80 text-cyan-600 dark:text-cyan-400 hover:border-cyan-400 dark:hover:border-cyan-500 hover:shadow-md hover:shadow-cyan-500/20 hover:scale-110 hover:-rotate-6 transition-all cursor-pointer"
                title="Share Page"
              >
                <Share2 className="h-4 w-4" />
              </button>

              {/* Glassmorphic Theme Switcher Widget */}
              <div className="flex items-center gap-1 rounded-full border border-amber-200/80 dark:border-amber-900/50 backdrop-blur-md bg-white/80 dark:bg-slate-900/80 p-1 shadow-2xs hover:border-amber-400 dark:hover:border-amber-500 hover:shadow-md hover:shadow-amber-500/15 transition-all">
                {(['light', 'dark'] as const).map((t) => {
                  const Icon = t === 'light' ? Sun : Moon;
                  const isActive = theme === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => handleThemeChange(t)}
                      className={`flex h-8 w-8 items-center justify-center rounded-full transition-all cursor-pointer ${
                        isActive
                          ? t === 'light'
                            ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-md shadow-amber-500/30 scale-105'
                            : 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/30 scale-105'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                      title={`${t.charAt(0).toUpperCase() + t.slice(1)} Mode`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="min-h-11 min-w-11 shrink-0 rounded-xl p-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-850 xl:hidden flex items-center justify-center"
              aria-label="Open search modal"
            >
              <Search className="h-5 w-5" />
            </button>

            <button
              onClick={() => setIsOpen(!isOpen)}
              className="min-h-11 min-w-11 shrink-0 rounded-xl p-2 transition-colors hover:bg-slate-100 dark:hover:bg-slate-850 xl:hidden"
              aria-label={isOpen ? 'Close navigation' : 'Open navigation'}
            >
              {isOpen ? <X className="h-6 w-6 text-slate-700 dark:text-slate-300" /> : <Menu className="h-6 w-6 text-slate-700 dark:text-slate-300" />}
            </button>
          </div>

        </div>
      </nav >
      {mobileMenu}

      {
        paletteOpen ? (
          <div
            ref={paletteRef}
            className="fixed inset-0 z-70 bg-slate-900/50 p-4 backdrop-blur-md flex items-start justify-center overflow-y-auto"
            role="dialog"
            aria-modal="true"
          >
            <div className="mt-8 w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl sm:mt-20 overflow-hidden animate-in fade-in-0 zoom-in-95 duration-200">
              {/* WebMCP: toolname + tooldescription make this form discoverable by AI agents */}
              <form
                // @ts-expect-error — WebMCP HTML attributes not yet in TS types
                toolname="searchTools"
                tooldescription="Search the ToolVines library by keyword to find the right tool for the job. Returns matching tool and category results."
                toolautosubmit="false"
                action="/tools"
                method="get"
                role="search"
                aria-label="Search ToolVines tools"
                className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 px-4 py-3 bg-white dark:bg-slate-900"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (query.trim()) {
                    setPaletteOpen(false);
                    saveRecent(query.trim());
                    triggerNavigationProgress('Opening...');
                    router.push(`/tools?query=${encodeURIComponent(query.trim())}`);
                    setQuery('');
                    setActiveIndex(-1);
                  }
                }}
              >
                <Search className="h-4 w-4 text-slate-400 dark:text-slate-500" />
                <input
                  name="query"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActiveIndex(-1);
                  }}
                  type="search"
                  role="combobox"
                  aria-expanded={paletteOpen}
                  aria-autocomplete="list"
                  aria-controls="palette-search-results"
                  aria-activedescendant={activeIndex >= 0 ? `palette-opt-${activeIndex}` : undefined}
                  placeholder="Search tools and categories..."
                  className="w-full h-11 bg-transparent text-base sm:text-sm font-semibold text-slate-800 dark:text-slate-100 placeholder-slate-450 outline-none focus:ring-0 border-0"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => {
                    setPaletteOpen(false);
                    setQuery('');
                    setActiveIndex(-1);
                  }}
                  className="h-8 w-8 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200 transition"
                  aria-label="Close search"
                >
                  <X className="h-4 w-4" />
                </button>
              </form>

              <div id="palette-search-results" role="listbox" className="max-h-[60vh] space-y-4 overflow-y-auto p-4 pb-7 scroll-pb-6 bg-slate-50/50 dark:bg-slate-950/20">
                {query.trim() === '' ? (
                  <>
                    {recent.length > 0 && (
                      <div>
                        <p className="mb-2 text-[10px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500">Recent Searches</p>
                        <div className="flex flex-wrap gap-2">
                          {recent.map((item) => (
                            <button
                              key={item}
                              type="button"
                              onClick={() => {
                                setQuery(item);
                                setActiveIndex(-1);
                              }}
                              className="min-h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-indigo-500 dark:hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition shadow-xs"
                            >
                              {item}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <p className="mb-2 text-[10px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500">Popular Searches</p>
                      <div className="flex flex-wrap gap-2">
                        {popularSearches.map((item) => (
                          <button
                            key={item}
                            type="button"
                            onClick={() => {
                              setQuery(item);
                              setActiveIndex(-1);
                            }}
                            className="min-h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-indigo-500 dark:hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer transition shadow-xs"
                          >
                            {item}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="mb-2 text-[10px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500">Popular Categories</p>
                      <div className="grid gap-2 grid-cols-1 sm:grid-cols-2">
                        {categories.slice(0, 4).map((cat) => (
                          <Link
                            key={cat.id}
                            href={getCategoryLink(cat.id, isMounted)}
                            prefetch={false}
                            onClick={(event) =>
                              handleNavigationClick(event, {
                                closePalette: true,
                              })
                            }
                            className="flex items-center gap-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 hover:border-indigo-500 dark:hover:border-indigo-400 hover:bg-indigo-50/20 dark:hover:bg-indigo-950/10 transition shadow-xs"
                          >
                            <CategoryIcon categoryId={cat.id} size="sm" />
                            <div className="min-w-0">
                              <p className="text-xs font-black text-slate-900 dark:text-slate-100">{cat.name}</p>
                              <p className="text-[10px] text-slate-450 dark:text-slate-400 truncate">{cat.description}</p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="space-y-1.5">
                    <div className="px-1 py-1 text-[10px] font-extrabold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                      Search Results ({searchResults.length})
                    </div>

                    {searchResults.length > 0 ? (
                      searchResults.map((item, idx) => {
                        const isSelected = idx === activeIndex;
                        return (
                          <button
                            key={item.id}
                            id={`palette-opt-${idx}`}
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              if (item.type === 'tool') {
                                safeNavigate(getToolLink(item.id));
                              } else {
                                safeNavigate(getCategoryLink(item.id));
                              }
                              setPaletteOpen(false);
                              saveRecent(query || item.name.toLowerCase());
                              setQuery('');
                              setActiveIndex(-1);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Tab') {
                                e.preventDefault();
                              }
                            }}
                            className={`flex w-full items-center justify-between gap-3.5 rounded-xl px-4 py-2.5 text-left transition-all outline-none border ${
                              isSelected 
                                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10 border-indigo-650' 
                                : 'hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-slate-800 dark:hover:text-white text-slate-700 dark:text-slate-350 bg-white dark:bg-slate-900 border-slate-150 dark:border-slate-850 shadow-xs'
                            }`}
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              {item.type === 'category' ? (
                                <CategoryIcon categoryId={item.id} size="sm" />
                              ) : (
                                <ToolIcon toolId={item.id} categoryId={item.categoryId} size="sm" />
                              )}
                              <div className="min-w-0">
                                <p className={`text-xs font-black leading-tight ${isSelected ? 'text-white' : 'text-slate-900 dark:text-slate-100'}`}>
                                  <HighlightedText text={item.name} query={query} />
                                </p>
                                <p className={`text-[10px] mt-0.5 leading-snug truncate ${isSelected ? 'text-indigo-150' : 'text-slate-450 dark:text-slate-400'}`}>
                                  {item.description}
                                </p>
                              </div>
                            </div>

                            <span className={`shrink-0 flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                              isSelected 
                                ? 'bg-white/20 text-white' 
                                : 'bg-indigo-50 text-indigo-700 dark:bg-slate-800 dark:text-slate-400'
                            }`}>
                              {item.type === 'category' ? 'Category' : item.beta ? 'Beta' : 'Use'}
                              {isSelected && <CornerDownLeft className="h-2.5 w-2.5 ml-0.5" />}
                            </span>
                          </button>
                        );
                      })
                    ) : (
                      <div className="py-8 text-center text-sm font-bold text-slate-400">
                        No tools found for &ldquo;<span className="text-slate-650 dark:text-slate-300">{query}</span>&rdquo;
                      </div>
                    )}

                    {searchResults.length >= 10 && (
                      <div className="mt-2.5 border-t border-slate-200 dark:border-slate-850 pt-3 px-1 text-center">
                        <Link
                          href={`/tools?query=${encodeURIComponent(query)}`}
                          onClick={() => {
                            setPaletteOpen(false);
                            setQuery('');
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-black text-indigo-650 hover:text-indigo-850 dark:text-indigo-400 dark:hover:text-indigo-300 hover:underline"
                        >
                          View all matching tools <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null
      }
    </>
  );
}
