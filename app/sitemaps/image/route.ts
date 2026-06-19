import { buildToolFamilySitemap, sitemapResponse } from '@/lib/seo/sitemap-helpers';

/** /sitemaps/image — image family tools */
export const dynamic = 'force-static';
export const revalidate = 86400;

export function GET() {
  const entries = buildToolFamilySitemap({ family: 'image' }, { priority: 0.85 });
  return sitemapResponse(entries);
}
