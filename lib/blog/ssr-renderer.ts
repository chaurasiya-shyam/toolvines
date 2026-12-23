import type { Tool } from '@/lib/catalog/types';
import { isValidAdSenseClientId } from '@/lib/ads/config';
import { buildBlogConsentHtml } from '@/lib/consent';
import { renderBookCardHtml, resolveShortcodesInHtml } from '@/lib/blog/cards';
import type { BlogPostRecord, BlogPostSummary, NeelStackBook } from '@/lib/blog/types';

declare const __TV_BLOG_ASSETS__: { stylesheets?: string[] } | undefined;

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Keeps text such as `</script>` in a title from ending the script block early. */
function jsonForScript(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function getInjectedStylesheets(): string[] {
  if (typeof __TV_BLOG_ASSETS__ !== 'undefined' && Array.isArray(__TV_BLOG_ASSETS__?.stylesheets)) {
    return __TV_BLOG_ASSETS__.stylesheets.filter((s) => typeof s === 'string' && s.startsWith('/'));
  }
  return [];
}

function renderDocumentShell(options: {
  title: string;
  description: string;
  canonicalUrl: string;
  ogImageUrl?: string;
  ogType?: 'website' | 'article';
  publishedIso?: string;
  author?: string;
  jsonLd: Record<string, unknown>;
  isIndexable: boolean;
  analyticsPath: string;
  includeAdSenseUnit?: boolean;
  bodyHtml: string;
}): string {
  const stylesheets = getInjectedStylesheets();
  const adsClient = (
    process.env.ADSENSE_CLIENT_ID ||
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID ||
    ''
  ).trim();
  const adsEnabled =
    (process.env.ADS_ENABLED || process.env.NEXT_PUBLIC_ADS_ENABLED) === 'true';
  const blogSlot = (
    process.env.ADSENSE_SLOT_BLOG ||
    process.env.NEXT_PUBLIC_ADSENSE_SLOT_BLOG ||
    ''
  ).trim();
  const hasAdsClient = isValidAdSenseClientId(adsClient);
  const gaId = (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-3WN3NTGX0M').trim();
  const clarityId = (process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID || 'x9dynjqcqd').trim();

  const adSectionHtml =
    options.includeAdSenseUnit && options.isIndexable && adsEnabled && hasAdsClient && blogSlot
      ? `<aside aria-label="Advertisement" class="my-6 overflow-hidden rounded-2xl border border-slate-200/70 bg-slate-50/40 px-3 py-3 text-center dark:border-slate-800/70 dark:bg-slate-900/30">
           <p class="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400">Advertisement</p>
           <div class="min-h-[100px] w-full flex items-center justify-center">
             <ins class="adsbygoogle block w-full" style="display:block;min-height:90px" data-ad-client="${escapeHtml(adsClient)}" data-ad-slot="${escapeHtml(blogSlot)}" data-ad-format="auto" data-full-width-responsive="true"></ins>
           </div>
           <script>(window.adsbygoogle=window.adsbygoogle||[]).push({});</script>
         </aside>`
      : '';

  const ogImage = options.ogImageUrl
    ? new URL(options.ogImageUrl, 'https://toolvines.com').href
    : 'https://toolvines.com/og-image.png';

  return `<!DOCTYPE html>
<html lang="en" class="bg-slate-50 dark:bg-slate-950">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(options.title)}</title>
  <meta name="description" content="${escapeHtml(options.description)}" />
  ${options.isIndexable ? '<meta name="robots" content="index, follow" />' : '<meta name="robots" content="noindex, nofollow" />'}
  <link rel="canonical" href="${escapeHtml(options.canonicalUrl)}" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" />
  ${stylesheets.map((href) => `<link rel="stylesheet" href="${escapeHtml(href)}" />`).join('\n  ')}
  ${options.isIndexable && hasAdsClient ? `<meta name="google-adsense-account" content="${escapeHtml(adsClient)}" />` : ''}
  <meta property="og:title" content="${escapeHtml(options.title)}" />
  <meta property="og:description" content="${escapeHtml(options.description)}" />
  <meta property="og:url" content="${escapeHtml(options.canonicalUrl)}" />
  <meta property="og:site_name" content="ToolVines" />
  <meta property="og:type" content="${options.ogType || 'website'}" />
  <meta property="og:image" content="${escapeHtml(ogImage)}" />
  ${options.publishedIso ? `<meta property="article:published_time" content="${escapeHtml(options.publishedIso)}" />` : ''}
  ${options.author ? `<meta property="article:author" content="${escapeHtml(options.author)}" />` : ''}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(options.title)}" />
  <meta name="twitter:description" content="${escapeHtml(options.description)}" />
  <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
  <script type="application/ld+json">${jsonForScript(options.jsonLd)}</script>
  <script>
    try {
      var pref = localStorage.getItem('theme') || localStorage.getItem('tv_theme');
      var dark = pref === 'dark' || (!pref && window.matchMedia('(prefers-color-scheme: dark)').matches);
      if (dark) document.documentElement.classList.add('dark');
    } catch (e) {}
  </script>
  <style>
    body { font-family: 'Inter', system-ui, -apple-system, sans-serif; }
    h1, .tv-prose { overflow-wrap: anywhere; }
    .tv-prose p { margin-bottom: 1rem; }
    .tv-prose ul, .tv-prose ol { margin-bottom: 1rem; }
    .tv-prose code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  </style>
</head>
<body class="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 antialiased">
  <div id="tv-read-progress" class="fixed top-0 left-0 h-0.5 bg-indigo-600 z-50 transition-all duration-100" style="width:0%"></div>
  <header class="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-950/85 backdrop-blur-xl">
    <div class="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
      <a href="/" class="flex items-center gap-2.5 font-black text-lg tracking-tight text-slate-900 dark:text-white">
        <span class="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white text-sm font-black shadow-xs">TV</span>
        <span>ToolVines</span>
      </a>
      <nav aria-label="Primary navigation" class="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300">
        <a href="/tools" class="hover:text-indigo-600 dark:hover:text-indigo-400 transition">Tools</a>
        <a href="/categories" class="hover:text-indigo-600 dark:hover:text-indigo-400 transition">Categories</a>
        <a href="/blog" class="text-indigo-600 dark:text-indigo-400">Blog</a>
        <a href="/about" class="hidden sm:inline hover:text-indigo-600 dark:hover:text-indigo-400 transition">About</a>
        <button type="button" id="tv-theme-toggle" aria-label="Toggle color theme" class="rounded-lg border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-900 cursor-pointer">
          Theme
        </button>
      </nav>
    </div>
  </header>

  <div class="flex-1">
    ${options.bodyHtml.replace('<!--TV_AD_BLOG_SLOT-->', adSectionHtml)}
  </div>

  <footer class="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 py-10 px-4 sm:px-6 lg:px-8">
    <div class="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
      <p>&copy; ${new Date().getFullYear()} ToolVines &middot; A <strong class="text-slate-700 dark:text-slate-300">NeelStack Solutions</strong> product.</p>
      <div class="flex flex-wrap items-center gap-4 font-semibold">
        <a href="/tools" class="hover:text-indigo-600">All Tools</a>
        <a href="/blog" class="hover:text-indigo-600">Blog</a>
        <a href="/privacy" class="hover:text-indigo-600">Privacy</a>
        <a href="/cookie-policy#cookie-preferences" class="hover:text-indigo-600">Cookie choices</a>
        <a href="/terms" class="hover:text-indigo-600">Terms</a>
        <a href="/contact" class="hover:text-indigo-600">Contact</a>
      </div>
    </div>
  </footer>

  <script>
    (function () {
      var btn = document.getElementById('tv-theme-toggle');
      if (btn) {
        btn.addEventListener('click', function () {
          var isDark = document.documentElement.classList.toggle('dark');
          try { localStorage.setItem('tv_theme', isDark ? 'dark' : 'light'); localStorage.setItem('theme', isDark ? 'dark' : 'light'); } catch (e) {}
        });
      }
      var bar = document.getElementById('tv-read-progress');
      if (bar) {
        window.addEventListener('scroll', function () {
          var h = document.documentElement.scrollHeight - window.innerHeight;
          var pct = h > 0 ? Math.min(100, Math.round((window.scrollY / h) * 100)) : 0;
          bar.style.width = pct + '%';
        }, { passive: true });
      }
      try {
        fetch('/api/analytics/collect', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          credentials: 'same-origin',
          body: JSON.stringify({
            type: 'pageview',
            path: ${jsonForScript(options.analyticsPath)},
            referrer: document.referrer || '',
            device: /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'desktop',
            host: window.location.hostname
          })
        }).catch(function () {});
      } catch (e) {}
    })();
  </script>
  ${options.isIndexable ? buildBlogConsentHtml({ gaId, clarityId, adsClientId: hasAdsClient ? adsClient : '' }) : ''}
</body>
</html>`;
}

export function renderBlogIndexHtml(params: {
  posts: BlogPostSummary[];
  books: NeelStackBook[];
  isIndexable: boolean;
}): string {
  const categories = Array.from(new Set(params.posts.map((p) => p.category))).sort();
  const booksSection =
    params.books.length > 0
      ? `<section class="space-y-4">
           <div class="flex items-center justify-between">
             <div>
               <p class="text-[11px] font-black uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">NeelStack Press</p>
               <h2 class="text-xl font-black text-slate-900 dark:text-white">Books by NeelStack</h2>
             </div>
           </div>
           <div class="grid gap-4 md:grid-cols-2">
             ${params.books.map((book) => renderBookCardHtml(book, false)).join('\n')}
           </div>
         </section>`
      : '';

  const bodyHtml = `
    <main class="min-h-screen bg-linear-to-b from-slate-50 via-white to-indigo-50/20 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/10 py-14 sm:py-16">
      <div class="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8 space-y-10">
        <header class="text-center max-w-2xl mx-auto space-y-3">
          <p class="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">Technology, Guides &amp; NeelStack Books</p>
          <h1 class="text-4xl font-black text-slate-900 dark:text-slate-100 tracking-tight sm:text-5xl">ToolVines Blog</h1>
          <p class="text-base text-slate-500 dark:text-slate-400 leading-relaxed">
            Deep dives into software architecture, cloud AI, productivity workflows, and books published by NeelStack.
          </p>
          <p><a href="/write-for-us" class="inline-flex items-center rounded-xl border border-indigo-200 dark:border-indigo-800 px-4 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40">Write for the ToolVines blog</a></p>
        </header>

        ${booksSection}

        <!-- Interactive Search & Category Filters -->
        <section class="space-y-4">
          <div class="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <div id="tv-blog-filters" class="flex flex-wrap gap-2">
              <button type="button" data-category="all" class="tv-cat-btn rounded-full px-3.5 py-1.5 text-xs font-bold bg-indigo-600 text-white cursor-pointer">All (${params.posts.length})</button>
              ${categories
                .map(
                  (cat) =>
                    `<button type="button" data-category="${escapeHtml(cat.toLowerCase())}" class="tv-cat-btn rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:border-indigo-400 cursor-pointer">${escapeHtml(cat)}</button>`,
                )
                .join('')}
            </div>
            <input id="tv-blog-search" type="search" aria-label="Search blog articles" placeholder="Search articles or topics..." class="w-full sm:w-64 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          </div>

          <div id="tv-blog-grid" class="grid gap-6 md:grid-cols-2">
            ${params.posts
              .map(
                (post) => `
              <article data-cat="${escapeHtml(post.category.toLowerCase())}" data-search="${escapeHtml(`${post.title} ${post.excerpt} ${post.category} ${post.tags.join(' ')}`.toLowerCase())}" class="tv-post-card rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xs hover:border-indigo-300 dark:hover:border-indigo-700 transition-all duration-200 flex flex-col justify-between gap-4">
                <div class="space-y-3">
                  ${post.coverImageUrl && /^(?:https?:\/\/|\/)/i.test(post.coverImageUrl) ? `<a href="/blog/${escapeHtml(post.slug)}"><img src="${escapeHtml(post.coverImageUrl)}" alt="${escapeHtml(post.title)}" loading="lazy" class="w-full h-44 rounded-2xl object-cover border border-slate-100 dark:border-slate-800 mb-3" /></a>` : ''}
                  <div class="flex flex-wrap items-center gap-2 text-[11px]">
                    <span class="font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 px-2.5 py-0.5 rounded-full uppercase tracking-wider">${escapeHtml(post.category)}</span>
                    ${post.featured ? '<span class="font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full">Featured</span>' : ''}
                    <span class="text-slate-400 font-semibold">${escapeHtml(post.date)}</span>
                    <span class="text-slate-500 dark:text-slate-400 font-semibold">${escapeHtml(post.readTime)}</span>
                  </div>
                  <h2 class="text-lg font-black text-slate-900 dark:text-slate-100 tracking-tight leading-snug">
                    <a href="/blog/${escapeHtml(post.slug)}" class="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">${escapeHtml(post.title)}</a>
                  </h2>
                  <p class="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-3">${escapeHtml(post.excerpt)}</p>
                </div>
                <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span class="font-semibold text-slate-500 dark:text-slate-400">By ${escapeHtml(post.author)}</span>
                  <a href="/blog/${escapeHtml(post.slug)}" class="inline-flex items-center gap-1 font-bold text-indigo-600 dark:text-indigo-400 hover:underline">Read article &rarr;</a>
                </div>
              </article>`,
              )
              .join('\n')}
          </div>
          <p id="tv-blog-empty" class="hidden text-center text-sm text-slate-500 py-10">No articles match your filter yet.</p>
        </section>
      </div>
    </main>
    <script>
      (function () {
        var activeCat = 'all';
        var query = '';
        var cards = Array.prototype.slice.call(document.querySelectorAll('.tv-post-card'));
        var btns = Array.prototype.slice.call(document.querySelectorAll('.tv-cat-btn'));
        var search = document.getElementById('tv-blog-search');
        var empty = document.getElementById('tv-blog-empty');
        function applyFilter() {
          var shown = 0;
          cards.forEach(function (card) {
            var cat = card.getAttribute('data-cat') || '';
            var hay = card.getAttribute('data-search') || '';
            var ok = (activeCat === 'all' || cat === activeCat) && (!query || hay.indexOf(query) !== -1);
            card.style.display = ok ? '' : 'none';
            if (ok) shown++;
          });
          if (empty) empty.classList.toggle('hidden', shown > 0);
        }
        btns.forEach(function (btn) {
          btn.addEventListener('click', function () {
            activeCat = btn.getAttribute('data-category') || 'all';
            btns.forEach(function (b) {
              var on = b === btn;
              b.className = on
                ? 'tv-cat-btn rounded-full px-3.5 py-1.5 text-xs font-bold bg-indigo-600 text-white cursor-pointer'
                : 'tv-cat-btn rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:border-indigo-400 cursor-pointer';
            });
            applyFilter();
          });
        });
        if (search) {
          search.addEventListener('input', function () {
            query = (search.value || '').trim().toLowerCase();
            applyFilter();
          });
        }
      })();
    </script>`;

  return renderDocumentShell({
    title: 'ToolVines Blog — Tech Guides, Architecture & NeelStack Books',
    description:
      'Technology deep dives, cloud AI tutorials, free browser tool workflows, and featured books from NeelStack.',
    canonicalUrl: 'https://toolvines.com/blog',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: 'ToolVines Blog',
      url: 'https://toolvines.com/blog',
      publisher: { '@type': 'Organization', name: 'ToolVines', url: 'https://toolvines.com' },
      blogPost: params.posts.slice(0, 30).map((p) => ({
        '@type': 'BlogPosting',
        headline: p.title,
        description: p.excerpt,
        url: `https://toolvines.com/blog/${p.slug}`,
        datePublished: p.publishedIso,
        author: { '@type': 'Person', name: p.author },
      })),
    },
    isIndexable: params.isIndexable,
    analyticsPath: '/blog',
    bodyHtml,
  });
}

export function renderBlogPostHtml(params: {
  post: BlogPostRecord;
  books: NeelStackBook[];
  relatedTools: Tool[];
  isIndexable: boolean;
}): string {
  const { post, books, relatedTools } = params;
  const articleHtml = resolveShortcodesInHtml(post.content, books);
  const hasExplicitBooks = post.featuredBookIds.length > 0;
  const promoBooks = hasExplicitBooks
    ? post.featuredBookIds
        .map((id) => books.find((b) => b.id === id))
        .filter((b): b is NeelStackBook => Boolean(b))
    : books.filter((b) => b.featuredGlobally).slice(0, 2);

  const headings = post.headings ?? [];
  const tocHtml =
    headings.length >= 3
      ? `<nav aria-label="Table of contents" class="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60 p-4 space-y-2">
           <p class="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">On This Page</p>
           <ul class="space-y-1.5 text-xs">
             ${headings
               .map(
                 (h) =>
                   `<li class="${h.level === 3 ? 'pl-3' : ''}"><a href="#${escapeHtml(h.id)}" class="font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400">${escapeHtml(h.text)}</a></li>`,
               )
               .join('')}
           </ul>
         </nav>`
      : '';

  const booksBlock =
    promoBooks.length > 0
      ? `<section class="space-y-4">
           <div class="flex items-center justify-between">
             <h2 class="text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
               Featured NeelStack Books
             </h2>
           </div>
           <div class="space-y-4">
             ${promoBooks.map((book) => renderBookCardHtml(book, false)).join('\n')}
           </div>
         </section>`
      : '';

  const toolsBlock =
    relatedTools.length > 0
      ? `<section class="rounded-3xl border border-indigo-100 dark:border-indigo-900/60 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xs">
           <h2 class="text-xs font-black uppercase text-slate-800 dark:text-slate-200 tracking-wider">
             Recommended Interactive Tools
           </h2>
           <div class="grid gap-4 sm:grid-cols-2">
             ${relatedTools
               .map(
                 (t) =>
                   `<a href="/tools/${escapeHtml(t.id)}" class="group block rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 p-4 hover:border-indigo-400 transition">
                      <span class="text-2xl mb-1.5 block">${escapeHtml(t.icon)}</span>
                      <h3 class="font-bold text-xs text-slate-900 dark:text-slate-100 group-hover:text-indigo-600">${escapeHtml(t.name)}</h3>
                      <p class="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2">${escapeHtml(t.description)}</p>
                    </a>`,
               )
               .join('')}
           </div>
         </section>`
      : '';

  const seoTitle = post.seoTitle || `${post.title} | ToolVines Blog`;
  const seoDesc = post.seoDescription || post.excerpt;

  const bodyHtml = `
    <main class="min-h-screen bg-linear-to-b from-slate-50 via-white to-indigo-50/20 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/10 py-10 sm:py-14">
      <div class="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8 space-y-8">
        <div class="flex flex-col gap-3">
          <a href="/blog" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 w-fit">
            &larr; Back to Blog
          </a>
          <nav class="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
            <a href="/" class="hover:text-indigo-600">Home</a><span>/</span>
            <a href="/blog" class="hover:text-indigo-600">Blog</a><span>/</span>
            <span class="text-slate-500 truncate max-w-xs">${escapeHtml(post.title)}</span>
          </nav>
        </div>

        <header class="space-y-4 border-b border-slate-200 dark:border-slate-800 pb-6">
          <div class="flex flex-wrap items-center gap-2">
            <span class="inline-block font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900 px-2.5 py-0.5 rounded-full text-xs uppercase tracking-wider">
              ${escapeHtml(post.category)}
            </span>
            ${post.tags
              .slice(0, 4)
              .map(
                (tag) =>
                  `<span class="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">#${escapeHtml(tag)}</span>`,
              )
              .join('')}
          </div>
          <h1 class="text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight sm:text-4xl leading-tight">
            ${escapeHtml(post.title)}
          </h1>
          <div class="flex flex-wrap items-center gap-4 text-xs font-bold text-slate-500 dark:text-slate-400">
            <span>${escapeHtml(post.date)}</span>
            <span>&middot; By ${escapeHtml(post.author)}</span>
            <span>&middot; ${escapeHtml(post.readTime)}</span>
          </div>
          ${post.coverImageUrl && /^(?:https?:\/\/|\/)/i.test(post.coverImageUrl) ? `<img src="${escapeHtml(post.coverImageUrl)}" alt="${escapeHtml(post.title)}" class="w-full rounded-2xl border border-slate-200 dark:border-slate-800 max-h-80 object-cover mt-4" />` : ''}
        </header>

        ${tocHtml}

        <article class="tv-prose text-slate-700 dark:text-slate-300 leading-relaxed text-sm sm:text-base bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xs">
          ${articleHtml}
        </article>

        ${booksBlock}
        ${toolsBlock}
        <!--TV_AD_BLOG_SLOT-->

        <section class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex items-start gap-4">
          <div class="h-11 w-11 shrink-0 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-900 flex items-center justify-center font-black text-indigo-600 dark:text-indigo-400 text-sm">
            ${escapeHtml(
              post.author
                .split(' ')
                .map((n) => n[0] || '')
                .join('')
                .slice(0, 2)
                .toUpperCase(),
            )}
          </div>
          <div class="space-y-1">
            <p class="text-xs font-black text-slate-900 dark:text-white">${escapeHtml(post.author)}</p>
            <p class="text-[11px] font-bold text-indigo-600 dark:text-indigo-400">${escapeHtml(post.authorRole || (post.guest ? 'Guest author' : 'NeelStack Engineering & Editorial'))}</p>
            <p class="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              ${escapeHtml(post.authorBio || (post.guest ? 'Guest post. The views are the author’s own.' : 'Publishing practical guides on developer tooling, cloud AI engineering, and NeelStack technical books.'))}
            </p>
          </div>
        </section>
      </div>
    </main>`;

  return renderDocumentShell({
    title: seoTitle,
    description: seoDesc,
    canonicalUrl: `https://toolvines.com/blog/${post.slug}`,
    ogImageUrl: post.coverImageUrl,
    ogType: 'article',
    publishedIso: post.publishedIso,
    author: post.author,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.excerpt,
      datePublished: post.publishedIso,
      dateModified: post.updatedAt || post.publishedIso,
      image: post.coverImageUrl
        ? new URL(post.coverImageUrl, 'https://toolvines.com').href
        : 'https://toolvines.com/og-image.png',
      author: {
        '@type': 'Person',
        name: post.author,
        ...(post.guest ? {} : { url: 'https://toolvines.com/team' }),
      },
      publisher: { '@type': 'Organization', name: 'ToolVines', url: 'https://toolvines.com' },
      mainEntityOfPage: { '@type': 'WebPage', '@id': `https://toolvines.com/blog/${post.slug}` },
    },
    isIndexable: params.isIndexable,
    analyticsPath: `/blog/${post.slug}`,
    includeAdSenseUnit: true,
    bodyHtml,
  });
}

export function renderBlogNotFoundHtml(slug: string): string {
  const bodyHtml = `
    <main class="min-h-[65vh] flex items-center justify-center px-4 py-16">
      <div class="max-w-md text-center space-y-4">
        <p class="text-xs font-black uppercase tracking-widest text-indigo-600">404 &middot; Article Not Found</p>
        <h1 class="text-3xl font-black text-slate-900 dark:text-white">This article could not be found</h1>
        <p class="text-sm text-slate-600 dark:text-slate-400">
          No published post exists at <code class="font-mono">/blog/${escapeHtml(slug)}</code>.
        </p>
        <a href="/blog" class="inline-flex items-center rounded-xl bg-indigo-600 hover:bg-indigo-700 px-5 py-2.5 text-xs font-bold text-white transition">
          Browse All Blog Articles &rarr;
        </a>
      </div>
    </main>`;

  return renderDocumentShell({
    title: 'Article Not Found | ToolVines Blog',
    description: 'Requested ToolVines blog post was not found.',
    canonicalUrl: 'https://toolvines.com/blog',
    jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Not Found' },
    isIndexable: false,
    analyticsPath: '/404',
    bodyHtml,
  });
}
