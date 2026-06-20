import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/site-url';
import { buildToolFamilySitemap, buildCategorySitemap, buildIntentPageSitemap } from '@/lib/seo/sitemap-helpers';

/**
 * Main Sitemap — points Google to all static pages, tool categories, specific tools, and popular search intents.
 * Aggregating these ensures Google re-crawling discovers all 500+ URLs directly.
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

  const categoryPages = buildCategorySitemap();
  const toolPages = buildToolFamilySitemap({}, { priority: 0.8, changeFrequency: 'weekly' });
  const intentPages = buildIntentPageSitemap();

  return [
    ...staticPages,
    ...categoryPages,
    ...toolPages,
    ...intentPages,
  ];
}

