/**
 * Writes pages that the browser has already laid out as a PDF, at the same positions. Text stays real
 * text that can be selected and searched. Scripts the built-in PDF fonts do not cover, such as Hindi,
 * are drawn as sharp pictures, because PDF would otherwise show wrong letters.
 */
import type { jsPDF } from 'jspdf';

const PT = 0.75; // CSS pixels to PDF points
const EXTRA_LATIN = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';

export function fitsPdfFonts(text: string): boolean {
  for (const c of text) if (!((c >= ' ' && c <= '~') || (c >= '\u00a0' && c <= '\u00ff') || EXTRA_LATIN.includes(c))) return false;
  return true;
}

/** Anything outside those fonts, with the spaces and marks between two such words. */
const FOREIGN = /([^\u0020-\u007e\u00a0-\u00ff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]+(?:[\s.,()-]*[^\u0020-\u007e\u00a0-\u00ff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]+)*)/g;

const tidy = (text: string) => text.replace(/●/g, '•').replace(/[\u2010\u2011]/g, '-').replace(/[\u2002-\u200a\u202f\t\n\r]/g, ' ').replace(/[\u200b-\u200f\u00ad\ufeff]/g, '');

export function pdfFont(family: string): 'helvetica' | 'times' | 'courier' {
  const first = family.split(',')[0].toLowerCase();
  if (/courier|consol|mono|menlo/.test(first)) return 'courier';
  if (/times|cambria|georgia|garamond|book|palatino|constantia|century|serif|roman|minion|baskerville|didot|caslon/.test(first) && !/sans/.test(first)) return 'times';
  return 'helvetica';
}

type Colour = [number, number, number];
export function parseColour(value: string): Colour | null {
  const n = value.match(/[\d.]+/g)?.map(Number);
  if (!n || n.length < 3 || (n.length > 3 && n[3] === 0)) return null;
  const a = n[3] ?? 1;
  return [0, 1, 2].map((i) => Math.round(n[i] * a + 255 * (1 - a))) as Colour;
}

