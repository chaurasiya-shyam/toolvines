import { buildToolFamilySitemap, sitemapResponse } from '@/lib/seo/sitemap-helpers';

/** /sitemaps/calculators — calculator family tools */
export const dynamic = 'force-static';
export const revalidate = 86400;

export function GET() {
  const entries = buildToolFamilySitemap({ family: 'calculator' }, { priority: 0.85 });
  return sitemapResponse(entries);
}
