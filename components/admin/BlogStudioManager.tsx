'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Code,
  ExternalLink,
  Eye,
  FileEdit,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { BlogSubmissionsPanel } from '@/components/admin/BlogSubmissionsPanel';
import { BookPromoCard } from '@/components/blog/BookPromoCard';
import { resolveShortcodesInHtml } from '@/lib/blog/cards';
import {
  renderMarkdownToHtml,
  sanitizeBlogHtml,
  slugifyText,
} from '@/lib/blog/markdown';
import type {
  BlogContentFormat,
  BlogPostRecord,
  BlogPostStatus,
  BlogPostSummary,
  BookAccentColor,
  NeelStackBook,
} from '@/lib/blog/types';

interface ToolOption {
  id: string;
  name: string;
  category: string;
}

const BLOG_CATEGORY_PRESETS = [
  'Technology',
  'AI & Cloud',
  'NeelStack Books',
  'Developer Engineering',
  'Privacy & Security',
  'SEO & Growth',
  'Design & UX',
  'PDF & Document Tools',
  'Image Compression',
  'Finance & Calculators',
];

function emptyPostForm(): {
  isNew: boolean;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  author: string;
  authorRole: string;
  date: string;
  tagsText: string;
  contentFormat: BlogContentFormat;
  rawContent: string;
  coverImageUrl: string;
  seoTitle: string;
  seoDescription: string;
  status: BlogPostStatus;
  featured: boolean;
  featuredBookIds: string[];
  relatedToolIds: string[];
  isSeed: boolean;
  isOverridden: boolean;
  pingIndexNow: boolean;
} {
  return {
    isNew: true,
    slug: '',
    title: '',
    excerpt: '',
    category: 'Technology',
    author: 'Shyam Chaurasiya',
    authorRole: 'Founder & Software Architect',
    date: '',
    tagsText: '',
    contentFormat: 'markdown',
    rawContent:
      'Write your introduction paragraph here.\n\n## Key Takeaways\n\n- Practical insight 1\n- Practical insight 2\n\n## Deep Dive\n\nExplain architecture, steps, or code examples clearly.\n\n```ts\nconsole.log("Hello from ToolVines & NeelStack!");\n```\n\n[book]\n',
    coverImageUrl: '',
    seoTitle: '',
    seoDescription: '',
    status: 'published',
    featured: false,
    featuredBookIds: [],
    relatedToolIds: [],
    isSeed: false,
    isOverridden: false,
    pingIndexNow: true,
  };
}

function emptyBookForm(): NeelStackBook {
  return {
    id: '',
    title: '',
    subtitle: '',
    author: 'Shyam Chaurasiya',
    description: '',
    buyUrl: 'https://neelstack.com',
    sampleUrl: '',
    ctaLabel: 'Get the Book',
    priceLabel: '',
    badge: 'NeelStack Book',
    coverImageUrl: '',
    accentColor: 'indigo',
    active: true,
    featuredGlobally: true,
    sortOrder: 1,
    updatedAt: '',
  };
}

