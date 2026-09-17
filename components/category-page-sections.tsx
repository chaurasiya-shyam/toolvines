'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Sparkles, Filter } from 'lucide-react';
import { ToolCard } from '@/components/tool-card';
import type { Category, Tool } from '@/lib/catalog';
import type { CategoryFaqItem } from '@/lib/catalog/category-seo';
import { getAbsoluteUrl, getCategoryLink } from '@/lib/site-url';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { CATEGORY_FILTERS } from '@/lib/catalog/category-filters';
import { EmptyState } from '@/components/ui/EmptyState';
import { AINetworkBg } from '@/components/ui/ai-network-bg';
import { Card3DTilt } from '@/components/effects/Card3DTilt';

export function CategoryBackLink() {
  return (
    <Link href={getAbsoluteUrl('/categories')} className="mb-7 inline-flex items-center gap-2 text-indigo-600 hover:text-indigo-700 font-bold text-xs uppercase tracking-wider">
      <ArrowLeft className="w-4 h-4" />
      Back to Categories
    </Link>
  );
}

export function CategoryHeroSection({ category, toolCount, intro }: { category: Category; toolCount: number; intro?: string | null }) {
  return (
    <div className="relative overflow-hidden mb-10 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-6 sm:p-8 pb-8 sm:pb-9 shadow-md">
      {/* 3D Celestial Shockwave Engine */}
      <AINetworkBg />

      {/* Top-Right Soft Radial Ambient Light Spotlight */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-cyan-400/20 blur-3xl" />
      
      <div className="relative z-10">
        <div className="mb-5 flex items-center gap-4">
          <CategoryIcon categoryId={category.id} size="xl" />
          <div>
            <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">{category.name}</h1>
            <p className="mt-1 text-xs font-extrabold text-indigo-600 dark:text-indigo-400 flex items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-900/60 px-2.5 py-0.5 text-[10px]">
                🔒 100% Client-Side
              </span>
              {toolCount} browser-based tools available
            </p>
          </div>
        </div>
        <p className="max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-350 sm:text-base font-medium">{category.description}</p>
        {intro ? <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-350 sm:text-base font-medium">{intro}</p> : null}
      </div>
    </div>
  );
}

export function CategoryFeaturedToolsSection({ tools }: { tools: Tool[] }) {
  if (tools.length === 0) {
    return null;
  }

  return (
    <section className="relative overflow-hidden mb-10 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-6 sm:p-8 pb-8 sm:pb-9 shadow-md">
      <div className="flex items-center justify-between gap-3 mb-5">
        <h2 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2 tracking-tight">
          <Sparkles className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          Featured Tools
        </h2>
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
          Handpicked top utilities
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 md:grid-cols-3">
        {tools.map((tool) => (
          <ToolCard key={`featured-${tool.id}`} {...tool} />
        ))}
      </div>
    </section>
  );
}

export function CategoryToolGridSection({
  tools,
  hasFeaturedTools,
  categoryId,
}: {
  tools: Tool[];
  hasFeaturedTools: boolean;
  categoryId?: string;
}) {
  const [activeKeyword, setActiveKeyword] = useState<string>('');

  if (tools.length === 0) {
    return (
      <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 py-14 text-center">
        <p className="text-lg font-bold text-slate-600 dark:text-slate-400">
          {hasFeaturedTools ? 'All tools in this category are listed in Featured above.' : 'No tools available in this category yet.'}
        </p>
      </div>
    );
  }

  const filters = categoryId ? CATEGORY_FILTERS[categoryId] : undefined;

  const filteredTools = activeKeyword
    ? tools.filter((t) => {
        const kw = activeKeyword.toLowerCase();
        return (
          t.name.toLowerCase().includes(kw) ||
          t.id.toLowerCase().includes(kw) ||
          t.description.toLowerCase().includes(kw) ||
          t.keywords.some((k) => k.toLowerCase().includes(kw))
        );
      })
    : tools;

  return (
    <section className="mb-10">
      {filters && filters.length > 0 && (
        <div className="mb-6 flex flex-wrap items-center gap-2 select-none">
          <button
            type="button"
            onClick={() => setActiveKeyword('')}
            className={`min-h-9 rounded-xl border px-3.5 py-1.5 text-xs font-extrabold transition-all ${
              activeKeyword === ''
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-transparent shadow-md scale-105'
                : 'tv-glass-pill bg-white/70 dark:bg-slate-900/60 border-slate-200/90 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-400 hover:scale-105'
            }`}
          >
            All Filters
          </button>
          {filters.map((f) => {
            const isActive = activeKeyword === f.keyword;
            return (
              <button
                key={f.label}
                type="button"
                onClick={() => setActiveKeyword(isActive ? '' : f.keyword)}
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

export function RelatedCategoriesSection({ categories }: { categories: Category[] }) {
  if (categories.length === 0) {
    return null;
  }

  return (
    <section className="relative overflow-hidden mt-10 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-6 sm:p-8 shadow-md">
      {/* Top-Right Soft Radial Ambient Light Spotlight */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-cyan-400/20 blur-3xl" />

      <div className="relative z-10">
        <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
          📌 Related Categories
        </h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((item) => (
            <Card3DTilt key={item.id} intensity={6} className="h-full">
              <Link
                href={getCategoryLink(item.id)}
                className="card-spotlight relative block h-full overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-950/60 p-5 pb-6 shadow-2xs hover:border-indigo-400 dark:hover:border-indigo-600/80 hover:shadow-md transition-all group"
              >
                <div className="relative z-10 flex items-start gap-3.5">
                  <div className="group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-300 shrink-0">
                    <CategoryIcon categoryId={item.id} size="md" />
                  </div>
                  <div>
                    <p className="text-base font-extrabold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      {item.name}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-600 dark:text-slate-350 font-medium">
                      {item.description}
                    </p>
                  </div>
                </div>
              </Link>
            </Card3DTilt>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CategoryFaqSection({ items }: { items: CategoryFaqItem[] }) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section className="relative overflow-hidden mt-10 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-6 sm:p-8 shadow-md">
      {/* Top-Right Soft Radial Ambient Light Spotlight */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-gradient-to-br from-amber-500/20 via-indigo-500/20 to-purple-400/20 blur-3xl" />

      <div className="relative z-10">
        <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
          💡 Category FAQ
        </h2>
        <div className="mt-5 divide-y divide-slate-200/80 dark:divide-slate-800/80">
          {items.map((item) => (
            <details key={item.question} className="group py-4 cursor-pointer">
              <summary className="list-none flex items-center justify-between gap-4">
                <span className="text-sm font-extrabold text-slate-800 dark:text-slate-200 group-open:text-indigo-600 dark:group-open:text-indigo-400 transition-colors">{item.question}</span>
                <span className="shrink-0 flex h-7 w-7 items-center justify-center rounded-full bg-indigo-50 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 group-open:rotate-45 transition-transform duration-200 text-base font-bold">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-350 font-medium">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CategoryGuideSection({ content }: { content: string }) {
  if (!content) return null;

  return (
    <section className="relative overflow-hidden mt-10 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-6 sm:p-10 shadow-md">
      {/* Top-Right Soft Radial Ambient Light Spotlight */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-cyan-400/20 blur-3xl" />

      <div className="relative z-10 max-w-none">
        {content.split('\n\n').map((paragraph, index) => {
          if (paragraph.startsWith('### ')) {
            return (
              <h4 key={index} className="text-base font-black text-slate-900 dark:text-white mt-6 mb-2 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-indigo-500" />
                {paragraph.replace('### ', '')}
              </h4>
            );
          }
          if (paragraph.startsWith('## ')) {
            return (
              <h3 key={index} className="text-xl font-black text-slate-900 dark:text-white mt-8 mb-4 border-b border-slate-200/80 dark:border-slate-800/80 pb-3 flex items-center gap-2">
                <span className="text-indigo-600 dark:text-indigo-400">⚡</span>
                {paragraph.replace('## ', '')}
              </h3>
            );
          }
          if (paragraph.startsWith('# ')) {
            return (
              <h2 key={index} className="text-2xl sm:text-3xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-500 mb-6">
                📖 {paragraph.replace('# ', '')}
              </h2>
            );
          }
          return (
            <p key={index} className="text-sm sm:text-base leading-7 text-slate-600 dark:text-slate-350 mb-5 whitespace-pre-line font-medium">
              {paragraph}
            </p>
          );
        })}
      </div>
    </section>
  );
}

export function CategoryComparisonSection({ categoryId }: { categoryId: string }) {
  const comparisonData: Record<
    string,
    {
      title: string;
      subtitle: string;
      headers: string[];
      rows: { name: string; desc: string; output: string; link: string }[];
    }
  > = {
    'pdf-tools': {
      title: 'PDF Tool Comparison',
      subtitle: 'Compare features of our browser-based PDF utilities.',
      headers: ['Tool', 'Ideal Use Case', 'Output Format', 'Action'],
      rows: [
        {
          name: 'PDF Merger',
          desc: 'Combining separate reports, invoices, or slides into a single document.',
          output: 'PDF',
          link: '/tools/pdf-merger',
        },
        {
          name: 'PDF Splitter',
          desc: 'Extracting specific page ranges or saving individual pages as standalone PDFs.',
          output: 'PDF',
          link: '/tools/pdf-splitter',
        },
        {
          name: 'PDF Compressor',
          desc: 'Optimizing rendering density to shrink PDF file sizes for email sharing.',
          output: 'PDF',
          link: '/tools/pdf-compressor',
        },
      ],
    },
    'image-tools': {
      title: 'Image Tool Comparison',
      subtitle: 'Compare browser-based image resizing and compression features.',
      headers: ['Tool', 'Ideal Use Case', 'Output Format', 'Action'],
      rows: [
        {
          name: 'Image Compressor',
          desc: 'Reduce file size of JPG, PNG, or WEBP images with custom quality controls.',
          output: 'Compressed Image',
          link: '/tools/image-compressor',
        },
        {
          name: 'Image Resizer',
          desc: 'Change width and height dimensions of images using pixels or percentages.',
          output: 'Resized Image',
          link: '/tools/image-resizer',
        },
        {
          name: 'Image Cropper',
          desc: 'Trim margins or select a precise aspect ratio window (e.g. 1:1, 16:9).',
          output: 'Cropped Image',
          link: '/tools/image-cropper',
        },
      ],
    },
    'developer-tools': {
      title: 'Developer Tool Comparison',
      subtitle: 'Compare utilities built to parse, format, and decode developer data.',
      headers: ['Tool', 'Ideal Use Case', 'Output Format', 'Action'],
      rows: [
        {
          name: 'JSON Formatter',
          desc: 'Beautify raw JSON payloads, inspect hierarchy paths, and resolve syntax errors.',
          output: 'Formatted JSON',
          link: '/tools/json-formatter',
        },
        {
          name: 'Base64 Encoder/Decoder',
          desc: 'Convert plain text or binary assets to and from Base64 string representations.',
          output: 'Base64 Text / Binary',
          link: '/tools/base64-encoder-decoder',
        },
        {
          name: 'JWT Decoder',
          desc: 'Decode JSON Web Token payloads to verify signatures, claims, and headers.',
          output: 'Decoded JSON fields',
          link: '/tools/jwt-decoder',
        },
      ],
    },
    'calculators': {
      title: 'Calculator Tool Comparison',
      subtitle: 'Compare our high-precision online calculators.',
      headers: ['Calculator', 'Ideal Use Case', 'Output Format', 'Action'],
      rows: [
        {
          name: 'Age Calculator',
          desc: 'Determine exact age in years, months, days, minutes, and seconds from a birth date.',
          output: 'Detailed age breakdown',
          link: '/tools/age-calculator',
        },
        {
          name: 'GPA Calculator',
          desc: 'Calculate semester or cumulative Grade Point Average based on grades and course credits.',
          output: 'GPA Score (0.00-4.00)',
          link: '/tools/gpa-calculator',
        },
        {
          name: 'Salary Calculator',
          desc: 'Convert hourly, weekly, monthly, or annual wages to net payout breakdowns.',
          output: 'Net payout summary table',
          link: '/tools/salary-calculator',
        },
      ],
    },
  };

  const data = comparisonData[categoryId];
  if (!data) return null;

  return (
    <section className="relative overflow-hidden mt-10 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-6 sm:p-8 shadow-md">
      {/* Top-Right Glowing Radial Ambient Light Spotlight */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-cyan-400/20 blur-3xl" />

      <div className="relative z-10">
        <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
          📄 {data.title}
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 font-medium">{data.subtitle}</p>

        <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800/80 shadow-xs">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200/80 dark:divide-slate-800/80 text-left text-sm text-slate-700 dark:text-slate-300">
              <thead className="bg-gradient-to-r from-slate-100/90 via-indigo-50/50 to-slate-100/90 dark:from-slate-950/90 dark:via-indigo-950/40 dark:to-slate-950/90 text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
                <tr>
                  {data.headers.map((header) => (
                    <th key={header} scope="col" className="px-6 py-4">{header}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium bg-white/60 dark:bg-slate-900/40">
                {data.rows.map((row) => (
                  <tr key={row.name} className="hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 transition-colors">
                    <td className="px-6 py-4 font-extrabold text-slate-900 dark:text-white whitespace-nowrap">{row.name}</td>
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-350 min-w-[250px] leading-relaxed">{row.desc}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                        {row.output}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Link
                        href={getAbsoluteUrl(row.link)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-extrabold px-3 py-1.5 shadow-xs hover:shadow-indigo-500/30 hover:scale-105 transition-all"
                      >
                        Use {row.name.split(' ')[1] ?? 'Tool'} &rarr;
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
