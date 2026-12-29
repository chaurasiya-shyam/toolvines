import type { Metadata } from 'next';
import { blogPosts } from '@/lib/blog-posts';
import type { BlogPostSummary } from '@/lib/blog/types';
import { DynamicBlogIndex } from '@/components/blog/DynamicBlogIndex';

export const metadata: Metadata = {
  title: 'ToolVines Blog — Technology, Guides & NeelStack Books',
  description:
    'Technology deep dives, cloud AI tutorials, free browser tool guides, and books published by NeelStack.',
  alternates: {
    canonical: '/blog',
  },
  openGraph: {
    title: 'ToolVines Blog — Technology, Guides & NeelStack Books',
    description:
      'Technology deep dives, cloud AI tutorials, free browser tool guides, and books published by NeelStack.',
    url: '/blog',
    type: 'website',
  },
};

export default function BlogPage() {
  const initialPosts: BlogPostSummary[] = blogPosts.map((post) => {
    const parsed = new Date(post.date);
    const iso = !Number.isNaN(parsed.getTime()) ? parsed.toISOString() : new Date().toISOString();
    return {
      slug: post.slug,
      title: post.title,
      excerpt: post.excerpt,
      date: post.date,
      publishedIso: iso,
      updatedAt: iso,
      author: post.author,
      readTime: post.readTime,
      category: post.category,
      tags: [],
      status: 'published',
      featured: false,
      featuredBookIds: [],
      relatedToolIds: [],
      isSeed: true,
    };
  });

  const blogJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'ToolVines Blog',
    url: 'https://toolvines.com/blog',
    description: 'Technology deep dives, browser tool guides, and NeelStack books.',
    publisher: {
      '@type': 'Organization',
      name: 'ToolVines',
      url: 'https://toolvines.com',
      logo: {
        '@type': 'ImageObject',
        url: 'https://toolvines.com/logo.png',
      },
    },
    blogPost: blogPosts.map((post) => ({
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.excerpt,
      url: `https://toolvines.com/blog/${post.slug}`,
      datePublished: new Date(post.date).toISOString(),
      author: {
        '@type': 'Person',
        name: post.author,
      },
    })),
  };

  return (
    <main className="min-h-screen bg-linear-to-b from-slate-50 via-white to-indigo-50/20 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/10 py-16 animate-fade-in">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogJsonLd) }}
      />
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 space-y-10">
        <header className="text-center max-w-2xl mx-auto space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
            Technology, Guides &amp; NeelStack Books
          </p>
          <h1 className="text-4xl font-black text-slate-900 dark:text-slate-100 tracking-tight sm:text-5xl">
            ToolVines Blog
          </h1>
          <p className="text-base text-slate-500 dark:text-slate-400 leading-relaxed">
            Deep dives into software engineering, cloud AI, productivity workflows, and books published by NeelStack.
          </p>
        </header>

        <DynamicBlogIndex initialPosts={initialPosts} />
      </div>
    </main>
  );
}
