import { tools } from '@/lib/catalog';
import { getRelevantToolsForPost, getToolById, isToolAvailable } from '@/lib/catalog/helpers';
import { isDynamoAiStateConfigured } from '@/lib/ai/dynamodb-store';
import { validateAiRequestOrigin, readBoundedJsonObject, RequestBodyTooLarge } from '@/lib/ai/http-security';
import {
  deleteBook,
  deleteOrResetBlogPost,
  fetchBlogIndexAndBooksBatch,
  getBlogPostBySlug,
  listBlogSummaries,
  listBooks,
  upsertBlogPost,
  upsertBook,
  type UpsertBlogInput,
  type UpsertBookInput,
} from '@/lib/blog/store';
import {
  renderBlogIndexHtml,
  renderBlogNotFoundHtml,
  renderBlogPostHtml,
} from '@/lib/blog/ssr-renderer';
import { isAdminAuthenticated } from '@/lib/server/handlers/admin';

function resolvePostRelatedTools(post: {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  author: string;
  readTime: string;
  category: string;
  content: string;
  relatedToolIds?: string[];
}) {
  const explicit = (post.relatedToolIds ?? [])
    .map((id) => getToolById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t && isToolAvailable(t)));

  const matched = getRelevantToolsForPost(post, 4);
  const combined = [...explicit];
  for (const item of matched) {
    if (!combined.some((x) => x.id === item.id)) {
      combined.push(item);
    }
  }
  return combined.slice(0, 4);
}

function isProductionViewerHost(request: Request): boolean {
  const hostHeader = (
    request.headers.get('x-tv-viewer-host') ||
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    ''
  )
    .toLowerCase()
    .split(':')[0];
  if (!hostHeader) return true;
  if (
    hostHeader.endsWith('.cloudfront.net') ||
    hostHeader.endsWith('.amazonaws.com') ||
    hostHeader.includes('dev.toolvines.com')
  ) {
    return false;
  }
  return true;
}

export async function pingIndexNowForBlog(slug: string): Promise<void> {
  // Without the live table this is a local run, whose articles do not exist on toolvines.com.
  if (!isDynamoAiStateConfigured()) return;

  const key = (process.env.INDEXNOW_KEY || '739ffa9e9af344ebb8bd675accc45aa4').trim();
  const payload = {
    host: 'toolvines.com',
    key,
    keyLocation: `https://toolvines.com/${key}.txt`,
    urlList: [
      `https://toolvines.com/blog/${slug}`,
      'https://toolvines.com/blog',
      'https://toolvines.com/sitemaps/blog',
    ],
  };

  await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(3000),
  }).catch(() => {});
}

// ─── Public JSON APIs ────────────────────────────────────────────────────────

export async function handlePublicBlogList(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const category = (searchParams.get('category') || '').trim();
  const q = (searchParams.get('q') || '').trim();

  const { posts, books } = await fetchBlogIndexAndBooksBatch();
  let filtered = posts;
  if (category && category.toLowerCase() !== 'all') {
    filtered = filtered.filter((p) => p.category.toLowerCase() === category.toLowerCase());
  }
  if (q) {
    const qLower = q.toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.title.toLowerCase().includes(qLower) ||
        p.excerpt.toLowerCase().includes(qLower) ||
        p.category.toLowerCase().includes(qLower) ||
        p.tags.some((t) => t.toLowerCase().includes(qLower)),
    );
  }

  return Response.json(
    { ok: true, posts: filtered, books },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function handlePublicBlogDetail(
  _request: Request,
  rawSlug: string,
): Promise<Response> {
  const slug = rawSlug.trim().toLowerCase().replace(/\.html$/i, '');
  const [post, books] = await Promise.all([
    getBlogPostBySlug(slug, { includeDrafts: false }),
    listBooks({ activeOnly: true }),
  ]);

  if (!post) {
    return Response.json({ ok: false, message: 'Blog post not found.' }, { status: 404 });
  }

  const relatedTools = resolvePostRelatedTools(post);
  return Response.json(
    { ok: true, post, books, relatedTools },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}

// ─── Public SSR HTML & Sitemap Handlers ──────────────────────────────────────

export async function handleBlogIndexSsr(request: Request): Promise<Response> {
  const { posts, books } = await fetchBlogIndexAndBooksBatch();
  const html = renderBlogIndexHtml({
    posts,
    books,
    isIndexable: isProductionViewerHost(request),
  });

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=120',
    },
  });
}

export async function handleBlogPostSsr(request: Request, rawSlug: string): Promise<Response> {
  const slug = rawSlug.trim().toLowerCase().replace(/\.html$/i, '');
  const [post, books] = await Promise.all([
    getBlogPostBySlug(slug, { includeDrafts: false }),
    listBooks({ activeOnly: true }),
  ]);

  if (!post) {
    return new Response(renderBlogNotFoundHtml(slug), {
      status: 404,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    });
  }

  const relatedTools = resolvePostRelatedTools(post);
  const html = renderBlogPostHtml({
    post,
    books,
    relatedTools,
    isIndexable: isProductionViewerHost(request),
  });

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=120',
    },
  });
}

