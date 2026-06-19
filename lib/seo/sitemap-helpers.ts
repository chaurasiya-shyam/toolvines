import type { MetadataRoute } from 'next';
import { tools, categories } from '@/lib/catalog';
import { getSiteUrl } from '@/lib/site-url';
import { getPopularIntentRoutes, getCanonicalToolRoutes, getCategoryRoutes } from '@/lib/seo-routes';
import type { ToolFamily } from '@/lib/catalog/types';

type SitemapEntry = MetadataRoute.Sitemap[number];

/**
 * Shared helper: build sitemap entries for tools filtered by family or category.
 * Returns XML Response for use in Next.js route handlers.
 */
export function buildToolFamilySitemap(
  filter: { family?: ToolFamily; categoryId?: string },
  opts?: { priority?: number; changeFrequency?: SitemapEntry['changeFrequency'] }
): SitemapEntry[] {
  const base = getSiteUrl();
  const { priority = 0.8, changeFrequency = 'weekly' } = opts ?? {};

  return tools
    .filter((tool) => {
      if (tool.available === false || tool.hidden === true) return false;
      if (filter.family && tool.family !== filter.family) return false;
      if (filter.categoryId && tool.categoryId !== filter.categoryId) return false;
      return true;
    })
    .map((tool) => ({
      url: `${base}/tools/${tool.id}`,
      changeFrequency,
      priority: tool.featured ? Math.min(priority + 0.1, 1.0) : priority,
    }));
}

export function buildCategorySitemap(): SitemapEntry[] {
  const base = getSiteUrl();
  return categories.map((cat) => ({
    url: `${base}/categories/${cat.id}`,
    changeFrequency: 'weekly' as const,
    priority: 0.85,
  }));
}

export function buildIntentPageSitemap(): SitemapEntry[] {
  const base = getSiteUrl();
  return getPopularIntentRoutes().map((path) => ({
    url: `${base}${path}`,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));
}

export function sitemapResponse(entries: SitemapEntry[]): Response {
  const urls = entries
    .map(
      (e) =>
        `  <url>\n    <loc>${e.url}</loc>\n    <changefreq>${e.changeFrequency ?? 'weekly'}</changefreq>\n    <priority>${e.priority ?? 0.8}</priority>\n  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=86400, stale-while-revalidate=3600',
    },
  });
}
