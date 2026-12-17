export interface MarkdownMetrics {
  characters: number;
  words: number;
  lines: number;
  readingTimeMinutes: number;
  headings: number;
  links: number;
  codeBlocks: number;
  tables: number;
}

const SAFE_URL_PROTOCOLS = /^(https?:|mailto:|tel:|\/|#|\.\.?\/)/i;

function isSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (/^(javascript|vbscript|data):/i.test(trimmed)) return false;
  return SAFE_URL_PROTOCOLS.test(trimmed) || !trimmed.includes(':');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function unescapeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function renderInlineMarkdown(text: string): string {
  const placeholders: string[] = [];
  const hold = (html: string): string => {
    const idx = placeholders.length;
    placeholders.push(html);
    return `\u0000PH${idx}\u0000`;
  };

  // Preserve escaped characters cleanly
  let working = text.replace(/\\([\\`*_{}[\]()#+\-.!|>~])/g, (_, ch) => hold(escapeHtml(ch)));

  // Inline code spans (supports double-backtick fences too)
  working = working.replace(/``([^`]+?)``|`([^`]+?)`/g, (_, dbl, single) => {
    const code = dbl ?? single ?? '';
    return hold(`<code>${escapeHtml(code)}</code>`);
  });

  // Images ![alt](url "title")
  working = working.replace(
    /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g,
    (_, alt: string, rawUrl: string, title?: string) => {
      if (!isSafeUrl(rawUrl)) return hold(escapeHtml(alt));
      const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
      return hold(`<img src="${escapeHtml(rawUrl.trim())}" alt="${escapeHtml(alt)}"${titleAttr} />`);
    }
  );

  // Links [label](url "title")
  working = working.replace(
    /\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g,
    (_, label: string, rawUrl: string, title?: string) => {
      if (!isSafeUrl(rawUrl)) return escapeHtml(label);
      const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
      const relAttr = /^https?:/i.test(rawUrl.trim()) ? ' target="_blank" rel="noopener noreferrer"' : '';
      return hold(
        `<a href="${escapeHtml(rawUrl.trim())}"${titleAttr}${relAttr}>${renderInlineMarkdown(label)}</a>`
      );
    }
  );

  // Bare autolinks https://...
  working = working.replace(
    /(^|[\s(])(https?:\/\/[^\s<)]+)/gi,
    (_, prefix: string, url: string) =>
      `${prefix}${hold(`<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(url)}</a>`)}`
  );

  // Escape remaining raw HTML characters safely
  working = escapeHtml(working);

  // Strikethrough, Bold+Italic, Bold, Italic, Highlight
  working = working.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  working = working.replace(/==([^=]+)==/g, '<mark>$1</mark>');
  working = working.replace(/\*\*\*([^*]+)\*\*\*|___([^_]+)___/g, '<strong><em>$1$2</em></strong>');
  working = working.replace(/\*\*([^*]+)\*\*|__([^_]+)__/g, '<strong>$1$2</strong>');
  working = working.replace(/\*([^*]+)\*|(?<!\w)_([^_]+)_(?!\w)/g, '<em>$1$2</em>');

  return working.replace(/\u0000PH(\d+)\u0000/g, (_, idx) => placeholders[Number(idx)] ?? '');
}

function splitTableCells(rowLine: string): string[] {
  const trimmed = rowLine.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparatorRow(line: string): string[] | null {
  const trimmed = line.trim();
  if (!trimmed.includes('-')) return null;
  const cells = splitTableCells(trimmed);
  if (cells.length === 0) return null;
  const alignments: string[] = [];
  for (const cell of cells) {
    if (!/^:?-{3,}:?$/.test(cell)) return null;
    if (cell.startsWith(':') && cell.endsWith(':')) alignments.push('center');
    else if (cell.endsWith(':')) alignments.push('right');
    else if (cell.startsWith(':')) alignments.push('left');
    else alignments.push('');
  }
  return alignments;
}

export function markdownToHtml(markdown: string): string {
  if (!markdown || !markdown.trim()) return '';

  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // 1. Fenced code block ```lang
    const fenceMatch = /^(`{3,}|~{3,})\s*([a-zA-Z0-9_-]*)\s*$/.exec(trimmed);
    if (fenceMatch) {
      const fence = fenceMatch[1];
      const lang = fenceMatch[2];
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(fence[0].repeat(fence.length))) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      const classAttr = lang ? ` class="language-${escapeHtml(lang)}"` : '';
      out.push(`<pre><code${classAttr}>${escapeHtml(codeLines.join('\n'))}</code></pre>`);
      continue;
    }

    // 2. ATX Heading (# ... ######)
    const headingMatch = /^(#{1,6})\s+(.+?)\s*#*\s*$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const contentHtml = renderInlineMarkdown(headingMatch[2]);
      const id = slugifyHeading(headingMatch[2]);
      const idAttr = id ? ` id="${escapeHtml(id)}"` : '';
      out.push(`<h${level}${idAttr}>${contentHtml}</h${level}>`);
      i++;
      continue;
    }

    // 3. Horizontal Rule (---, ***, ___)
    if (/^(\*\s*\*\s*\*|-\s*-\s*-|_\s*_\s*_)[*\-_\s]*$/.test(trimmed)) {
      out.push('<hr />');
      i++;
      continue;
    }

    // 4. GFM Table
    if (line.includes('|') && i + 1 < lines.length) {
      const alignments = isTableSeparatorRow(lines[i + 1]);
      if (alignments) {
        const headerCells = splitTableCells(line);
        const headHtml = headerCells
          .map((cell, idx) => {
            const align = alignments[idx] ? ` style="text-align: ${alignments[idx]}"` : '';
            return `<th${align}>${renderInlineMarkdown(cell)}</th>`;
          })
          .join('');
        i += 2;
        const bodyRows: string[] = [];
        while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
          const rowCells = splitTableCells(lines[i]);
          const rowHtml = headerCells
            .map((_, idx) => {
              const align = alignments[idx] ? ` style="text-align: ${alignments[idx]}"` : '';
              return `<td${align}>${renderInlineMarkdown(rowCells[idx] ?? '')}</td>`;
            })
            .join('');
          bodyRows.push(`<tr>${rowHtml}</tr>`);
          i++;
        }
        out.push(
          `<table><thead><tr>${headHtml}</tr></thead><tbody>${bodyRows.join('')}</tbody></table>`
        );
        continue;
      }
    }

    // 5. Blockquote (> ...)
    if (/^>\s?/.test(trimmed)) {
      const quoteLines: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i].trim())) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      out.push(`<blockquote>${markdownToHtml(quoteLines.join('\n'))}</blockquote>`);
      continue;
    }

    // 6. Ordered or Unordered List (+ Task lists)
    const listStart = /^(\s*)([-*+]|\d+\.)\s+(.*)$/.exec(line);
    if (listStart) {
      const isOrdered = /^\d+\./.test(listStart[2]);
      const tag = isOrdered ? 'ol' : 'ul';
      const items: string[] = [];

      while (i < lines.length) {
        const curMatch = /^(\s*)([-*+]|\d+\.)\s+(.*)$/.exec(lines[i]);
        if (!curMatch) break;
        const curOrdered = /^\d+\./.test(curMatch[2]);
        if (curOrdered !== isOrdered) break;
        let itemText = curMatch[3];
        const taskMatch = /^\[(x|X| )\]\s+(.*)$/.exec(itemText);
        if (taskMatch) {
          const checked = taskMatch[1].toLowerCase() === 'x';
          itemText = taskMatch[2];
          items.push(
            `<li><input type="checkbox"${checked ? ' checked' : ''} disabled /> ${renderInlineMarkdown(itemText)}</li>`
          );
        } else {
          items.push(`<li>${renderInlineMarkdown(itemText)}</li>`);
        }
        i++;
      }
      out.push(`<${tag}>${items.join('')}</${tag}>`);
      continue;
    }

    // 7. Paragraph block (accumulate until blank line or block start)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i];
      const curTrim = cur.trim();
      if (!curTrim) break;
      if (
        /^(`{3,}|~{3,})/.test(curTrim) ||
        /^#{1,6}\s+/.test(curTrim) ||
        /^>\s?/.test(curTrim) ||
        /^(\*\s*\*\s*\*|-\s*-\s*-|_\s*_\s*_)[*\-_\s]*$/.test(curTrim) ||
        /^(\s*)([-*+]|\d+\.)\s+/.test(cur) ||
        (cur.includes('|') && i + 1 < lines.length && isTableSeparatorRow(lines[i + 1]) !== null)
      ) {
        break;
      }
      paraLines.push(curTrim);
      i++;
    }
    const joined = paraLines
      .map((l) => (l.endsWith('  ') ? `${renderInlineMarkdown(l.trimEnd())}<br />` : renderInlineMarkdown(l)))
      .join('\n')
      .replace(/<br \/>\n/g, '<br />\n');
    out.push(`<p>${joined.replace(/\n(?<!<br \/>\n)/g, ' ')}</p>`);
  }

  return out.join('\n');
}

