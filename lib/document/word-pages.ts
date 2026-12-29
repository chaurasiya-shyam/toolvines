/**
 * Opens a Word file as real pages: fonts, tables, pictures, headers and page numbers.
 * The Word viewer, Word to PDF and PDF to Word all use it, so a preview always matches the download.
 * Everything runs in the browser. The pages live in a shadow root, so site styles cannot touch them.
 */
export type WordPages = { host: HTMLElement; pages: HTMLElement[]; text: string };

const PAGE = '\uE0F0';
const TOTAL = '\uE0F1';

type Node_ = { type?: string; text?: string; fieldRun?: boolean; charType?: string; break?: string; children?: Node_[] };

/** Marks "page number" fields, and drops the page breaks Word remembered from its last printout. */
function prepareTree(root: Node_ | undefined) {
  // Between the name of the field and its end, Word keeps the number it printed last time.
  let stale = false;
  const visit = (node: Node_) => {
    if (node.fieldRun && node.children) {
      const name = node.children.find((c) => c.type === 'instruction')?.text?.trim().split(/\s+/)[0]?.toUpperCase();
      const mark = name === 'PAGE' ? PAGE : name === 'NUMPAGES' || name === 'SECTIONPAGES' ? TOTAL : '';
      const ends = node.children.some((c) => c.type === 'complexField' && c.charType === 'end');
      if (mark) {
        node.fieldRun = false;
        node.children = [{ type: 'text', text: mark }];
      }
      if (mark || ends) stale = !ends;
      return;
    }
    if (node.type === 'text' && stale) node.text = '';
    if (node.children) {
      node.children = node.children.filter((child) => child.break !== 'lastRenderedPageBreak');
      node.children.forEach(visit);
    }
  };
  if (root) visit(root);
}

const ROMAN: [number, string][] = [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']];

export function formatCounter(value: number, style: string): string {
  if (value < 1) return String(value);
  if (style.endsWith('-alpha') || style.endsWith('-latin')) {
    let out = '';
    for (let n = value; n > 0; n = Math.floor((n - 1) / 26)) out = String.fromCharCode(97 + ((n - 1) % 26)) + out;
    return style.startsWith('upper') ? out.toUpperCase() : out;
  }
  if (style.endsWith('-roman')) {
    let out = '', rest = value;
    for (const [n, letters] of ROMAN) while (rest >= n) { out += letters; rest -= n; }
    return style.startsWith('upper') ? out.toUpperCase() : out;
  }
  if (style === 'decimal-leading-zero') return String(value).padStart(2, '0');
  if (style === 'devanagari') return String(value).replace(/\d/g, (d) => String.fromCharCode(0x966 + Number(d)));
  return String(value);
}

/** Bullets in Word use old symbol fonts; these are the same shapes in every font. */
const SYMBOLS: Record<string, string> = { '\uF0B7': '•', '\uF0A7': '▪', '\uF0D8': '➢', '\uF0FC': '✓', '\uF0A8': '◆', '\uF076': '❖', '\uF02D': '–', '\uF0E0': '→' };
export const plainSymbol = (text: string) => text.replace(/[\uF000-\uF0FF]/g, (c) => SYMBOLS[c] ?? '•');

/** Turns list numbers, which CSS draws, into real text that can be split, copied and saved. */
/** A new section starts on a new page unless the file says otherwise. The renderer only does that when the paper changes. */
function startSections(body: any) {
  const last = (body?.children ?? []).filter((el: any) => el.type === 'paragraph' && el.sectionProps);
  last.forEach((p: any, i: number) => {
    const next = last[i + 1]?.sectionProps ?? body.props;
    if (next?.type !== 'continuous' && next?.type !== 'nextColumn') (p.children ??= []).push({ type: 'run', children: [{ type: 'break', break: 'page' }] });
  });
}

function writeListMarkers(wrapper: HTMLElement) {
  const counters = new Map<string, number>();
  const apply = (value: string, add: boolean) => {
    for (const [, name, n] of value.matchAll(/([\w-]+)\s+(-?\d+)/g)) counters.set(name, (add ? (counters.get(name) ?? 0) : 0) + Number(n));
  };
  apply(getComputedStyle(wrapper).counterReset, false);
  for (const p of wrapper.querySelectorAll<HTMLElement>('p[class*="-num-"]')) {
    const own = getComputedStyle(p), before = getComputedStyle(p, '::before');
    if (own.counterSet && own.counterSet !== 'none') apply(own.counterSet, false);
    if (before.counterIncrement !== 'none') apply(before.counterIncrement, true);
    if (!before.content || before.content === 'none' || before.content === 'normal') continue;
    let marker = '';
    for (const [, literal, name, style] of before.content.matchAll(/"((?:[^"\\]|\\.)*)"|counter\(([\w-]+)(?:,\s*([\w-]+))?\)/g)) {
      marker += name ? formatCounter(counters.get(name) ?? 1, style ?? 'decimal') : literal.replace(/\\9 ?/g, '\t').replace(/\\(.)/g, '$1');
    }
    const tab = marker.endsWith('\t');
    const span = document.createElement('span');
    span.textContent = plainSymbol(marker.replace(/\t/g, '')) + (tab ? '' : ' ');
    const indent = parseFloat(own.textIndent) || 0;
    Object.assign(span.style, {
      display: 'inline-block', textIndent: '0', whiteSpace: 'pre', color: before.color, fontWeight: before.fontWeight, fontStyle: before.fontStyle,
      fontSize: before.fontSize, fontFamily: /symbol|wingding/i.test(before.fontFamily) ? 'Arial, sans-serif' : before.fontFamily,
      minWidth: tab ? `${indent < 0 ? -indent : 24}px` : '',
    });
    p.classList.add('tv-marked');
    p.prepend(span);
  }
}

