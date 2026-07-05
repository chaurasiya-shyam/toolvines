import Link from 'next/link';
import type { Metadata } from 'next';
import { categories, getToolsByCategory } from '@/lib/catalog';
import { buildListingMetadata } from '@/lib/seo/metadata';
import { getCategoryLink } from '@/lib/site-url';

export const metadata: Metadata = buildListingMetadata({
  title: 'Browse Tool Categories',
  description: 'Explore ToolVines categories for image, PDF, document, AI, calculator, developer, and utility tools.',
  canonicalPath: '/categories',
  ogAlt: 'Browse ToolVines categories',
});

export default function CategoriesPage() {
  return (
    <main className="min-h-screen py-10 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-9 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm sm:p-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">Browse Categories</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-350 sm:text-base">
            Navigate tool families designed for everyday workflows and future expansion.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <Link key={category.id} href={getCategoryLink(category.id)} className="group">
              <article className="group h-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 transition-all hover:-translate-y-1 hover:border-indigo-200 dark:hover:border-indigo-850 hover:shadow-[0_18px_40px_-24px_rgba(15,23,42,0.45)]">
                <p className="mb-4 text-4xl">{category.icon}</p>
                <p className="text-lg font-semibold text-slate-900 dark:text-white group-hover:text-indigo-700 dark:group-hover:text-indigo-400">
                  {category.name}
                </p>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{category.description}</p>
                <p className="mt-4 text-sm font-semibold text-slate-500 dark:text-slate-400">{getToolsByCategory(category.id).length} tools</p>
              </article>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
