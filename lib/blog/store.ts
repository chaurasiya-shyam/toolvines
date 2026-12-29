import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { blogPosts as seedBlogPosts, type BlogPost } from '@/lib/blog-posts';
import {
  dynamoBatchGetItems,
  dynamoGetCache,
  dynamoSetCache,
  isDynamoAiStateConfigured,
} from '@/lib/ai/dynamodb-store';
import {
  computeReadTime,
  extractAndEnsureHeadingIds,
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

export const BLOG_INDEX_KEY = 'blog:index';
export const BLOG_BOOKS_KEY = 'blog:books';
export const BLOG_TTL_SECONDS = 10 * 365 * 86400;

export function blogPostKey(slug: string): string {
  return `blog:post:${slug}`;
}

interface LocalBlogState {
  posts: Record<string, BlogPostRecord>;
  deletedCustomSlugs: string[];
  books: NeelStackBook[];
}

const memoryStore: LocalBlogState = {
  posts: {},
  deletedCustomSlugs: [],
  books: [],
};

export function resetBlogStoreForTests(): void {
  memoryStore.posts = {};
  memoryStore.deletedCustomSlugs = [];
  memoryStore.books = [];
}

function getLocalDevFilePath(): string | null {
  if (process.env.VITEST || isDynamoAiStateConfigured()) return null;
  return join(tmpdir(), 'toolvines-local-blog-cms.json');
}

function readLocalState(): LocalBlogState {
  const filePath = getLocalDevFilePath();
  if (filePath && existsSync(filePath)) {
    try {
      const parsed = JSON.parse(readFileSync(filePath, 'utf8')) as Partial<LocalBlogState>;
      return {
        posts: parsed.posts && typeof parsed.posts === 'object' ? parsed.posts : {},
        deletedCustomSlugs: Array.isArray(parsed.deletedCustomSlugs) ? parsed.deletedCustomSlugs : [],
        books: Array.isArray(parsed.books) ? parsed.books : [],
      };
    } catch {
      // Fallback cleanly to memory
    }
  }
  return memoryStore;
}

function writeLocalState(next: LocalBlogState): void {
  memoryStore.posts = next.posts;
  memoryStore.deletedCustomSlugs = next.deletedCustomSlugs;
  memoryStore.books = next.books;
  const filePath = getLocalDevFilePath();
  if (filePath) {
    try {
      writeFileSync(filePath, JSON.stringify(next), 'utf8');
    } catch {
      // Non-fatal in read-only dev sandboxes
    }
  }
}

export function formatDisplayDate(dateStr?: string): { display: string; iso: string } {
  if (dateStr && dateStr.trim()) {
    const parsed = new Date(dateStr);
    if (!Number.isNaN(parsed.getTime())) {
      return {
        display: parsed.toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        }),
        iso: parsed.toISOString(),
      };
    }
  }
  const now = new Date();
  return {
    display: now.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }),
    iso: now.toISOString(),
  };
}

export function seedPostToRecord(seed: BlogPost): BlogPostRecord {
  const { iso, display } = formatDisplayDate(seed.date);
  const { htmlWithIds, headings } = extractAndEnsureHeadingIds(seed.content);
  return {
    slug: seed.slug,
    title: seed.title,
    excerpt: seed.excerpt,
    date: display,
    publishedIso: iso,
    updatedAt: seed.updated ? new Date(seed.updated).toISOString() : iso,
    author: seed.author,
    authorRole: seed.author === 'Shyam Chaurasiya' ? 'Founder & Lead Architect' : 'Product & Editorial Lead',
    readTime: seed.readTime,
    category: seed.category,
    tags: [],
    contentFormat: 'html',
    rawContent: seed.content.trim(),
    content: htmlWithIds,
    headings,
    status: 'published',
    featured: false,
    featuredBookIds: [],
    relatedToolIds: [],
    isSeed: true,
    isOverridden: false,
  };
}

