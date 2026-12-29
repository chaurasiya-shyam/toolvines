/**
 * Works out the structure of a PDF page. A PDF only knows where each piece of text sits, so this
 * rebuilds what a person sees: columns, paragraphs, lists, tables, alignment and spacing.
 */
export type TextPiece = { text: string; x: number; y: number; width: number; size: number; bold: boolean; italic: boolean; font: string; colour?: string; underline?: boolean };
export type Run = { text: string; bold: boolean; italic: boolean; size: number; font: string; colour?: string; underline?: boolean };
export type Paragraph = { kind: 'paragraph'; runs: Run[]; align: 'left' | 'center' | 'right' | 'justify'; indent: number; hanging: number; top: number; bottom: number; bullet: boolean; lineGap: number };
export type Table = { kind: 'table'; columns: number[]; rows: Run[][][]; top: number; bottom: number };
export type Block = Paragraph | Table;

type Segment = { pieces: TextPiece[]; left: number; right: number; size: number };
type Line = { y: number; size: number; segments: Segment[]; left: number; right: number };

const BULLET = /^([•◦▪■●○‣⁃·➢✓❖\uF0B7\uF0A7\uF0D8]|[-–—*])\s+/;
const NUMBERED = /^(\(?(\d{1,3}|[a-zA-Z]|[ivxIVX]{1,5})[.)])\s+/;

const textOf = (pieces: { text: string }[]) => pieces.map((p) => p.text).join('');
export const median = (values: number[]) => values.length ? [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] : 0;

/** Text on one line, cut into segments wherever there is a gap as wide as a table or column gap. */
function toLines(pieces: TextPiece[]): Line[] {
  const rows: TextPiece[][] = [];
  for (const piece of [...pieces].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const row = rows.findLast((r) => Math.abs(r[0].y - piece.y) < Math.max(r[0].size, piece.size) * 0.4 && !r.some((p) => p.x < piece.x + piece.width - 1 && piece.x < p.x + p.width - 1));
    if (row) row.push(piece);
    else rows.push([piece]);
  }
  return rows.map((row) => {
    row.sort((a, b) => a.x - b.x);
    const segments: Segment[] = [];
    for (const piece of row) {
      const last = segments[segments.length - 1];
      const gap = last ? piece.x - last.right : 0;
      const size = piece.size;
      if (last && gap < size * 1.4) {
        const before = last.pieces[last.pieces.length - 1];
        const space = gap > size * 0.15 && !/\s$/.test(before.text) && !/^\s/.test(piece.text) ? ' ' : '';
        last.pieces.push({ ...piece, text: space + piece.text });
        last.right = Math.max(last.right, piece.x + piece.width);
        last.size = Math.max(last.size, size);
      } else segments.push({ pieces: [piece], left: piece.x, right: piece.x + piece.width, size });
    }
    return { y: row[0].y, size: Math.max(...row.map((p) => p.size)), segments, left: segments[0].left, right: segments[segments.length - 1].right };
  });
}

/** Finds the empty strip between two columns of running text, if the page has one. */
function findGutter(pieces: TextPiece[]): number | null {
  if (pieces.length < 20) return null;
  const left = Math.min(...pieces.map((p) => p.x)), right = Math.max(...pieces.map((p) => p.x + p.width));
  const lines = toLines(pieces);
  let best: { x: number; cut: number } | null = null;
  for (let x = left + (right - left) * 0.3; x < left + (right - left) * 0.7; x += 3) {
    const cut = lines.filter((l) => l.segments.some((s) => s.left < x && s.right > x)).length;
    if (!best || cut < best.cut) best = { x, cut };
  }
  if (!best || best.cut > lines.length * 0.12) return null;
  const { x } = best;
  const half = (right - left) / 2;
  // Running text fills its column on most lines; table cells do not.
  const full = (side: (s: Segment) => boolean) => {
    const own = lines.flatMap((l) => l.segments).filter(side);
    return own.length >= 8 && own.filter((s) => s.right - s.left > half * 0.65).length > own.length * 0.55;
  };
  return full((s) => s.right <= x) && full((s) => s.left >= x) ? x : null;
}

function runsOf(pieces: TextPiece[]): Run[] {
  const runs: Run[] = [];
  for (const { text, bold, italic, size, font, colour, underline } of pieces) {
    const last = runs[runs.length - 1];
    if (last && last.bold === bold && last.italic === italic && Math.abs(last.size - size) < 0.3 && last.font === font && last.colour === colour && last.underline === underline) last.text += text;
    else runs.push({ text, bold, italic, size, font, colour, underline });
  }
  return runs;
}

