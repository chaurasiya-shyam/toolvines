'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { BookPromoCard } from '@/components/blog/BookPromoCard';
import type { BlogPostSummary, NeelStackBook } from '@/lib/blog/types';

interface DynamicBlogIndexProps {
  initialPosts: BlogPostSummary[];
}

export function DynamicBlogIndex({ initialPosts }: DynamicBlogIndexProps) {
  const [posts, setPosts] = useState<BlogPostSummary[]>(initialPosts);
  const [books, setBooks] = useState<NeelStackBook[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    if (typeof window === 'undefined' || !window.location?.protocol?.startsWith('http')) {
      return;
    }
    const ctrl = new AbortController();
    fetch('/api/blog/posts', { signal: ctrl.signal, cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as {
          ok?: boolean;
          posts?: BlogPostSummary[];
          books?: NeelStackBook[];
        };
        if (data?.ok && Array.isArray(data.posts)) {
          setPosts(data.posts);
        }
        if (data?.ok && Array.isArray(data.books)) {
          setBooks(data.books);
        }
      })
      .catch(() => {
        // Keep static initial posts smoothly on offline/abort
      });
    return () => ctrl.abort();
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(posts.map((p) => p.category))).sort(),
    [posts],
  );

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      const catMatch =
        selectedCategory === 'all' ||
        post.category.toLowerCase() === selectedCategory.toLowerCase();
      if (!catMatch) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        (post.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [posts, selectedCategory, searchQuery]);

  return (
    <div className="space-y-10">
      {books.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Books by NeelStack
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {books.map((book) => (
              <BookPromoCard key={book.id} book={book} />
            ))}
          </div>
        </section>
      )}

      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
              }`}
            >
              All ({posts.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-indigo-400'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search blog articles"
              placeholder="Search articles"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2.5 text-base sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {filteredPosts.length === 0 ? (
          <p className="text-center text-sm text-slate-500 py-10 dark:text-slate-400">
            Nothing found. Try another word.
          </p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {filteredPosts.map((post) => (
              <article
                key={post.slug}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xs hover:border-indigo-300 dark:hover:border-slate-700 transition-all duration-300 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  {post.coverImageUrl && (
                    <a href={`/blog/${post.slug}`}>
                      <img
                        src={post.coverImageUrl}
                        alt={post.title}
                        loading="lazy"
                        className="w-full h-44 rounded-2xl object-cover border border-slate-100 dark:border-slate-800 mb-3"
                      />
                    </a>
                  )}
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
                    <span className="font-semibold text-indigo-700 dark:text-indigo-400">{post.category}</span>
                    <span>{post.date}</span>
                    <span>{post.readTime}</span>
                  </p>
                  <h2 className="text-xl font-bold leading-snug text-slate-900 dark:text-slate-100 tracking-tight">
                    <a
                      href={`/blog/${post.slug}`}
                      className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                    >
                      {post.title}
                    </a>
                  </h2>
                  <p className="text-base leading-relaxed text-slate-600 dark:text-slate-400">
                    {post.excerpt}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        Have something useful to share?{' '}
        <Link href="/write-for-us" className="font-semibold text-indigo-700 dark:text-indigo-400 underline underline-offset-2">
          Write for this blog
        </Link>
        .
      </p>
    </div>
  );
}
