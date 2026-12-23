'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Calendar, Clock, Heart, ShieldCheck, Sparkles, User } from 'lucide-react';
import { AdSlot } from '@/components/ads/AdSlot';
import { BookPromoCard } from '@/components/blog/BookPromoCard';
import { resolveShortcodesInHtml } from '@/lib/blog/cards';
import type { BlogPostRecord, NeelStackBook } from '@/lib/blog/types';
import type { Tool } from '@/lib/catalog/types';

interface DynamicBlogPostProps {
  initialPost: BlogPostRecord;
  initialTools: Tool[];
}

export function DynamicBlogPost({ initialPost, initialTools }: DynamicBlogPostProps) {
  const [post, setPost] = useState<BlogPostRecord>(initialPost);
  const [books, setBooks] = useState<NeelStackBook[]>([]);
  const [relatedTools, setRelatedTools] = useState<Tool[]>(initialTools);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.location?.protocol?.startsWith('http')) {
      return;
    }
    const ctrl = new AbortController();
    fetch(`/api/blog/posts/${encodeURIComponent(initialPost.slug)}`, {
      signal: ctrl.signal,
      cache: 'no-store',
    })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as {
          ok?: boolean;
          post?: BlogPostRecord;
          books?: NeelStackBook[];
          relatedTools?: Tool[];
        };
        if (data?.ok && data.post) setPost(data.post);
        if (data?.ok && Array.isArray(data.books)) setBooks(data.books);
        if (data?.ok && Array.isArray(data.relatedTools)) setRelatedTools(data.relatedTools);
      })
      .catch(() => {
        // Keep initial static content gracefully
      });
    return () => ctrl.abort();
  }, [initialPost.slug]);

  const promoBooks =
    post.featuredBookIds && post.featuredBookIds.length > 0
      ? post.featuredBookIds
          .map((id) => books.find((b) => b.id === id))
          .filter((b): b is NeelStackBook => Boolean(b))
      : books.filter((b) => b.featuredGlobally).slice(0, 2);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8 space-y-8">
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
          <span className="text-slate-500 dark:text-slate-400 truncate max-w-64 sm:max-w-xs">
            {post.title}
          </span>
        </nav>
      </div>

      <header className="space-y-4 border-b border-slate-200 dark:border-slate-800 pb-6 sm:pb-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-block font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900 px-2.5 py-0.5 rounded-full text-xs uppercase tracking-wider">
            {post.category}
          </span>
          {post.tags?.slice(0, 4).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300"
            >
              #{tag}
            </span>
          ))}
        </div>

        <h1 className="text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight sm:text-4xl leading-tight">
          {post.title}
        </h1>

        <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-500 dark:text-slate-400 pt-1">
          <span className="flex items-center gap-1">
            <Calendar className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {post.date}
          </span>
          <span className="flex items-center gap-1">
            <User className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {post.author}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="h-4 w-4 text-slate-400 dark:text-slate-500" /> {post.readTime}
          </span>
        </div>

        {post.coverImageUrl && (
          <img
            src={post.coverImageUrl}
            alt={post.title}
            className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 max-h-80 object-cover mt-4"
          />
        )}
      </header>

      <article className="text-slate-700 dark:text-slate-300 leading-relaxed text-sm sm:text-base space-y-5 bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xs">
        <div
          dangerouslySetInnerHTML={{ __html: resolveShortcodesInHtml(post.content, books) }}
          className="space-y-4"
        />
      </article>

      {promoBooks.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Featured NeelStack Books
          </h2>
          <div className="space-y-4">
            {promoBooks.map((book) => (
              <BookPromoCard key={book.id} book={book} />
            ))}
          </div>
        </section>
      )}

      {relatedTools.length > 0 && (
        <section className="rounded-3xl border border-indigo-100 dark:border-indigo-900/60 bg-gradient-to-br from-indigo-50/20 to-white dark:from-indigo-950/10 dark:to-slate-900 p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-xs font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider">
              Recommended Interactive Tools
            </h3>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {relatedTools.map((tool) => (
              <Link
                key={tool.id}
                href={`/tools/${tool.id}`}
                className="group block rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-2xs transition"
              >
                <span className="text-2xl mb-1.5 block">{tool.icon}</span>
                <h4 className="font-bold text-xs text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 transition">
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

      <AdSlot placement="blog-bottom" />

      <section className="grid gap-6 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3 shadow-2xs text-slate-800 dark:text-slate-200">
          <h3 className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 tracking-wider">
            About the Author
          </h3>
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 shrink-0 rounded-full bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 flex items-center justify-center font-black text-indigo-600 dark:text-indigo-400 text-sm">
              {post.author
                .split(' ')
                .map((n) => n[0])
                .join('')}
            </div>
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-black text-slate-900 dark:text-slate-100 leading-tight">
                {post.author}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold leading-tight">
                {post.authorRole ||
                  (post.author === 'Shyam Chaurasiya'
                    ? 'Founder & Lead Architect'
                    : 'Business & Editorial Planner')}
              </p>
              <p className="text-[10px] leading-relaxed text-slate-600 dark:text-slate-400 pt-0.5">
                Publishing technology deep dives, cloud guides, and NeelStack books for developers and creators.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-indigo-100 dark:border-indigo-900/60 bg-indigo-50/20 dark:bg-indigo-950/20 p-5 space-y-2.5 flex flex-col justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              <ShieldCheck className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>ToolVines Sandbox Guarantee</span>
            </div>
            <p className="text-[10px] leading-relaxed text-slate-600 dark:text-slate-400 font-medium">
              Personal files and calculations run cleanly inside local browser sandboxes under your control.
            </p>
          </div>
          <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400 dark:text-slate-500">
            <Heart className="h-3 w-3 text-red-500 fill-red-500" /> Powered by NeelStack Solutions
          </div>
        </div>
      </section>
    </div>
  );
}
