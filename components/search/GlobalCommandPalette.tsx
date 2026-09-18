'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Search, CornerDownLeft, Sparkles, X, ArrowRight } from 'lucide-react';
import { tools, categories } from '@/lib/catalog';
import { isToolAccessible } from '@/lib/catalog/availability';
import { getToolLink, getCategoryLink } from '@/lib/site-url';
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

export function GlobalCommandPalette() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  
  const overlayRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Listen to global Ctrl/Cmd + K shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
        setQuery('');
        setActiveIndex(0);
      }, 50);
    }
  }, [isOpen]);

  // Prevent scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Filter accessible tools
  const accessibleTools = useMemo(() => {
    return tools.filter((t) => isToolAccessible(t));
  }, []);

  // Search logic and scoring
  const searchResults = useMemo((): SearchResultItem[] => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      // Return 5 trending tools as default recommendations
      const trendingIds = ['age-calculator', 'pdf-merger', 'image-compressor', 'json-formatter', 'qr-code-generator'];
      const mapped = trendingIds
        .map((id) => {
          const t = accessibleTools.find((x) => x.id === id);
          if (!t) return null;
          const res: SearchResultItem = {
            id: t.id,
            name: t.name,
            description: t.description,
            icon: t.icon,
            type: 'tool',
            categoryId: t.categoryId,
            score: 0,
            url: getToolLink(t.id),
          };
          return res;
        })
        .filter((x): x is SearchResultItem => x !== null);
      return mapped;
    }

    const items: SearchResultItem[] = [];

    // Search Tools
    accessibleTools.forEach((tool) => {
      let score = 0;
      const nameLower = tool.name.toLowerCase();
      const descLower = tool.description.toLowerCase();
      const categoryLower = tool.category.toLowerCase();

      if (nameLower === normalized) score += 1000;
      else if (nameLower.startsWith(normalized)) score += 800;
      else if (nameLower.includes(normalized)) score += 600;

      if (tool.keywords && Array.isArray(tool.keywords)) {
        tool.keywords.forEach((keyword) => {
          const kwLower = keyword.toLowerCase();
          if (kwLower === normalized) score += 400;
          else if (kwLower.startsWith(normalized)) score += 300;
          else if (kwLower.includes(normalized)) score += 200;
        });
      }

      if (categoryLower.includes(normalized)) score += 100;
      if (descLower.includes(normalized)) score += 50;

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

      if (nameLower === normalized) score += 500;
      else if (nameLower.startsWith(normalized)) score += 400;
      else if (nameLower.includes(normalized)) score += 300;

      if (descLower.includes(normalized)) score += 50;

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

    return items
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
      .slice(0, 8);
  }, [query, accessibleTools]);

  const handleSelectResult = useCallback((item: SearchResultItem) => {
    triggerNavigationProgress('Opening...');
    if (typeof window !== 'undefined') {
      const isTool = item.type === 'tool';
      const targetTool = isTool ? tools.find((t) => t.id === item.id) : undefined;
      const targetCat = !isTool ? categories.find((c) => c.id === item.id) : undefined;

      if (targetTool?.subdomainSlug) {
        window.location.href = getToolLink(targetTool.id, true);
        setIsOpen(false);
        setQuery('');
        return;
      }
      if (targetCat?.subdomain) {
        window.location.href = getCategoryLink(targetCat.id, true);
        setIsOpen(false);
        setQuery('');
        return;
      }
    }
    router.push(item.url);
    setIsOpen(false);
    setQuery('');
  }, [router]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const itemsCount = searchResults.length;
    if (itemsCount === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % itemsCount);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + itemsCount) % itemsCount);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (searchResults[activeIndex]) {
        handleSelectResult(searchResults[activeIndex]);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div
      ref={overlayRef}
      onClick={(e) => {
        if (e.target === overlayRef.current) setIsOpen(false);
      }}
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 dark:bg-black/75 backdrop-blur-md pt-[12vh] px-4 animate-in fade-in duration-150"
    >
      <div className="w-full max-w-xl tv-glass-2 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[70vh] animate-in zoom-in-95 duration-150">
        
        {/* Input Head */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-slate-800/80 bg-white/50 dark:bg-slate-950/40">
          <Search className="h-5 w-5 text-indigo-650 dark:text-indigo-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a tool name, category, or workflow..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent text-sm font-semibold text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none"
          />
          <button
            onClick={() => setIsOpen(false)}
            className="text-slate-400 hover:text-slate-655 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-3 pb-6 space-y-1.5 scroll-pb-6">
          <div className="px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-widest text-slate-400">
            {query.trim() === '' ? '⚡ Trending Tools' : `Suggestions (${searchResults.length})`}
          </div>

          {searchResults.length > 0 ? (
            searchResults.map((item, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <div
                  key={item.id}
                  onClick={() => handleSelectResult(item)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-l-4 border-l-indigo-600 dark:border-l-indigo-400 shadow-xs'
                      : 'bg-transparent border-l-4 border-l-transparent hover:bg-slate-50/50 dark:hover:bg-slate-850/50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="shrink-0">
                      {item.type === 'tool' ? (
                        <ToolIcon toolId={item.id} categoryId={item.categoryId} size="sm" />
                      ) : (
                        <CategoryIcon categoryId={item.id} size="sm" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{item.name}</p>
                      <p className="text-[10px] text-slate-450 dark:text-slate-500 truncate leading-snug">{item.description}</p>
                    </div>
                  </div>

                  {isSelected && (
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/80 px-2 py-0.5 rounded-md">
                      <span>Go</span>
                      <CornerDownLeft className="h-2.5 w-2.5" />
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="text-center py-8 text-xs text-slate-400">
              No matching tools or categories found.
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800/60 bg-slate-50/70 dark:bg-slate-950/40 flex items-center justify-between text-[9px] font-bold text-slate-400">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-1 py-0.5 rounded">↑↓</span> Navigate
            </span>
            <span className="flex items-center gap-1">
              <span className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded">Enter</span> Select
            </span>
          </div>
          <span className="flex items-center gap-1">
            <span className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-1 py-0.5 rounded">Esc</span> Dismiss
          </span>
        </div>
      </div>
    </div>
  );
}
