import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DynamicBlogPost } from '@/components/blog/DynamicBlogPost';
import { blogPosts, getPostBySlug } from '@/lib/blog-posts';
import { displayDate } from '@/lib/blog/dates';
import type { BlogPostRecord } from '@/lib/blog/types';
import { getRelevantToolsForPost } from '@/lib/catalog/helpers';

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

  const ogImageUrl = '/og-image.png';

  return {
    // absolute: the layout template would otherwise make it "| ToolVines Blog | ToolVines".
    title: { absolute: `${post.title} | ToolVines Blog` },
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
  const parsed = new Date(post.date);
  const iso = !Number.isNaN(parsed.getTime()) ? parsed.toISOString() : new Date().toISOString();

  const modified = post.updated ? new Date(post.updated).toISOString() : iso;

  const initialRecord: BlogPostRecord = {
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    date: displayDate(post.date),
    publishedIso: iso,
    updatedAt: modified,
    author: post.author,
    readTime: post.readTime,
    category: post.category,
    tags: [],
    contentFormat: 'html',
    rawContent: post.content,
    content: post.content,
    status: 'published',
    featured: false,
    featuredBookIds: [],
    relatedToolIds: [],
    isSeed: true,
  };

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    datePublished: iso,
    dateModified: modified,
    // A team byline is an organization, not a person (Google's author markup guidance).
    author: /team$/i.test(post.author ?? '')
      ? { '@type': 'Organization', name: post.author, url: 'https://toolvines.com/team' }
      : { '@type': 'Person', name: post.author, url: 'https://toolvines.com/team' },
    publisher: {
      '@type': 'Organization',
      name: 'ToolVines',
      url: 'https://toolvines.com',
      logo: {
        '@type': 'ImageObject',
        url: 'https://toolvines.com/logo.png',
      },
    },
    url: `https://toolvines.com/blog/${slug}`,
    image: 'https://toolvines.com/og-image.png',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `https://toolvines.com/blog/${slug}`,
    },
  };

  return (
    <main className="min-h-screen bg-linear-to-b from-slate-50 via-white to-indigo-50/20 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/10 py-12 sm:py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <DynamicBlogPost initialPost={initialRecord} initialTools={relevantTools} />
    </main>
  );
}
