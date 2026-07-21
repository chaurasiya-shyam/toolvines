import Link from 'next/link';
import type { Metadata } from 'next';
import { categories, getToolsByCategory } from '@/lib/catalog';
import { buildListingMetadata } from '@/lib/seo/metadata';
import { getCategoryLink } from '@/lib/site-url';

export const metadata: Metadata = buildListingMetadata({
  title: 'Browse Free Online Tool Categories | ToolVines',
  description: 'Explore ToolVines categories for image, PDF, document, AI, calculator, developer, and utility tools.',
  canonicalPath: '/categories',
  ogAlt: 'Browse ToolVines categories',
});

export default function CategoriesPage() {
  const coreCategories = categories.filter((c) => c.isCore !== false);
  const explainerCategories = categories.filter((c) => c.isCore === false);

  return (
    <main className="min-h-screen py-10 sm:py-12 space-y-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm sm:p-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">Browse Tool Categories</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-350 sm:text-base">
            Navigate core utility tool families designed for fast, browser-first daily workflows.
          </p>
        </div>

        {/* Core Categories Section */}
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
            🚀 Core Utility Tool Categories
          </h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {coreCategories.map((category) => (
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

        {/* Explainer / Fun Facts Section */}
        {explainerCategories.length > 0 && (
          <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
            <div className="mb-6">
              <span className="text-[10px] font-black uppercase tracking-wider bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 px-2.5 py-1 rounded-full border border-amber-200 dark:border-amber-900/50">
                Educational &amp; Interactive
              </span>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mt-2">
                💡 Fun Facts, Explainers &amp; Simulations
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Visual guides detailing how technology, networks, geography, and financial systems work behind the scenes.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {explainerCategories.map((category) => (
                <Link key={category.id} href={getCategoryLink(category.id)} className="group">
                  <article className="group h-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 p-5 transition-all hover:bg-white dark:hover:bg-slate-900 hover:border-amber-300 hover:shadow-sm">
                    <div className="flex items-start gap-4">
                      <span className="text-3xl shrink-0">{category.icon}</span>
                      <div>
                        <p className="text-base font-bold text-slate-900 dark:text-white group-hover:text-amber-600 transition">
                          {category.name}
                        </p>
                        <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-600 dark:text-slate-400">{category.description}</p>
                        <p className="mt-2 text-xs font-bold text-amber-600 dark:text-amber-400">{getToolsByCategory(category.id).length} explainers</p>
                      </div>
                    </div>
                  </article>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
