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
    <div className="mb-10 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs sm:p-8">
      <div className="mb-5 flex items-center gap-4">
        <CategoryIcon categoryId={category.id} size="xl" />
        <div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">{category.name}</h1>
          <p className="mt-1 text-sm font-semibold text-slate-500 dark:text-slate-400">{toolCount} browser-based tools available</p>
        </div>
      </div>
      <p className="max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-350 sm:text-base font-medium">{category.description}</p>
      {intro ? <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600 dark:text-slate-350 sm:text-base">{intro}</p> : null}
    </div>
  );
}

export function CategoryFeaturedToolsSection({ tools }: { tools: Tool[] }) {
  if (tools.length === 0) {
    return null;
  }

  return (
    <section className="mb-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          Featured Tools
        </h2>
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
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
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-14 text-center">
        <p className="text-lg text-slate-600 dark:text-slate-400">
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
      {/* Sub-category Filter Tabs */}
      {filters && filters.length > 1 && (
        <div className="mb-6 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider shrink-0 flex items-center gap-1 mr-1">
            <Filter className="h-3.5 w-3.5" />
            Filter:
          </span>
          {filters.map((f) => {
            const isActive = activeKeyword === f.keyword;
            const count = f.keyword
              ? tools.filter(
                  (t) =>
                    t.name.toLowerCase().includes(f.keyword) ||
                    t.id.toLowerCase().includes(f.keyword) ||
                    t.description.toLowerCase().includes(f.keyword) ||
                    t.keywords.some((k) => k.toLowerCase().includes(f.keyword))
                ).length
              : tools.length;

            return (
              <button
                key={f.label}
                type="button"
                onClick={() => setActiveKeyword(f.keyword)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs scale-105'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-600'
                }`}
              >
                {f.label}
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
                    isActive ? 'bg-white text-indigo-700' : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Tool Cards Grid */}
      {filteredTools.length === 0 ? (
        <EmptyState
          title="No tools match this filter"
          message="Try selecting a different filter tab above to view available tools."
          actionLabel="Show All Tools"
          onAction={() => setActiveKeyword('')}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 md:grid-cols-3">
          {filteredTools.map((tool) => (
            <ToolCard key={tool.id} {...tool} />
          ))}
        </div>
      )}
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
  if (items.length === 0) {
    return null;
  }

  return (
    <section className="mb-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h2>
      {subtitle ? <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p> : null}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 transition-colors hover:border-indigo-200 dark:hover:border-indigo-850 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
          >
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.title}</p>
            <p className="mt-1 text-xs leading-5 text-slate-700 dark:text-slate-400">{item.description}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function RelatedCategoriesSection({ categories }: { categories: Category[] }) {
  if (categories.length === 0) {
    return null;
  }

  return (
    <section className="mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Related Categories</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((item) => (
          <Link
            key={item.id}
            href={getCategoryLink(item.id)}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 transition-colors hover:border-indigo-200 dark:hover:border-indigo-850 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"
          >
            <p className="text-lg font-semibold text-slate-900 dark:text-white">{item.name}</p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{item.description}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function CategoryFaqSection({ items }: { items: CategoryFaqItem[] }) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section className="mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Category FAQ</h2>
      <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
        {items.map((item) => (
          <details key={item.question} className="group py-4">
            <summary className="cursor-pointer list-none text-sm font-semibold text-slate-800 dark:text-slate-200 group-open:text-indigo-700 dark:group-open:text-indigo-400">
              {item.question}
            </summary>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function CategoryGuideSection({ content }: { content: string }) {
  if (!content) return null;

  return (
    <section className="mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
      <div className="prose prose-slate dark:prose-invert max-w-none">
        {content.split('\n\n').map((paragraph, index) => {
          if (paragraph.startsWith('### ')) {
            return <h4 key={index} className="text-lg font-bold text-slate-900 dark:text-white mt-5 mb-2">{paragraph.replace('### ', '')}</h4>;
          }
          if (paragraph.startsWith('## ')) {
            return <h3 key={index} className="text-xl font-bold text-slate-900 dark:text-white mt-6 mb-3 border-b border-slate-200 dark:border-slate-800 pb-2">{paragraph.replace('## ', '')}</h3>;
          }
          if (paragraph.startsWith('# ')) {
            return <h2 key={index} className="text-2xl font-extrabold text-slate-900 dark:text-white mb-6">{paragraph.replace('# ', '')}</h2>;
          }
          return <p key={index} className="text-sm sm:text-base leading-7 text-slate-600 dark:text-slate-400 mb-4 whitespace-pre-line">{paragraph}</p>;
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
    <section className="mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{data.title}</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{data.subtitle}</p>
      <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 shadow-2xs">
        <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-left text-sm text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900">
          <thead className="bg-slate-50 dark:bg-slate-950 text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
            <tr>
              {data.headers.map((header) => (
                <th key={header} scope="col" className="px-6 py-4">{header}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
            {data.rows.map((row) => (
              <tr key={row.name}>
                <td className="px-6 py-4 font-bold text-slate-900 dark:text-white whitespace-nowrap">{row.name}</td>
                <td className="px-6 py-4 text-slate-600 dark:text-slate-400 min-w-[250px]">{row.desc}</td>
                <td className="px-6 py-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">{row.output}</td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <Link href={getAbsoluteUrl(row.link)} className="text-indigo-650 dark:text-indigo-400 hover:text-indigo-850 dark:hover:text-indigo-300 hover:underline">
                    Use Tool →
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
