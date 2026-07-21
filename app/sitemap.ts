import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/site-url';
import { buildToolFamilySitemap, buildCategorySitemap, buildIntentPageSitemap, buildCompressImageSitemap, buildResizeImageSitemap, buildFormatSpecificSitemaps } from '@/lib/seo/sitemap-helpers';
import { blogPosts } from '@/lib/blog-posts';

/**
 * Main Sitemap — points Google to all static pages, tool categories, specific tools, and popular search intents.
 * Aggregating these ensures Google re-crawling discovers all 500+ URLs directly.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${base}/`,           lastModified: new Date(), changeFrequency: 'weekly',  priority: 1.0 },
    { url: `${base}/tools`,      lastModified: new Date(), changeFrequency: 'weekly',  priority: 0.9 },
    { url: `${base}/categories`, lastModified: new Date(), changeFrequency: 'weekly',  priority: 0.9 },
    { url: `${base}/about`,      lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
    { url: `${base}/team`,       lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
    { url: `${base}/contact`,    lastModified: new Date(), changeFrequency: 'monthly', priority: 0.6 },
    { url: `${base}/privacy`,    lastModified: new Date(), changeFrequency: 'yearly',  priority: 0.4 },
    { url: `${base}/terms`,      lastModified: new Date(), changeFrequency: 'yearly',  priority: 0.4 },
    { url: `${base}/disclaimer`, lastModified: new Date(), changeFrequency: 'yearly',  priority: 0.4 },
    { url: `${base}/cookie-policy`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.4 },
    { url: `${base}/editorial-policy`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.4 },
    { url: `${base}/ai-usage-policy`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.4 },
    { url: `${base}/faq`,        lastModified: new Date(), changeFrequency: 'weekly',  priority: 0.5 },
    { url: `${base}/blog`,       lastModified: new Date(), changeFrequency: 'weekly',  priority: 0.6 },
  ];

  const blogArticlePages: MetadataRoute.Sitemap = blogPosts.map((post) => ({
    url: `${base}/blog/${post.slug}`,
    lastModified: new Date(),
    changeFrequency: 'monthly',
    priority: 0.5,
  }));

  const categoryPages = buildCategorySitemap();
  const toolPages = buildToolFamilySitemap({}, { priority: 0.8, changeFrequency: 'weekly' });
  const intentPages = buildIntentPageSitemap();
  const compressImagePages = buildCompressImageSitemap();
  const resizeImagePages = buildResizeImageSitemap();
  const formatSpecificPages = buildFormatSpecificSitemaps();

  return [
    ...staticPages,
    ...blogArticlePages,
    ...categoryPages,
    ...toolPages,
    ...intentPages,
    ...compressImagePages,
    ...resizeImagePages,
    ...formatSpecificPages,
  ];
}

