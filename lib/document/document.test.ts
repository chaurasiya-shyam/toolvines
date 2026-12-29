import { describe, expect, it } from 'vitest';
import { layoutPage, type TextPiece } from './pdf-layout';
import { inkAt, markUnderlines, readInk, splitPiece, wordFont } from './pdf-to-docx';
import { fitsPdfFonts, parseColour, pdfFont } from './pages-to-pdf';
import { formatCounter, isWordFile, plainSymbol } from './word-pages';

const at = (text: string, x: number, y: number, more: Partial<TextPiece> = {}): TextPiece => ({ text, x, y, width: text.length * 5, size: 10, bold: false, italic: false, font: 'Arial', ...more });
const words = (runs: { text: string }[]) => runs.map((r) => r.text).join('');

describe('PDF page structure', () => {
  it('joins full lines into one paragraph and keeps a heading and a list apart', () => {
    const long = 'x'.repeat(90);
    const { blocks } = layoutPage([
      at('Rental agreement', 40, 40, { size: 18, bold: true, width: 150 }),
      at(long, 40, 70), at(`${long.slice(0, 80)}infor-`, 40, 82), at('mation ends here.', 40, 94),
      at('1. First rule', 60, 120), at('2. Second rule', 60, 132),
    ]);
    const text = blocks.map((b) => b.kind === 'paragraph' ? words(b.runs) : 'table');
    expect(text).toHaveLength(4);
    expect(text[1]).toContain('information ends here.');
    expect(text.slice(2)).toEqual(['1. First rule', '2. Second rule']);
  });

  it('finds a table, with a cell that runs over two lines', () => {
    const { blocks } = layoutPage([
      at('No', 40, 100), at('Item', 100, 100), at('Amount', 300, 100),
      at('1', 40, 124), at('Chair made of', 100, 124), at('1,250', 300, 124),
      at('teak wood', 100, 136),
      at('2', 40, 160), at('Table', 100, 160), at('9,000', 300, 160),
    ]);
    expect(blocks).toHaveLength(1);
    const table = blocks[0];
    if (table.kind !== 'table') throw new Error('expected a table');
    expect(table.rows.map((r) => r.map(words))).toEqual([['No', 'Item', 'Amount'], ['1', 'Chair made of teak wood', '1,250'], ['2', 'Table', '9,000']]);
  });

  it('reads two columns one after the other', () => {
    const line = 'w'.repeat(44);
    const pieces = Array.from({ length: 12 }, (_, i) => [at(`L${i}${line}`, 40, 100 + i * 12), at(`R${i}${line}`, 310, 100 + i * 12)]).flat();
    const { columns, blocks } = layoutPage(pieces);
    const text = blocks.map((b) => b.kind === 'paragraph' ? words(b.runs) : 'table').join(' ');
    expect(columns).toBe(2);
    expect(text.indexOf('L11')).toBeLessThan(text.indexOf('R0'));
  });

  it('cuts joined words apart where the colour or the underline changes', () => {
    const piece: TextPiece = { text: 'plain red plain', x: 0, y: 100, width: 150, size: 12, bold: false, italic: false, font: 'Calibri' };
    const inks = [{ x: 0, y: 100, colour: '000000' }, { x: 60, y: 100, colour: 'c00000' }, { x: 90, y: 100, colour: '000000' }];
    expect(splitPiece(piece, inks, []).map((p) => [p.text, p.colour])).toEqual([['plain ', undefined], ['red', 'c00000'], [' plain', undefined]]);
    const parts = splitPiece(piece, [], [{ left: 60, right: 90, y: 102 }]);
    markUnderlines(parts, [{ left: 60, right: 90, y: 102 }]);
    expect(parts.map((p) => [p.text, !!p.underline])).toEqual([['plain ', false], ['red', true], [' plain', false]]);
  });
  it('tells an underline from a table line', () => {
    const piece = (text: string, x: number, y: number): TextPiece => ({ text, x, y, width: 40, size: 12, bold: false, italic: false, font: 'Calibri' });
    const pieces = [piece('under', 50, 100), piece('plain', 100, 100), piece('cell', 50, 200)];
    markUnderlines(pieces, [{ left: 50, right: 90, y: 102 }, { left: 40, right: 300, y: 203 }]);
    expect(pieces.map((p) => !!p.underline)).toEqual([true, false, false]);
  });
  it('keeps text colour, but not white text that would vanish on paper', () => {
    const ops = { save: 1, restore: 2, setFillRGBColor: 3, beginText: 4, setTextMatrix: 5, showText: 6, transform: 7 };
    const list = { fnArray: [1, 3, 4, 5, 6, 2, 4, 5, 6, 3, 5, 6], argsArray: [[], ['#c00000'], [], [1, 0, 0, 1, 10, 700], [[]], [], [], [1, 0, 0, 1, 10, 650], [[]], ['#ffffff'], [1, 0, 0, 1, 10, 600], [[]]] };
    const inks = readInk(list, ops, [1, 0, 0, -1, 0, 800]);
    expect([inkAt(inks, 12, 100), inkAt(inks, 12, 150), inkAt(inks, 12, 200)]).toEqual(['c00000', undefined, undefined]);
  });

  it('recognises fonts from their PDF names', () => {
    expect([wordFont('ABCDEF+TimesNewRomanPS-BoldMT'), wordFont('ArialMT'), wordFont('XYZ', 'serif')]).toEqual(['Times New Roman', 'Arial', 'Times New Roman']);
  });
});

describe('Word pages', () => {
  it('numbers lists like Word', () => {
    expect([formatCounter(28, 'lower-alpha'), formatCounter(9, 'upper-roman'), formatCounter(3, 'decimal-leading-zero'), formatCounter(12, 'decimal')]).toEqual(['ab', 'IX', '03', '12']);
    expect(plainSymbol('\uF0B7 a')).toBe('• a');
  });

  it('knows which letters the PDF fonts have', () => {
    expect([fitsPdfFonts('Café “ok” – €5'), fitsPdfFonts('₹ 5'), fitsPdfFonts('समझौता')]).toEqual([true, false, false]);
    expect([pdfFont('Cambria, serif'), pdfFont('"Open Sans"'), pdfFont('Consolas')]).toEqual(['times', 'helvetica', 'courier']);
    expect([parseColour('rgba(0, 0, 0, 0)'), parseColour('rgb(1, 2, 3)')]).toEqual([null, [1, 2, 3]]);
  });

  it('refuses old .doc files', () => {
    expect([isWordFile(new Uint8Array([0x50, 0x4b, 3, 4])), isWordFile(new Uint8Array([0xd0, 0xcf]))]).toEqual([true, false]);
  });
});