function recordToSummary(rec: BlogPostRecord): BlogPostSummary {
  return {
    slug: rec.slug,
    title: rec.title,
    excerpt: rec.excerpt,
    date: rec.date,
    publishedIso: rec.publishedIso,
    updatedAt: rec.updatedAt,
    author: rec.author,
    authorRole: rec.authorRole,
    authorBio: rec.authorBio,
    guest: rec.guest,
    firstPublishedAt: rec.firstPublishedAt,
    readTime: rec.readTime,
    category: rec.category,
    tags: rec.tags,
    coverImageUrl: rec.coverImageUrl,
    seoTitle: rec.seoTitle,
    seoDescription: rec.seoDescription,
    status: rec.status,
    featured: rec.featured,
    featuredBookIds: rec.featuredBookIds,
    relatedToolIds: rec.relatedToolIds,
    isSeed: rec.isSeed,
    isOverridden: rec.isOverridden,
  };
}

const seedSlugSet = new Set(seedBlogPosts.map((p) => p.slug));

const STORAGE_READ_ERROR = 'Could not read the blog storage, so nothing was changed. Please try again.';

/** Every blog write goes through here, so a failed save is reported instead of shown as success. */
async function writeOrThrow(key: string, value: string, ttlSeconds = BLOG_TTL_SECONDS): Promise<void> {
  if (!(await dynamoSetCache(key, value, ttlSeconds))) {
    throw new Error('Could not save to the blog storage. Please try again.');
  }
}

async function readStoredBlogIndex(options?: { forWrite?: boolean }): Promise<BlogPostSummary[]> {
  if (isDynamoAiStateConfigured()) {
    const raw = await dynamoGetCache(BLOG_INDEX_KEY, { throwOnError: options?.forWrite }).catch(() => {
      throw new Error(STORAGE_READ_ERROR);
    });
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? (parsed as BlogPostSummary[]) : [];
    } catch {
      return [];
    }
  }
  const local = readLocalState();
  return Object.values(local.posts).map(recordToSummary);
}

async function writeStoredBlogIndex(summaries: BlogPostSummary[]): Promise<void> {
  if (isDynamoAiStateConfigured()) {
    await writeOrThrow(BLOG_INDEX_KEY, JSON.stringify(summaries));
  }
}

export async function listBlogSummaries(options?: {
  includeDrafts?: boolean;
  category?: string;
  query?: string;
}): Promise<BlogPostSummary[]> {
  const storedIndex = await readStoredBlogIndex();
  const bySlug = new Map<string, BlogPostSummary>();

  for (const seed of seedBlogPosts) {
    bySlug.set(seed.slug, recordToSummary(seedPostToRecord(seed)));
  }
  for (const stored of storedIndex) {
    if (!stored?.slug) continue;
    bySlug.set(stored.slug, {
      ...stored,
      isSeed: seedSlugSet.has(stored.slug),
      isOverridden: seedSlugSet.has(stored.slug),
    });
  }

  let list = Array.from(bySlug.values());

  if (!options?.includeDrafts) {
    list = list.filter((item) => item.status === 'published');
  }

  if (options?.category && options.category.toLowerCase() !== 'all') {
    const catLower = options.category.trim().toLowerCase();
    list = list.filter((item) => item.category.toLowerCase() === catLower);
  }

  if (options?.query && options.query.trim()) {
    const q = options.query.trim().toLowerCase();
    list = list.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.excerpt.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }

  return list.sort((a, b) => {
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    const tA = new Date(a.publishedIso || a.date).getTime() || 0;
    const tB = new Date(b.publishedIso || b.date).getTime() || 0;
    return tB - tA;
  });
}

export async function getBlogPostBySlug(
  slug: string,
  options?: { includeDrafts?: boolean },
): Promise<BlogPostRecord | null> {
  const cleanSlug = slug.trim().toLowerCase().replace(/\.html$/i, '');
  if (!cleanSlug || !/^[a-z0-9-]+$/.test(cleanSlug)) return null;

  let storedRecord: BlogPostRecord | null = null;

  if (isDynamoAiStateConfigured()) {
    const raw = await dynamoGetCache(blogPostKey(cleanSlug));
    if (raw) {
      try {
        storedRecord = JSON.parse(raw) as BlogPostRecord;
      } catch {
        storedRecord = null;
      }
    }
  } else {
    const local = readLocalState();
    storedRecord = local.posts[cleanSlug] ?? null;
  }

  if (storedRecord) {
    if (!options?.includeDrafts && storedRecord.status !== 'published') {
      return null;
    }
    const { htmlWithIds, headings } = extractAndEnsureHeadingIds(storedRecord.content);
    return {
      ...storedRecord,
      content: htmlWithIds,
      headings,
      isSeed: seedSlugSet.has(storedRecord.slug),
      isOverridden: seedSlugSet.has(storedRecord.slug),
    };
  }

  const seed = seedBlogPosts.find((p) => p.slug === cleanSlug);
  if (!seed) return null;
  return seedPostToRecord(seed);
}

