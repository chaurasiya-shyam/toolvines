import { getSiteUrl } from '@/lib/site-url';

export const dynamic = 'force-static';
export const revalidate = 86400; // Cache index for 24h

export function GET() {
  const base = getSiteUrl();
  
  const sitemaps = [
    '/sitemaps/categories',
    '/sitemaps/tools',
    '/sitemaps/pdf',
    '/sitemaps/image',
    '/sitemaps/developer',
    '/sitemaps/calculators',
    '/sitemaps/finance',
    '/sitemaps/programmatic'
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemaps
  .map(
    (path) => `  <sitemap>
    <loc>${base}${path}</loc>
    <lastmod>${new Date().toISOString().split('T')[0]}</lastmod>
  </sitemap>`
  )
  .join('\n')}
</sitemapindex>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=86400, stale-while-revalidate=3600',
    },
  });
}
