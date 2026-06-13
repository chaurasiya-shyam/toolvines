import type { MetadataRoute } from 'next';
import { getCanonicalToolRoutes, getCategoryRoutes, getPopularIntentRoutes } from '@/lib/seo-routes';
import { getSiteUrl } from '@/lib/site-url';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes = ['/', '/tools', '/categories', '/routes'];

  const routes = Array.from(new Set([
    ...staticRoutes,
    ...getCategoryRoutes(),
    ...getCanonicalToolRoutes(),
    ...getPopularIntentRoutes(),
  ]));

  return routes.map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: now,
    changeFrequency: 'weekly',
    priority: path === '/' ? 1 : 0.8,
  }));
}
