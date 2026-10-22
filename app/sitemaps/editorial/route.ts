import { buildEditorialSitemap, sitemapResponse } from '@/lib/seo/sitemap-helpers';

/** /sitemaps/editorial — core pages, about, policies, blog posts */
export const dynamic = 'force-static';
export const revalidate = 86400;

export function GET() {
  return sitemapResponse(buildEditorialSitemap());
}

