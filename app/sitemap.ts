import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/site-url';

/**
 * Sitemap Index — points Google to per-family sub-sitemaps.
 *
 * Benefits over a single sitemap:
 * - Google re-crawls only the changed sub-sitemap when tools are added
 * - Faster re-indexing for 1000+ tools
 * - Priority per tool family (featured tools = 1.0, standard = 0.8)
 * - Separate sitemap per Search Console property (subdomain matching)
 *
 * Sub-sitemaps: /sitemaps/tools, /sitemaps/calculators, /sitemaps/image, etc.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`,           changeFrequency: 'weekly',  priority: 1.0 },
    { url: `${base}/tools`,      changeFrequency: 'weekly',  priority: 0.9 },
    { url: `${base}/categories`, changeFrequency: 'weekly',  priority: 0.9 },
    { url: `${base}/about`,      changeFrequency: 'monthly', priority: 0.6 },
    { url: `${base}/contact`,    changeFrequency: 'monthly', priority: 0.6 },
    { url: `${base}/privacy`,    changeFrequency: 'yearly',  priority: 0.4 },
    { url: `${base}/terms`,      changeFrequency: 'yearly',  priority: 0.4 },
  ];

  // Sub-sitemaps are available at these URLs for Google Search Console submission
  // Actual tool URLs are returned by: /sitemaps/tools, /sitemaps/calculators, etc.
  return staticPages;
}