function serializeChildren(nodes: NodeListOf<ChildNode>, listDepth: number, inPre: boolean): string {
  let acc = '';
  nodes.forEach((child) => {
    acc += serializeDomNode(child, listDepth, inPre);
  });
  return acc;
}

function getAlignmentFromElement(el: Element): 'left' | 'center' | 'right' | '' {
  const alignAttr = el.getAttribute('align')?.toLowerCase();
  if (alignAttr === 'left' || alignAttr === 'center' || alignAttr === 'right') return alignAttr;
  const style = el.getAttribute('style') || '';
  const match = /text-align\s*:\s*(left|center|right)/i.exec(style);
  if (match) return match[1].toLowerCase() as 'left' | 'center' | 'right';
  return '';
}

function serializeTableElement(tableEl: Element): string {
  const rows = Array.from(tableEl.querySelectorAll('tr'));
  if (rows.length === 0) return '';

  const matrix: string[][] = [];
  let alignments: Array<'left' | 'center' | 'right' | ''> = [];

  rows.forEach((tr, rowIdx) => {
    const cells = Array.from(tr.children).filter(
      (c) => c.tagName.toLowerCase() === 'th' || c.tagName.toLowerCase() === 'td'
    );
    if (rowIdx === 0) {
      alignments = cells.map((c) => getAlignmentFromElement(c));
    }
    matrix.push(
      cells.map((c) =>
        serializeChildren(c.childNodes, 0, false).replace(/\s+/g, ' ').trim().replace(/\|/g, '\\|')
      )
    );
  });

  const colCount = Math.max(...matrix.map((r) => r.length), 1);
  const padRow = (r: string[]) => Array.from({ length: colCount }, (_, i) => r[i] ?? '');

  const header = `| ${padRow(matrix[0]).join(' | ')} |`;
  const sep = `| ${Array.from({ length: colCount }, (_, i) => {
    const al = alignments[i] ?? '';
    if (al === 'center') return ':---:';
    if (al === 'right') return '---:';
    if (al === 'left') return ':---';
    return '---';
  }).join(' | ')} |`;

  const body = matrix
    .slice(1)
    .map((r) => `| ${padRow(r).join(' | ')} |`)
    .join('\n');

  return body ? `\n\n${header}\n${sep}\n${body}\n\n` : `\n\n${header}\n${sep}\n\n`;
}

