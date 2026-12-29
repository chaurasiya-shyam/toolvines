import type { BlogHeading } from '@/lib/blog/types';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(raw: string): string {
  return raw.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function isSafeHttpOrRelativeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  if (/^https?:\/\//i.test(trimmed)) return true;
  if (/^mailto:/i.test(trimmed)) return true;
  return false;
}

export function slugifyText(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function computeReadTime(text: string): string {
  const plain = text.replace(/<[^>]*>/g, ' ').trim();
  const words = plain ? plain.split(/\s+/).length : 0;
  const mins = Math.max(1, Math.ceil(words / 200));
  return `${mins} min read`;
}

/**
 * Strips potentially dangerous scripts, event handlers, and javascript: URIs while
 * keeping editorial HTML elements & Tailwind classes intact.
 */
export function sanitizeBlogHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<(object|embed|form|input|button|meta|base)[^>]*>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data:text\/html)[^"']*\2/gi, '$1="#"');
}

function renderInlineMarkdown(text: string): string {
  const codeSpans: string[] = [];
  let working = text.replace(/`([^`]+)`/g, (_match, code: string) => {
    const idx = codeSpans.length;
    codeSpans.push(
      `<code class="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-xs font-mono text-indigo-700 dark:text-indigo-300">${escapeHtml(code)}</code>`,
    );
    return `\x00CSPAN${idx}\x00`;
  });

  working = escapeHtml(working);

  // Links: [label](url)
  working = working.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, rawUrl: string) => {
    const decodedUrl = rawUrl.replace(/&amp;/g, '&');
    if (!isSafeHttpOrRelativeUrl(decodedUrl)) return label;
    const isExternal = /^https?:\/\//i.test(decodedUrl) && !decodedUrl.includes('toolvines.com');
    const rel = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${escapeAttr(decodedUrl)}"${rel} class="text-indigo-600 dark:text-indigo-400 font-bold underline decoration-indigo-300 underline-offset-2 hover:text-indigo-700">${label}</a>`;
  });

  // Bold & italic
  working = working.replace(/\*\*([^*]+)\*\*/g, '<strong class="font-bold text-slate-900 dark:text-slate-100">$1</strong>');
  working = working.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');

  working = working.replace(/\x00CSPAN(\d+)\x00/g, (_m, idxStr: string) => codeSpans[Number(idxStr)] || '');
  return working;
}

/**
 * Clean, deterministic Markdown-to-Tailwind-HTML renderer for ToolVines technology & book articles.
 * Preserves [book] / [book:id] / [tool:id] shortcodes cleanly as block markers.
 */
