import type { LightTool as Tool } from '@/lib/catalog/light-tool';
import { getLightToolById as getToolById } from '@/lib/catalog/light';
import type { NeelStackBook } from '@/lib/blog/types';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveBookAccentClasses(accent: NeelStackBook['accentColor']) {
  switch (accent) {
    case 'emerald':
      return {
        border: 'border-emerald-200 dark:border-emerald-900/70',
        coverBg: 'from-emerald-600 via-teal-600 to-cyan-700',
        badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
        button: 'bg-emerald-600 hover:bg-emerald-700 text-white',
      };
    case 'amber':
      return {
        border: 'border-amber-200 dark:border-amber-900/70',
        coverBg: 'from-amber-500 via-orange-600 to-rose-700',
        badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
        button: 'bg-amber-600 hover:bg-amber-700 text-white',
      };
    case 'rose':
      return {
        border: 'border-rose-200 dark:border-rose-900/70',
        coverBg: 'from-rose-600 via-pink-600 to-purple-700',
        badge: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
        button: 'bg-rose-600 hover:bg-rose-700 text-white',
      };
    case 'violet':
      return {
        border: 'border-violet-200 dark:border-violet-900/70',
        coverBg: 'from-violet-600 via-purple-600 to-indigo-700',
        badge: 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300',
        button: 'bg-violet-600 hover:bg-violet-700 text-white',
      };
    case 'indigo':
    default:
      return {
        border: 'border-indigo-200 dark:border-indigo-900/70',
        coverBg: 'from-indigo-600 via-blue-600 to-violet-700',
        badge: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300',
        button: 'bg-indigo-600 hover:bg-indigo-700 text-white',
      };
  }
}

export function renderBookCardHtml(book: NeelStackBook, inline = false): string {
  const accent = resolveBookAccentClasses(book.accentColor);
  const safeBuy = /^https?:\/\//i.test(book.buyUrl) ? book.buyUrl : 'https://neelstack.com';
  const safeSample = book.sampleUrl && /^https?:\/\//i.test(book.sampleUrl) ? book.sampleUrl : null;
  const safeCover =
    book.coverImageUrl && /^(?:https?:\/\/|\/)/i.test(book.coverImageUrl)
      ? book.coverImageUrl
      : null;

  const coverHtml = safeCover
    ? `<img src="${escapeHtml(safeCover)}" alt="${escapeHtml(book.title)} book cover" loading="lazy" class="h-36 w-28 sm:h-40 sm:w-32 shrink-0 rounded-xl object-cover border border-slate-200/80 dark:border-slate-700 shadow-md" />`
    : `<div class="h-36 w-28 sm:h-40 sm:w-32 shrink-0 rounded-xl bg-gradient-to-br ${accent.coverBg} p-3 flex flex-col justify-between text-white shadow-md border border-white/20">
         <span class="text-[9px] font-black uppercase tracking-widest opacity-85">NeelStack</span>
         <div class="space-y-1">
           <p class="text-xs font-black leading-tight line-clamp-3">${escapeHtml(book.title)}</p>
           <p class="text-[9px] font-semibold opacity-80 truncate">${escapeHtml(book.author)}</p>
         </div>
       </div>`;

  return `
    <aside aria-label="NeelStack Book Recommendation" class="${inline ? 'my-6' : ''} rounded-2xl border ${accent.border} bg-gradient-to-br from-white via-slate-50/60 to-indigo-50/30 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/20 p-5 shadow-xs">
      <div class="flex flex-col sm:flex-row gap-4 sm:items-center">
        ${coverHtml}
        <div class="flex-1 space-y-2 min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <span class="inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${accent.badge}">
              ${escapeHtml(book.badge || 'NeelStack Book')}
            </span>
            ${book.priceLabel ? `<span class="text-[11px] font-bold text-slate-600 dark:text-slate-300">${escapeHtml(book.priceLabel)}</span>` : ''}
          </div>
          <h3 class="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug">
            ${escapeHtml(book.title)}
          </h3>
          ${book.subtitle ? `<p class="text-xs font-semibold text-indigo-700 dark:text-indigo-300">${escapeHtml(book.subtitle)}</p>` : ''}
          <p class="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            ${escapeHtml(book.description)}
          </p>
          <div class="pt-1 flex flex-wrap items-center gap-2.5">
            <a href="${escapeHtml(safeBuy)}" target="_blank" rel="noopener noreferrer sponsored" class="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-xs transition ${accent.button}">
              ${escapeHtml(book.ctaLabel || 'Get the Book')} &rarr;
            </a>
            ${safeSample ? `<a href="${escapeHtml(safeSample)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition">Preview Sample</a>` : ''}
            <span class="text-[11px] text-slate-500 dark:text-slate-400">By ${escapeHtml(book.author)}</span>
          </div>
        </div>
      </div>
    </aside>`;
}

export function renderInlineToolCardHtml(tool: Tool): string {
  return `
    <div class="my-5 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/70 bg-indigo-50/30 dark:bg-indigo-950/20 p-4 flex items-center justify-between gap-4">
      <div class="flex items-center gap-3 min-w-0">
        <span class="text-2xl shrink-0">${escapeHtml(tool.icon)}</span>
        <div class="min-w-0">
          <p class="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Interactive ToolVines Utility</p>
          <p class="text-sm font-black text-slate-900 dark:text-white truncate">${escapeHtml(tool.name)}</p>
          <p class="text-xs text-slate-600 dark:text-slate-300 line-clamp-1">${escapeHtml(tool.description)}</p>
        </div>
      </div>
      <a href="/tools/${escapeHtml(tool.id)}" class="shrink-0 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-bold text-white transition">
        Open Tool &rarr;
      </a>
    </div>`;
}

export function resolveShortcodesInHtml(html: string, books: NeelStackBook[]): string {
  let resolved = html.replace(
    /<div data-tv-shortcode="book"(?:\s+data-book-id="([^"]+)")?\s*><\/div>/gi,
    (_m, bookId?: string) => {
      const target = bookId
        ? books.find((b) => b.id === bookId)
        : books.find((b) => b.featuredGlobally) || books[0];
      return target ? renderBookCardHtml(target, true) : '';
    },
  );

  resolved = resolved.replace(
    /<div data-tv-shortcode="tool"\s+data-tool-id="([^"]+)"\s*><\/div>/gi,
    (_m, toolId: string) => {
      const tool = getToolById(toolId);
      return tool ? renderInlineToolCardHtml(tool) : '';
    },
  );

  return resolved;
}