function serializeDomNode(node: Node, listDepth: number, inPre: boolean): string {
  if (node.nodeType === 3) {
    const raw = node.textContent ?? '';
    if (inPre) return raw;
    // Collapse pure inter-element whitespace cleanly while keeping meaningful inline spaces
    return raw.replace(/\s+/g, ' ');
  }

  if (node.nodeType !== 1) return '';
  const el = node as Element;
  const tag = el.tagName.toLowerCase();

  if (tag === 'script' || tag === 'style' || tag === 'noscript' || tag === 'svg') {
    return '';
  }

  if (/^h([1-6])$/.test(tag)) {
    const level = Number(tag[1]);
    const text = serializeChildren(el.childNodes, listDepth, false).trim();
    return text ? `\n\n${'#'.repeat(level)} ${text}\n\n` : '';
  }

  if (tag === 'p' || tag === 'div' || tag === 'section' || tag === 'article' || tag === 'header' || tag === 'footer') {
    const inner = serializeChildren(el.childNodes, listDepth, false).trim();
    return inner ? `\n\n${inner}\n\n` : '';
  }

  if (tag === 'br') return '  \n';
  if (tag === 'hr') return '\n\n---\n\n';

  if (tag === 'strong' || tag === 'b') {
    const inner = serializeChildren(el.childNodes, listDepth, inPre).trim();
    return inner ? `**${inner}**` : '';
  }
  if (tag === 'em' || tag === 'i') {
    const inner = serializeChildren(el.childNodes, listDepth, inPre).trim();
    return inner ? `*${inner}*` : '';
  }
  if (tag === 'del' || tag === 's' || tag === 'strike') {
    const inner = serializeChildren(el.childNodes, listDepth, inPre).trim();
    return inner ? `~~${inner}~~` : '';
  }
  if (tag === 'mark') {
    const inner = serializeChildren(el.childNodes, listDepth, inPre).trim();
    return inner ? `==${inner}==` : '';
  }

  if (tag === 'pre') {
    const codeChild = el.querySelector('code');
    const langMatch = codeChild?.className.match(/language-([a-zA-Z0-9_-]+)/);
    const lang = langMatch ? langMatch[1] : '';
    const text = (codeChild ? codeChild.textContent : el.textContent) ?? '';
    const clean = text.replace(/^\n+|\n+$/g, '');
    return `\n\n\`\`\`${lang}\n${clean}\n\`\`\`\n\n`;
  }

  if (tag === 'code') {
    const text = el.textContent ?? '';
    if (text.includes('`')) return `\`\` ${text} \`\``;
    return `\`${text}\``;
  }

  if (tag === 'blockquote') {
    const inner = serializeChildren(el.childNodes, listDepth, false).trim();
    if (!inner) return '';
    const quoted = inner
      .split('\n')
      .map((l) => `> ${l}`)
      .join('\n');
    return `\n\n${quoted}\n\n`;
  }

  if (tag === 'a') {
    const href = (el.getAttribute('href') || '').trim();
    const text = serializeChildren(el.childNodes, listDepth, false).trim() || href;
    if (!href || /^javascript:/i.test(href)) return text;
    const title = el.getAttribute('title');
    return title ? `[${text}](${href} "${title}")` : `[${text}](${href})`;
  }

  if (tag === 'img') {
    const src = (el.getAttribute('src') || '').trim();
    if (!src || /^javascript:/i.test(src)) return '';
    const alt = (el.getAttribute('alt') || '').trim();
    const title = el.getAttribute('title');
    return title ? `![${alt}](${src} "${title}")` : `![${alt}](${src})`;
  }

  if (tag === 'ul' || tag === 'ol') {
    const isOrdered = tag === 'ol';
    const startAttr = Number(el.getAttribute('start') || '1') || 1;
    const indent = '  '.repeat(listDepth);
    let idx = startAttr;
    const lines: string[] = [];

    Array.from(el.children).forEach((child) => {
      if (child.tagName.toLowerCase() !== 'li') return;
      const checkbox = child.querySelector(':scope > input[type="checkbox"]');
      const prefix = isOrdered
        ? `${idx++}. `
        : checkbox
          ? `- [${(checkbox as HTMLInputElement).checked || checkbox.hasAttribute('checked') ? 'x' : ' '}] `
          : '- ';

      let itemContent = '';
      child.childNodes.forEach((n) => {
        if (n.nodeType === 1 && (n as Element).matches?.('input[type="checkbox"]')) return;
        itemContent += serializeDomNode(n, listDepth + 1, false);
      });
      const cleaned = itemContent
        .replace(/^\n+|\n+$/g, '')
        .replace(/\n{2,}/g, `\n${indent}  `);
      lines.push(`${indent}${prefix}${cleaned.trim()}`);
    });

    const block = lines.join('\n');
    return listDepth === 0 ? `\n\n${block}\n\n` : `\n${block}`;
  }

  if (tag === 'table') {
    return serializeTableElement(el);
  }

  return serializeChildren(el.childNodes, listDepth, inPre);
}

