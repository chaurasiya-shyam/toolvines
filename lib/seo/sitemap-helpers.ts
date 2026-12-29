import type { MetadataRoute } from 'next';
import { tools, categories } from '@/lib/catalog';
import { isToolAccessible } from '@/lib/catalog/availability';
import { getSiteUrl } from '@/lib/site-url';
import { getPopularIntentRoutes, getCanonicalToolRoutes, getCategoryRoutes, compressImageTargetKbs } from '@/lib/seo-routes';
import type { ToolFamily } from '@/lib/catalog/types';
import { programmaticSeoPages } from '@/lib/catalog/programmatic-seo';
import retiredTools from '@/lib/catalog/retired-tools.json';

type SitemapEntry = MetadataRoute.Sitemap[number];

// Stable date — update this when deploying a significant content change.
// Using a fixed date prevents Google from thinking every page was modified
// on every crawl (which would be confusing and waste crawl budget).
const SITEMAP_LAST_BUILD_DATE = '2026-12-28';

export function formatLastMod(dateVal?: string | Date): string {
  if (!dateVal) return SITEMAP_LAST_BUILD_DATE;
  if (dateVal instanceof Date) {
    return dateVal.toISOString().split('T')[0];
  }
  if (typeof dateVal === 'string') {
    if (/^\d{4}-\d{2}-\d{2}/.test(dateVal)) {
      return dateVal.split('T')[0];
    }
    const parsed = new Date(dateVal);
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString().split('T')[0];
    }
  }
  return SITEMAP_LAST_BUILD_DATE;
}

function getSubdomainSitemapUrl(subdomain: string, base: string): string {
  try {
    const url = new URL(base);
    const isLocal = url.hostname.includes('localhost') || url.hostname.includes('127.0.0.1');
    const portPart = url.port ? `:${url.port}` : '';
    if (isLocal) {
      return `${url.protocol}//${subdomain}.localhost${portPart}`;
    }
    return `${url.protocol}//${subdomain}.${url.host}`;
  } catch {
    return `https://${subdomain}.toolvines.com`;
  }
}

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
      url: tool.subdomainSlug === 'image-resizer' ? 'https://image-resizer.toolvines.com/' : `${base}/tools/${tool.id}`,
      lastModified: SITEMAP_LAST_BUILD_DATE,
      changeFrequency,
      priority: tool.featured ? Math.min(priority + 0.1, 1.0) : priority,
    }));
}

export function buildCategorySitemap(): SitemapEntry[] {
  const base = getSiteUrl();
  return categories.map((cat) => ({
    url: cat.subdomain ? `https://${cat.subdomain}.toolvines.com/` : `${base}/categories/${cat.id}`,
    lastModified: SITEMAP_LAST_BUILD_DATE,
    changeFrequency: 'weekly' as const,
    priority: 0.85,
  }));
}

export function buildEditorialSitemap(): SitemapEntry[] {
  const base = getSiteUrl();
  const staticRoutes: { path: string; priority: number; changeFrequency: SitemapEntry['changeFrequency'] }[] = [
    { path: '', priority: 1.0, changeFrequency: 'daily' },
    { path: '/hi', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/local-work', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/tools', priority: 0.9, changeFrequency: 'daily' },
    { path: '/categories', priority: 0.9, changeFrequency: 'weekly' },
    { path: '/about', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/faq', priority: 0.8, changeFrequency: 'monthly' },
    { path: '/blog', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/contact', priority: 0.6, changeFrequency: 'monthly' },
    { path: '/disclaimer', priority: 0.5, changeFrequency: 'monthly' },
    { path: '/privacy', priority: 0.5, changeFrequency: 'monthly' },
    { path: '/terms', priority: 0.5, changeFrequency: 'monthly' },
    { path: '/cookie-policy', priority: 0.5, changeFrequency: 'monthly' },
    { path: '/ai-usage-policy', priority: 0.5, changeFrequency: 'monthly' },
    { path: '/editorial-policy', priority: 0.5, changeFrequency: 'monthly' },
  ];

  const editorialEntries: SitemapEntry[] = staticRoutes.map((r) => ({
    url: `${base}${r.path}`,
    lastModified: SITEMAP_LAST_BUILD_DATE,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));

  // Blog posts are listed once, in /sitemaps/blog (served live so new posts appear at once).
  return editorialEntries;
}

/** Short addresses that redirect to the tool itself, such as /sip-calculator, do not belong in a sitemap. */
function redirectsElsewhere(path: string): boolean {
  const slug = path.slice(1);
  // Same rules as next.config.mjs and infra/edge/viewer-request.js.
  if (Object.hasOwn(retiredTools, slug) || /^(?:compress-)?image-to-\d+kb$/.test(slug)) return true;
  return tools.some((tool) => tool.id === slug && isToolAccessible(tool));
}

export function buildIntentPageSitemap(): SitemapEntry[] {
  const base = getSiteUrl();
  const programmaticRoutes = programmaticSeoPages.map((page) => `/${page.toolId}/${page.intent}`);
  const routes = [...new Set([...getPopularIntentRoutes(), ...programmaticRoutes])];
  return routes.filter((path) => !redirectsElsewhere(path)).map((path) => ({
    url: `${base}${path}`,
    lastModified: SITEMAP_LAST_BUILD_DATE,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));
}

/**
 * Generates high-priority sitemap entries for the /compress-image-to/[target] route family.
 * These are the primary SEO landing pages and deserve slightly higher priority than generic aliases.
 */
export function buildCompressImageSitemap(): SitemapEntry[] {
  const base = getSiteUrl();
  return (compressImageTargetKbs as readonly number[]).map((kb) => ({
    url: `${base}/compress-image-to/${kb}kb`,
    lastModified: SITEMAP_LAST_BUILD_DATE,
    changeFrequency: 'monthly' as const,
    priority: 0.75,
  }));
}

export function buildResizeImageSitemap(): SitemapEntry[] {
  const base = getSiteUrl();
  return (compressImageTargetKbs as readonly number[]).map((kb) => ({
    url: `${base}/resize-image-to/${kb}kb`,
    lastModified: SITEMAP_LAST_BUILD_DATE,
    changeFrequency: 'monthly' as const,
    priority: 0.75,
  }));
}

export function buildFormatSpecificSitemaps(): SitemapEntry[] {
  const base = getSiteUrl();
  const entries: SitemapEntry[] = [];
  
  (compressImageTargetKbs as readonly number[]).forEach((kb) => {
    entries.push({
      url: `${base}/compress-jpg-to/${kb}kb`,
      lastModified: SITEMAP_LAST_BUILD_DATE,
      changeFrequency: 'monthly' as const,
      priority: 0.70,
    });
    entries.push({
      url: `${base}/compress-png-to/${kb}kb`,
      lastModified: SITEMAP_LAST_BUILD_DATE,
      changeFrequency: 'monthly' as const,
      priority: 0.70,
    });
    entries.push({
      url: `${base}/compress-webp-to/${kb}kb`,
      lastModified: SITEMAP_LAST_BUILD_DATE,
      changeFrequency: 'monthly' as const,
      priority: 0.70,
    });
  });

  return entries;
}

export function sitemapResponse(entries: SitemapEntry[]): Response {
  const urls = entries
    .map(
      (e) =>
        `  <url>\n    <loc>${e.url}</loc>\n    <lastmod>${formatLastMod(e.lastModified)}</lastmod>\n    <changefreq>${e.changeFrequency ?? 'weekly'}</changefreq>\n    <priority>${e.priority ?? 0.8}</priority>\n  </url>`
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