/** Cuts a paragraph after the last line that fits. Returns the rest, or null if nothing fits. */
function splitParagraph(p: HTMLElement, limit: number): HTMLElement | null {
  const range = document.createRange();
  const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
  let seen = 0;
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    range.selectNodeContents(node);
    if (range.getBoundingClientRect().bottom <= limit) { seen += node.length; continue; }
    let low = 0, high = node.length - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      range.setStart(node, mid);
      range.setEnd(node, mid + 1);
      if (range.getBoundingClientRect().bottom > limit) high = mid;
      else low = mid + 1;
    }
    if (seen + low === 0) return null;
    range.setStart(node, low);
    range.setEnd(p, p.childNodes.length);
    const rest = p.cloneNode(false) as HTMLElement;
    rest.append(range.extractContents());
    rest.style.textIndent = '0';
    rest.style.marginTop = '0';
    p.style.marginBottom = '0';
    if (getComputedStyle(p).textAlign === 'justify') p.style.textAlignLast = 'justify';
    return rest;
  }
  return null;
}

function splitTable(table: HTMLElement, limit: number): HTMLElement | null {
  const rows = [...(table as HTMLTableElement).rows];
  const first = rows.findIndex((row) => row.getBoundingClientRect().bottom > limit);
  if (first < 1) return null;
  const rest = table.cloneNode(false) as HTMLElement;
  const columns = table.querySelector(':scope > colgroup');
  if (columns) rest.append(columns.cloneNode(true));
  const body = document.createElement('tbody');
  body.append(...rows.slice(first));
  rest.append(body);
  return rest;
}

const isHeading = (el: Element | null): el is HTMLElement => !!el && /heading|title/i.test(el.className) && el.tagName === 'P';

/** Browsers do not break long content into pages, so move what does not fit to a new page. */
function paginate(first: HTMLElement): HTMLElement[] {
  const pages = [first];
  for (let page = first; pages.length < 2000;) {
    const height = parseFloat(getComputedStyle(page).minHeight) || page.offsetHeight;
    if (page.offsetHeight <= height + 1) break;
    const articles = [...page.querySelectorAll<HTMLElement>(':scope > article')];
    if (!articles.length || articles.some((a) => Number(getComputedStyle(a).columnCount) > 1)) break;
    const used = articles.reduce((sum, a) => sum + a.offsetHeight, 0);
    const limit = articles[0].getBoundingClientRect().top + height - (page.offsetHeight - used);

    let at = -1;
    let child: HTMLElement | undefined;
    for (const [i, article] of articles.entries()) {
      child = ([...article.children] as HTMLElement[]).find((c) => c.getBoundingClientRect().bottom > limit + 0.5);
      if (child) { at = i; break; }
    }
    if (!child) break;
    const next = page.cloneNode(true) as HTMLElement;
    const nextArticles = [...next.querySelectorAll<HTMLElement>(':scope > article')];
    nextArticles.forEach((a, i) => { if (i < at) a.remove(); else a.replaceChildren(); });
    next.querySelectorAll(':scope > ol').forEach((notes) => notes.remove());

    const rest = child.tagName === 'TABLE' ? splitTable(child, limit) : child.tagName === 'P' ? splitParagraph(child, limit) : null;
    let from: Element | null = rest ? child.nextElementSibling : child;
    if (!rest) {
      while (isHeading(from!.previousElementSibling) && from!.previousElementSibling!.previousElementSibling) from = from!.previousElementSibling;
      // Something taller than a page stays where it is, and the page grows.
      if (at === 0 && !from!.previousElementSibling) from = from!.nextElementSibling;
    }
    const moved: Element[] = [];
    for (let el = from; el; el = el.nextElementSibling) moved.push(el);
    if (!rest && !moved.length && at === articles.length - 1) break;
    nextArticles[at].append(...(rest ? [rest] : []), ...moved);
    for (let i = at + 1; i < articles.length; i++) nextArticles[i].append(...articles[i].childNodes);
    page.after(next);
    pages.push(next);
    page = next;
  }
  return pages;
}

