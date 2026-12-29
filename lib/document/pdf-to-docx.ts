/** Turns a PDF into a Word file that can be edited: text, headings, lists, tables and pictures. */
import type { FileChild, IRunOptions } from 'docx';
import { layoutPage, median, type Block, type Run, type TextPiece } from './pdf-layout';

type Picture = { kind: 'picture'; data: Uint8Array; type: 'png' | 'jpg'; left: number; top: number; width: number; height: number };
type PageContent = { width: number; height: number; blocks: Block[]; pictures: Picture[]; left: number; right: number; columns: number; letters: number };

const KNOWN: [RegExp, string][] = [
  [/arial|helvet|liberationsans/i, 'Arial'], [/timesnew|times|liberationserif|nimbusrom/i, 'Times New Roman'], [/calibri|carlito/i, 'Calibri'],
  [/cambria/i, 'Cambria'], [/georgia/i, 'Georgia'], [/verdana/i, 'Verdana'], [/tahoma/i, 'Tahoma'], [/courier/i, 'Courier New'], [/consolas/i, 'Consolas'],
  [/garamond/i, 'Garamond'], [/roboto/i, 'Roboto'], [/opensans/i, 'Open Sans'], [/lato/i, 'Lato'], [/segoe/i, 'Segoe UI'], [/trebuchet/i, 'Trebuchet MS'],
  [/mangal|devanagari|nirmala|kokila|hindi/i, 'Nirmala UI'],
];

export function wordFont(name: string, generic = ''): string {
  const plain = name.replace(/^[A-Z]{6}\+/, '').replace(/[\s_-]/g, '');
  return KNOWN.find(([pattern]) => pattern.test(plain))?.[1] ?? (/mono/i.test(generic) ? 'Courier New' : /sans/i.test(generic) ? 'Arial' : /serif/i.test(generic) ? 'Times New Roman' : 'Calibri');
}

const multiply = (a: number[], b: number[]) => [
  a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3],
  a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5],
];

/** pdf.js hands pictures over as a bitmap, or as raw grey, RGB or RGBA bytes. */
function toCanvas(image: any): HTMLCanvasElement | null {
  const { width, height } = image;
  if (!width || !height) return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  if (image.bitmap) { ctx.drawImage(image.bitmap, 0, 0); return canvas; }
  if (!image.data) return null;
  const out = ctx.createImageData(width, height), data = image.data as Uint8Array;
  if (data.length === width * height * 4) out.data.set(data);
  else if (data.length === width * height * 3) for (let i = 0, j = 0; i < data.length; i += 3, j += 4) { out.data[j] = data[i]; out.data[j + 1] = data[i + 1]; out.data[j + 2] = data[i + 2]; out.data[j + 3] = 255; }
  else {
    const stride = (width + 7) >> 3;
    if (data.length < stride * height) return null;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const v = data[y * stride + (x >> 3)] & (128 >> (x & 7)) ? 255 : 0;
      out.data.set([v, v, v, 255], (y * width + x) * 4);
    }
  }
  ctx.putImageData(out, 0, 0);
  return canvas;
}

async function encode(canvas: HTMLCanvasElement, max = 2000): Promise<{ data: Uint8Array; type: 'png' | 'jpg' }> {
  let source = canvas;
  const scale = Math.min(1, max / Math.max(canvas.width, canvas.height));
  if (scale < 1) {
    source = document.createElement('canvas');
    source.width = Math.round(canvas.width * scale);
    source.height = Math.round(canvas.height * scale);
    const { drawSharp } = await import('../image-processing/frame');
    drawSharp(source.getContext('2d')!, canvas, { sx: 0, sy: 0, sw: canvas.width, sh: canvas.height }, 0, 0, source.width, source.height);
  }
  const data = source.getContext('2d')!.getImageData(0, 0, source.width, source.height).data;
  let clear = false;
  for (let i = 3; i < data.length && !clear; i += 4) clear = data[i] < 255;
  const small = source.width * source.height < 40_000;
  const blob = await new Promise<Blob | null>((done) => source.toBlob(done, clear || small ? 'image/png' : 'image/jpeg', 0.88));
  if (!blob) throw new Error('A picture could not be saved.');
  return { data: new Uint8Array(await blob.arrayBuffer()), type: clear || small ? 'png' : 'jpg' };
}

