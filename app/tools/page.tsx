import type { Metadata } from 'next';
import Link from 'next/link';
import { ToolsPageClient } from '@/components/tools-page-client';
import { categories, tools } from '@/lib/catalog';
import { isToolAccessible } from '@/lib/catalog/availability';
import { buildListingMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildListingMetadata({
  title: 'All Free Online Tools Directory',
  description: 'Search and discover all ToolVines tools across image, PDF, document, AI, calculators, developer tools, and utilities.',
  canonicalPath: '/tools',
  ogAlt: 'All ToolVines tools',
});

const groups = categories
  .map((category) => ({
    category,
    tools: tools
      .filter((tool) => tool.categoryId === category.id && isToolAccessible(tool))
      .sort((a, b) => a.name.localeCompare(b.name, 'en')),
  }))
  .filter((group) => group.tools.length > 0);

export default function ToolsPage() {
  return (
    <main className="min-h-screen">
      <ToolsPageClient />
      <section aria-labelledby="all-tools-heading" className="tv-defer mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <h2 id="all-tools-heading" className="text-2xl font-bold text-slate-900 dark:text-white">
          Every tool by category
        </h2>
        {groups.map((group) => (
          <div key={group.category.id} className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              <Link href={`/categories/${group.category.id}`} prefetch={false} className="hover:underline">
                {group.category.name}
              </Link>{' '}
              <span className="font-normal text-slate-500">({group.tools.length})</span>
            </h3>
            <ul className="mt-3 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
              {group.tools.map((tool) => (
                <li key={tool.id}>
                  <Link
                    href={`/tools/${tool.id}`}
                    prefetch={false}
                    className="block py-2 text-sm text-indigo-800 hover:underline dark:text-indigo-300"
                  >
                    {tool.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </main>
  );
}
