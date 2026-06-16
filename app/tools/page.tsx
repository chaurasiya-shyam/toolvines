import type { Metadata } from 'next';
import { ToolsPageClient } from '@/components/tools-page-client';
import { categories } from '@/lib/catalog';
import { buildListingMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildListingMetadata({
  title: 'All Tools',
  description: 'Search and discover all ToolVines tools across image, PDF, document, AI, calculators, developer tools, and utilities.',
  canonicalPath: '/tools',
  ogAlt: 'All ToolVines tools',
});

export default async function ToolsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const queryValue = resolvedSearchParams?.query;
  const categoryValue = resolvedSearchParams?.category;

  const initialQuery = typeof queryValue === 'string' ? queryValue : Array.isArray(queryValue) ? queryValue[0] ?? '' : '';
  const requestedCategory = typeof categoryValue === 'string' ? categoryValue : Array.isArray(categoryValue) ? categoryValue[0] ?? 'all' : 'all';
  const initialCategory = categories.some((category) => category.id === requestedCategory) ? requestedCategory : 'all';

  return <ToolsPageClient initialQuery={initialQuery} initialCategory={initialCategory} />;
}