type Ink = { x: number; y: number; colour: string };

/** The text list of a PDF has no colours, so note where each piece was drawn and in which colour. */
export function readInk(list: { fnArray: number[]; argsArray: any[] }, ops: any, view: number[]): Ink[] {
  const inks: Ink[] = [];
  const stack: { ctm: number[]; colour: string }[] = [];
  let ctm = view, colour = '000000', line = [1, 0, 0, 1, 0, 0], leading = 0;
  const hex = (args: any[]) => typeof args[0] === 'string' ? args[0].replace('#', '').slice(0, 6) : [0, 1, 2].map((i) => Math.round(Number(args[i] ?? 0)).toString(16).padStart(2, '0')).join('');
  const move = (x: number, y: number) => { line = multiply(line, [1, 0, 0, 1, x, y]); };
  for (let i = 0; i < list.fnArray.length; i++) {
    const args = list.argsArray[i] ?? [];
    switch (list.fnArray[i]) {
      case ops.save: stack.push({ ctm, colour }); break;
      case ops.restore: case ops.paintFormXObjectEnd: { const last = stack.pop(); if (last) ({ ctm, colour } = last); break; }
      case ops.paintFormXObjectBegin: stack.push({ ctm, colour }); if (args[0]) ctm = multiply(ctm, Array.from(args[0] as number[])); break;
      case ops.transform: ctm = multiply(ctm, args.length === 6 ? args : args[0]); break;
      case ops.setFillRGBColor: colour = hex(args); break;
      case ops.beginText: line = [1, 0, 0, 1, 0, 0]; break;
      case ops.setTextMatrix: line = Array.from((args.length === 6 ? args : args[0]) as number[]); break;
      case ops.setLeading: leading = Math.abs(args[0]); break;
      case ops.setLeadingMoveText: leading = Math.abs(args[1]); move(args[0], args[1]); break;
      case ops.moveText: move(args[0], args[1]); break;
      case ops.nextLine: move(0, -leading); break;
      case ops.nextLineShowText: case ops.nextLineSetSpacingShowText: move(0, -leading);
      // falls through
      case ops.showText: case ops.showSpacedText: { const m = multiply(ctm, line); inks.push({ x: m[4], y: m[5], colour }); break; }
    }
  }
  return inks;
}

type Rule = { left: number; right: number; y: number };

/** Thin level lines. Some of them are underlines. */
export function readRules(list: { fnArray: number[]; argsArray: any[] }, ops: any, view: number[]): Rule[] {
  const rules: Rule[] = [];
  const stack: number[][] = [];
  let ctm = view;
  for (let i = 0; i < list.fnArray.length; i++) {
    const args = list.argsArray[i] ?? [];
    switch (list.fnArray[i]) {
      case ops.save: stack.push(ctm); break;
      case ops.restore: case ops.paintFormXObjectEnd: ctm = stack.pop() ?? view; break;
      case ops.paintFormXObjectBegin: stack.push(ctm); if (args[0]) ctm = multiply(ctm, Array.from(args[0] as number[])); break;
      case ops.transform: ctm = multiply(ctm, args.length === 6 ? args : args[0]); break;
      case ops.constructPath: {
        const box = args[2] as ArrayLike<number> | undefined;
        if (!box || box.length < 4) break;
        const a = multiply(ctm, [1, 0, 0, 1, box[0], box[1]]), b = multiply(ctm, [1, 0, 0, 1, box[2], box[3]]);
        const left = Math.min(a[4], b[4]), right = Math.max(a[4], b[4]);
        if (Math.abs(a[5] - b[5]) < 2 && right - left > 3) rules.push({ left, right, y: (a[5] + b[5]) / 2 });
      }
    }
  }
  return rules;
}

