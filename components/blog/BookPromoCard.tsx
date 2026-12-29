'use client';

import type { BookAccentColor, NeelStackBook } from '@/lib/blog/types';

function accentStyles(color: BookAccentColor) {
  switch (color) {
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

export function BookPromoCard({ book }: { book: NeelStackBook }) {
  const styles = accentStyles(book.accentColor);
  const safeBuy = /^https?:\/\//i.test(book.buyUrl) ? book.buyUrl : '#';
  const safeSample = book.sampleUrl && /^https?:\/\//i.test(book.sampleUrl) ? book.sampleUrl : null;
  const safeCover =
    book.coverImageUrl && /^(?:https?:\/\/|\/)/i.test(book.coverImageUrl)
      ? book.coverImageUrl
      : null;

  return (
    <aside
      aria-label={`NeelStack Book: ${book.title}`}
      className={`rounded-2xl border ${styles.border} bg-gradient-to-br from-white via-slate-50/70 to-indigo-50/30 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/20 p-5 shadow-xs`}
    >
      <div className="flex flex-col sm:flex-row gap-4 sm:items-center">
        {safeCover ? (
          <img
            src={safeCover}
            alt={`${book.title} book cover`}
            loading="lazy"
            className="h-36 w-28 sm:h-40 sm:w-32 shrink-0 rounded-xl object-cover border border-slate-200/80 dark:border-slate-700 shadow-md"
          />
        ) : (
          <div
            className={`h-36 w-28 sm:h-40 sm:w-32 shrink-0 rounded-xl bg-gradient-to-br ${styles.coverBg} p-3 flex flex-col justify-between text-white shadow-md border border-white/20`}
          >
            <span className="text-[9px] font-black uppercase tracking-widest opacity-85">
              NeelStack
            </span>
            <div className="space-y-1">
              <p className="text-xs font-black leading-tight line-clamp-3">{book.title}</p>
              <p className="text-[9px] font-semibold opacity-80 truncate">{book.author}</p>
            </div>
          </div>
        )}

        <div className="flex-1 space-y-2 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${styles.badge}`}
            >
              {book.badge || 'NeelStack Book'}
            </span>
            {book.priceLabel && (
              <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                {book.priceLabel}
              </span>
            )}
          </div>

          <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-snug">
            {book.title}
          </h3>
          {book.subtitle && (
            <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              {book.subtitle}
            </p>
          )}
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {book.description}
          </p>

          <div className="pt-1 flex flex-wrap items-center gap-2.5">
            <a
              href={safeBuy}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-xs transition ${styles.button}`}
            >
              {book.ctaLabel || 'Get the Book'} &rarr;
            </a>
            {safeSample && (
              <a
                href={safeSample}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                Preview Sample
              </a>
            )}
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              By {book.author}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
