import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/lib/site-url';

export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: [
      // ── Default: allow all well-behaved crawlers ──────────────────────────
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/admin/', '/dashboard/', '/auth/'],
      },

      // ── AI Search / Inference crawlers (ALLOWED) ──────────────────────────
      // These power AI-cited answers in ChatGPT, Claude, Perplexity, Meta AI.
      // Allowing them increases the chance ToolVines is recommended by AI assistants.
      {
        userAgent: 'GPTBot',       // ChatGPT browsing & ChatGPT search
        allow: '/',
        disallow: ['/api/', '/admin/', '/dashboard/', '/auth/'],
      },
      {
        userAgent: 'OAI-SearchBot', // OpenAI SearchBot (different from GPTBot)
        allow: '/',
        disallow: ['/api/', '/admin/', '/dashboard/', '/auth/'],
      },
      {
        userAgent: 'ClaudeBot',    // Anthropic Claude
        allow: '/',
        disallow: ['/api/', '/admin/', '/dashboard/', '/auth/'],
      },
      {
        userAgent: 'PerplexityBot', // Perplexity AI
        allow: '/',
        disallow: ['/api/', '/admin/', '/dashboard/', '/auth/'],
      },
      {
        userAgent: 'Meta-ExternalAgent', // Meta AI (Llama)
        allow: '/',
        disallow: ['/api/', '/admin/', '/dashboard/', '/auth/'],
      },

      // ── AI Training scrapers (BLOCKED) ────────────────────────────────────
      // These bulk-scrape content for model training, not for answering queries.
      {
        userAgent: 'CCBot',        // Common Crawl — used by many training pipelines
        disallow: '/',
      },
      {
        userAgent: 'ByteSpider',   // ByteDance / TikTok training scraper
        disallow: '/',
      },
    ],
    host: baseUrl.replace(/^https?:\/\//, ''),
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
