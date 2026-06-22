import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/site-url';
import { buildToolFamilySitemap, buildCategorySitemap, buildIntentPageSitemap } from '@/lib/seo/sitemap-helpers';
import { blogPosts } from '@/lib/blog-posts';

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
    { url: `${base}/team`,       changeFrequency: 'monthly', priority: 0.6 },
    { url: `${base}/contact`,    changeFrequency: 'monthly', priority: 0.6 },
    { url: `${base}/privacy`,    changeFrequency: 'yearly',  priority: 0.4 },
    { url: `${base}/terms`,      changeFrequency: 'yearly',  priority: 0.4 },
    { url: `${base}/disclaimer`, changeFrequency: 'yearly',  priority: 0.4 },
    { url: `${base}/cookie-policy`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${base}/editorial-policy`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${base}/ai-usage-policy`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${base}/changelog`,  changeFrequency: 'weekly',  priority: 0.5 },
    { url: `${base}/faq`,        changeFrequency: 'weekly',  priority: 0.5 },
    { url: `${base}/blog`,       changeFrequency: 'weekly',  priority: 0.6 },
  ];

  const blogArticlePages: MetadataRoute.Sitemap = blogPosts.map((post) => ({
    url: `${base}/blog/${post.slug}`,
    changeFrequency: 'monthly',
    priority: 0.5,
  }));

  const categoryPages = buildCategorySitemap();
  const toolPages = buildToolFamilySitemap({}, { priority: 0.8, changeFrequency: 'weekly' });
  const intentPages = buildIntentPageSitemap();

  return [
    ...staticPages,
    ...blogArticlePages,
    ...categoryPages,
    ...toolPages,
    ...intentPages,
  ];
}

