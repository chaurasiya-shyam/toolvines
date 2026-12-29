'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, CornerDownLeft, ArrowRight } from 'lucide-react';
import { categories } from '@/lib/catalog/categories';
import type { CatalogSearchResult as SearchResultItem } from '@/lib/search/catalog-search';
import { useCatalogSearch } from '@/lib/hooks/useCatalogSearch';
import { getToolLink, getToolSubdomain, getCategoryLink } from '@/lib/site-url';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { LazyToolIcon as ToolIcon } from '@/components/ui/LazyToolIcon';
import { triggerNavigationProgress } from '@/components/navigation-progress';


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
          <strong key={i} className="text-indigo-650 dark:text-indigo-400 font-semibold bg-indigo-50 dark:bg-indigo-950/40 px-0.5 rounded">
            {part}
          </strong>
        ) : (
          part
        )
      )}
    </span>
  );
}

export function HomepageSearch() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Handle global keydown for ⌘K or / shortcut to focus search
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName || '');
      if (isInput) return;

      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      } else if (e.key === '/') {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  // Synchronize browser-restored input values (e.g. from back navigation bfcache)
  useEffect(() => {
    const syncValue = () => {
      if (inputRef.current) {
        setQuery(inputRef.current.value);
      }
    };
    // Sync on mount
    syncValue();
    // Also sync on window pageshow event (handles BF Cache restoration)
    window.addEventListener('pageshow', syncValue);
    return () => window.removeEventListener('pageshow', syncValue);
  }, []);

  const { results: searchResults, ready: searchReady } = useCatalogSearch(query, isOpen || query !== '');

  // Track tool visits in localStorage
  const trackVisit = useCallback((toolId: string) => {
    try {
      const saved = localStorage.getItem('tv_recently_used_tools');
      let list: string[] = saved ? JSON.parse(saved) : [];
      list = [toolId, ...list.filter((id) => id !== toolId)].slice(0, 5);
      localStorage.setItem('tv_recently_used_tools', JSON.stringify(list));
    } catch (e) {}
  }, []);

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
          if (getToolSubdomain(toolMatch[1])) {
            // This tool has a dedicated subdomain — perform native navigation to avoid 301 SPA router crash
            const subdomainUrl = getToolLink(toolMatch[1], true);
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

  // Handle select/navigate
  const handleSelectResult = useCallback((item: SearchResultItem, type: 'tool' | 'category') => {
    if (type === 'tool') {
      trackVisit(item.id);
      safeNavigate(getToolLink(item.id));
    } else {
      safeNavigate(getCategoryLink(item.id));
    }
    setIsOpen(false);
    setQuery('');
  }, [safeNavigate, trackVisit]);

  // Click outside listener
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keyboard navigation handler
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || !query.trim()) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsOpen(true);
      }
      return;
    }

    const itemsCount = searchResults.length;
    if (itemsCount === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % itemsCount);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + itemsCount) % itemsCount);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      setActiveIndex(-1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const index = activeIndex >= 0 ? activeIndex : 0;
      if (searchResults[index]) {
        handleSelectResult(searchResults[index], searchResults[index].type);
      }
    } else if (e.key === 'Tab') {
      // Autocomplete / Select selected item on Tab
      if (activeIndex >= 0 && searchResults[activeIndex]) {
        e.preventDefault();
        handleSelectResult(searchResults[activeIndex], searchResults[activeIndex].type);
      }
    }
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-2xl mx-auto z-40">
      
      <div
        className={`relative flex items-center rounded-xl border bg-white dark:bg-slate-900 transition-colors duration-150 ${
          isOpen
            ? 'border-indigo-500 ring-4 ring-indigo-500/15'
            : 'border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600'
        }`}
      >
        <Search className={`absolute left-4.5 h-5.5 w-5.5 transition-colors ${isOpen ? 'text-indigo-650 dark:text-indigo-400' : 'text-slate-400'}`} />
        
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          autoComplete="off"
          autoCapitalize="off"
          aria-expanded={isOpen}
          aria-autocomplete="list"
          aria-controls="home-search-results"
          aria-activedescendant={activeIndex >= 0 ? `search-opt-${activeIndex}` : undefined}
          placeholder="Search tools: image resizer, pdf merger, tax calculator..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setActiveIndex(-1);
          }}
          onFocus={() => {
            setIsOpen(true);
            if (inputRef.current && inputRef.current.value !== query) {
              setQuery(inputRef.current.value);
            }
          }}
          onKeyDown={handleKeyDown}
          className="w-full h-14 pl-13.5 pr-22 bg-transparent text-base font-medium text-slate-900 dark:text-slate-100 placeholder-slate-500 outline-none rounded-xl focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 dark:focus-visible:ring-indigo-400 dark:focus-visible:ring-offset-slate-950"
        />

        {/* Keyboard shortcut hint */}
        <div className="absolute right-4 flex items-center gap-1 text-[10px] font-bold text-slate-400 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-2 py-1 rounded-lg pointer-events-none select-none">
          <span>⌘</span>
          <span>K</span>
        </div>
      </div>

      {/* Floating Suggestions Dropdown */}
      {isOpen && query.trim() !== '' && (
        <div
          id="home-search-results"
          role="listbox"
          className="absolute left-0 right-0 mt-2 max-h-[50vh] sm:max-h-[60vh] md:max-h-120 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl p-3 pb-6 sm:pb-7 animate-in fade-in-0 slide-in-from-top-3 duration-150 scroll-pb-6 z-50"
        >
          <div className="space-y-1.5 pb-2">
            <div className="px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
              Search Results ({searchResults.length})
            </div>

            {searchResults.length > 0 ? (
              searchResults.map((item, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    id={`search-opt-${idx}`}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelectResult(item, item.type)}
                    className={`flex w-full items-center justify-between gap-3.5 rounded-xl px-4 py-3 text-left transition-all outline-none ${
                      isSelected 
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10' 
                        : 'hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-slate-800 dark:hover:text-white text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {item.type === 'category' ? (
                        <CategoryIcon categoryId={item.id} size="sm" />
                      ) : (
                        <ToolIcon toolId={item.id} categoryId={item.categoryId} size="sm" />
                      )}
                      <div className="min-w-0">
                        <p className={`text-xs font-bold leading-tight ${isSelected ? 'text-white' : 'text-slate-900 dark:text-slate-100'}`}>
                          <HighlightedText text={item.name} query={query} />
                        </p>
                        <p className={`text-[10px] mt-0.5 leading-snug truncate ${isSelected ? 'text-indigo-100' : 'text-slate-450 dark:text-slate-400'}`}>
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {/* Right Indicator (Action hint or Badge) */}
                    <span className={`shrink-0 flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                      isSelected 
                        ? 'bg-white/20 text-white' 
                        : 'bg-indigo-50 text-indigo-700 dark:bg-slate-800 dark:text-slate-400'
                    }`}>
                      {item.type === 'category' ? 'Category' : 'Use'}
                      {isSelected && <CornerDownLeft className="h-2.5 w-2.5 ml-0.5" />}
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="py-8 text-center text-sm font-bold text-slate-400">
                {searchReady ? 'No tools found for' : 'Searching for'} &ldquo;<span className="text-slate-600 dark:text-slate-300">{query}</span>&rdquo;
              </div>
            )}

            {/* View all match indicator if results count > 10 */}
            {searchResults.length >= 10 && (
              <div className="mt-3 border-t border-slate-100 dark:border-slate-850 pt-2.5 pb-1 px-1 text-center">
                <Link
                  href={`/tools?query=${encodeURIComponent(query)}`}
                  onClick={() => setIsOpen(false)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-650 dark:text-indigo-400 hover:text-indigo-850 dark:hover:text-indigo-300 hover:underline"
                >
                  View all matching tools <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
