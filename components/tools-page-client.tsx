/* eslint-disable react-hooks/set-state-in-effect */
'use client';

import { useMemo, useState, useEffect, useRef } from 'react';
import { Search } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { ToolCard } from '@/components/tool-card';
import { categories, toolHasCategory, tools } from '@/lib/catalog';
import { isToolAccessible } from '@/lib/catalog/availability';
import { toolIntentAliases } from '@/lib/catalog/tool-intent-aliases';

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

export function ToolsPageClient() {
  const searchParams = useSearchParams();
  
  // Read params from search queries client-side
  const queryParam = searchParams.get('query') || '';
  const categoryParam = searchParams.get('category') || 'all';

  const [searchQuery, setSearchQuery] = useState(queryParam);
  const [activeCategory, setActiveCategory] = useState(categoryParam);

  // Sync state if parameters change via route updates (e.g. from nav clicks)
  useEffect(() => {
    setSearchQuery(searchParams.get('query') || '');
    setActiveCategory(searchParams.get('category') || 'all');
  }, [searchParams]);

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
    <main className="min-h-screen py-10 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-9 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">All Tools</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
            Explore ToolVines tools across PDF, image, document, AI, calculators, developer tools, and utilities.
          </p>

          <div className="relative mt-6 max-w-xl">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-600" />
            <input
              type="text"
              placeholder="Search tools by name, keyword, or category"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              className="tv-input h-12 bg-slate-50 pl-12"
            />
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className={`min-h-11 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                activeCategory === 'all'
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-200 hover:text-indigo-700'
              }`}
            >
              All Categories
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => setActiveCategory(category.id)}
                className={`min-h-11 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                  activeCategory === category.id
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-indigo-200 hover:text-indigo-700'
                }`}
              >
                {category.name}
              </button>
            ))}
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
          <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center">
            <p className="text-lg text-slate-700">No ToolVines tools found for this filter set.</p>
            <p className="mt-2 text-sm text-slate-500">Try another keyword or switch categories to discover more ToolVines tools.</p>
          </div>
        )}

        <div className="mt-10 text-center text-sm text-slate-600">
          Showing {Math.min(visibleCount, filteredTools.length)} of {filteredTools.length} tools
        </div>
      </div>
    </main>
  );
}
