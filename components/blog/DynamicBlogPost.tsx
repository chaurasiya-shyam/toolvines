'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { AdSlot } from '@/components/ads/AdSlot';
import { BookPromoCard } from '@/components/blog/BookPromoCard';
import { resolveShortcodesInHtml } from '@/lib/blog/cards';
import { displayDate, wasUpdated } from '@/lib/blog/dates';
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
      <Link
        href="/blog"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-700 dark:text-slate-400 dark:hover:text-indigo-400 w-fit"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Blog
      </Link>

      <header className="space-y-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-indigo-700 dark:text-indigo-400">{post.category}</span>
          {post.tags?.slice(0, 4).map((tag) => (
            <span key={tag} className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-sm text-slate-600 dark:text-slate-300">
              #{tag}
            </span>
          ))}
        </div>
        <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight sm:text-4xl leading-tight">
          {post.title}
        </h1>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
          <span>By {post.author}</span>
          <span>· {post.date}</span>
          {wasUpdated(post) && <span>· Updated {displayDate(post.updatedAt)}</span>}
          <span>· {post.readTime}</span>
        </p>
        {post.coverImageUrl && (
          <img
            src={post.coverImageUrl}
            alt={post.title}
            className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 max-h-80 object-cover mt-4"
          />
        )}
      </header>

      <article className="text-slate-700 dark:text-slate-300 leading-relaxed text-base sm:text-[17px] sm:leading-8 space-y-5 bg-white dark:bg-slate-900 p-5 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs">
        <div
          dangerouslySetInnerHTML={{ __html: resolveShortcodesInHtml(post.content, books) }}
          className="space-y-4"
        />
      </article>

      {promoBooks.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Books by NeelStack
          </h2>
          <div className="space-y-4">
            {promoBooks.map((book) => (
              <BookPromoCard key={book.id} book={book} />
            ))}
          </div>
        </section>
      )}

      {relatedTools.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Tools for this</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {relatedTools.map((tool) => (
              <Link
                key={tool.id}
                href={`/tools/${tool.id}`}
                className="group block rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-indigo-400 transition"
              >
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-700 dark:group-hover:text-indigo-400">
                  {tool.name}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-2">{tool.description}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <AdSlot placement="blog-bottom" />

      {(post.authorBio || post.guest) && (
        <section className="border-t border-slate-200 dark:border-slate-800 pt-6 space-y-1">
          <p className="text-base font-bold text-slate-900 dark:text-white">
            {post.author}
            {post.authorRole && <span className="font-normal">, {post.authorRole}</span>}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {post.authorBio || 'Guest post. The views are the author’s own.'}
          </p>
        </section>
      )}
    </div>
  );
}
