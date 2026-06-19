import { buildCategorySitemap, sitemapResponse } from '@/lib/seo/sitemap-helpers';

/** /sitemaps/categories — all category hub pages */
export const dynamic = 'force-static';
export const revalidate = 86400;

export function GET() {
  return sitemapResponse(buildCategorySitemap());
}
