import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ToolsPageClient } from '@/components/tools-page-client';
import { buildListingMetadata } from '@/lib/seo/metadata';

export const metadata: Metadata = buildListingMetadata({
  title: 'All Free Online Tools Directory | ToolVines',
  description: 'Search and discover all ToolVines tools across image, PDF, document, AI, calculators, developer tools, and utilities.',
  canonicalPath: '/tools',
  ogAlt: 'All ToolVines tools',
});

export default function ToolsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen py-10 text-center text-sm text-slate-500">Loading tools list...</div>}>
      <ToolsPageClient />
    </Suspense>
  );
}