export interface UpsertBlogInput {
  /** Set when creating, so a new post can never silently replace one with the same address. */
  isNew?: boolean;
  authorBio?: string;
  guest?: boolean;
  slug?: string;
  title: string;
  excerpt: string;
  date?: string;
  author?: string;
  authorRole?: string;
  readTime?: string;
  category: string;
  tags?: string[];
  contentFormat?: BlogContentFormat;
  rawContent: string;
  coverImageUrl?: string;
  seoTitle?: string;
  seoDescription?: string;
  status?: BlogPostStatus;
  featured?: boolean;
  featuredBookIds?: string[];
  relatedToolIds?: string[];
}

export async function upsertBlogPost(input: UpsertBlogInput): Promise<BlogPostRecord> {
  const title = input.title.trim().slice(0, 180);
  const slug = slugifyText(input.slug?.trim() || title).slice(0, 96);
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
    throw new Error('A valid URL slug (letters, numbers, hyphens) is required.');
  }
  if (!title || title.length < 4) {
    throw new Error('Title must be at least 4 characters.');
  }
  const excerpt = input.excerpt.trim().slice(0, 360);
  if (!excerpt || excerpt.length < 10) {
    throw new Error('Excerpt must be at least 10 characters.');
  }
  const rawContent = input.rawContent.trim();
  if (!rawContent || rawContent.length < 20) {
    throw new Error('Article content must be at least 20 characters.');
  }

  const contentFormat: BlogContentFormat =
    input.contentFormat === 'html' ? 'html' : 'markdown';
  const renderedBase =
    contentFormat === 'html'
      ? sanitizeBlogHtml(rawContent)
      : renderMarkdownToHtml(rawContent);

  const existing = await getBlogPostBySlug(slug, { includeDrafts: true });
  if (input.isNew && existing) {
    throw new Error(`An article already exists at /blog/${slug}. Please choose a different URL slug.`);
  }

  const guest = existing?.guest ?? Boolean(input.guest);
  const { htmlWithIds, headings } = extractAndEnsureHeadingIds(
    guest
      ? renderedBase.replace(/rel="noopener noreferrer"/g, 'rel="nofollow ugc noopener noreferrer"')
      : renderedBase,
  );

  const nowIso = new Date().toISOString();
  const status: BlogPostStatus = input.status === 'draft' ? 'draft' : 'published';
  const typedDate = input.date?.trim() || '';
  const authorChoseDate = Boolean(typedDate) && typedDate !== existing?.date;
  // A draft is dated the day it first goes live, not the day it was started.
  const firstTimeLive = status === 'published' && existing?.status === 'draft' && !existing.firstPublishedAt;
  const { display, iso } = authorChoseDate
    ? formatDisplayDate(typedDate)
    : firstTimeLive || !existing
      ? formatDisplayDate()
      : { display: existing.date, iso: existing.publishedIso };

  const record: BlogPostRecord = {
    slug,
    title,
    excerpt,
    date: display,
    publishedIso: iso,
    firstPublishedAt: existing?.firstPublishedAt ?? (status === 'published' ? iso : undefined),
    updatedAt: nowIso,
    author: (input.author || 'Shyam Chaurasiya').trim().slice(0, 60),
    authorRole: input.authorRole?.trim().slice(0, 60) || existing?.authorRole || 'NeelStack Author',
    authorBio: (input.authorBio ?? existing?.authorBio)?.trim().slice(0, 200) || undefined,
    guest: guest || undefined,
    readTime: input.readTime?.trim() || computeReadTime(htmlWithIds),
    category: (input.category || 'Technology').trim().slice(0, 48),
    tags: Array.isArray(input.tags)
      ? input.tags.map((t) => t.trim().slice(0, 32)).filter(Boolean).slice(0, 12)
      : existing?.tags ?? [],
    contentFormat,
    rawContent,
    content: htmlWithIds,
    headings,
    coverImageUrl: input.coverImageUrl?.trim().slice(0, 500) || undefined,
    seoTitle: input.seoTitle?.trim().slice(0, 90) || undefined,
    seoDescription: input.seoDescription?.trim().slice(0, 180) || undefined,
    status,
    featured: Boolean(input.featured),
    featuredBookIds: Array.isArray(input.featuredBookIds)
      ? input.featuredBookIds.map((id) => id.trim()).filter(Boolean).slice(0, 6)
      : [],
    relatedToolIds: Array.isArray(input.relatedToolIds)
      ? input.relatedToolIds.map((id) => id.trim()).filter(Boolean).slice(0, 8)
      : [],
    isSeed: seedSlugSet.has(slug),
    isOverridden: seedSlugSet.has(slug),
  };

  if (isDynamoAiStateConfigured()) {
    const existingIndex = await readStoredBlogIndex({ forWrite: true });
    const filtered = existingIndex.filter((item) => item.slug !== slug);
    const nextIndex = [recordToSummary(record), ...filtered];
    // Save the article before listing it, so the list never links to a missing page.
    await writeOrThrow(blogPostKey(slug), JSON.stringify(record));
    await writeStoredBlogIndex(nextIndex);
  } else {
    const local = readLocalState();
    local.posts[slug] = record;
    writeLocalState(local);
  }

  return record;
}