export function renderMarkdownToHtml(markdown: string): string {
  const normalized = markdown.replace(/\r\n/g, '\n').trim();
  if (!normalized) return '';

  const lines = normalized.split('\n');
  const htmlParts: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? '';
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code blocks
    const fenceMatch = trimmed.match(/^```([a-zA-Z0-9_-]*)$/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || 'code';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !(lines[i] ?? '').trim().startsWith('```')) {
        codeLines.push(lines[i] ?? '');
        i++;
      }
      if (i < lines.length) i++;
      htmlParts.push(
        `<div class="my-5 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-slate-100">` +
          `<div class="flex items-center justify-between border-b border-slate-800 bg-slate-950/80 px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400"><span>${escapeHtml(lang)}</span></div>` +
          `<pre class="p-4 text-xs leading-relaxed overflow-x-auto font-mono"><code>${escapeHtml(codeLines.join('\n'))}</code></pre>` +
        `</div>`,
      );
      continue;
    }

    // Shortcodes on own line: [book], [book:id], [tool:id]
    const bookShortcode = trimmed.match(/^\[book(?::([a-z0-9-]+))?\]$/i);
    if (bookShortcode) {
      const bid = bookShortcode[1] ? ` data-book-id="${escapeAttr(bookShortcode[1].toLowerCase())}"` : '';
      htmlParts.push(`<div data-tv-shortcode="book"${bid}></div>`);
      i++;
      continue;
    }
    const toolShortcode = trimmed.match(/^\[tool:([a-z0-9-]+)\]$/i);
    if (toolShortcode) {
      htmlParts.push(`<div data-tv-shortcode="tool" data-tool-id="${escapeAttr(toolShortcode[1].toLowerCase())}"></div>`);
      i++;
      continue;
    }

    // Standalone image line: ![alt](url)
    const imgMatch = trimmed.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (imgMatch && isSafeHttpOrRelativeUrl(imgMatch[2] || '')) {
      const alt = escapeHtml(imgMatch[1] || 'Blog visual');
      const src = escapeAttr(imgMatch[2] || '');
      htmlParts.push(
        `<figure class="my-6 space-y-2"><img src="${src}" alt="${alt}" loading="lazy" class="w-full rounded-2xl border border-slate-200 dark:border-slate-800 object-cover max-h-[420px]" />` +
          (alt ? `<figcaption class="text-center text-xs text-slate-500 dark:text-slate-400">${alt}</figcaption>` : '') +
        `</figure>`,
      );
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(?:---|\*\*\*|___)$/.test(trimmed)) {
      htmlParts.push('<hr class="my-6 border-slate-200 dark:border-slate-800" />');
      i++;
      continue;
    }

    // Headings (##, ###, #)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = Math.min(3, Math.max(2, headingMatch[1].length)) as 2 | 3;
      const rawHeading = headingMatch[2].trim();
      const id = slugifyText(rawHeading) || `section-${htmlParts.length + 1}`;
      const cls =
        level === 2
          ? 'text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 mt-8 mb-3 scroll-mt-24'
          : 'text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 mt-6 mb-2.5 scroll-mt-24';
      htmlParts.push(`<h${level} id="${escapeAttr(id)}" class="${cls}">${renderInlineMarkdown(rawHeading)}</h${level}>`);
      i++;
      continue;
    }

    // Blockquotes
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && (lines[i] ?? '').trim().startsWith('>')) {
        quoteLines.push((lines[i] ?? '').trim().replace(/^>\s?/, ''));
        i++;
      }
      htmlParts.push(
        `<blockquote class="my-5 rounded-r-2xl border-l-4 border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30 px-4 py-3 text-slate-700 dark:text-slate-300 italic">${renderInlineMarkdown(quoteLines.join(' '))}</blockquote>`,
      );
      continue;
    }

    // Tables (header row | sep row)
    if (trimmed.includes('|') && i + 1 < lines.length && /^\|?[\s:-]+\|/.test((lines[i + 1] ?? '').trim())) {
      const parseRow = (rowStr: string) =>
        rowStr
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => cell.trim());

      const headers = parseRow(trimmed);
      i += 2; // Skip header & separator
      const rows: string[][] = [];
      while (i < lines.length && (lines[i] ?? '').trim().includes('|')) {
        rows.push(parseRow(lines[i] ?? ''));
        i++;
      }

      const ths = headers
        .map((h) => `<th class="px-3 py-2 text-left font-bold text-slate-800 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700">${renderInlineMarkdown(h)}</th>`)
        .join('');
      const trs = rows
        .map(
          (row) =>
            `<tr class="border-b border-slate-100 dark:border-slate-800/80">${headers
              .map((_, idx) => `<td class="px-3 py-2 text-slate-600 dark:text-slate-300">${renderInlineMarkdown(row[idx] || '')}</td>`)
              .join('')}</tr>`,
        )
        .join('');

      htmlParts.push(
        `<div class="my-5 overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800"><table class="w-full text-xs sm:text-sm"><thead><tr class="bg-slate-50 dark:bg-slate-900/80">${ths}</tr></thead><tbody>${trs}</tbody></table></div>`,
      );
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test((lines[i] ?? '').trim())) {
        items.push((lines[i] ?? '').trim().replace(/^[-*+]\s+/, ''));
        i++;
      }
      htmlParts.push(
        `<ul class="list-disc pl-6 space-y-2 my-4">${items.map((item) => `<li>${renderInlineMarkdown(item)}</li>`).join('')}</ul>`,
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test((lines[i] ?? '').trim())) {
        items.push((lines[i] ?? '').trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      htmlParts.push(
        `<ol class="list-decimal pl-6 space-y-2 my-4">${items.map((item) => `<li>${renderInlineMarkdown(item)}</li>`).join('')}</ol>`,
      );
      continue;
    }

    // Paragraph (consume until blank or block starter)
    const paraLines: string[] = [trimmed];
    i++;
    while (i < lines.length) {
      const next = (lines[i] ?? '').trim();
      if (
        !next ||
        next.startsWith('#') ||
        next.startsWith('```') ||
        next.startsWith('>') ||
        /^[-*+]\s+/.test(next) ||
        /^\d+\.\s+/.test(next) ||
        /^\[(?:book|tool)(?::[^\]]+)?\]$/i.test(next) ||
        /^(?:---|\*\*\*|___)$/.test(next)
      ) {
        break;
      }
      paraLines.push(next);
      i++;
    }
    const cls =
      htmlParts.length === 0
        ? 'lead text-base sm:text-lg text-slate-600 dark:text-slate-300 font-medium'
        : '';
    htmlParts.push(`<p${cls ? ` class="${cls}"` : ''}>${renderInlineMarkdown(paraLines.join(' '))}</p>`);
  }

  return sanitizeBlogHtml(htmlParts.join('\n\n'));
}

/**
 * Extracts H2/H3 headings from rendered HTML (and ensures each heading carries an `id`).
 */
export function extractAndEnsureHeadingIds(html: string): {
  htmlWithIds: string;
  headings: BlogHeading[];
} {
  const headings: BlogHeading[] = [];
  const usedIds = new Set<string>();

  const htmlWithIds = html.replace(
    /<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi,
    (_full, levelStr: string, attrs: string, inner: string) => {
      const level = Number(levelStr) as 2 | 3;
      const plainText = inner.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
      const existingIdMatch = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i);
      let id = existingIdMatch?.[1] || slugifyText(plainText) || `section-${headings.length + 1}`;
      if (usedIds.has(id)) {
        id = `${id}-${headings.length + 1}`;
      }
      usedIds.add(id);

      if (plainText) {
        headings.push({ id, text: plainText, level });
      }

      if (existingIdMatch) {
        return `<h${level}${attrs}>${inner}</h${level}>`;
      }
      return `<h${level} id="${escapeAttr(id)}"${attrs}>${inner}</h${level}>`;
    },
  );

  return { htmlWithIds, headings };
}