export async function handleBlogSitemapSsr(): Promise<Response> {
  const posts = await listBlogSummaries({ includeDrafts: false });
  const latestMod =
    posts[0]?.updatedAt?.slice(0, 10) ||
    posts[0]?.publishedIso?.slice(0, 10) ||
    new Date().toISOString().slice(0, 10);

  const items = [
    `  <url>\n    <loc>https://toolvines.com/blog</loc>\n    <lastmod>${latestMod}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>0.85</priority>\n  </url>`,
    ...posts.map((post) => {
      const mod = (post.updatedAt || post.publishedIso || latestMod).slice(0, 10);
      return `  <url>\n    <loc>https://toolvines.com/blog/${post.slug}</loc>\n    <lastmod>${mod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${post.featured ? '0.8' : '0.7'}</priority>\n  </url>`;
    }),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items.join('\n')}\n</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300, must-revalidate',
    },
  });
}

// ─── Admin CMS APIs (Protected by tv_admin session / Bearer token) ──────────

export async function handleAdminBlogList(request: Request): Promise<Response> {
  if (!isAdminAuthenticated(request)) {
    return Response.json({ ok: false, message: 'Admin authentication required.' }, { status: 401 });
  }

  const [posts, books] = await Promise.all([
    listBlogSummaries({ includeDrafts: true }),
    listBooks({ activeOnly: false }),
  ]);

  const toolOptions = tools
    .filter((t) => isToolAvailable(t))
    .map((t) => ({ id: t.id, name: t.name, category: t.category }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return Response.json(
    { ok: true, posts, books, toolOptions },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}

export async function handleAdminBlogGetPost(
  request: Request,
  slug: string,
): Promise<Response> {
  if (!isAdminAuthenticated(request)) {
    return Response.json({ ok: false, message: 'Admin authentication required.' }, { status: 401 });
  }

  const post = await getBlogPostBySlug(slug, { includeDrafts: true });
  if (!post) {
    return Response.json({ ok: false, message: 'Blog post not found.' }, { status: 404 });
  }
  return Response.json({ ok: true, post }, { status: 200, headers: { 'Cache-Control': 'no-store' } });
}

export async function handleAdminBlogSave(request: Request): Promise<Response> {
  const originCheck = validateAiRequestOrigin(request);
  if (!originCheck.ok) {
    return Response.json({ ok: false, message: originCheck.message }, { status: originCheck.status });
  }
  if (!isAdminAuthenticated(request)) {
    return Response.json({ ok: false, message: 'Admin authentication required.' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await readBoundedJsonObject(request, 800_000);
  } catch (error) {
    if (error instanceof RequestBodyTooLarge) return Response.json({ ok: false, message: 'Payload too large.' }, { status: 413 });
    return Response.json({ ok: false, message: 'Malformed JSON payload.' }, { status: 400 });
  }

  try {
    const post = await upsertBlogPost(body as unknown as UpsertBlogInput);
    if (post.status === 'published' && body.pingIndexNow === true && !process.env.VITEST) {
      void pingIndexNowForBlog(post.slug);
    }
    return Response.json({ ok: true, post }, { status: 200 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unable to save blog post.';
    return Response.json({ ok: false, message: msg }, { status: 400 });
  }
}

export async function handleAdminBlogDelete(
  request: Request,
  slug: string,
): Promise<Response> {
  const originCheck = validateAiRequestOrigin(request);
  if (!originCheck.ok) {
    return Response.json({ ok: false, message: originCheck.message }, { status: originCheck.status });
  }
  if (!isAdminAuthenticated(request)) {
    return Response.json({ ok: false, message: 'Admin authentication required.' }, { status: 401 });
  }

  const res = await deleteOrResetBlogPost(slug);
  if (!res.ok) {
    return Response.json({ ok: false, message: 'Blog post not found.' }, { status: 404 });
  }
  return Response.json({ ok: true, mode: res.mode }, { status: 200 });
}

export async function handleAdminBooksSave(request: Request): Promise<Response> {
  const originCheck = validateAiRequestOrigin(request);
  if (!originCheck.ok) {
    return Response.json({ ok: false, message: originCheck.message }, { status: originCheck.status });
  }
  if (!isAdminAuthenticated(request)) {
    return Response.json({ ok: false, message: 'Admin authentication required.' }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await readBoundedJsonObject(request, 800_000);
  } catch (error) {
    if (error instanceof RequestBodyTooLarge) return Response.json({ ok: false, message: 'Payload too large.' }, { status: 413 });
    return Response.json({ ok: false, message: 'Malformed JSON payload.' }, { status: 400 });
  }

  try {
    const book = await upsertBook(body as unknown as UpsertBookInput);
    const books = await listBooks({ activeOnly: false });
    return Response.json({ ok: true, book, books }, { status: 200 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unable to save NeelStack book.';
    return Response.json({ ok: false, message: msg }, { status: 400 });
  }
}

export async function handleAdminBooksDelete(
  request: Request,
  id: string,
): Promise<Response> {
  const originCheck = validateAiRequestOrigin(request);
  if (!originCheck.ok) {
    return Response.json({ ok: false, message: originCheck.message }, { status: originCheck.status });
  }
  if (!isAdminAuthenticated(request)) {
    return Response.json({ ok: false, message: 'Admin authentication required.' }, { status: 401 });
  }

  const deleted = await deleteBook(id);
  if (!deleted) {
    return Response.json({ ok: false, message: 'Book not found.' }, { status: 404 });
  }
  const books = await listBooks({ activeOnly: false });
  return Response.json({ ok: true, books }, { status: 200 });
}