export function BlogStudioManager({
  initialSection = 'posts',
  section: controlledSection,
  onSectionChange,
}: {
  initialSection?: 'posts' | 'books';
  section?: 'posts' | 'books';
  onSectionChange?: (next: 'posts' | 'books') => void;
}) {
  const [uncontrolledSection, setUncontrolledSection] = useState<'posts' | 'books'>(initialSection);
  const section = controlledSection ?? uncontrolledSection;
  const setSection = useCallback(
    (next: 'posts' | 'books') => {
      if (onSectionChange) {
        onSectionChange(next);
      } else {
        setUncontrolledSection(next);
      }
    },
    [onSectionChange],
  );
  const [posts, setPosts] = useState<BlogPostSummary[]>([]);
  const [books, setBooks] = useState<NeelStackBook[]>([]);
  const [toolOptions, setToolOptions] = useState<ToolOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [listFilter, setListFilter] = useState('');

  // Blog editor state
  const [form, setForm] = useState(emptyPostForm);
  const [previewMode, setPreviewMode] = useState<'write' | 'preview'>('write');
  const [savingPost, setSavingPost] = useState(false);
  const [postMessage, setPostMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [toolSearch, setToolSearch] = useState('');
  const [selectedInlineTool, setSelectedInlineTool] = useState('');
  const contentRef = useRef<HTMLTextAreaElement | null>(null);

  // Book editor state
  const [bookForm, setBookForm] = useState<NeelStackBook>(emptyBookForm);
  const [savingBook, setSavingBook] = useState(false);
  const [bookMessage, setBookMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const loadCmsData = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/blog/posts', {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        posts?: BlogPostSummary[];
        books?: NeelStackBook[];
        toolOptions?: ToolOption[];
      };
      if (data?.ok) {
        setPosts(data.posts || []);
        setBooks(data.books || []);
        setToolOptions(data.toolOptions || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/blog/posts', {
      credentials: 'same-origin',
      cache: 'no-store',
    })
      .then(async (res) => {
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          ok?: boolean;
          posts?: BlogPostSummary[];
          books?: NeelStackBook[];
          toolOptions?: ToolOption[];
        };
        if (!active || !data?.ok) return;
        setPosts(data.posts || []);
        setBooks(data.books || []);
        setToolOptions(data.toolOptions || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function loadPostIntoEditor(slug: string) {
    setPostMessage(null);
    const res = await fetch(`/api/admin/blog/posts/${encodeURIComponent(slug)}`, {
      credentials: 'same-origin',
      cache: 'no-store',
    });
    const data = (await res.json()) as { ok?: boolean; post?: BlogPostRecord; message?: string };
    if (!res.ok || !data?.ok || !data.post) {
      setPostMessage({ ok: false, text: data?.message || 'Could not load article.' });
      return;
    }
    const p = data.post;
    setForm({
      isNew: false,
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      category: p.category,
      author: p.author,
      authorRole: p.authorRole || '',
      date: p.date,
      tagsText: (p.tags || []).join(', '),
      contentFormat: p.contentFormat || 'html',
      rawContent: p.rawContent || p.content,
      coverImageUrl: p.coverImageUrl || '',
      seoTitle: p.seoTitle || '',
      seoDescription: p.seoDescription || '',
      status: p.status || 'published',
      featured: Boolean(p.featured),
      featuredBookIds: p.featuredBookIds || [],
      relatedToolIds: p.relatedToolIds || [],
      isSeed: Boolean(p.isSeed),
      isOverridden: Boolean(p.isOverridden),
      pingIndexNow: true,
    });
    setPreviewMode('write');
  }

  function insertSnippet(snippet: string) {
    const el = contentRef.current;
    if (!el) {
      setForm((prev) => ({ ...prev, rawContent: `${prev.rawContent}\n${snippet}` }));
      return;
    }
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? el.value.length;
    const next = el.value.slice(0, start) + snippet + el.value.slice(end);
    setForm((prev) => ({ ...prev, rawContent: next }));
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  }

  async function handleSavePost(e: React.FormEvent, overrideStatus?: BlogPostStatus) {
    e.preventDefault();
    setSavingPost(true);
    setPostMessage(null);
    const status = overrideStatus || form.status;
    try {
      const payload = {
        isNew: form.isNew,
        slug: form.slug || slugifyText(form.title),
        title: form.title,
        excerpt: form.excerpt,
        category: form.category,
        author: form.author,
        authorRole: form.authorRole,
        date: form.date || undefined,
        tags: form.tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        contentFormat: form.contentFormat,
        rawContent: form.rawContent,
        coverImageUrl: form.coverImageUrl || undefined,
        seoTitle: form.seoTitle || undefined,
        seoDescription: form.seoDescription || undefined,
        status,
        featured: form.featured,
        featuredBookIds: form.featuredBookIds,
        relatedToolIds: form.relatedToolIds,
        pingIndexNow: status === 'published' && form.pingIndexNow,
      };
      const res = await fetch('/api/admin/blog/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        post?: BlogPostRecord;
        message?: string;
      };
      if (!res.ok || !data?.ok || !data.post) {
        setPostMessage({ ok: false, text: data?.message || 'Failed to save post.' });
        return;
      }
      const saved = data.post;
      setForm((prev) => ({
        ...prev,
        isNew: false,
        slug: saved.slug,
        status: saved.status,
        date: saved.date,
        isSeed: saved.isSeed,
        isOverridden: Boolean(saved.isOverridden),
      }));
      setPostMessage({
        ok: true,
        text:
          saved.status === 'published'
            ? `Published live at /blog/${saved.slug}!`
            : `Saved draft "${saved.title}".`,
      });
      await loadCmsData();
    } catch {
      setPostMessage({ ok: false, text: 'Network error while saving article.' });
    } finally {
      setSavingPost(false);
    }
  }

  async function handleDeleteOrResetPost() {
    if (!form.slug || savingPost) return;
    setSavingPost(true);
    setPostMessage(null);
    try {
      const res = await fetch(`/api/admin/blog/posts/${encodeURIComponent(form.slug)}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      const data = (await res.json()) as { ok?: boolean; mode?: string; message?: string };
      if (!res.ok || !data?.ok) {
        setPostMessage({ ok: false, text: data?.message || 'Action failed.' });
        return;
      }
      if (data.mode === 'reset') {
        await loadPostIntoEditor(form.slug);
        setPostMessage({ ok: true, text: 'Restored original built-in article content.' });
      } else {
        setForm(emptyPostForm());
        setPostMessage({ ok: true, text: 'Custom blog article deleted.' });
      }
      await loadCmsData();
    } finally {
      setSavingPost(false);
    }
  }

  async function handleSaveBook(e: React.FormEvent) {
    e.preventDefault();
    setSavingBook(true);
    setBookMessage(null);
    try {
      const res = await fetch('/api/admin/blog/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          id: bookForm.id || slugifyText(bookForm.title),
          title: bookForm.title,
          subtitle: bookForm.subtitle,
          author: bookForm.author,
          description: bookForm.description,
          buyUrl: bookForm.buyUrl,
          sampleUrl: bookForm.sampleUrl || undefined,
          ctaLabel: bookForm.ctaLabel,
          priceLabel: bookForm.priceLabel || undefined,
          badge: bookForm.badge,
          coverImageUrl: bookForm.coverImageUrl || undefined,
          accentColor: bookForm.accentColor,
          active: bookForm.active,
          featuredGlobally: bookForm.featuredGlobally,
          sortOrder: bookForm.sortOrder,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        book?: NeelStackBook;
        books?: NeelStackBook[];
        message?: string;
      };
      if (!res.ok || !data?.ok || !data.book) {
        setBookMessage({ ok: false, text: data?.message || 'Could not save book.' });
        return;
      }
      setBooks(data.books || []);
      setBookForm(data.book);
      setBookMessage({ ok: true, text: `Saved book "${data.book.title}".` });
    } catch {
      setBookMessage({ ok: false, text: 'Network error while saving book.' });
    } finally {
      setSavingBook(false);
    }
  }

  async function handleDeleteBook(id: string) {
    setSavingBook(true);
    try {
      const res = await fetch(`/api/admin/blog/books/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'same-origin',
      });
      const data = (await res.json()) as { ok?: boolean; books?: NeelStackBook[] };
      if (res.ok && data?.ok) {
        setBooks(data.books || []);
        if (bookForm.id === id) setBookForm(emptyBookForm());
      }
    } finally {
      setSavingBook(false);
    }
  }

  const filteredPosts = useMemo(() => {
    const q = listFilter.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q),
    );
  }, [posts, listFilter]);

  const filteredTools = useMemo(() => {
    const q = toolSearch.trim().toLowerCase();
    const list = q
      ? toolOptions.filter(
          (t) =>
            t.name.toLowerCase().includes(q) ||
            t.id.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q),
        )
      : toolOptions;
    return list.slice(0, 40);
  }, [toolOptions, toolSearch]);

  const livePreviewHtml = useMemo(() => {
    const html =
      form.contentFormat === 'html'
        ? sanitizeBlogHtml(form.rawContent)
        : renderMarkdownToHtml(form.rawContent);
    return resolveShortcodesInHtml(html, books);
  }, [form.contentFormat, form.rawContent, books]);

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSection('posts')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
            section === 'posts'
              ? 'bg-indigo-600 text-white'
              : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
          }`}
        >
          <FileEdit className="h-3.5 w-3.5" />
          <span>Blog Posts ({posts.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setSection('books')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
            section === 'books'
              ? 'bg-indigo-600 text-white'
              : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>NeelStack Books ({books.length})</span>
        </button>
      </div>

      {section === 'posts' && (
        <BlogSubmissionsPanel
          onChanged={() => void loadCmsData()}
          onEdit={(slug) => void loadPostIntoEditor(slug)}
        />
      )}

      {section === 'posts' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Post Sidebar List */}
          <aside className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                All Articles
              </h2>
              <button
                type="button"
                onClick={() => {
                  setForm(emptyPostForm());
                  setPostMessage(null);
                  setPreviewMode('write');
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 text-xs font-bold text-white transition cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>New Post</span>
              </button>
            </div>

            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={listFilter}
                onChange={(e) => setListFilter(e.target.value)}
                aria-label="Filter blog posts"
                placeholder="Search existing or new blogs..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {loading ? (
              <p className="text-xs text-slate-500 py-4 text-center">Loading articles...</p>
            ) : (
              <ul className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
                {filteredPosts.map((p) => {
                  const selected = !form.isNew && form.slug === p.slug;
                  return (
                    <li key={p.slug}>
                      <button
                        type="button"
                        onClick={() => void loadPostIntoEditor(p.slug)}
                        className={`w-full text-left rounded-xl border p-3 transition cursor-pointer space-y-1 ${
                          selected
                            ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                            : 'border-slate-100 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                          <span
                            className={`rounded-full px-2 py-0.5 font-bold ${
                              p.status === 'draft'
                                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            }`}
                          >
                            {p.status}
                          </span>
                          {p.isOverridden && (
                            <span className="rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 px-2 py-0.5 font-bold">
                              edited
                            </span>
                          )}
                          {p.isSeed && !p.isOverridden && (
                            <span className="rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 px-2 py-0.5 font-bold">
                              built-in
                            </span>
                          )}
                          <span className="text-slate-400 truncate">{p.category}</span>
                        </div>
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100 line-clamp-2">
                          {p.title}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono truncate">
                          /blog/{p.slug}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>

          {/* Blog Editor Panel */}
          <form
            onSubmit={(e) => void handleSavePost(e)}
            className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  {form.isNew ? 'Write New Blog Post' : `Editing: /blog/${form.slug}`}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Changes publish immediately to live URLs and SEO sitemap.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {!form.isNew && form.slug && form.status === 'published' && (
                  <a
                    href={`/blog/${form.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <span>View Live</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {!form.isNew && (form.isOverridden || !form.isSeed) && (
                  <button
                    type="button"
                    disabled={savingPost}
                    onClick={() => void handleDeleteOrResetPost()}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 dark:border-rose-900 px-3 py-1.5 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 cursor-pointer"
                  >
                    {form.isSeed ? (
                      <>
                        <RotateCcw className="h-3 w-3" />
                        <span>Reset Original</span>
                      </>
                    ) : (
                      <>
                        <Trash2 className="h-3 w-3" />
                        <span>Delete</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {postMessage && (
              <div
                role="status"
                className={`rounded-xl border p-3 text-xs font-semibold ${
                  postMessage.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300'
                }`}
              >
                {postMessage.text}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Article Title
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      title: nextTitle,
                      slug: prev.isNew ? slugifyText(nextTitle) : prev.slug,
                    }));
                  }}
                  placeholder="e.g., Building Production AI Agents with Amazon Bedrock"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  URL Slug
                </label>
                <input
                  type="text"
                  required
                  readOnly={!form.isNew}
                  value={form.slug}
                  onChange={(e) => setForm((prev) => ({ ...prev, slug: slugifyText(e.target.value) }))}
                  placeholder="building-ai-agents-bedrock"
                  className={`w-full rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                    form.isNew
                      ? 'bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white'
                      : 'bg-slate-100 dark:bg-slate-800/70 text-slate-500'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Category
                </label>
                <input
                  type="text"
                  list="tv-blog-category-list"
                  required
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <datalist id="tv-blog-category-list">
                  {BLOG_CATEGORY_PRESETS.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Author Name
                </label>
                <input
                  type="text"
                  value={form.author}
                  onChange={(e) => setForm((prev) => ({ ...prev, author: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={form.tagsText}
                  onChange={(e) => setForm((prev) => ({ ...prev, tagsText: e.target.value }))}
                  placeholder="aws, bedrock, neelstack, architecture"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Excerpt / Meta Summary ({form.excerpt.length}/360)
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.excerpt}
                  onChange={(e) => setForm((prev) => ({ ...prev, excerpt: e.target.value }))}
                  placeholder="Clear 1-2 sentence summary shown on blog cards and Google search results..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Content Editor & Live Preview */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('write')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${
                      previewMode === 'write'
                        ? 'bg-slate-900 text-white dark:bg-indigo-600'
                        : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Code className="h-3.5 w-3.5" />
                    <span>Editor</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('preview')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${
                      previewMode === 'preview'
                        ? 'bg-slate-900 text-white dark:bg-indigo-600'
                        : 'border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Live Preview</span>
                  </button>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-500 font-semibold">Format:</span>
                  <select
                    aria-label="Content format"
                    value={form.contentFormat}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        contentFormat: e.target.value as BlogContentFormat,
                      }))
                    }
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1 text-xs font-bold"
                  >
                    <option value="markdown">Markdown (clean writing)</option>
                    <option value="html">HTML (built-in format)</option>
                  </select>
                </div>
              </div>

              {previewMode === 'write' ? (
                <div className="space-y-2">
                  {form.contentFormat === 'markdown' && (
                    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-2">
                      {[
                        { label: 'H2', snip: '\n## Section Title\n' },
                        { label: 'H3', snip: '\n### Subheading\n' },
                        { label: 'Bold', snip: '**bold text**' },
                        { label: 'Code', snip: '\n```ts\n// code here\n```\n' },
                        { label: 'Quote', snip: '\n> Key engineering insight here.\n' },
                        { label: '+ Book Card', snip: '\n[book]\n' },
                      ].map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => insertSnippet(item.snip)}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-indigo-400 cursor-pointer"
                        >
                          {item.label}
                        </button>
                      ))}

                      <div className="flex items-center gap-1 ml-auto">
                        <select
                          aria-label="Insert interactive tool card"
                          value={selectedInlineTool}
                          onChange={(e) => {
                            const id = e.target.value;
                            setSelectedInlineTool(id);
                            if (id) insertSnippet(`\n[tool:${id}]\n`);
                          }}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px]"
                        >
                          <option value="">Insert Tool Card...</option>
                          {toolOptions.slice(0, 80).map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  <textarea
                    ref={contentRef}
                    rows={16}
                    required
                    value={form.rawContent}
                    onChange={(e) => setForm((prev) => ({ ...prev, rawContent: e.target.value }))}
                    placeholder="Write your article..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3.5 text-xs font-mono leading-relaxed text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/60 p-5 sm:p-6 space-y-5 max-h-[540px] overflow-y-auto">
                  <div
                    className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 space-y-4"
                    dangerouslySetInnerHTML={{ __html: livePreviewHtml }}
                  />
                  {books.length > 0 && (
                    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                      <p className="text-[11px] font-black uppercase tracking-wider text-indigo-600">
                        Attached NeelStack Book Preview
                      </p>
                      {(form.featuredBookIds.length > 0
                        ? books.filter((b) => form.featuredBookIds.includes(b.id))
                        : books.filter((b) => b.featuredGlobally).slice(0, 1)
                      ).map((b) => (
                        <BookPromoCard key={b.id} book={b} />
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Book Promotion & Tool Linking */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 p-4">
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Promote NeelStack Books in This Post</span>
                </p>
                {books.length === 0 ? (
                  <p className="text-[11px] text-slate-500">
                    No books added yet.{' '}
                    <button
                      type="button"
                      onClick={() => setSection('books')}
                      className="text-indigo-600 font-bold underline cursor-pointer"
                    >
                      Add your first NeelStack book
                    </button>
                    .
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {books.map((book) => {
                      const checked = form.featuredBookIds.includes(book.id);
                      return (
                        <label
                          key={book.id}
                          className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                featuredBookIds: e.target.checked
                                  ? [...prev.featuredBookIds, book.id]
                                  : prev.featuredBookIds.filter((x) => x !== book.id),
                              }))
                            }
                          />
                          <span className="truncate font-semibold">{book.title}</span>
                        </label>
                      );
                    })}
                    <p className="text-[10px] text-slate-400">
                      Leave unchecked to auto-show globally featured NeelStack books.
                    </p>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Pin Related ToolVines Tools</span>
                </p>
                <input
                  type="text"
                  value={toolSearch}
                  onChange={(e) => setToolSearch(e.target.value)}
                  placeholder="Filter tools..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px]"
                />
                <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                  {filteredTools.slice(0, 18).map((tool) => {
                    const selected = form.relatedToolIds.includes(tool.id);
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            relatedToolIds: selected
                              ? prev.relatedToolIds.filter((x) => x !== tool.id)
                              : [...prev.relatedToolIds, tool.id].slice(0, 6),
                          }))
                        }
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold cursor-pointer ${
                          selected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {selected && <Check className="h-2.5 w-2.5" />}
                        <span>{tool.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Cover & SEO Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Cover Image URL (optional)
                </label>
                <input
                  type="url"
                  value={form.coverImageUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, coverImageUrl: e.target.value }))}
                  placeholder="https://toolvines.com/og-image.png"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Custom SEO Title (optional)
                </label>
                <input
                  type="text"
                  value={form.seoTitle}
                  onChange={(e) => setForm((prev) => ({ ...prev, seoTitle: e.target.value }))}
                  placeholder="Defaults to Title | ToolVines Blog"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs"
                />
              </div>
            </div>

            {/* Publish Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 pt-4">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm((prev) => ({ ...prev, featured: e.target.checked }))}
                  />
                  <span>Feature on top</span>
                </label>
                <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.pingIndexNow}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, pingIndexNow: e.target.checked }))
                    }
                  />
                  <span>Notify Bing / IndexNow on publish</span>
                </label>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={savingPost}
                  onClick={(e) => void handleSavePost(e, 'draft')}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  disabled={savingPost}
                  onClick={(e) => void handleSavePost(e, 'published')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-5 py-2 text-xs font-bold text-white shadow-xs transition cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{savingPost ? 'Saving...' : 'Publish Live'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      ) : (
        /* NeelStack Books Showcase Manager */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                NeelStack Books Catalog
              </h2>
              <button
                type="button"
                onClick={() => {
                  setBookForm(emptyBookForm());
                  setBookMessage(null);
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Book</span>
              </button>
            </div>

            {books.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                Add your NeelStack books here to showcase them inside technology blogs and on /blog.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {books.map((book) => (
                  <li
                    key={book.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setBookForm(book);
                        setBookMessage(null);
                      }}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                        {book.title}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {book.active ? 'Active' : 'Hidden'} ·{' '}
                        {book.featuredGlobally ? 'Auto-featured' : 'Manual link'}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteBook(book.id)}
                      aria-label={`Delete ${book.title}`}
                      className="rounded-lg border border-rose-200 dark:border-rose-900 p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="lg:col-span-7 space-y-5">
            <form
              onSubmit={handleSaveBook}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
            >
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                {bookForm.id ? `Edit Book: ${bookForm.title}` : 'Add NeelStack Book'}
              </h2>

              {bookMessage && (
                <div
                  role="status"
                  className={`rounded-xl border p-3 text-xs font-semibold ${
                    bookMessage.ok
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-rose-200 bg-rose-50 text-rose-800'
                  }`}
                >
                  {bookMessage.text}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Book Title
                  </label>
                  <input
                    type="text"
                    required
                    value={bookForm.title}
                    onChange={(e) => {
                      const title = e.target.value;
                      setBookForm((prev) => ({
                        ...prev,
                        title,
                        id: prev.id || slugifyText(title),
                      }));
                    }}
                    placeholder="e.g., Production AI & Cloud Engineering"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Subtitle
                  </label>
                  <input
                    type="text"
                    value={bookForm.subtitle}
                    onChange={(e) => setBookForm((prev) => ({ ...prev, subtitle: e.target.value }))}
                    placeholder="A practical handbook by NeelStack"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Author
                  </label>
                  <input
                    type="text"
                    value={bookForm.author}
                    onChange={(e) => setBookForm((prev) => ({ ...prev, author: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Short Description / Pitch
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={bookForm.description}
                    onChange={(e) =>
                      setBookForm((prev) => ({ ...prev, description: e.target.value }))
                    }
                    placeholder="What readers learn and why this NeelStack book saves months of trial and error..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Buy / Landing Page URL
                  </label>
                  <input
                    type="url"
                    required
                    value={bookForm.buyUrl}
                    onChange={(e) => setBookForm((prev) => ({ ...prev, buyUrl: e.target.value }))}
                    placeholder="https://amazon.in/dp/... or https://neelstack.com/books/..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Preview / Sample URL (optional)
                  </label>
                  <input
                    type="url"
                    value={bookForm.sampleUrl || ''}
                    onChange={(e) =>
                      setBookForm((prev) => ({ ...prev, sampleUrl: e.target.value }))
                    }
                    placeholder="https://neelstack.com/sample"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    CTA Button Label
                  </label>
                  <input
                    type="text"
                    value={bookForm.ctaLabel}
                    onChange={(e) => setBookForm((prev) => ({ ...prev, ctaLabel: e.target.value }))}
                    placeholder="Get the Book"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Badge &amp; Price Label
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={bookForm.badge || ''}
                      onChange={(e) => setBookForm((prev) => ({ ...prev, badge: e.target.value }))}
                      placeholder="NeelStack Press"
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                    />
                    <input
                      type="text"
                      value={bookForm.priceLabel || ''}
                      onChange={(e) =>
                        setBookForm((prev) => ({ ...prev, priceLabel: e.target.value }))
                      }
                      placeholder="$9.99 / ₹299"
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Cover Image URL (optional)
                  </label>
                  <input
                    type="url"
                    value={bookForm.coverImageUrl || ''}
                    onChange={(e) =>
                      setBookForm((prev) => ({ ...prev, coverImageUrl: e.target.value }))
                    }
                    placeholder="Auto-generates 3D typographic cover if blank"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Card Accent Color
                  </label>
                  <select
                    value={bookForm.accentColor}
                    onChange={(e) =>
                      setBookForm((prev) => ({
                        ...prev,
                        accentColor: e.target.value as BookAccentColor,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs"
                  >
                    <option value="indigo">Indigo / Blue</option>
                    <option value="emerald">Emerald / Teal</option>
                    <option value="amber">Amber / Gold</option>
                    <option value="rose">Rose / Crimson</option>
                    <option value="violet">Violet / Purple</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bookForm.active}
                      onChange={(e) =>
                        setBookForm((prev) => ({ ...prev, active: e.target.checked }))
                      }
                    />
                    <span>Active</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bookForm.featuredGlobally}
                      onChange={(e) =>
                        setBookForm((prev) => ({
                          ...prev,
                          featuredGlobally: e.target.checked,
                        }))
                      }
                    />
                    <span>Auto-promote across blog posts</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={savingBook}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-5 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{savingBook ? 'Saving...' : 'Save Book'}</span>
                </button>
              </div>
            </form>

            {bookForm.title && (
              <div className="space-y-2">
                <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Live Card Preview
                </p>
                <BookPromoCard book={bookForm} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
