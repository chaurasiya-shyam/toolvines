import type { Metadata } from 'next';
import Link from 'next/link';
import { Calendar, User, ArrowRight } from 'lucide-react';
import { getSiteUrl } from '@/lib/site-url';
import { blogPosts } from '@/lib/blog-posts';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  title: 'ToolVines Blog — PDF, Image & Productivity Guides',
  description: 'Free guides on merging PDFs, compressing images, converting files, and using online tools — no account, no watermarks, browser-based.',
  alternates: {
    canonical: '/blog',
  },
  openGraph: {
    title: 'ToolVines Blog — PDF, Image & Productivity Guides',
    description: 'Free guides on merging PDFs, compressing images, converting files, and using online tools — no account, no watermarks, browser-based.',
    url: '/blog',
    type: 'website',
  },
};

export default function BlogPage() {
  const blogJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'ToolVines Blog',
    url: 'https://www.toolvines.com/blog',
    description: 'Free guides on merging PDFs, compressing images, converting files, and using online tools.',
    publisher: {
      '@type': 'Organization',
      name: 'ToolVines',
      url: 'https://www.toolvines.com',
      logo: {
        '@type': 'ImageObject',
        url: 'https://www.toolvines.com/logo.png',
      },
    },
    blogPost: blogPosts.map((post) => ({
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.excerpt,
      url: `https://www.toolvines.com/blog/${post.slug}`,
      datePublished: new Date(post.date).toISOString(),
      author: {
        '@type': 'Person',
        name: post.author,
      },
    })),
  };

  return (
    <main className="min-h-screen bg-linear-to-b from-slate-50 via-white to-indigo-50/20 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/10 py-16 animate-fade-in">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(blogJsonLd) }} />
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* Header */}
        <header className="text-center max-w-2xl mx-auto space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">Guides &amp; Tutorials</p>
          <h1 className="text-4xl font-black text-slate-900 dark:text-slate-100 tracking-tight sm:text-5xl">ToolVines Blog</h1>
          <p className="text-base text-slate-500 dark:text-slate-400 leading-relaxed">
            Step-by-step guides for merging PDFs, compressing images, converting files, and getting more out of free online tools.
          </p>
        </header>

        {/* Blog Post List */}
        <section className="space-y-6">
          {blogPosts.map((post) => (
            <article
              key={post.slug}
              className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-2xs hover:border-indigo-200 dark:hover:border-slate-700 transition-all duration-300 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3.5">
                <div className="flex flex-wrap items-center gap-3 text-[10px] sm:text-xs">
                  <span className="font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 px-2.5 py-0.5 rounded-full uppercase tracking-wider">{post.category}</span>
                  <span className="text-slate-400 dark:text-slate-500 font-bold flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {post.date}</span>
                  <span className="text-slate-400 dark:text-slate-500 font-bold flex items-center gap-1"><User className="h-3.5 w-3.5" /> {post.author}</span>
                  <span className="text-slate-500 dark:text-slate-400 font-semibold bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">{post.readTime}</span>
                </div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                  <Link href={`/blog/${post.slug}`} className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                    {post.title}
                  </Link>
                </h2>
                <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {post.excerpt}
                </p>
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <Link
                  href={`/blog/${post.slug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-350 transition-colors"
                >
                  Read full article <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </article>
          ))}
        </section>

      </div>
    </main>
  );
}
