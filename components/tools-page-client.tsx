'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { ToolCard } from '@/components/tool-card';
import { categories, toolHasCategory, tools } from '@/lib/catalog';
import { isToolAccessible } from '@/lib/catalog/availability';

export function ToolsPageClient({
  initialQuery = '',
  initialCategory = 'all',
}: {
  initialQuery?: string;
  initialCategory?: string;
}) {
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [activeCategory, setActiveCategory] = useState(initialCategory);

  const accessibleTools = useMemo(() => tools.filter((tool) => isToolAccessible(tool)), []);

  const filteredTools = useMemo(() => {
    return accessibleTools.filter((tool) => {
      const matchesQuery =
        tool.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tool.keywords.some((keyword) => keyword.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory = activeCategory === 'all' || toolHasCategory(tool, activeCategory);

      return matchesQuery && matchesCategory;
    });
  }, [accessibleTools, activeCategory, searchQuery]);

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

        {filteredTools.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredTools.map((tool) => (
              <ToolCard key={tool.id} {...tool} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center">
            <p className="text-lg text-slate-700">No ToolVines tools found for this filter set.</p>
            <p className="mt-2 text-sm text-slate-500">Try another keyword or switch categories to discover more ToolVines tools.</p>
          </div>
        )}

        <div className="mt-10 text-center text-sm text-slate-600">
          Showing {filteredTools.length} of {accessibleTools.length} tools
        </div>
      </div>
    </main>
  );
}