/** A line just below the words and no wider than them is an underline. A table line is wider. */
export function markUnderlines(pieces: TextPiece[], rules: Rule[]) {
  for (const rule of rules) {
    const near = pieces.filter((p) => p.text.trim() && rule.y > p.y && rule.y < p.y + p.size * 0.35 && p.x < rule.right - 2.5 && p.x + p.width > rule.left + 2.5);
    const inside = near.filter((p) => p.x > rule.left - 3 && p.x + p.width < rule.right + 3);
    if (!inside.length || inside.length !== near.length) continue;
    const left = Math.min(...inside.map((p) => p.x)), right = Math.max(...inside.map((p) => p.x + p.width));
    if (Math.abs(left - rule.left) < 3 && Math.abs(right - rule.right) < 3) inside.forEach((p) => { p.underline = true; });
  }
}

let ruler: CanvasRenderingContext2D | null | undefined;
/** The place in the text that is `x` points from its start, moved to the nearest word edge. */
/** How far into the piece its first `i` letters reach, from 0 to 1. */
function shareOf(piece: TextPiece): (i: number) => number {
  ruler ??= typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  if (ruler) ruler.font = `${piece.italic ? 'italic ' : ''}${piece.bold ? 'bold ' : ''}20px "${piece.font}", serif`;
  const all = ruler?.measureText(piece.text).width ?? 0;
  if (!ruler || all <= ruler.measureText(piece.text.slice(0, 1)).width) return (i) => i / piece.text.length;
  return (i) => ruler!.measureText(piece.text.slice(0, i)).width / all;
}

function letterAt(piece: TextPiece, x: number, share: (i: number) => number): number {
  let best = 0, off = Infinity;
  for (let i = 0; i <= piece.text.length; i++) {
    if (i && i < piece.text.length && !/\s/.test(piece.text[i - 1]) && !/\s/.test(piece.text[i])) continue;
    const miss = Math.abs(share(i) * piece.width - x);
    if (miss < off) { off = miss; best = i; }
  }
  return best;
}

/** PDF.js joins words that differ only in colour or underline. Cut them apart again. */
export function splitPiece(piece: TextPiece, inks: Ink[], rules: Rule[]): TextPiece[] {
  const end = piece.x + piece.width;
  const cuts = new Set<number>();
  let share: ((i: number) => number) | undefined;
  const cut = (x: number) => { if (x > piece.x + 2 && x < end - 2) cuts.add(letterAt(piece, x - piece.x, (share ??= shareOf(piece)))); };
  let colour = piece.colour;
  for (const ink of inks) {
    if (Math.abs(ink.y - piece.y) >= 2 || ink.x <= piece.x + 2 || ink.x >= end - 2) continue;
    const next = inkAt([ink], ink.x, ink.y);
    if (next !== colour) { cut(ink.x); colour = next; }
  }
  for (const rule of rules) {
    if (rule.y > piece.y && rule.y < piece.y + piece.size * 0.35 && rule.right - rule.left < piece.width && rule.left > piece.x - 2 && rule.right < end + 2) { cut(rule.left); cut(rule.right); }
  }
  const places = [0, ...[...cuts].filter((i) => i > 0 && i < piece.text.length).sort((a, b) => a - b), piece.text.length];
  if (places.length === 2 || !share) return [piece];
  const at = (i: number) => piece.x + share!(i) * piece.width;
  return places.slice(1).map((to, i) => {
    const x = at(places[i]);
    return { ...piece, text: piece.text.slice(places[i], to), x, width: at(to) - x, colour: inkAt(inks, x + 1, piece.y) };
  });
}

/** Close to white would vanish on paper: the PDF drew it on a dark box that Word will not have. */
export function inkAt(inks: Ink[], x: number, y: number): string | undefined {
  let best: Ink | undefined;
  for (const ink of inks) if (Math.abs(ink.y - y) < 2 && ink.x < x + 2 && (!best || ink.x >= best.x)) best = ink;
  if (!best || best.colour === '000000' || [0, 2, 4].every((i) => parseInt(best.colour.slice(i, i + 2), 16) > 200)) return undefined;
  return best.colour;
}