function joinLines(a: TextPiece[], b: TextPiece[]): TextPiece[] {
  const last = a[a.length - 1];
  const start = b[0].text;
  // "infor-" + "mation" is one word cut at the edge of the page.
  if (/\p{Ll}-$/u.test(last.text) && /^\p{Ll}/u.test(start)) return [...a.slice(0, -1), { ...last, text: last.text.slice(0, -1) }, ...b];
  return /\s$/.test(last.text) || /^\s/.test(start) ? [...a, ...b] : [...a, { ...b[0], text: ` ${start}` }, ...b.slice(1)];
}

function toParagraphs(lines: Line[], left: number, right: number): Paragraph[] {
  const width = right - left;
  const middle = (l: Line) => Math.abs((l.left + l.right) / 2 - (left + right) / 2) < width * 0.03 && l.left - left > width * 0.06;
  const out: (Paragraph & { pieces: TextPiece[]; lines: Line[] })[] = [];
  for (const line of lines) {
    const pieces = line.segments.flatMap((s, i) => i ? [{ ...s.pieces[0], text: `\t${s.pieces[0].text}` }, ...s.pieces.slice(1)] : s.pieces);
    const text = textOf(pieces).trimStart();
    if (!text.trim()) continue;
    const marked = BULLET.test(text) || NUMBERED.test(text);
    const prev = out[out.length - 1];
    const before = prev?.lines[prev.lines.length - 1];
    const gap = before ? line.y - before.y : 0;
    const bold = (l: Line) => l.segments.every((s) => s.pieces.every((p) => p.bold || !p.text.trim()));
    const joins = prev && before && !marked && line.segments.length === 1
      && before.segments.length === 1
      && Math.abs(before.size - line.size) < line.size * 0.05
      && before.segments[0].pieces[0].colour === line.segments[0].pieces[0].colour
      && gap > 0 && gap < line.size * 1.75
      && (prev.lines.length < 2 || gap < prev.lineGap * 1.25)
      && bold(before) === bold(line)
      && (middle(before) ? middle(line)
        // The next line starts at the same edge, and the one before it was full.
        : Math.abs(line.left - (prev.bullet || prev.lines.length > 1 ? before.left : prev.lines[0].left)) < line.size * (prev.lines.length > 1 && !prev.bullet ? 0.6 : 3.2)
          && before.right > right - width * 0.14 - firstWordWidth(line));
    if (joins) {
      prev.pieces = joinLines(prev.pieces, pieces);
      if (prev.lines.length === 1) prev.lineGap = gap;
      prev.lines.push(line);
      prev.bottom = line.y;
    } else {
      out.push({ kind: 'paragraph', runs: [], align: 'left', indent: 0, hanging: 0, top: line.y - line.size, bottom: line.y, bullet: marked, lineGap: line.size * 1.2, pieces, lines: [line] });
    }
  }
  return out.map(({ pieces, lines: own, ...p }) => {
    const first = own[0], rest = own.slice(1);
    const edge = rest.length ? Math.min(...rest.map((l) => l.left)) : first.left;
    const flush = own.length > 2 && own.slice(0, -1).every((l) => Math.abs(l.right - own[0].right) < 2);
    p.align = own.every(middle) ? 'center'
      : own.length === 1 && first.right > right - 3 && first.left > left + width * 0.45 ? 'right'
        : flush ? 'justify' : 'left';
    p.indent = p.align === 'left' || p.align === 'justify' ? Math.max(0, (rest.length ? edge : first.left) - left) : 0;
    p.hanging = rest.length && p.align !== 'center' ? edge - first.left : 0;
    if (p.indent < 3) p.indent = 0;
    if (Math.abs(p.hanging) < 3) p.hanging = 0;
    p.runs = runsOf(pieces);
    p.runs[0].text = p.runs[0].text.trimStart();
    return p;
  });
}

const firstWordWidth = (line: Line) => {
  const { pieces, left, right } = line.segments[0];
  const text = textOf(pieces);
  const word = text.trimStart().split(/\s/)[0].length;
  return ((right - left) / Math.max(1, text.length)) * word;
};

