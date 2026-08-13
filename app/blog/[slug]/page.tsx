import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Calendar, User, Clock, ShieldCheck, Heart, Sparkles } from 'lucide-react';
import { getSiteUrl } from '@/lib/site-url';
import { blogPosts, getPostBySlug } from '@/lib/blog-posts';
import { getRelevantToolsForPost } from '@/lib/catalog/helpers';
import type { Tool } from '@/lib/catalog/types';

const SITE_URL = getSiteUrl();

interface Props {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateStaticParams() {
  return blogPosts.map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) {
    return {};
  }

  const ogImageUrl = `/api/og?title=${encodeURIComponent(post.title)}`;

  return {
    title: `${post.title} | ToolVines Blog`,
    description: post.excerpt,
    alternates: {
      canonical: `/blog/${slug}`,
    },
    openGraph: {
      title: `${post.title} | ToolVines Blog`,
      description: post.excerpt,
      url: `/blog/${slug}`,
      type: 'article',
      publishedTime: new Date(post.date).toISOString(),
      authors: [post.author],
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${post.title} | ToolVines Blog`,
      description: post.excerpt,
      images: [ogImageUrl],
    },
  };
}


export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const relevantTools = getRelevantToolsForPost(post);

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    datePublished: new Date(post.date).toISOString(),
    dateModified: new Date(post.date).toISOString(),
    author: {
      '@type': 'Person',
      name: post.author,
      url: 'https://www.toolvines.com/team',
    },
    publisher: {
      '@type': 'Organization',
      name: 'ToolVines',
      url: 'https://www.toolvines.com',
      logo: {
        '@type': 'ImageObject',
        url: 'https://www.toolvines.com/logo.png',
      },
    },
    url: `https://www.toolvines.com/blog/${slug}`,
    image: `https://www.toolvines.com/og-image.png`,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `https://www.toolvines.com/blog/${slug}`,
    },
  };

  return (
    <main className="min-h-screen bg-linear-to-b from-slate-50 via-white to-indigo-50/20 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/10 py-12 sm:py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8 space-y-8">


        {/* Navigation & Breadcrumbs */}
        <div className="flex flex-col gap-3">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 transition w-fit"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Blog
          </Link>

          <nav className="text-[10px] sm:text-xs font-bold text-slate-400 flex items-center gap-1.5">
            <Link href="/" className="hover:text-indigo-600 dark:hover:text-indigo-400">Home</Link>
            <span>/</span>
            <Link href="/blog" className="hover:text-indigo-600 dark:hover:text-indigo-400">Blog</Link>
            <span>/</span>
            <span className="text-slate-500 dark:text-slate-400 truncate max-w-64 sm:max-w-xs">{post.title}</span>
          </nav>
        </div>

        {/* Article Header */}
        <header className="space-y-4 border-b border-slate-200 dark:border-slate-800 pb-6 sm:pb-8">
          <span className="inline-block font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900 px-2.5 py-0.5 rounded-full text-xs uppercase tracking-wider">
            {post.category}
          </span>
          <h1 className="text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight sm:text-4xl leading-tight">
            {post.title}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-500 dark:text-slate-400 pt-1">
            <span className="flex items-center gap-1"><Calendar className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {post.date}</span>
            <span className="flex items-center gap-1"><User className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {post.author}</span>
            <span className="flex items-center gap-1"><Clock className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {post.readTime}</span>
          </div>
        </header>

        {/* Article Body */}
        <article className="text-slate-700 dark:text-slate-300 leading-relaxed text-sm sm:text-base space-y-5 bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xs">
          <div
            dangerouslySetInnerHTML={{ __html: post.content }}
            className="space-y-4"
          />
        </article>

        {/* Dynamic Contextual Tools Strip */}
        {relevantTools.length > 0 && (
          <section className="rounded-3xl border border-indigo-100 dark:border-indigo-900/60 bg-gradient-to-br from-indigo-50/20 to-white dark:from-indigo-950/10 dark:to-slate-900 p-6 space-y-4 shadow-xs">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-xs font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider">
                Recommended Interactive Tools
              </h3>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {relevantTools.map((tool: Tool) => (
                <Link
                  key={tool.id}
                  href={`/tools/${tool.id}`}
                  className="group block rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-2xs transition"
                >
                  <span className="text-2xl mb-1.5 block">{tool.icon}</span>
                  <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-450 transition">
                    {tool.name}
                  </h4>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2">
                    {tool.description}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Author Card & Legitimacy Guarantee */}
        <section className="grid gap-6 sm:grid-cols-2">
          {/* Author Details */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 shadow-2xs text-slate-800 dark:text-slate-200">
            <h3 className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">About the Author</h3>
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 shrink-0 rounded-full bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 flex items-center justify-center font-black text-indigo-600 dark:text-indigo-400 text-sm">
                {post.author.split(' ').map((n) => n[0]).join('')}
              </div>
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-black text-slate-900 dark:text-slate-100 leading-tight">{post.author}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold leading-tight">
                  {post.author === 'Shyam Chaurasiya' ? 'Lead Software Architect' : ' Business Planner'}
                </p>
                <p className="text-[10px] leading-relaxed text-slate-600 dark:text-slate-400 pt-0.5">
                  Contributing guides and security commits to simplify development and calculation workflows at ToolVines.
                </p>
              </div>
            </div>
          </div>

          {/* Privacy Guarantee Card */}
          <div className="rounded-2xl border border-indigo-100 dark:border-indigo-900/60 bg-indigo-50/20 dark:bg-indigo-950/20 p-5 space-y-2.5 flex flex-col justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                <ShieldCheck className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>ToolVines Sandbox Guarantee</span>
              </div>
              <p className="text-[10px] leading-relaxed text-slate-600 dark:text-slate-400 font-medium">
                We believe that personal calculations and files should not reside in remote databases. Every utility on our platform runs within browser sandboxes under your full control.
              </p>
            </div>
            <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400 dark:text-slate-500">
              <Heart className="h-3 w-3 text-red-500 fill-red-500" /> Powered by client-side APIs
            </div>
          </div>
        </section>

      </div>
    </main>
  );
}
