import { buildToolFamilySitemap, sitemapResponse } from '@/lib/seo/sitemap-helpers';

/** /sitemaps/developer — developer tools family */
export const dynamic = 'force-static';
export const revalidate = 86400;

export function GET() {
  const entries = buildToolFamilySitemap({ family: 'developer' }, { priority: 0.8 });
  return sitemapResponse(entries);
}
