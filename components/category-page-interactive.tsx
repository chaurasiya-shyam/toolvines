'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { ToolCard } from '@/components/tool-card';
import { Card3DTilt } from '@/components/effects/Card3DTilt';
import type { LightTool } from '@/lib/catalog/light-tool';

/** Which tools a filter shows is worked out on the server, so keywords are not sent to the browser. */
export type CategoryFilterOption = { label: string; toolIds: string[] };

export function CategoryToolGridSection({
  tools,
  hasFeaturedTools,
  filters,
}: {
  tools: LightTool[];
  hasFeaturedTools: boolean;
  filters: CategoryFilterOption[];
}) {
  const [activeLabel, setActiveLabel] = useState('');

  if (tools.length === 0) {
    return (
      <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 py-14 text-center">
        <p className="text-lg font-bold text-slate-600 dark:text-slate-400">
          {hasFeaturedTools ? 'All tools in this category are listed in Featured above.' : 'No tools available in this category yet.'}
        </p>
      </div>
    );
  }

  const activeIds = filters.find((filter) => filter.label === activeLabel)?.toolIds;
  const filteredTools = activeIds ? tools.filter((tool) => activeIds.includes(tool.id)) : tools;

  return (
    <section className="mb-10">
      {filters.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2 select-none">
          <button
            type="button"
            aria-pressed={activeLabel === ''}
            onClick={() => setActiveLabel('')}
            className={`min-h-9 rounded-xl border px-3.5 py-1.5 text-xs font-extrabold transition-all ${
              activeLabel === ''
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-transparent shadow-md scale-105'
                : 'tv-glass-pill bg-white/70 dark:bg-slate-900/60 border-slate-200/90 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-400 hover:scale-105'
            }`}
          >
            All Filters
          </button>
          {filters.map((f) => {
            const isActive = activeLabel === f.label;
            return (
              <button
                key={f.label}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveLabel(isActive ? '' : f.label)}
                className={`min-h-9 rounded-xl border px-3.5 py-1.5 text-xs font-extrabold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-transparent shadow-md scale-105'
                    : 'tv-glass-pill bg-white/70 dark:bg-slate-900/60 border-slate-200/90 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-400 hover:scale-105'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 lg:grid-cols-3">
        {filteredTools.map((tool) => (
          <ToolCard key={tool.id} {...tool} />
        ))}
      </div>
    </section>
  );
}

export type CategoryRouteLinkItem = {
  href: string;
  title: string;
  description: string;
};

export function CategoryQuickRoutesSection({
  title,
  subtitle,
  items,
}: {
  title: string;
  subtitle?: string;
  items: CategoryRouteLinkItem[];
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFormatTab, setSelectedFormatTab] = useState<'all' | 'webp' | 'png' | 'jpg' | 'doc'>('all');

  if (items.length === 0) {
    return null;
  }

  // Filter items based on search and format tabs
  const filteredItems = items.filter((item) => {
    const matchesSearch = searchQuery === '' || 
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
      item.description.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (!matchesSearch) return false;

    if (selectedFormatTab === 'webp') {
      return item.title.toLowerCase().includes('webp') || item.title.toLowerCase().includes('avif');
    }
    if (selectedFormatTab === 'png') {
      return item.title.toLowerCase().includes('png');
    }
    if (selectedFormatTab === 'jpg') {
      return item.title.toLowerCase().includes('jpg') || item.title.toLowerCase().includes('jpeg');
    }
    if (selectedFormatTab === 'doc') {
      return item.title.toLowerCase().includes('tiff') || item.title.toLowerCase().includes('bmp');
    }

    return true;
  });

  const displayLimit = isExpanded ? filteredItems.length : 6;
  const visibleItems = filteredItems.slice(0, displayLimit);
  const hasMore = filteredItems.length > 6;

  return (
    <section className="mb-10 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/90 dark:bg-slate-900/80 p-6 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            {title}
          </h2>
          {subtitle ? <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p> : null}
        </div>

        {/* Instant Search Bar */}
        <div className="relative w-full sm:w-64">
          <input
            type="text"
            placeholder="Search conversions (e.g. PNG to WEBP)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Format Filter Tabs */}
      <div className="mt-4 flex flex-wrap items-center gap-1.5 border-b border-slate-100 dark:border-slate-800/60 pb-3">
        {(
          [
            ['all', 'All Routes'],
            ['webp', '⚡ WebP / AVIF'],
            ['png', '🖼️ PNG'],
            ['jpg', '📸 JPG / JPEG'],
            ['doc', '📄 TIFF / BMP'],
          ] as const
        ).map(([tabId, tabLabel]) => (
          <button
            key={tabId}
            onClick={() => setSelectedFormatTab(tabId)}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
              selectedFormatTab === tabId
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {tabLabel}
          </button>
        ))}
      </div>

      {/* Route Cards Grid */}
      <div className="mt-4 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {visibleItems.map((item) => {
          const parts = item.title.split(' to ');
          const hasArrow = parts.length === 2;

          return (
            <Card3DTilt key={item.href} intensity={5} className="h-full">
              <Link
                href={item.href}
                className="card-spotlight group block h-full rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-4 pb-5 transition hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-white dark:hover:bg-slate-900 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  {hasArrow ? (
                    <span className="inline-flex items-center gap-1 text-xs font-black text-indigo-600 dark:text-indigo-400 group-hover:text-indigo-700 transition">
                      <span className="px-2 py-0.5 rounded-lg bg-indigo-100 dark:bg-indigo-950/80 border border-indigo-200/60 dark:border-indigo-800">
                        {parts[0]}
                      </span>
                      <span className="text-slate-400 font-normal">➔</span>
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-200/60 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300">
                        {parts[1]}
                      </span>
                    </span>
                  ) : (
                    <p className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 transition">
                      {item.title}
                    </p>
                  )}
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2">
                  {item.description}
                </p>
              </Link>
            </Card3DTilt>
          );
        })}
      </div>

      {visibleItems.length === 0 && (
        <p className="mt-4 text-center text-xs font-medium text-slate-400 py-6">
          No conversion routes match &quot;{searchQuery}&quot;.
        </p>
      )}

      {/* Show More / Show Less Toggle Button */}
      {hasMore && (
        <div className="mt-5 flex justify-center border-t border-slate-100 dark:border-slate-800/60 pt-4">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-600 dark:hover:text-indigo-400 text-xs font-black transition cursor-pointer border border-slate-200 dark:border-slate-700"
          >
            {isExpanded
              ? 'Show Less Routes'
              : `Show All Conversion Routes (${filteredItems.length - 6} More)`}
          </button>
        </div>
      )}
    </section>
  );
}
