import { buildToolFamilySitemap, sitemapResponse } from '@/lib/seo/sitemap-helpers';

/** /sitemaps/tools — all tools, highest priority */
export const dynamic = 'force-static';
export const revalidate = 86400;

export function GET() {
  const entries = buildToolFamilySitemap({}, { priority: 0.8 });
  return sitemapResponse(entries);
}