function fallbackHtmlToMarkdown(html: string): string {
  // Deterministic non-DOM fallback for pure Node environments without DOMParser
  let md = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');

  md = md.replace(/<pre[^>]*>\s*(?:<code(?:\s+class=["'][^"']*language-([a-zA-Z0-9_-]+)[^"']*["'])?[^>]*>)?([\s\S]*?)(?:<\/code>\s*)?<\/pre>/gi, (_, lang, code) => {
    return `\n\n\`\`\`${lang || ''}\n${unescapeHtmlEntities(code).trim()}\n\`\`\`\n\n`;
  });

  for (let level = 1; level <= 6; level++) {
    const rx = new RegExp(`<h${level}[^>]*>([\\s\\S]*?)<\\/h${level}>`, 'gi');
    md = md.replace(rx, (_, inner) => `\n\n${'#'.repeat(level)} ${inner.replace(/<[^>]+>/g, '').trim()}\n\n`);
  }

  md = md
    .replace(/<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, '**$1**')
    .replace(/<(?:em|i)[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, '*$1*')
    .replace(/<(?:del|s|strike)[^>]*>([\s\S]*?)<\/(?:del|s|strike)>/gi, '~~$1~~')
    .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`')
    .replace(/<a[^>]*href=["']([^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)')
    .replace(/<img[^>]*alt=["']([^"']*)["'][^>]*src=["']([^"']*)["'][^>]*\/?>/gi, '![$1]($2)')
    .replace(/<img[^>]*src=["']([^"']*)["'][^>]*alt=["']([^"']*)["'][^>]*\/?>/gi, '![$2]($1)')
    .replace(/<hr\s*\/?>/gi, '\n\n---\n\n')
    .replace(/<br\s*\/?>/gi, '  \n')
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n')
    .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, inner) => `\n\n> ${inner.trim()}\n\n`)
    .replace(/<\/?(?:p|div|ul|ol|table|thead|tbody|tr|th|td|section|article)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '');

  return unescapeHtmlEntities(md)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function htmlToMarkdown(html: string): string {
  if (!html || !html.trim()) return '';

  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const raw = serializeChildren(doc.body.childNodes, 0, false);
    return raw
      .replace(/[ \t]+(\n)/g, '$1')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  return fallbackHtmlToMarkdown(html);
}

export function wrapFullHtmlDocument(bodyHtml: string, title = 'Document Export'): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.65; max-width: 780px; margin: 2.5rem auto; padding: 0 1.25rem; color: #0f172a; }
    h1, h2, h3, h4 { color: #020617; margin-top: 1.6em; }
    pre { background: #0f172a; color: #f8fafc; padding: 1rem; border-radius: 0.75rem; overflow-x: auto; }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.9em; }
    :not(pre) > code { background: #f1f5f9; padding: 0.15em 0.35em; border-radius: 0.3rem; }
    blockquote { border-left: 4px solid #6366f1; margin: 1rem 0; padding: 0.25rem 1rem; color: #475569; background: #f8fafc; }
    table { border-collapse: collapse; width: 100%; margin: 1rem 0; }
    th, td { border: 1px solid #cbd5e1; padding: 0.5rem 0.75rem; text-align: left; }
    th { background: #f1f5f9; font-weight: 700; }
    img { max-width: 100%; border-radius: 0.5rem; }
  </style>
</head>
<body>
${bodyHtml}
</body>
</html>`;
}

export function analyzeMarkdownMetrics(text: string): MarkdownMetrics {
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  return {
    characters: text.length,
    words,
    lines: text ? text.split(/\r?\n/).length : 0,
    readingTimeMinutes: Math.max(words > 0 ? 1 : 0, Math.ceil(words / 200)),
    headings: (text.match(/^#{1,6}\s+/gm) || []).length,
    links: (text.match(/\[[^\]]+\]\([^)]+\)/g) || []).length,
    codeBlocks: Math.floor((text.match(/^(`{3,}|~{3,})/gm) || []).length / 2),
    tables: (text.match(/^\|?[\s:-]*-{3,}[\s:-]*\|/gm) || []).length,
  };
}
