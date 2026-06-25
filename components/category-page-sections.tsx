import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ToolCard } from '@/components/tool-card';
import type { Category, Tool } from '@/lib/catalog';
import type { CategoryFaqItem } from '@/lib/catalog/category-seo';
import { getAbsoluteUrl, getCategoryLink } from '@/lib/site-url';

export function CategoryBackLink() {
  return (
    <Link href={getAbsoluteUrl('/categories')} className="mb-7 inline-flex items-center gap-2 text-indigo-600 hover:text-indigo-700">
      <ArrowLeft className="w-4 h-4" />
      Back to Categories
    </Link>
  );
}

export function CategoryHeroSection({ category, toolCount, intro }: { category: Category; toolCount: number; intro?: string | null }) {
  return (
    <div className="mb-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-5 flex items-center gap-4">
        <div className="text-6xl">{category.icon}</div>
        <div>
          <h1 className="text-4xl font-bold text-slate-900">{category.name}</h1>
          <p className="mt-2 text-lg text-slate-600">{toolCount} tools available</p>
        </div>
      </div>
      <p className="max-w-3xl text-sm leading-6 text-slate-600 sm:text-base">{category.description}</p>
      {intro ? <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600 sm:text-base">{intro}</p> : null}
    </div>
  );
}

export function CategoryFeaturedToolsSection({ tools }: { tools: Tool[] }) {
  if (tools.length === 0) {
    return null;
  }

  return (
    <section className="mb-10 rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="text-2xl font-bold text-slate-900">Featured Tools</h2>
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool) => (
          <ToolCard key={`featured-${tool.id}`} {...tool} />
        ))}
      </div>
    </section>
  );
}

export function CategoryToolGridSection({ tools, hasFeaturedTools }: { tools: Tool[]; hasFeaturedTools: boolean }) {
  if (tools.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center">
        <p className="text-lg text-slate-600">
          {hasFeaturedTools ? 'All tools in this category are already listed above.' : 'No tools available in this category yet'}
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {tools.map((tool) => (
        <ToolCard key={tool.id} {...tool} />
      ))}
    </div>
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
    <section className="mb-10 rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
      {subtitle ? <p className="mt-1 text-sm text-slate-600">{subtitle}</p> : null}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="rounded-xl border border-slate-200 bg-slate-50 p-4 transition-colors hover:border-indigo-200 hover:bg-indigo-50"
          >
            <p className="text-sm font-semibold text-slate-900">{item.title}</p>
            <p className="mt-1 text-xs leading-5 text-slate-600">{item.description}</p>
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
    <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="text-2xl font-bold text-slate-900">Related Categories</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((item) => (
          <Link
            key={item.id}
            href={getCategoryLink(item.id)}
            className="rounded-xl border border-slate-200 bg-slate-50 p-4 transition-colors hover:border-indigo-200 hover:bg-indigo-50"
          >
            <p className="text-lg font-semibold text-slate-900">{item.name}</p>
            <p className="mt-1 text-sm text-slate-600">{item.description}</p>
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
    <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="text-2xl font-bold text-slate-900">Category FAQ</h2>
      <div className="mt-4 divide-y divide-slate-200">
        {items.map((item) => (
          <details key={item.question} className="group py-4">
            <summary className="cursor-pointer list-none text-sm font-semibold text-slate-800 group-open:text-indigo-700">
              {item.question}
            </summary>
            <p className="mt-2 text-sm leading-6 text-slate-600">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function CategoryGuideSection({ content }: { content: string }) {
  if (!content) return null;

  return (
    <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      <div className="prose prose-slate max-w-none">
        {content.split('\n\n').map((paragraph, index) => {
          if (paragraph.startsWith('### ')) {
            return <h4 key={index} className="text-lg font-bold text-slate-900 mt-5 mb-2">{paragraph.replace('### ', '')}</h4>;
          }
          if (paragraph.startsWith('## ')) {
            return <h3 key={index} className="text-xl font-bold text-slate-900 mt-6 mb-3 border-b border-slate-200 pb-2">{paragraph.replace('## ', '')}</h3>;
          }
          if (paragraph.startsWith('# ')) {
            return <h2 key={index} className="text-2xl font-extrabold text-slate-900 mb-6">{paragraph.replace('# ', '')}</h2>;
          }
          return <p key={index} className="text-sm sm:text-base leading-7 text-slate-600 mb-4 whitespace-pre-line">{paragraph}</p>;
        })}
      </div>
    </section>
  );
}