export async function deleteOrResetBlogPost(
  slug: string,
): Promise<{ ok: boolean; mode: 'deleted' | 'reset' | 'not_found' }> {
  const cleanSlug = slug.trim().toLowerCase();
  const isSeed = seedSlugSet.has(cleanSlug);

  if (isDynamoAiStateConfigured()) {
    const existingIndex = await readStoredBlogIndex({ forWrite: true });
    const nextIndex = existingIndex.filter((item) => item.slug !== cleanSlug);
    await writeStoredBlogIndex(nextIndex);
    await writeOrThrow(blogPostKey(cleanSlug), '', 1); // Expire immediately via TTL=1s
    return { ok: true, mode: isSeed ? 'reset' : 'deleted' };
  }

  const local = readLocalState();
  const had = Boolean(local.posts[cleanSlug]);
  delete local.posts[cleanSlug];
  writeLocalState(local);
  if (!had && !isSeed) return { ok: false, mode: 'not_found' };
  return { ok: true, mode: isSeed ? 'reset' : 'deleted' };
}

export async function listBooks(options?: {
  activeOnly?: boolean;
  forWrite?: boolean;
}): Promise<NeelStackBook[]> {
  let books: NeelStackBook[] = [];
  if (isDynamoAiStateConfigured()) {
    const raw = await dynamoGetCache(BLOG_BOOKS_KEY, { throwOnError: options?.forWrite }).catch(() => {
      throw new Error(STORAGE_READ_ERROR);
    });
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) books = parsed as NeelStackBook[];
      } catch {
        books = [];
      }
    }
  } else {
    books = readLocalState().books;
  }

  const sorted = [...books].sort((a, b) => (a.sortOrder ?? 100) - (b.sortOrder ?? 100));
  if (options?.activeOnly) {
    return sorted.filter((b) => b.active);
  }
  return sorted;
}

export interface UpsertBookInput {
  id?: string;
  title: string;
  subtitle?: string;
  author?: string;
  description: string;
  buyUrl: string;
  sampleUrl?: string;
  ctaLabel?: string;
  priceLabel?: string;
  badge?: string;
  coverImageUrl?: string;
  accentColor?: BookAccentColor;
  active?: boolean;
  featuredGlobally?: boolean;
  sortOrder?: number;
}