let measure: CanvasRenderingContext2D | null = null;
const fontOf = (s: CSSStyleDeclaration) => `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;

type Run = { text: string; left: number; right: number; top: number; bottom: number };

/** Pieces of a text node, one for each line it covers (or one for each word). */
function runsOf(node: Text, range: Range, byWord: boolean): Run[] {
  const runs: Run[] = [];
  const add = (start: number, end: number, joined: boolean) => {
    range.setStart(node, start);
    range.setEnd(node, end);
    const rects = [...range.getClientRects()].filter((r) => r.width > 0.01);
    if (!rects.length) return;
    if (rects.some((r) => Math.abs(r.top - rects[0].top) > r.height / 2) && end - start > 1) {
      // One word over two lines: place its letters one by one.
      for (let i = start; i < end; i++) add(i, i + 1, i > start);
      return;
    }
    const { top, bottom } = rects[0];
    const left = Math.min(...rects.map((r) => r.left)), right = Math.max(...rects.map((r) => r.right));
    const text = node.data.slice(start, end);
    const last = runs[runs.length - 1];
    if (last && Math.abs(last.top - top) < 1 && left >= last.right - 1 && (joined || (!byWord && left - last.right < (bottom - top) * 0.8))) {
      last.text += (joined ? '' : ' ') + text;
      last.right = right;
    } else runs.push({ text, left, right, top, bottom });
  };
  for (const word of node.data.matchAll(/\S+/g)) add(word.index, word.index + word[0].length, false);
  return runs;
}

function decorations(el: Element, stop: Element) {
  let under = false, through = false;
  for (let e: Element | null = el; e && e !== stop; e = e.parentElement) {
    const line = getComputedStyle(e).textDecorationLine;
    under ||= line.includes('underline');
    through ||= line.includes('line-through');
    if (e.tagName === 'P') break;
  }
  return { under, through };
}

function drawText(pdf: jsPDF, node: Text, page: HTMLElement, ox: number, oy: number, range: Range): boolean {
  const parent = node.parentElement!;
  const s = getComputedStyle(parent);
  if (s.visibility === 'hidden' || s.opacity === '0') return false;
  const colour = parseColour(s.color) ?? [0, 0, 0];
  const size = parseFloat(s.fontSize);
  const font = pdfFont(s.fontFamily);
  const bold = Number(s.fontWeight) >= 600, italic = s.fontStyle !== 'normal';
  const { under, through } = decorations(parent, page);
  let pictures = false;
  for (const run of runsOf(node, range, s.textAlign === 'justify' || s.textAlignLast === 'justify')) {
    let text = tidy(run.text);
    if (s.textTransform === 'uppercase') text = text.toUpperCase();
    if (!text.trim()) continue;
    measure ??= document.createElement('canvas').getContext('2d');
    measure!.font = fontOf(s);
    const m = measure!.measureText(text);
    const box = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent;
    const baseline = run.top + (run.bottom - run.top - box) / 2 + m.fontBoundingBoxAscent;
    // Only the letters that need it become a picture: in "₹ 1,250" the number stays text.
    const parts = text.match(FOREIGN) ? text.split(FOREIGN).filter(Boolean) : [text];
    const natural = m.width || 1, stretch = (run.right - run.left) / natural;
    let left = run.left;
    for (const part of parts) {
      const width = parts.length > 1 ? measure!.measureText(part).width * stretch : run.right - run.left;
      drawPart(part, left, width);
      left += width;
    }
    function drawPart(text: string, left: number, width: number) {
    if (fitsPdfFonts(text)) {
      pdf.setFont(font, bold ? (italic ? 'bolditalic' : 'bold') : italic ? 'italic' : 'normal');
      pdf.setFontSize(size * PT);
      pdf.setTextColor(...colour);
      const natural = pdf.getTextWidth(text);
      const scale = natural > 0 ? Math.min(2, Math.max(0.5, (width * PT) / natural)) : 1;
      pdf.text(text, (left - ox) * PT, (baseline - oy) * PT, { horizontalScale: scale, baseline: 'alphabetic' });
    } else {
      pictures = true;
      const zoom = 4, pad = size * 0.3;
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil((width + pad * 2) * zoom);
      canvas.height = Math.ceil((run.bottom - run.top + pad * 2) * zoom);
      const ctx = canvas.getContext('2d')!;
      ctx.scale(zoom, zoom);
      ctx.font = fontOf(s);
      ctx.fillStyle = s.color;
      ctx.fillText(text, pad, baseline - run.top + pad, width + pad);
      pdf.addImage(canvas, 'PNG', (left - ox - pad) * PT, (run.top - oy - pad) * PT, (width + pad * 2) * PT, (run.bottom - run.top + pad * 2) * PT, undefined, 'FAST');
      canvas.width = canvas.height = 0;
    }
    }
    if (under || through) {
      pdf.setDrawColor(...colour);
      pdf.setLineWidth(Math.max(0.4, size * PT * 0.05));
      for (const y of [under ? baseline + size * 0.12 : 0, through ? baseline - size * 0.28 : 0]) {
        if (y) pdf.line((run.left - ox) * PT, (y - oy) * PT, (run.right - ox) * PT, (y - oy) * PT);
      }
    }
  }
  return pictures;
}

function drawBox(pdf: jsPDF, el: Element, ox: number, oy: number) {
  const s = getComputedStyle(el);
  const fill = parseColour(s.backgroundColor);
  const sides = (['Top', 'Right', 'Bottom', 'Left'] as const).map((side) => ({
    side, width: parseFloat(s[`border${side}Width`]), style: s[`border${side}Style`], colour: parseColour(s[`border${side}Color`]),
  })).filter((b) => b.width > 0 && b.style !== 'none' && b.style !== 'hidden' && b.colour);
  if (!fill && !sides.length) return;
  for (const r of s.display === 'inline' ? el.getClientRects() : [el.getBoundingClientRect()]) {
    const x = (r.left - ox) * PT, y = (r.top - oy) * PT, w = r.width * PT, h = r.height * PT;
    if (fill && w > 0 && h > 0) { pdf.setFillColor(...fill); pdf.rect(x, y, w, h, 'F'); }
    for (const b of sides) {
      // Neighbouring table cells share one line, so draw it exactly on the edge.
      const half = s.borderCollapse === 'collapse' && s.display === 'table-cell' ? 0 : (b.width * PT) / 2;
      pdf.setDrawColor(...b.colour!);
      pdf.setLineWidth(b.width * PT);
      if (b.style === 'dashed' || b.style === 'dotted') pdf.setLineDashPattern([b.width * PT * (b.style === 'dashed' ? 3 : 1), b.width * PT * 2], 0);
      if (b.side === 'Top') pdf.line(x, y + half, x + w, y + half);
      if (b.side === 'Bottom') pdf.line(x, y + h - half, x + w, y + h - half);
      if (b.side === 'Left') pdf.line(x + half, y, x + half, y + h);
      if (b.side === 'Right') pdf.line(x + w - half, y, x + w - half, y + h);
      pdf.setLineDashPattern([], 0);
    }
  }
}

function drawPicture(pdf: jsPDF, img: HTMLImageElement, ox: number, oy: number) {
  const box = img.getBoundingClientRect();
  if (!img.naturalWidth || box.width < 1 || box.height < 1) return;
  // A cropped picture in Word shows only this part of the original.
  const cut = getComputedStyle(img).clipPath.match(/rect\(([\d.]+)% ([\d.]+)% ([\d.]+)% ([\d.]+)%/)?.slice(1).map((v) => Number(v) / 100);
  const [t, r, b, l] = cut ?? [0, 1, 1, 0];
  const w = box.width * (r - l), h = box.height * (b - t);
  const sw = img.naturalWidth * (r - l), sh = img.naturalHeight * (b - t);
  const scale = Math.min(1, (w * 2.6) / sw, (h * 2.6) / sh);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(sw * scale));
  canvas.height = Math.max(1, Math.round(sh * scale));
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, img.naturalWidth * l, img.naturalHeight * t, sw, sh, 0, 0, canvas.width, canvas.height);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let clear = false;
  for (let i = 3; i < data.length && !clear; i += 4) clear = data[i] < 255;
  pdf.addImage(canvas, clear ? 'PNG' : 'JPEG', (box.left + box.width * l - ox) * PT, (box.top + box.height * t - oy) * PT, w * PT, h * PT, undefined, 'FAST');
  canvas.width = canvas.height = 0;
}

async function drawSvg(pdf: jsPDF, svg: SVGSVGElement, ox: number, oy: number) {
  const box = svg.getBoundingClientRect();
  if (box.width < 1 || box.height < 1) return;
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute('width', String(box.width));
  copy.setAttribute('height', String(box.height));
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  try { await img.decode(); } catch { return; }
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(box.width * 3);
  canvas.height = Math.ceil(box.height * 3);
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  pdf.addImage(canvas, 'PNG', (box.left - ox) * PT, (box.top - oy) * PT, box.width * PT, box.height * PT, undefined, 'FAST');
}

export async function pagesToPdf(
  pages: HTMLElement[],
  title: string,
  onProgress?: (page: number, total: number) => void,
): Promise<{ blob: Blob; textAsPictures: boolean }> {
  const { jsPDF } = await import('jspdf');
  let pdf: jsPDF | undefined;
  let textAsPictures = false;
  const range = document.createRange();
  for (const [i, page] of pages.entries()) {
    onProgress?.(i + 1, pages.length);
    await new Promise((resolve) => setTimeout(resolve, 0));
    const { left: ox, top: oy, width, height } = page.getBoundingClientRect();
    const format = [width * PT, height * PT];
    const orientation = width > height ? 'landscape' : 'portrait';
    if (pdf) pdf.addPage(format, orientation);
    else pdf = new jsPDF({ unit: 'pt', format, orientation, compress: true, putOnlyUsedFonts: true });

    const visit = async (el: Element): Promise<void> => {
      if (getComputedStyle(el).display === 'none') return;
      if (el instanceof SVGSVGElement) return drawSvg(pdf!, el, ox, oy);
      if (el instanceof HTMLImageElement) return drawPicture(pdf!, el, ox, oy);
      if (el !== page) drawBox(pdf!, el, ox, oy);
      for (const child of el.childNodes) {
        if (child instanceof Text) { if (child.data.trim() && drawText(pdf!, child, page, ox, oy, range)) textAsPictures = true; }
        else if (child instanceof Element) await visit(child);
      }
      if (el instanceof HTMLAnchorElement && /^(https?:|mailto:)/i.test(el.href)) {
        for (const r of el.getClientRects()) pdf!.link((r.left - ox) * PT, (r.top - oy) * PT, r.width * PT, r.height * PT, { url: el.href });
      }
    };
    await visit(page);
  }
  if (!pdf) throw new Error('This document has no pages.');
  pdf.setProperties({ title, creator: 'ToolVines' });
  return { blob: pdf.output('blob'), textAsPictures };
}

/** Word file in, PDF out. The pages are laid out off screen at their real size. */
export async function wordToPdf(file: Blob, title: string, onProgress?: (page: number, total: number) => void) {
  const { openWord } = await import('./word-pages');
  const stage = document.createElement('div');
  stage.setAttribute('aria-hidden', 'true');
  stage.style.cssText = 'position:fixed;left:-20000px;top:0;width:2400px;';
  document.body.append(stage);
  try {
    const { pages } = await openWord(file, stage);
    return { ...(await pagesToPdf(pages, title, onProgress)), pages: pages.length };
  } finally { stage.remove(); }
}