/** Lines that keep the same gaps, one under another, are a table. */
function findTable(lines: Line[], start: number): { table: Table; next: number } | null {
  if (lines[start].segments.length < 2) return null;
  let end = start;
  while (end + 1 < lines.length) {
    const next = lines[end + 1], gap = next.y - lines[end].y;
    if (gap > Math.max(next.size, lines[end].size) * 3.6) break;
    if (next.segments.length < 2 && !(next.segments.length === 1 && gap < next.size * 1.6 && next.right - next.left < (lines[start].right - lines[start].left) * 0.6)) break;
    end++;
  }
  while (end > start && lines[end].segments.length < 2) end--;
  const group = lines.slice(start, end + 1);
  const wide = group.filter((l) => l.segments.length > 1);
  if (wide.length < 2) return null;

  // Columns are the places that text covers, seen from above.
  const spans: [number, number][] = [];
  for (const s of wide.flatMap((l) => l.segments).sort((a, b) => a.left - b.left)) {
    const last = spans[spans.length - 1];
    if (last && s.left < last[1] + 2) last[1] = Math.max(last[1], s.right);
    else spans.push([s.left, s.right]);
  }
  if (spans.length < 2 || spans.length > 14) return null;
  const used = wide.filter((l) => l.segments.length >= Math.min(spans.length, Math.max(2, spans.length * 0.5))).length;
  if (used < wide.length * 0.6) return null;
  const column = (s: Segment) => {
    const centre = (s.left + s.right) / 2;
    let best = 0;
    spans.forEach(([a, b], i) => { if (Math.abs((a + b) / 2 - centre) < Math.abs((spans[best][0] + spans[best][1]) / 2 - centre)) best = i; });
    return best;
  };
  const gaps = wide.slice(1).map((l, i) => l.y - wide[i].y);
  const usual = median(gaps);
  const rows: TextPiece[][][] = [];
  let lastY = -Infinity;
  for (const line of group) {
    const gap = line.y - lastY;
    // A short line close under a row, without a first cell, is the second line of a cell.
    const continues = rows.length > 0 && gap < Math.min(line.size * 1.5, usual * 0.85) && line.segments.length < spans.length && (line.segments.length === 1 || column(line.segments[0]) > 0);
    if (!continues) rows.push(spans.map(() => []));
    const row = rows[rows.length - 1];
    for (const s of line.segments) {
      const c = column(s);
      row[c] = row[c].length ? joinLines(row[c], s.pieces) : s.pieces;
    }
    lastY = line.y;
  }
  if (rows.length < 2) return null;
  const edges = spans.map(([a], i) => (i ? (spans[i - 1][1] + a) / 2 : a - 4));
  edges.push(spans[spans.length - 1][1] + 4);
  return {
    table: { kind: 'table', columns: edges.slice(1).map((e, i) => e - edges[i]), rows: rows.map((r) => r.map(runsOf)), top: group[0].y - group[0].size, bottom: group[group.length - 1].y },
    next: end + 1,
  };
}

function region(pieces: TextPiece[], left: number, right: number): Block[] {
  const lines = toLines(pieces);
  const blocks: Block[] = [];
  let plain: Line[] = [];
  const flush = () => { blocks.push(...toParagraphs(plain, left, right)); plain = []; };
  for (let i = 0; i < lines.length;) {
    const found = findTable(lines, i);
    if (found) { flush(); blocks.push(found.table); i = found.next; }
    else plain.push(lines[i++]);
  }
  flush();
  return blocks;
}

export function layoutPage(pieces: TextPiece[]): { blocks: Block[]; left: number; right: number; columns: number } {
  const real = pieces.filter((p) => p.text.trim());
  if (!real.length) return { blocks: [], left: 0, right: 0, columns: 1 };
  const left = Math.min(...real.map((p) => p.x)), right = Math.max(...real.map((p) => p.x + p.width));
  const gutter = findGutter(real);
  if (gutter === null) return { blocks: region(real, left, right), left, right, columns: 1 };

  // Titles across both columns stay in place; between them, read the left column first.
  const lines = toLines(real);
  const across = lines.filter((l) => l.segments.some((s) => s.left < gutter && s.right > gutter)).map((l) => l.y);
  const blocks: Block[] = [];
  let from = -Infinity;
  const near = (y: number) => across.some((a) => Math.abs(a - y) < 2);
  for (const stop of [...across, Infinity]) {
    const between = real.filter((p) => p.y > from + 2 && p.y < stop - 2 && !near(p.y));
    const a = between.filter((p) => p.x + p.width / 2 < gutter), b = between.filter((p) => p.x + p.width / 2 >= gutter);
    for (const side of [a, b]) if (side.length) blocks.push(...region(side, Math.min(...side.map((p) => p.x)), Math.max(...side.map((p) => p.x + p.width))));
    if (stop !== Infinity) blocks.push(...region(real.filter((p) => Math.abs(p.y - stop) < 2), left, right));
    from = stop;
  }
  return { blocks, left, right, columns: 2 };
}
