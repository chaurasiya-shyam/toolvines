import type { MetadataRoute } from 'next';
import { getCanonicalToolRoutes, getCategoryRoutes, getPopularIntentRoutes } from '@/lib/seo-routes';
import { getSiteUrl } from '@/lib/site-url';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();

  const staticRoutes = ['/', '/tools', '/categories', '/about', '/contact', '/privacy', '/terms'];

  const routes = Array.from(new Set([
    ...staticRoutes,
    ...getCategoryRoutes(),
    ...getCanonicalToolRoutes(),
    ...getPopularIntentRoutes(),
  ]));

  return routes.map((path) => {
    const isHome = path === '/';
    const isLegal = path === '/privacy' || path === '/terms';
    const isContact = path === '/contact';
    const isTool = path.startsWith('/tools/');
    const isCategory = path.startsWith('/categories/');
    const isLanding =
      path.startsWith('/image-to/') ||
      path.startsWith('/compress-') ||
      path.startsWith('/resize-') ||
      /^\/[a-z]+-to-[a-z]+$/.test(path);

    let changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] = 'weekly';
    if (isLegal) {
      changeFrequency = 'yearly';
    } else if (isHome || isTool || isCategory || isLanding) {
      changeFrequency = 'weekly';
    } else if (isContact) {
      changeFrequency = 'monthly';
    }

    let priority = 0.7;
    if (isHome) {
      priority = 1;
    } else if (path === '/tools' || path === '/categories') {
      priority = 0.9;
    } else if (isTool || isCategory || isLanding) {
      priority = 0.8;
    } else if (isContact || isLegal) {
      priority = 0.6;
    }

    return {
      url: `${baseUrl}${path}`,
      changeFrequency,
      priority,
    };
  });
}
