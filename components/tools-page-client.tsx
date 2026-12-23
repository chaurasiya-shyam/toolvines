/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { Suspense, useCallback, useMemo, useState, useEffect, useRef } from 'react';
import { Search } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { ToolCard } from '@/components/tool-card';
import { categories, getLightToolById, lightToolHasCategory, lightTools, type LightTool } from '@/lib/catalog/light';
import { scoreSearchItem } from '@/lib/search/catalog-search';
import { useSearchAliases, useSearchKeywords } from '@/lib/hooks/useSearchKeywords';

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

type DirectoryItem = LightTool & { href?: string; dataToolId?: string };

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

  const searching = searchQuery.trim() !== '';
  const keywords = useSearchKeywords(searching);
  const aliases = useSearchAliases(searching);

  const filteredTools = useMemo((): DirectoryItem[] => {
    const inCategory = (tool: LightTool) => activeCategory === 'all' || lightToolHasCategory(tool, activeCategory);
    // Without a search, show the tools themselves and leave the extra landing pages out.
    if (!searching) return lightTools.filter(inCategory);

    const items: DirectoryItem[] = [...lightTools];
    for (const alias of aliases) {
      const tool = getLightToolById(alias.toolId);
      if (!tool || alias.slug === tool.id) continue;
      items.push({
        id: alias.slug,
        name: alias.title,
        description: alias.description,
        icon: tool.icon,
        categoryId: tool.categoryId,
        secondaryCategoryIds: tool.secondaryCategoryIds,
        category: tool.category,
        href: `/${alias.slug}`,
        dataToolId: tool.id,
      });
    }

    return items
      .filter(inCategory)
      .map((item) => ({ item, score: scoreSearchItem({ ...item, keywords: keywords[item.dataToolId ?? item.id] }, searchQuery) }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score)
      .map(({ item }) => item);
  }, [searching, searchQuery, activeCategory, keywords, aliases]);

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