async function readPictures(page: any, list: any, ops: any, view: number[], pageArea: number): Promise<Picture[]> {
  const found: Picture[] = [];
  const stack: number[][] = [];
  let ctm = view;
  for (let i = 0; i < list.fnArray.length && found.length < 60; i++) {
    const fn = list.fnArray[i], args = list.argsArray[i];
    if (fn === ops.save) stack.push(ctm);
    else if (fn === ops.restore || fn === ops.paintFormXObjectEnd) ctm = stack.pop() ?? view;
    else if (fn === ops.transform) ctm = multiply(ctm, args.length === 6 ? args : args[0]);
    else if (fn === ops.paintFormXObjectBegin) { stack.push(ctm); if (args[0]) ctm = multiply(ctm, Array.from(args[0] as number[])); }
    else if (fn === ops.paintImageXObject || fn === ops.paintInlineImageXObject) {
      const xs = [ctm[4], ctm[4] + ctm[0], ctm[4] + ctm[2], ctm[4] + ctm[0] + ctm[2]], ys = [ctm[5], ctm[5] + ctm[1], ctm[5] + ctm[3], ctm[5] + ctm[1] + ctm[3]];
      const left = Math.min(...xs), top = Math.min(...ys), width = Math.max(...xs) - left, height = Math.max(...ys) - top;
      if (width < 8 || height < 8 || (width < 60 && height < 22)) continue; // Dots and icons inside a line of text.
      let image = args[0];
      if (typeof image === 'string') {
        const id = image, store = id.startsWith('g_') ? page.commonObjs : page.objs;
        image = await new Promise((resolve) => { const timer = setTimeout(() => resolve(null), 8000); store.get(id, (value: unknown) => { clearTimeout(timer); resolve(value); }); });
      }
      const canvas = image && toCanvas(image);
      if (!canvas) continue;
      const covers = width * height > pageArea * 0.85;
      found.push({ kind: 'picture', ...(await encode(canvas, covers ? 1600 : 2000)), left, top, width, height });
      canvas.width = canvas.height = 0;
    }
  }
  return found;
}

export async function readPage(page: any, ops: any): Promise<PageContent> {
  const viewport = page.getViewport({ scale: 1 });
  const { width, height } = viewport;
  let pictures: Picture[] = [];
  let inks: Ink[] = [];
  let rules: Rule[] = [];
  try {
    const list = await page.getOperatorList();
    inks = readInk(list, ops, viewport.transform);
    rules = readRules(list, ops, viewport.transform);
    pictures = await readPictures(page, list, ops, viewport.transform, width * height);
  }
  catch { /* Text is still worth having without its pictures. */ }
  const content = await page.getTextContent();
  const fonts = new Map<string, { name: string; bold: boolean; italic: boolean }>();
  const fontOf = async (id: string) => {
    let font = fonts.get(id);
    if (!font) {
      // A font may arrive a little after the page. One that never arrives was not needed for drawing.
      const real = await new Promise<any>((resolve) => { const timer = setTimeout(() => resolve(undefined), 2000); page.commonObjs.get(id, (value: unknown) => { clearTimeout(timer); resolve(value); }); });
      const name = String(real?.name ?? id), generic = content.styles?.[id]?.fontFamily ?? '';
      font = { name: wordFont(name, generic), bold: !!real?.bold || !!real?.black || /bold|black|heavy|semibold|demi/i.test(name), italic: !!real?.italic || /italic|oblique/i.test(name) };
      fonts.set(id, font);
    }
    return font;
  };
  const pieces: TextPiece[] = [];
  const addPiece = (piece: TextPiece) => { pieces.push(...splitPiece(piece, inks, rules)); };
  for (const item of content.items as any[]) {
    if (!item.str) continue;
    const m = multiply(viewport.transform, item.transform);
    if (Math.abs(m[1]) > Math.abs(m[0])) continue; // Text on its side, such as a margin stamp.
    const { name, bold, italic } = await fontOf(item.fontName);
    addPiece({ text: item.str, x: m[4], y: m[5], width: item.width, size: Math.hypot(m[2], m[3]) || item.height, bold, italic, font: name, colour: inkAt(inks, m[4], m[5]) });
  }
  markUnderlines(pieces, rules);
  const layout = layoutPage(pieces);
  return { width, height, pictures, ...layout, letters: pieces.reduce((n, p) => n + p.text.replace(/\s/g, '').length, 0) };
}

