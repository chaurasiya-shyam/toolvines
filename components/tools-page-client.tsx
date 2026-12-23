/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { Suspense, useCallback, useMemo, useState, useEffect, useRef } from 'react';
import { Search } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { ToolCard } from '@/components/tool-card';
import { categories, toolHasCategory, tools } from '@/lib/catalog';
import { isToolAccessible } from '@/lib/catalog/availability';
import { toolIntentAliases } from '@/lib/catalog/tool-intent-aliases';

import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { EmptyState } from '@/components/ui/EmptyState';
import { AINetworkBg } from '@/components/ui/ai-network-bg';

const CATEGORY_GLASS_MAP: Record<string, string> = {
  'pdf-tools': 'tv-glass-pill tv-glass-pill-pdf',
  'image-tools': 'tv-glass-pill tv-glass-pill-image',
  'ai-tools': 'tv-glass-pill tv-glass-pill-ai',
  calculators: 'tv-glass-pill tv-glass-pill-calc',
  'developer-tools': 'tv-glass-pill tv-glass-pill-dev',
  'document-tools': 'tv-glass-pill tv-glass-pill-doc',
};

// Simple Levenshtein distance for fuzzy matching
function getEditDistance(a: string, b: string): number {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

// Compute relevance score for a search item
function calculateSearchScore(item: any, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;

  let score = 0;
  const itemName = item.name.toLowerCase();
  const itemDesc = item.description.toLowerCase();
  const itemFullDesc = (item.fullDescription || '').toLowerCase();
  const keywords = (item.keywords || []).map((k: string) => k.toLowerCase());

  // 1. Exact Name Match
  if (itemName === q) {
    score += 500;
  }
  // 2. Starts with name
  else if (itemName.startsWith(q)) {
    score += 300;
  }
  // 3. Name includes query
  else if (itemName.includes(q)) {
    score += 150;
  }

  // 4. Word-by-word matching
  const queryWords = q.split(/\s+/).filter(Boolean);
  const nameWords = itemName.split(/\s+/).filter(Boolean);

  queryWords.forEach((qw) => {
    // Check name words
    if (nameWords.includes(qw)) {
      score += 100;
    } else if (nameWords.some((nw: string) => nw.startsWith(qw) || nw.includes(qw))) {
      score += 40;
    }

    // Check keywords
    keywords.forEach((kw: string) => {
      const kwWords = kw.split(/\s+/).filter(Boolean);
      if (kw === qw || kwWords.includes(qw)) {
        score += 80;
      } else if (kw.includes(qw)) {
        score += 30;
      }
    });

    // Check description
    if (itemDesc.includes(qw)) {
      score += 10;
    }
    if (itemFullDesc.includes(qw)) {
      score += 5;
    }

    // Fuzzy spelling match (for query words longer than 3 chars)
    nameWords.forEach((nw: string) => {
      if (getEditDistance(qw, nw) <= 1 && qw.length > 3) {
        score += 50;
      }
    });

    keywords.forEach((kw: string) => {
      if (getEditDistance(qw, kw) <= 1 && qw.length > 3) {
        score += 40;
      }
    });
  });

  // Synonyms mapping
  const SYNONYMS: Record<string, string[]> = {
    money: ['currency', 'cash', 'forex', 'exchange'],
    cash: ['currency', 'money'],
    temp: ['temperature'],
    fahrenheit: ['temperature'],
    celsius: ['temperature'],
    clock: ['world clock', 'time'],
    timezone: ['meeting timezone', 'world clock'],
    epoch: ['unix timestamp', 'batch timestamp'],
    kilometer: ['length'],
    kg: ['weight'],
    kilogram: ['weight'],
    megabytes: ['data storage'],
    gigabytes: ['data storage'],
    gb: ['data storage'],
    tb: ['data storage'],
  };

  queryWords.forEach((qw) => {
    const targets = SYNONYMS[qw];
    if (targets) {
      targets.forEach((target) => {
        if (itemName.includes(target) || keywords.some((k: string) => k.includes(target))) {
          score += 60;
        }
      });
    }
  });

  return score;
}

/** Kept apart so that only this empty part waits for the browser, and the list itself is prebuilt. */
function SearchParamsSync({ onChange }: { onChange: (query: string, category: string) => void }) {
  const searchParams = useSearchParams();
  useEffect(() => {
    onChange(searchParams.get('query') || '', searchParams.get('category') || 'all');
  }, [searchParams, onChange]);
  return null;
}

export function ToolsPageClient() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');

  const applyParams = useCallback((query: string, category: string) => {
    setSearchQuery(query);
    setActiveCategory(category);
  }, []);

  // Progressive Lazy Loading Count
  const [visibleCount, setVisibleCount] = useState(12);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Reset rendering count on query/category change
  useEffect(() => {
    setVisibleCount(12);
  }, [searchQuery, activeCategory]);

  const accessibleTools = useMemo(() => tools.filter((tool) => isToolAccessible(tool)), []);

  // Build a unified search items list including canonical tools and intent aliases
  const searchItems = useMemo(() => {
    const items: Array<any> = accessibleTools.map((tool) => ({
      type: 'tool',
      id: tool.id,
      name: tool.name,
      description: tool.description,
      icon: tool.icon,
      categoryId: tool.categoryId,
      category: tool.category,
      featured: tool.featured,
      available: tool.available !== false,
      keywords: tool.keywords || [],
      fullDescription: tool.fullDescription || '',
    }));

    // Add intent aliases mapped to custom card configs
    toolIntentAliases.forEach((alias) => {
      // Skip if the alias slug is identical to the canonical tool ID to avoid duplication
      if (alias.slug === alias.canonicalToolId) {
        return;
      }
      const canonical = accessibleTools.find((t) => t.id === alias.canonicalToolId);
      if (canonical) {
        items.push({
          type: 'alias',
          id: alias.slug,
          canonicalToolId: alias.canonicalToolId,
          name: alias.title,
          description: alias.description,
          icon: canonical.icon,
          categoryId: canonical.categoryId,
          category: canonical.category,
          featured: false,
          available: true,
          href: `/${alias.slug}`,
          keywords: canonical.keywords || [],
          fullDescription: canonical.fullDescription || '',
        });
      }
    });

    return items;
  }, [accessibleTools]);

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matchesCategory = (item: any) => {
      if (activeCategory === 'all') return true;
      const targetId = item.type === 'alias' ? item.canonicalToolId : item.id;
      const toolObj = tools.find((t) => t.id === targetId);
      return toolObj ? toolHasCategory(toolObj, activeCategory) : false;
    };

    if (!q) {
      // By default, only show canonical tools (not intent aliases)
      return searchItems.filter((item) => item.type === 'tool' && matchesCategory(item));
    }

    // Score and rank all items
    const scored = searchItems
      .map((item) => {
        const score = calculateSearchScore(item, q);
        return { item, score };
      })
      .filter(({ score, item }) => score > 0 && matchesCategory(item));

    // Sort by descending score
    scored.sort((a, b) => b.score - a.score);

    return scored.map(({ item }) => item);
  }, [searchItems, searchQuery, activeCategory]);

  // Infinite scroll observer setup
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && visibleCount < filteredTools.length) {
          setVisibleCount((prev) => prev + 12);
        }
      },
      { rootMargin: '250px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [filteredTools, visibleCount]);

  // Render only the slice of filtered tools up to the visible count limit
  const renderedTools = useMemo(() => {
    return filteredTools.slice(0, visibleCount);
  }, [filteredTools, visibleCount]);

  return (
    <div className="py-10 sm:py-12">
      <Suspense fallback={null}>
        <SearchParamsSync onChange={applyParams} />
      </Suspense>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden mb-9 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-6 sm:p-8 pb-8 sm:pb-9 shadow-md">
          {/* 3D Celestial Shockwave Engine */}
          <AINetworkBg />

          {/* Full Surface Ambient Gradient Fill */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-purple-500/5 to-cyan-500/5 dark:from-indigo-500/15 dark:via-purple-500/10 dark:to-cyan-500/15" />
          
          {/* Top-Right Soft Radial Ambient Light Spotlight */}
          <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-cyan-400/20 blur-3xl" />

          <div className="relative z-10">
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white sm:text-4xl tracking-tight">All Tools Directory</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-350 sm:text-base font-medium">
              Explore ToolVines tools across PDF, image, document, AI, calculators, developer tools, and utilities.
            </p>

            <div className="relative mt-6 max-w-xl">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400 dark:text-slate-500 z-10" />
              <input
                type="search"
                aria-label="Search tools"
                placeholder="Search tools by name, keyword, or category..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="tv-input h-12 backdrop-blur-md bg-white/90 dark:bg-slate-950/80 dark:text-white border-slate-200 dark:border-slate-800 pl-12 focus:ring-4 focus:ring-indigo-500/20 focus:border-indigo-500 shadow-sm"
              />
            </div>

            {/* Category Filter Pills */}
            <div className="mt-6 flex flex-wrap gap-2.5 select-none">
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className={`min-h-10 rounded-xl px-4 py-2 text-xs font-black transition-all flex items-center gap-2 ${
                  activeCategory === 'all'
                    ? 'bg-gradient-to-r from-indigo-600 via-indigo-650 to-violet-600 text-white shadow-lg shadow-indigo-500/30 scale-105'
                    : 'tv-glass-pill bg-white/70 dark:bg-slate-800/60 border-slate-200/90 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-400 hover:scale-105'
                }`}
              >
                🚀 All Categories
              </button>
              {categories.map((category) => {
                const catGlass = CATEGORY_GLASS_MAP[category.id] ?? 'tv-glass-pill tv-glass-pill-dev';
                const isActive = activeCategory === category.id;

                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setActiveCategory(category.id)}
                    className={`min-h-10 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all flex items-center gap-2 ${
                      isActive
                        ? 'bg-gradient-to-r from-indigo-600 via-indigo-650 to-violet-600 text-white shadow-lg shadow-indigo-500/30 scale-105'
                        : `${catGlass} hover:scale-105 hover:-translate-y-0.5`
                    }`}
                  >
                    <CategoryIcon categoryId={category.id} size="xs" />
                    {category.name}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {renderedTools.length > 0 ? (
          <>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {renderedTools.map((tool) => (
                <ToolCard key={tool.id} {...tool} />
              ))}
            </div>
            {/* Sentinel element for infinite scroll */}
            <div id="sentinel" ref={sentinelRef} className="h-10 w-full" />
          </>
        ) : (
          <EmptyState
            title="No tools found"
            message="No ToolVines tools found for this search or category filter. Try clearing your search query or selecting a different category."
            actionLabel="Reset Search & Filters"
            onAction={() => {
              setSearchQuery('');
              setActiveCategory('all');
            }}
          />
        )}

        <div className="mt-10 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
          Showing {Math.min(visibleCount, filteredTools.length)} of {filteredTools.length} tools
        </div>
      </div>
    </div>
  );
}
