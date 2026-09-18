'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, CornerDownLeft, Sparkles, Clock, Compass, ArrowRight, CornerRightDown } from 'lucide-react';
import { tools, categories } from '@/lib/catalog';
import { isToolAccessible } from '@/lib/catalog/availability';
import { getToolLink, getCategoryLink, getAbsoluteUrl, getSiteUrl } from '@/lib/site-url';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { ToolIcon } from '@/components/ui/ToolIcon';
import { triggerNavigationProgress } from '@/components/navigation-progress';

interface SearchResultItem {
  id: string;
  name: string;
  description: string;
  icon: string;
  type: 'tool' | 'category';
  score: number;
  url: string;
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

export function HomepageSearch() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recentToolIds, setRecentToolIds] = useState<string[]>([]);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Load recently used tools from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('tv_recently_used_tools');
      if (saved) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setRecentToolIds(JSON.parse(saved));
      }
    } catch (e) {}
  }, [isOpen]);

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

  // Filter accessible tools
  const accessibleTools = useMemo(() => {
    return tools.filter((t) => isToolAccessible(t));
  }, []);

  // Search logic and scoring
  const searchResults = useMemo((): SearchResultItem[] => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return [];

    const items: SearchResultItem[] = [];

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
          icon: tool.icon,
          type: 'tool',
          categoryId: tool.categoryId,
          score,
          url: getToolLink(tool.id),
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
          icon: cat.icon,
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
  }, [query, accessibleTools]);

  // Empty state recommendations
  const popularTools = useMemo(() => {
    const popularIds = ['age-calculator', 'pdf-merger', 'image-compressor', 'case-converter', 'json-formatter'];
    return popularIds
      .map((id) => accessibleTools.find((t) => t.id === id))
      .filter((t): t is typeof tools[number] => !!t);
  }, [accessibleTools]);

  const recentTools = useMemo(() => {
    return recentToolIds
      .map((id) => accessibleTools.find((t) => t.id === id))
      .filter((t): t is typeof tools[number] => !!t)
      .slice(0, 5);
  }, [recentToolIds, accessibleTools]);

  const topCategories = useMemo(() => {
    return categories.slice(0, 5);
  }, []);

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

  // Handle select/navigate
  const handleSelectResult = useCallback((item: SearchResultItem | typeof tools[number] | typeof categories[number], type: 'tool' | 'category') => {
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
      
      {/* Glassmorphic Search Input Box */}
      <div 
        className={`relative flex items-center rounded-2xl border backdrop-blur-xl bg-white/85 dark:bg-slate-900/80 transition-all duration-300 shadow-md ${
          isOpen 
            ? 'border-indigo-500 ring-4 ring-indigo-500/20 shadow-lg shadow-indigo-500/15 scale-[1.01]' 
            : 'border-slate-200/90 dark:border-slate-800/80 hover:border-indigo-300 dark:hover:border-indigo-700/60 hover:shadow-indigo-500/10'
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
          className="w-full h-13.5 pl-13.5 pr-22 bg-transparent text-base sm:text-sm font-semibold text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none rounded-2xl"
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
          className="absolute left-0 right-0 mt-2 max-h-[50vh] sm:max-h-[60vh] md:max-h-120 overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-2xl p-3 pb-6 sm:pb-7 animate-in fade-in-0 slide-in-from-top-3 duration-150 scroll-pb-6 z-50"
        >
          <div className="space-y-1.5 pb-2">
            <div className="px-3.5 py-1.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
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
                        <p className={`text-xs font-black leading-tight ${isSelected ? 'text-white' : 'text-slate-900 dark:text-slate-100'}`}>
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
                No tools found for &ldquo;<span className="text-slate-600 dark:text-slate-300">{query}</span>&rdquo;
              </div>
            )}

            {/* View all match indicator if results count > 10 */}
            {searchResults.length >= 10 && (
              <div className="mt-3 border-t border-slate-100 dark:border-slate-850 pt-2.5 pb-1 px-1 text-center">
                <Link
                  href={`/tools?query=${encodeURIComponent(query)}`}
                  onClick={() => setIsOpen(false)}
                  className="inline-flex items-center gap-1 text-[11px] font-black text-indigo-650 dark:text-indigo-400 hover:text-indigo-850 dark:hover:text-indigo-300 hover:underline"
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
