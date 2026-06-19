import { buildToolFamilySitemap, sitemapResponse } from '@/lib/seo/sitemap-helpers';

/** /sitemaps/pdf — PDF family tools */
export const dynamic = 'force-static';
export const revalidate = 86400;

export function GET() {
  const entries = buildToolFamilySitemap({ family: 'pdf' }, { priority: 0.82 });
  return sitemapResponse(entries);
}
