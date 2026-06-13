import type { Metadata } from 'next';
import { ToolsPageClient } from '@/components/tools-page-client';
import { categories } from '@/lib/mock-data';

export const metadata: Metadata = {
  title: 'All Tools',
  description: 'Search and discover all ToolVines tools across image, PDF, document, AI, calculators, and utilities.',
  alternates: {
    canonical: '/tools',
  },
  openGraph: {
    title: 'All Tools',
    description: 'Search and discover all ToolVines tools across image, PDF, document, AI, calculators, and utilities.',
    url: '/tools',
    type: 'website',
  },
  twitter: {
    title: 'All Tools',
    description: 'Search and discover all ToolVines tools across image, PDF, document, AI, calculators, and utilities.',
  },
};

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
