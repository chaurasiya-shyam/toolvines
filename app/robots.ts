import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/site-url';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/admin/', '/dashboard/', '/auth/'],
      },
      {
        // Block OpenAI crawler from training on ToolVines content
        userAgent: 'GPTBot',
        disallow: '/',
      },
      {
        // Block Common Crawl used by many AI training pipelines
        userAgent: 'CCBot',
        disallow: '/',
      },
      {
        // Block Google Extended — AI training via Google products
        userAgent: 'Google-Extended',
        disallow: '/',
      },
    ],
    host: baseUrl,
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