export async function upsertBook(input: UpsertBookInput): Promise<NeelStackBook> {
  const title = input.title.trim().slice(0, 140);
  const id = slugifyText(input.id?.trim() || title).slice(0, 64);
  if (!id || !title) {
    throw new Error('Book title and valid ID are required.');
  }
  const buyUrl = input.buyUrl.trim();
  if (!/^https?:\/\//i.test(buyUrl)) {
    throw new Error('Book buyUrl must start with https:// or http://.');
  }

  const validAccents: BookAccentColor[] = ['indigo', 'emerald', 'amber', 'rose', 'violet'];
  const accentColor = validAccents.includes(input.accentColor as BookAccentColor)
    ? (input.accentColor as BookAccentColor)
    : 'indigo';

  const existing = await listBooks({ forWrite: true });
  const prev = existing.find((b) => b.id === id);

  const book: NeelStackBook = {
    id,
    title,
    subtitle: (input.subtitle || '').trim().slice(0, 180),
    author: (input.author || 'Shyam Chaurasiya').trim().slice(0, 80),
    description: input.description.trim().slice(0, 500),
    buyUrl,
    sampleUrl: input.sampleUrl?.trim() && /^https?:\/\//i.test(input.sampleUrl.trim())
      ? input.sampleUrl.trim()
      : undefined,
    ctaLabel: (input.ctaLabel || 'Get the Book').trim().slice(0, 40),
    priceLabel: input.priceLabel?.trim().slice(0, 40) || undefined,
    badge: (input.badge || 'NeelStack Press').trim().slice(0, 40),
    coverImageUrl: input.coverImageUrl?.trim() || undefined,
    accentColor,
    active: input.active !== false,
    featuredGlobally: input.featuredGlobally !== false,
    sortOrder: typeof input.sortOrder === 'number' && Number.isFinite(input.sortOrder)
      ? Math.round(input.sortOrder)
      : prev?.sortOrder ?? existing.length + 1,
    updatedAt: new Date().toISOString(),
  };

  const next = [book, ...existing.filter((b) => b.id !== id)].sort(
    (a, b) => a.sortOrder - b.sortOrder,
  );

  if (isDynamoAiStateConfigured()) {
    await writeOrThrow(BLOG_BOOKS_KEY, JSON.stringify(next));
  } else {
    const local = readLocalState();
    local.books = next;
    writeLocalState(local);
  }

  return book;
}

export async function deleteBook(id: string): Promise<boolean> {
  const cleanId = id.trim().toLowerCase();
  const existing = await listBooks({ forWrite: true });
  const next = existing.filter((b) => b.id !== cleanId);
  if (next.length === existing.length) return false;

  if (isDynamoAiStateConfigured()) {
    await writeOrThrow(BLOG_BOOKS_KEY, JSON.stringify(next));
  } else {
    const local = readLocalState();
    local.books = next;
    writeLocalState(local);
  }
  return true;
}

export async function fetchBlogIndexAndBooksBatch(): Promise<{
  posts: BlogPostSummary[];
  books: NeelStackBook[];
}> {
  if (isDynamoAiStateConfigured()) {
    const batch = await dynamoBatchGetItems([BLOG_INDEX_KEY, BLOG_BOOKS_KEY]);
    const indexRaw = batch[BLOG_INDEX_KEY]?.value;
    const booksRaw = batch[BLOG_BOOKS_KEY]?.value;

    const storedIndex: BlogPostSummary[] = (() => {
      try {
        const p = indexRaw ? (JSON.parse(indexRaw) as unknown) : [];
        return Array.isArray(p) ? (p as BlogPostSummary[]) : [];
      } catch {
        return [];
      }
    })();

    const books: NeelStackBook[] = (() => {
      try {
        const p = booksRaw ? (JSON.parse(booksRaw) as unknown) : [];
        return Array.isArray(p) ? (p as NeelStackBook[]).filter((b) => b.active) : [];
      } catch {
        return [];
      }
    })();

    const bySlug = new Map<string, BlogPostSummary>();
    for (const seed of seedBlogPosts) {
      bySlug.set(seed.slug, recordToSummary(seedPostToRecord(seed)));
    }
    for (const stored of storedIndex) {
      if (!stored?.slug) continue;
      bySlug.set(stored.slug, {
        ...stored,
        isSeed: seedSlugSet.has(stored.slug),
        isOverridden: seedSlugSet.has(stored.slug),
      });
    }

    const posts = Array.from(bySlug.values())
      .filter((p) => p.status === 'published')
      .sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return (
          (new Date(b.publishedIso || b.date).getTime() || 0) -
          (new Date(a.publishedIso || a.date).getTime() || 0)
        );
      });

    return {
      posts,
      books: books.sort((a, b) => a.sortOrder - b.sortOrder),
    };
  }

  const [posts, books] = await Promise.all([
    listBlogSummaries({ includeDrafts: false }),
    listBooks({ activeOnly: true }),
  ]);
  return { posts, books };
}
