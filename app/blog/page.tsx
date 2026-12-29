import type { Metadata } from 'next';
import { blogPosts } from '@/lib/blog-posts';
import { displayDate } from '@/lib/blog/dates';
import type { BlogPostSummary } from '@/lib/blog/types';
import { DynamicBlogIndex } from '@/components/blog/DynamicBlogIndex';

export const metadata: Metadata = {
  title: 'ToolVines Blog: PDF, Photo and Privacy Guides',
  description:
    'Short, practical guides for PDFs, photos, privacy and code, with free tools to do each job.',
  alternates: {
    canonical: '/blog',
  },
  openGraph: {
    title: 'ToolVines Blog: PDF, Photo and Privacy Guides',
    description:
      'Short, practical guides for PDFs, photos, privacy and code, with free tools to do each job.',
    url: '/blog',
    type: 'website',
    images: ['/og-image.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ToolVines Blog: PDF, Photo and Privacy Guides',
    images: ['/og-image.png'],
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
      date: displayDate(post.date),
      publishedIso: iso,
      updatedAt: post.updated ? new Date(post.updated).toISOString() : iso,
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
    description: 'Short, practical guides for PDFs, photos, privacy and code.',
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
      dateModified: new Date(post.updated ?? post.date).toISOString(),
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
        <header className="max-w-2xl space-y-3">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight sm:text-4xl">Blog</h1>
          <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            Short, practical guides for PDFs, photos, privacy and code.
          </p>
        </header>

        <DynamicBlogIndex initialPosts={initialPosts} />
      </div>
    </main>
  );
}
