import { blogPosts } from '@/lib/blog-posts';
import { formatLastMod, sitemapResponse } from '@/lib/seo/sitemap-helpers';

export const dynamic = 'force-static';
export const revalidate = 86400;

export function GET() {
  return sitemapResponse([
    {
      url: 'https://toolvines.com/blog',
      lastModified: formatLastMod(blogPosts.map((post) => post.updated ?? post.date).sort().at(-1)),
      changeFrequency: 'daily',
      priority: 0.85,
    },
    ...blogPosts.map((post) => ({
      url: `https://toolvines.com/blog/${post.slug}`,
      lastModified: formatLastMod(post.updated ?? post.date),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  ]);
}