const STYLE = `
.docx-wrapper { background: none !important; padding: 0 !important; display: block !important; }
.docx-wrapper > section.docx { box-shadow: 0 1px 6px rgb(0 0 0 / .18) !important; margin: 0 auto 16px !important; hyphens: manual; }
p.tv-marked { list-style: none !important; }
p.tv-marked::before { content: none !important; }
`;

export function isWordFile(bytes: Uint8Array): boolean {
  return bytes[0] === 0x50 && bytes[1] === 0x4b;
}

/** Draws the file inside `container`, which must be in the document. */
export async function openWord(file: Blob, container: HTMLElement): Promise<WordPages> {
  if (!isWordFile(new Uint8Array(await file.slice(0, 4).arrayBuffer()))) {
    throw new Error('This is not a .docx file. Open it in Word or Google Docs, save it as .docx and try again.');
  }
  const { parseAsync, renderDocument } = await import('docx-preview');
  const options = { inWrapper: true, breakPages: true, ignoreLastRenderedPageBreak: false, renderAltChunks: false, renderChanges: false, renderComments: false, useBase64URL: true, experimental: true };
  let parsed;
  try {
    parsed = await parseAsync(file, options);
  } catch {
    throw new Error('This Word file could not be opened. It may be damaged or locked with a password.');
  }
  prepareTree(parsed.documentPart?.body);
  startSections(parsed.documentPart?.body);
  for (const part of parsed.parts ?? []) if (part.rootElement) prepareTree(part.rootElement);

  const host = document.createElement('div');
  host.style.cssText = 'all: initial; display: block;';
  const root = host.attachShadow({ mode: 'open' });
  container.replaceChildren(host);
  root.append(...await renderDocument(parsed, options));
  const extra = document.createElement('style');
  extra.textContent = STYLE;
  root.append(extra);

  for (const link of root.querySelectorAll('a')) {
    const href = link.getAttribute('href') ?? '';
    if (/^(https?:|mailto:|tel:)/i.test(href)) { link.target = '_blank'; link.rel = 'noopener noreferrer nofollow'; }
    else link.removeAttribute('href');
  }
  root.querySelectorAll('iframe, object, embed, script').forEach((el) => el.remove());
  await Promise.all([...root.querySelectorAll('img')].map((img) => img.decode().catch(() => undefined)));
  await document.fonts?.ready;
  // The renderer lines up tab stops half a second after drawing.
  if (root.querySelector('[class*="tab-stop"]')) await new Promise((resolve) => setTimeout(resolve, 560));

  const wrapper = root.querySelector<HTMLElement>('.docx-wrapper');
  if (!wrapper) throw new Error('This Word file is empty.');
  writeListMarkers(wrapper);
  const pages = [...wrapper.querySelectorAll<HTMLElement>(':scope > section')].flatMap(paginate);
  pages.forEach((page, i) => {
    page.dataset.page = String(i + 1);
    const walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
      const text = plainSymbol(node.data.replaceAll(PAGE, String(i + 1)).replaceAll(TOTAL, String(pages.length)));
      if (text !== node.data) node.data = text;
    }
  });
  const text = pages
    .map((page) => [...page.querySelectorAll('article p')].map((p) => p.textContent ?? '').join('\n'))
    .join('\n');
  return { host, pages, text };
}
