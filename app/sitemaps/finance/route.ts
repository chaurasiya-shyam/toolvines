import { buildToolFamilySitemap, sitemapResponse } from '@/lib/seo/sitemap-helpers';

/** /sitemaps/finance — finance calculators (categoryId: finance-calculators) */
export const dynamic = 'force-static';
export const revalidate = 86400;

export function GET() {
  const entries = buildToolFamilySitemap(
    { categoryId: 'finance-calculators' },
    { priority: 0.87 }
  );
  return sitemapResponse(entries);
}
