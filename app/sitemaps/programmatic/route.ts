import { buildIntentPageSitemap, sitemapResponse } from '@/lib/seo/sitemap-helpers';

/** /sitemaps/programmatic — intent/landing pages (compress-jpg, image-to, resize-*) */
export const dynamic = 'force-static';
export const revalidate = 86400;

export function GET() {
  return sitemapResponse(buildIntentPageSitemap());
}