export type PdfToWordResult = { blob: Blob; pages: number; scannedPages: number };

export async function pdfToWord(
  pdf: any,
  ops: any,
  title: string,
  onProgress?: (message: string) => void,
  /** Text of scanned pages, by page number, when it has been recognised. */
  recognise?: (pageNumber: number) => Promise<string>,
): Promise<PdfToWordResult> {
  const pages: PageContent[] = [];
  const recognised = new Map<number, string>();
  let scannedPages = 0;
  for (let n = 1; n <= pdf.numPages; n++) {
    onProgress?.(`Reading page ${n} of ${pdf.numPages}`);
    const page = await pdf.getPage(n);
    const content = await readPage(page, ops);
    if (content.letters < 20 && content.pictures.some((p) => p.width * p.height > content.width * content.height * 0.5)) {
      scannedPages++;
      if (recognise) recognised.set(n, await recognise(n));
    }
    pages.push(content);
    page.cleanup?.();
  }
  onProgress?.('Writing the Word file');

  const d = await import('docx');
  const twips = (pt: number) => Math.round(pt * 20);
  const sizes = pages.flatMap((p) => p.blocks.flatMap((b) => b.kind === 'paragraph' ? b.runs.flatMap((r) => Array<number>(Math.ceil(r.text.length / 20)).fill(r.size)) : []));
  const body = median(sizes) || 11;
  const toRuns = (runs: Run[]) => runs.flatMap((r) => {
    const style: IRunOptions = { bold: r.bold || undefined, italics: r.italic || undefined, size: Math.max(2, Math.round(r.size * 2)), font: r.font, color: r.colour, underline: r.underline ? {} : undefined };
    return r.text.split('\t').map((text, i) => new d.TextRun({ ...style, children: i ? [new d.Tab(), text] : [text] }));
  });
  const heading = (runs: Run[]) => {
    const size = Math.max(...runs.map((r) => r.size)), length = runs.reduce((n, r) => n + r.text.length, 0);
    if (length > 160) return undefined;
    if (size >= body * 1.6) return d.HeadingLevel.HEADING_1;
    if (size >= body * 1.28) return d.HeadingLevel.HEADING_2;
    if (size >= body * 1.1 && runs.every((r) => r.bold || !r.text.trim())) return d.HeadingLevel.HEADING_3;
    return undefined;
  };
  const ALIGN = { left: d.AlignmentType.LEFT, center: d.AlignmentType.CENTER, right: d.AlignmentType.RIGHT, justify: d.AlignmentType.JUSTIFIED };
  const line = { style: d.BorderStyle.SINGLE, size: 4, color: 'A6A6A6' };

  const sections = pages.map((page, index) => {
    const hasText = page.blocks.length > 0;
    const left = hasText ? Math.min(Math.max(page.left, 18), page.width * 0.25) : 36;
    const right = hasText ? Math.min(Math.max(page.width - page.right, 18), page.width * 0.25) : 36;
    const all = [...page.blocks, ...page.pictures.map((p) => ({ ...p, bottom: p.top + p.height }))];
    const top = Math.min(72, Math.max(18, all.length ? Math.min(...all.map((b) => b.top)) : 36));
    const room = page.width - left - right;
    const text = recognised.get(index + 1);
    const children: FileChild[] = [];
    if (text !== undefined) {
      for (const part of text.split(/\n\s*\n/)) if (part.trim()) children.push(new d.Paragraph({ children: [new d.TextRun({ text: part.replace(/\s*\n\s*/g, ' ').trim(), size: 22, font: 'Calibri' })], spacing: { after: 120 } }));
    } else {
      // Pictures go in front of the first text that starts below their middle.
      const queue = [...page.pictures].sort((a, b) => a.top - b.top);
      let at = top;
      const addPicture = (p: Picture) => {
        const scale = Math.min(1, room / p.width, (page.height - top - 40) / p.height);
        const centred = Math.abs(p.left + p.width / 2 - page.width / 2) < page.width * 0.05;
        children.push(new d.Paragraph({
          alignment: centred ? ALIGN.center : ALIGN.left,
          indent: centred ? undefined : { left: twips(Math.max(0, Math.min(p.left - left, room - p.width * scale))) },
          spacing: { after: 80 },
          children: [new d.ImageRun({ type: p.type, data: p.data, transformation: { width: Math.round((p.width * scale * 96) / 72), height: Math.round((p.height * scale * 96) / 72) } })],
        }));
        at = Math.max(at, p.top + p.height);
      };
      for (const block of page.blocks) {
        while (queue.length && queue[0].top + queue[0].height / 2 < block.top) addPicture(queue.shift()!);
        const before = Math.max(0, Math.min(60, block.top - at));
        if (block.kind === 'table') {
          const total = block.columns.reduce((a, b) => a + b, 0), fit = Math.min(1, room / total);
          const widths = block.columns.map((w) => twips(w * fit));
          children.push(new d.Table({
            columnWidths: widths,
            width: { size: widths.reduce((a, b) => a + b, 0), type: d.WidthType.DXA },
            layout: d.TableLayoutType.FIXED,
            borders: { top: line, bottom: line, left: line, right: line, insideHorizontal: line, insideVertical: line },
            rows: block.rows.map((row) => new d.TableRow({
              cantSplit: true,
              children: row.map((cell, c) => new d.TableCell({
                width: { size: widths[c], type: d.WidthType.DXA },
                margins: { left: 80, right: 80, top: 40, bottom: 40 },
                children: [new d.Paragraph({ children: toRuns(cell) })],
              })),
            })),
          }), new d.Paragraph({ spacing: { after: 0, line: 120, lineRule: d.LineRuleType.EXACT } }));
        } else {
          const size = Math.max(...block.runs.map((r) => r.size));
          children.push(new d.Paragraph({
            heading: heading(block.runs),
            alignment: ALIGN[block.align],
            indent: block.indent || block.hanging ? {
              left: twips(block.indent),
              ...(block.hanging > 0 ? { hanging: twips(block.hanging) } : block.hanging < 0 ? { firstLine: twips(-block.hanging) } : {}),
            } : undefined,
            spacing: { before: twips(before), after: 0, line: Math.round(Math.min(2, Math.max(1, block.lineGap / (size * 1.17))) * 240), lineRule: d.LineRuleType.AUTO },
            children: toRuns(block.runs),
          }));
        }
        at = Math.max(at, block.bottom + 2);
      }
      queue.forEach(addPicture);
    }
    if (!children.length) children.push(new d.Paragraph({}));
    const landscape = page.width > page.height;
    return {
      properties: {
        type: d.SectionType.NEXT_PAGE,
        page: {
          // For landscape the library swaps the two sides itself.
          size: { width: twips(landscape ? page.height : page.width), height: twips(landscape ? page.width : page.height), orientation: landscape ? d.PageOrientation.LANDSCAPE : d.PageOrientation.PORTRAIT },
          margin: { top: twips(top), bottom: twips(28), left: twips(left), right: twips(Math.max(12, right - 8)), header: 0, footer: 0 },
        },
      },
      children,
    };
  });
  const black = { color: '000000' };
  const file = new d.Document({
    creator: 'ToolVines', title,
    styles: { default: { document: { run: { size: Math.round(body * 2) } }, heading1: { run: black }, heading2: { run: black }, heading3: { run: black } } },
    sections,
  });
  return { blob: await d.Packer.toBlob(file), pages: pages.length, scannedPages };
}
