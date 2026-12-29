'use client';

import { useState, useMemo, useRef } from 'react';
import { Download, Sliders, Info } from 'lucide-react';
import { useToast } from '@/lib/hooks/useToast';
import { exportOutputFile } from '@/lib/tool-utils';
import { trackDownload, trackSuccess, trackError } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';

type BarcodeType = 'code128' | 'code39' | 'ean13' | 'upca' | 'upce';

// ─── Code 128-B Encoding Table ───────────────────────────────────────────────
// Each row: [bar, space, bar, space, bar, space] widths in modules (1–4)
const CODE128_TABLE = [
  [2, 1, 2, 2, 2, 2], [2, 2, 2, 1, 2, 2], [2, 2, 2, 2, 2, 1], [1, 2, 1, 2, 2, 3],
  [1, 2, 1, 3, 2, 2], [1, 3, 1, 2, 2, 2], [1, 2, 2, 2, 1, 3], [1, 2, 2, 3, 1, 2],
  [1, 3, 2, 2, 1, 2], [2, 2, 1, 2, 1, 3], [2, 2, 1, 3, 1, 2], [2, 3, 1, 2, 1, 2],
  [1, 1, 2, 2, 3, 2], [1, 2, 2, 1, 3, 2], [1, 2, 2, 2, 3, 1], [1, 1, 3, 2, 2, 2],
  [1, 2, 3, 1, 2, 2], [1, 2, 3, 2, 2, 1], [2, 2, 3, 2, 1, 1], [2, 2, 1, 1, 3, 2],
  [2, 2, 1, 2, 3, 1], [2, 1, 3, 2, 1, 2], [2, 2, 3, 1, 1, 2], [3, 1, 2, 1, 3, 1],
  [3, 1, 1, 2, 2, 2], [3, 2, 1, 1, 2, 2], [3, 2, 1, 2, 2, 1], [3, 1, 2, 2, 1, 2],
  [3, 2, 2, 1, 1, 2], [3, 2, 2, 2, 1, 1], [2, 1, 2, 1, 2, 3], [2, 1, 2, 3, 2, 1],
  [2, 3, 2, 1, 2, 1], [1, 1, 1, 3, 2, 3], [1, 3, 1, 1, 2, 3], [1, 3, 1, 3, 2, 1],
  [1, 1, 2, 3, 1, 3], [1, 3, 2, 1, 1, 3], [1, 3, 2, 3, 1, 1], [2, 1, 1, 3, 1, 3],
  [2, 3, 1, 1, 1, 3], [2, 3, 1, 3, 1, 1], [1, 1, 2, 1, 3, 3], [1, 1, 2, 3, 3, 1],
  [1, 3, 2, 1, 3, 1], [1, 1, 3, 1, 2, 3], [1, 1, 3, 3, 2, 1], [1, 3, 3, 1, 2, 1],
  [3, 1, 3, 1, 2, 1], [2, 1, 1, 3, 3, 1], [2, 3, 1, 1, 3, 1], [2, 1, 3, 1, 1, 3],
  [2, 1, 3, 3, 1, 1], [2, 1, 3, 1, 3, 1], [3, 1, 1, 1, 2, 3], [3, 1, 1, 3, 2, 1],
  [3, 3, 1, 1, 2, 1], [3, 1, 2, 1, 1, 3], [3, 1, 2, 3, 1, 1], [3, 3, 2, 1, 1, 1],
  [3, 1, 4, 1, 1, 1], [2, 2, 1, 4, 1, 1], [4, 3, 1, 1, 1, 1], [1, 1, 1, 2, 2, 4],
  [1, 1, 1, 4, 2, 2], [1, 2, 1, 1, 2, 4], [1, 2, 1, 4, 2, 1], [1, 4, 1, 1, 2, 2],
  [1, 4, 1, 2, 2, 1], [1, 1, 2, 2, 1, 4], [1, 1, 2, 4, 1, 2], [1, 2, 2, 1, 1, 4],
  [1, 2, 2, 4, 1, 1], [1, 4, 2, 1, 1, 2], [1, 4, 2, 2, 1, 1], [2, 4, 1, 2, 1, 1],
  [2, 2, 1, 1, 1, 4], [4, 1, 3, 1, 1, 1], [2, 4, 1, 1, 1, 2], [1, 3, 4, 1, 1, 1],
  [1, 1, 1, 2, 4, 2], [1, 2, 1, 1, 4, 2], [1, 2, 1, 2, 4, 1], [1, 1, 4, 2, 1, 2],
  [1, 2, 4, 1, 1, 2], [1, 2, 4, 2, 1, 1], [4, 1, 1, 2, 1, 2], [4, 2, 1, 1, 1, 2],
  [4, 2, 1, 2, 1, 1], [2, 1, 2, 1, 4, 1], [2, 1, 4, 1, 2, 1], [4, 1, 2, 1, 2, 1],
  [1, 1, 1, 1, 4, 3], [1, 1, 1, 3, 4, 1], [1, 3, 1, 1, 4, 1], [1, 1, 4, 1, 1, 3],
  [1, 1, 4, 3, 1, 1], [4, 1, 1, 1, 1, 3], [4, 1, 1, 3, 1, 1], [1, 1, 3, 1, 4, 1],
  [1, 1, 4, 1, 3, 1], [3, 1, 1, 1, 4, 1], [4, 1, 1, 1, 3, 1], [2, 1, 1, 4, 1, 2],
  [2, 1, 1, 2, 1, 4], [2, 1, 1, 2, 3, 2], [2, 3, 3, 1, 1, 1, 2]
];

// Code 39 character pattern dictionary (binary string: '1' = bar, '0' = space, narrow=1 wide=3)
const CODE39_DICT: Record<string, string> = {
  '0': '101001101101', '1': '110100101011', '2': '101100101011', '3': '110110010101',
  '4': '101001101011', '5': '110100110101', '6': '101100110101', '7': '101001011011',
  '8': '110100101101', '9': '101100101101', 'A': '110101001011', 'B': '101101001011',
  'C': '110110100101', 'D': '101011001011', 'E': '110101100101', 'F': '101101100101',
  'G': '101010011011', 'H': '110101001101', 'I': '101101001101', 'J': '101011001101',
  'K': '110101010011', 'L': '101101010011', 'M': '110110101001', 'N': '101011010011',
  'O': '110101101001', 'P': '101101101001', 'Q': '101010110011', 'R': '110101011001',
  'S': '101101011001', 'T': '101011011001', 'U': '110010101011', 'V': '101100101011',
  'W': '110011010101', 'X': '100101101011', 'Y': '110010110101', 'Z': '100110110101',
  '-': '100101011011', '.': '110010101101', ' ': '100110101101', '*': '100101101101',
  '$': '100100100101', '/': '100100101001', '+': '100101001001', '%': '101001001001'
};

// EAN/UPC encoding patterns
const L_PATTERNS = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const G_PATTERNS = ['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111'];
const R_PATTERNS = ['1110010','1100110','1101100','1000010','1011100','1001110','1010000','1000100','1001000','1110100'];

// EAN-13 first digit parity patterns (L=L-code, G=G-code for digits 2-7)
const EAN13_PARITY: string[][] = [
  ['L','L','L','L','L','L'], ['L','L','G','L','G','G'],
  ['L','L','G','G','L','G'], ['L','L','G','G','G','L'],
  ['L','G','L','L','G','G'], ['L','G','G','L','L','G'],
  ['L','G','G','G','L','L'], ['L','G','L','G','L','G'],
  ['L','G','L','G','G','L'], ['L','G','G','L','G','L'],
];

// UPC-E parity patterns keyed by check digit (system number 0 assumed)
// Each string: 'E'=even(G-pattern) 'O'=odd(L-pattern) for 6 compressed digits
const UPCE_PARITY: Record<number, string> = {
  0: 'EEEOOO', 1: 'EEOEOO', 2: 'EEOOEO', 3: 'EEOOOE',
  4: 'EOEEOO', 5: 'EOOEEO', 6: 'EOOOEE', 7: 'EOEOEO',
  8: 'EOEOOE', 9: 'EOOEOE',
};

// ─── SVG Barcode Rendering Utilities ─────────────────────────────────────────

/**
 * Compute an adaptive module width so the minimum bar is ≥3px and ≥2pt for printing.
 * Binary string length determines total modules; we target a comfortable ~400px total.
 */
function computeModuleWidth(binaryLength: number, quietModules: number): number {
  const totalModules = binaryLength + quietModules * 2;
  // Aim for at least 3px per module, but cap max at 6px to avoid massive barcodes
  return Math.max(3, Math.min(6, Math.ceil(400 / totalModules)));
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Render a binary barcode string (1=bar, 0=space) as an SVG.
 * Uses viewBox only (no fixed width/height) → scales perfectly at any CSS size.
 * Adds a proper quiet zone on both sides.
 */
function renderBinaryBarcodeSvg(
  binary: string,
  displayCode: string,
  showText = true,
  height = 80,
  topLabel = ''
): string {
  const QUIET_MODULES = 10; // minimum quiet zone per spec
  const mw = computeModuleWidth(binary.length, QUIET_MODULES);
  const quietPx = QUIET_MODULES * mw;
  const totalWidth = binary.length * mw + quietPx * 2;

  const startY = topLabel ? 28 : 8;
  const rects: string[] = [];

  // White quiet zone background
  rects.push(`<rect x="0" y="0" width="${totalWidth}" height="${height + startY + (showText ? 20 : 8) + (topLabel ? 20 : 0)}" fill="#ffffff"/>`);

  for (let i = 0; i < binary.length; i++) {
    if (binary[i] === '1') {
      const x = quietPx + i * mw;
      rects.push(`<rect x="${x}" y="${startY}" width="${mw}" height="${height}" fill="#111827"/>`);
    }
  }

  let topLabelEl = '';
  if (topLabel) {
    topLabelEl = `<text x="${totalWidth / 2}" y="18" font-family="monospace,sans-serif" font-size="11" font-weight="bold" fill="#4B5563" text-anchor="middle">${escapeXml(topLabel)}</text>`;
  }

  let textEl = '';
  if (showText) {
    textEl = `<text x="${totalWidth / 2}" y="${startY + height + 15}" font-family="monospace,sans-serif" font-size="12" fill="#374151" text-anchor="middle" letter-spacing="2">${escapeXml(displayCode)}</text>`;
  }

  const svgH = startY + height + (showText ? 20 : 8) + (topLabel ? 0 : 0);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${svgH}" role="img" aria-label="Barcode">${topLabelEl}${rects.join('')}${textEl}</svg>`;
}

// ─── Code 128-B Builder ───────────────────────────────────────────────────────
function buildCode128Svg(text: string, showText = true, height = 80, topLabel = ''): string | null {
  try {
    // Code 128-B: start value 104, data values = ASCII - 32 (for 32-127)
    const codes: number[] = [104];
    let checksum = 104;

    for (let i = 0; i < text.length; i++) {
      const charCode = text.charCodeAt(i) - 32;
      if (charCode < 0 || charCode > 95) return null;
      codes.push(charCode);
      checksum += (i + 1) * charCode; // position is 1-based data index
    }

    codes.push(checksum % 103); // check character
    // Stop symbol index 106 = [2,3,3,1,1,1,2] (stored as last element of table)
    // We append stop pattern manually

    const bars: { width: number; isBar: boolean }[] = [];
    // Code 128-B start: 11010010000 → widths [2,1,1,4,1,2] (correct per spec)
    const startPattern = [2, 1, 1, 4, 1, 2];
    let isBar = true;
    for (const w of startPattern) {
      bars.push({ width: w, isBar });
      isBar = !isBar;
    }

    // Data + check character symbols (skip index 0 = start value, start at 1)
    for (let i = 1; i < codes.length; i++) {
      const pattern = CODE128_TABLE[codes[i]];
      if (!pattern) return null;
      // Each symbol has 6 elements (3 bars, 3 spaces alternating)
      // isBar state carries over correctly from previous symbol
      for (const w of pattern) {
        bars.push({ width: w, isBar });
        isBar = !isBar;
      }
    }

    // Stop pattern: 2333112 (7 elements) — always ends on a final bar (2 modules)
    // Per Code128 spec the stop is: bar(2),space(3),bar(3),space(1),bar(1),space(1),bar(2)
    const stopPattern = [2, 3, 3, 1, 1, 1, 2];
    for (const w of stopPattern) {
      bars.push({ width: w, isBar });
      isBar = !isBar;
    }

    const QUIET_MODULES = 10;
    const totalModules = bars.reduce((sum, b) => sum + b.width, 0);
    const mw = computeModuleWidth(totalModules, QUIET_MODULES);
    const quietPx = QUIET_MODULES * mw;
    const totalWidth = totalModules * mw + quietPx * 2;

    const startY = topLabel ? 28 : 8;
    const svgH = startY + height + (showText ? 20 : 8);

    const bgRect = `<rect x="0" y="0" width="${totalWidth}" height="${svgH}" fill="#ffffff"/>`;
    let topLabelEl = '';
    if (topLabel) {
      topLabelEl = `<text x="${totalWidth / 2}" y="18" font-family="monospace,sans-serif" font-size="11" font-weight="bold" fill="#4B5563" text-anchor="middle">${escapeXml(topLabel)}</text>`;
    }

    let x = quietPx;
    const rects: string[] = [bgRect, topLabelEl];
    for (const bar of bars) {
      const w = bar.width * mw;
      if (bar.isBar) {
        rects.push(`<rect x="${x}" y="${startY}" width="${w}" height="${height}" fill="#111827"/>`);
      }
      x += w;
    }

    let textEl = '';
    if (showText) {
      textEl = `<text x="${totalWidth / 2}" y="${startY + height + 15}" font-family="monospace,sans-serif" font-size="12" fill="#374151" text-anchor="middle" letter-spacing="2">${escapeXml(text)}</text>`;
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${svgH}" role="img" aria-label="Code 128 Barcode">${rects.join('')}${textEl}</svg>`;
  } catch {
    return null;
  }
}

// ─── Code 39 Builder ─────────────────────────────────────────────────────────
function buildCode39Svg(text: string, showText = true, height = 80, topLabel = ''): string | null {
  const upper = text.toUpperCase();
  if (!upper) return null;
  const formatted = `*${upper}*`;
  let binary = '';

  for (let i = 0; i < formatted.length; i++) {
    const char = formatted[i];
    const pattern = CODE39_DICT[char];
    if (!pattern) return null;
    // Inter-character gap: narrow space (1 module = '0')
    binary += pattern + (i < formatted.length - 1 ? '0' : '');
  }

  return renderBinaryBarcodeSvg(binary, upper, showText, height, topLabel);
}

// ─── EAN-13 Builder ──────────────────────────────────────────────────────────
function buildEan13Svg(text: string, showText = true, height = 80, topLabel = ''): string | null {
  const clean = text.replace(/[^0-9]/g, '');
  if (clean.length < 12) return null;
  const digits = clean.slice(0, 12).split('').map(Number);

  // Compute check digit
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += digits[i] * (i % 2 === 0 ? 1 : 3);
  const checkDigit = (10 - (sum % 10)) % 10;
  const fullDigits = [...digits, checkDigit];
  const code = fullDigits.join('');

  const parity = EAN13_PARITY[fullDigits[0]];

  let binary = '101'; // left guard
  for (let i = 1; i <= 6; i++) {
    binary += parity[i - 1] === 'L' ? L_PATTERNS[fullDigits[i]] : G_PATTERNS[fullDigits[i]];
  }
  binary += '01010'; // centre guard
  for (let i = 7; i <= 12; i++) {
    binary += R_PATTERNS[fullDigits[i]];
  }
  binary += '101'; // right guard

  return renderBinaryBarcodeSvg(binary, code, showText, height, topLabel);
}

// ─── UPC-A Builder ───────────────────────────────────────────────────────────
function buildUpcaSvg(text: string, showText = true, height = 80, topLabel = ''): string | null {
  const clean = text.replace(/[^0-9]/g, '');
  if (clean.length < 11) return null;
  const digits = clean.slice(0, 11).split('').map(Number);

  // Compute check digit (UPC-A: odd positions ×3, even ×1)
  let sum = 0;
  for (let i = 0; i < 11; i++) sum += digits[i] * (i % 2 === 0 ? 3 : 1);
  const checkDigit = (10 - (sum % 10)) % 10;
  const fullDigits = [...digits, checkDigit];
  const code = fullDigits.join('');

  let binary = '101'; // left guard
  for (let i = 0; i < 6; i++) binary += L_PATTERNS[fullDigits[i]];
  binary += '01010'; // centre guard
  for (let i = 6; i < 12; i++) binary += R_PATTERNS[fullDigits[i]];
  binary += '101'; // right guard

  return renderBinaryBarcodeSvg(binary, code, showText, height, topLabel);
}

// ─── UPC-E Builder ───────────────────────────────────────────────────────────
/**
 * UPC-E encodes 6 compressed digits with a parity pattern determined by the check digit.
 * We derive the check digit by expanding to full UPC-A first.
 */
function deriveUpcECheckDigit(code6: string): number {
  // Expand UPC-E (6 digits) → UPC-A (12 digits) for check digit computation
  // System number = 0, last digit of code6 determines expansion rule
  const d = code6.split('').map(Number);
  let expanded: number[];
  const last = d[5];

  if (last === 0 || last === 1 || last === 2) {
    expanded = [0, d[0], d[1], last, 0, 0, 0, 0, 0, d[2], d[3], d[4]];
  } else if (last === 3) {
    expanded = [0, d[0], d[1], d[2], 0, 0, 0, 0, 0, 0, d[3], d[4]];
  } else if (last === 4) {
    expanded = [0, d[0], d[1], d[2], d[3], 0, 0, 0, 0, 0, 0, d[4]];
  } else {
    // 5-9
    expanded = [0, d[0], d[1], d[2], d[3], d[4], 0, 0, 0, 0, 0, last];
  }

  let sum = 0;
  for (let i = 0; i < 11; i++) sum += expanded[i] * (i % 2 === 0 ? 3 : 1);
  return (10 - (sum % 10)) % 10;
}

function buildUpceSvg(text: string, showText = true, height = 80, topLabel = ''): string | null {
  const clean = text.replace(/[^0-9]/g, '');
  if (clean.length < 6) return null;
  const code6 = clean.slice(0, 6);

  const checkDigit = deriveUpcECheckDigit(code6);
  const parityStr = UPCE_PARITY[checkDigit]; // e.g. 'EEEOOO'

  // UPC-E start guard: 101, stop guard: 0101010
  let binary = '101';
  for (let i = 0; i < 6; i++) {
    const digit = Number(code6[i]);
    // 'E' = even parity = G-pattern, 'O' = odd parity = L-pattern
    binary += parityStr[i] === 'E' ? G_PATTERNS[digit] : L_PATTERNS[digit];
  }
  binary += '010101'; // stop guard

  return renderBinaryBarcodeSvg(binary, code6, showText, height, topLabel);
}

// ─── PNG Export Helper ────────────────────────────────────────────────────────
/**
 * Convert an SVG string to a high-resolution PNG blob via canvas.
 * Scale factor of 3 ensures bars are ≥6px wide (highly scannable).
 */
function svgToPngBlob(svgString: string, scaleFactor = 3): Promise<Blob | null> {
  return new Promise((resolve) => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgString, 'image/svg+xml');
    const svgEl = doc.querySelector('svg');
    if (!svgEl) { resolve(null); return; }

    // Read natural dimensions from viewBox
    const vb = svgEl.getAttribute('viewBox')?.split(' ').map(Number);
    const svgW = vb ? vb[2] : (Number(svgEl.getAttribute('width')) || 400);
    const svgH = vb ? vb[3] : (Number(svgEl.getAttribute('height')) || 120);

    const exportW = Math.round(svgW * scaleFactor);
    const exportH = Math.round(svgH * scaleFactor);

    // Stamp fixed dimensions onto a clone for rasterisation
    const clone = svgEl.cloneNode(true) as SVGElement;
    clone.setAttribute('width', String(exportW));
    clone.setAttribute('height', String(exportH));
    const serialized = new XMLSerializer().serializeToString(clone);

    const svgBlob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const blobURL = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = exportW;
      canvas.height = exportH;
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(null); return; }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, exportW, exportH);
      ctx.drawImage(img, 0, 0, exportW, exportH);
      URL.revokeObjectURL(blobURL);

      canvas.toBlob((blob) => resolve(blob), 'image/png');
    };
    img.onerror = () => { URL.revokeObjectURL(blobURL); resolve(null); };
    img.src = blobURL;
  });
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function BarcodeGenerator({ tool }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();

  const [barcodeType, setBarcodeType] = useState<BarcodeType>('code128');
  const [inputText, setInputText] = useState<string>('TOOLVINES-1234');
  const [topLabel, setTopLabel] = useState<string>('');
  const [showText, setShowText] = useState<boolean>(true);
  const [barHeight, setBarHeight] = useState<number>(80);

  const containerRef = useRef<HTMLDivElement | null>(null);

  // Auto-fill defaults when format changes
  const handleTypeChange = (type: BarcodeType) => {
    setBarcodeType(type);
    switch (type) {
      case 'ean13':   setInputText('978020137962'); break;  // 12 digits → check auto-computed
      case 'upca':    setInputText('01234567890');  break;  // 11 digits → check auto-computed
      case 'upce':    setInputText('012345');        break;  // 6 digits
      case 'code39':  setInputText('BARCODE 39');   break;
      case 'code128':
      default:        setInputText('TOOLVINES-1234'); break;
    }
  };

  // Input validation
  const validationError = useMemo(() => {
    const clean = inputText.trim();
    if (!clean) return 'Input content is required.';

    if (barcodeType === 'ean13') {
      if (clean.replace(/[^0-9]/g, '').length < 12) return 'EAN-13 requires at least 12 numeric digits.';
    }
    if (barcodeType === 'upca') {
      if (clean.replace(/[^0-9]/g, '').length < 11) return 'UPC-A requires at least 11 numeric digits.';
    }
    if (barcodeType === 'upce') {
      if (clean.replace(/[^0-9]/g, '').length < 6) return 'UPC-E requires at least 6 numeric digits.';
    }
    if (barcodeType === 'code39') {
      if (!/^[A-Z0-9\-\.\ \$\/\+\%]+$/i.test(clean)) {
        return 'Code 39 supports: A-Z, 0-9, and symbols: - . $ / + % [space]';
      }
    }
    return null;
  }, [inputText, barcodeType]);

  const barcodeSvg = useMemo(() => {
    if (validationError) return null;
    const t = inputText.trim();
    switch (barcodeType) {
      case 'code39':  return buildCode39Svg(t, showText, barHeight, topLabel);
      case 'ean13':   return buildEan13Svg(t, showText, barHeight, topLabel);
      case 'upca':    return buildUpcaSvg(t, showText, barHeight, topLabel);
      case 'upce':    return buildUpceSvg(t, showText, barHeight, topLabel);
      case 'code128':
      default:        return buildCode128Svg(t, showText, barHeight, topLabel);
    }
  }, [inputText, barcodeType, showText, barHeight, topLabel, validationError]);

  // ─── Export Handlers ──────────────────────────────────────────────────────

  const handleExportPng = async () => {
    if (!barcodeSvg) return;
    const startMs = Date.now();

    try {
      // 3× scale ensures minimum bar width ≥6px — highly scannable from print or screen
      const pngBlob = await svgToPngBlob(barcodeSvg, 3);
      if (pngBlob) {
        const filename = `barcode_${Date.now()}.png`;
        exportOutputFile({ blob: pngBlob, filename, mimeType: 'image/png' });
        trackDownload(tool.id, filename, pngBlob.size);
        trackSuccess(tool.id, Date.now() - startMs);
        success('Barcode exported as high-resolution PNG (3× scale).');
      }
    } catch (err: any) {
      trackError(tool.id, err?.message || 'PNG export failure');
      toastError('Failed to export barcode as PNG.');
    }
  };

  const handleExportSvg = () => {
    if (!barcodeSvg) return;
    const startMs = Date.now();
    const blob = new Blob([barcodeSvg], { type: 'image/svg+xml;charset=utf-8' });
    const filename = `barcode_${Date.now()}.svg`;
    exportOutputFile({ blob, filename, mimeType: 'image/svg+xml' });
    trackDownload(tool.id, filename, blob.size);
    trackSuccess(tool.id, Date.now() - startMs);
    success('Barcode exported as scalable SVG.');
  };

  const handleExportPdf = async () => {
    if (!barcodeSvg) return;
    const startMs = Date.now();

    try {
      const pdfLib = (window as any).PDFLib;

      // Scale up for PDF as well
      const pngBlob = await svgToPngBlob(barcodeSvg, 3);
      if (!pngBlob) return;

      if (!pdfLib) {
        // Fallback: open print dialog
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          const url = URL.createObjectURL(pngBlob);
          printWindow.document.write(`<html><body style="margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh"><img src="${url}" style="max-width:100%;border:1px solid #e2e8f0"/></body></html>`);
          printWindow.document.close();
          printWindow.print();
        }
        return;
      }

      const pdfBytes = await new Promise<Uint8Array>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
        reader.readAsArrayBuffer(pngBlob);
      });

      const parser = new DOMParser();
      const doc = parser.parseFromString(barcodeSvg, 'image/svg+xml');
      const svgEl = doc.querySelector('svg');
      const vb = svgEl?.getAttribute('viewBox')?.split(' ').map(Number);
      const svgW = vb ? vb[2] : 400;
      const svgH = vb ? vb[3] : 120;

      const pdfDoc = await pdfLib.PDFDocument.create();
      const margin = 50;
      const page = pdfDoc.addPage([svgW * 3 + margin * 2, svgH * 3 + margin * 2]);
      const pngImage = await pdfDoc.embedPng(pdfBytes);
      page.drawImage(pngImage, { x: margin, y: margin, width: svgW * 3, height: svgH * 3 });

      const savedBytes = await pdfDoc.save();
      const fileBlob = new Blob([savedBytes], { type: 'application/pdf' });
      const filename = `barcode_${Date.now()}.pdf`;
      exportOutputFile({ blob: fileBlob, filename, mimeType: 'application/pdf' });
      trackDownload(tool.id, filename, fileBlob.size);
      trackSuccess(tool.id, Date.now() - startMs);
      success('Barcode exported as PDF.');
    } catch (err: any) {
      trackError(tool.id, err.message || 'Barcode PDF export failure');
      toastError('Failed to generate PDF layout.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Settings panel */}
        <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-3 dark:text-slate-300 dark:border-slate-800">
            Your barcode
          </h2>

          {/* Format selector */}
          <div>
            <label className="tv-label" htmlFor="barcode-format-select">Type</label>
            <select
              id="barcode-format-select"
              value={barcodeType}
              onChange={(e) => handleTypeChange(e.target.value as BarcodeType)}
              className="tv-input mt-1"
            >
              <option value="code128">Code 128 (letters and numbers)</option>
              <option value="code39">Code 39 (letters and numbers)</option>
              <option value="ean13">EAN-13 (shop products, 12 digits)</option>
              <option value="upca">UPC-A (US shops, 11 digits)</option>
              <option value="upce">UPC-E (small US products, 6 digits)</option>
            </select>
          </div>

          {/* Data input */}
          <div>
            <label className="tv-label" htmlFor="barcode-data-input">Number or text</label>
            <input
              id="barcode-data-input"
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              aria-invalid={validationError ? 'true' : 'false'}
              aria-describedby={validationError ? 'barcode-validation-error' : undefined}
              className="tv-input mt-1 font-mono text-xs uppercase"
            />
            {validationError && (
              <p id="barcode-validation-error" role="alert" className="mt-1 text-xs text-rose-600 font-medium dark:text-rose-400">
                {validationError}
              </p>
            )}
          </div>

          {/* Top label */}
          <div>
            <label className="tv-label" htmlFor="barcode-top-label-input">Text on top (optional)</label>
            <input
              id="barcode-top-label-input"
              type="text"
              value={topLabel}
              onChange={(e) => setTopLabel(e.target.value)}
              className="tv-input mt-1"
              placeholder="e.g. PROPERTY OF COMPANY"
            />
          </div>

          {/* Sizing */}
          <div className="border-t border-slate-100 pt-4 space-y-4 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-slate-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Size and text</span>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                <span id="barcode-height-label">Height (px)</span>
                <span className="font-mono">{barHeight}px</span>
              </div>
              <input
                type="range" min="40" max="150" value={barHeight}
                onChange={(e) => setBarHeight(Number(e.target.value))}
                aria-label="Barcode Height in pixels"
                aria-describedby="barcode-height-label"
                className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer mt-1 accent-indigo-600 dark:bg-slate-800"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                id="barcode-text-check"
                type="checkbox"
                checked={showText}
                onChange={(e) => setShowText(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4 dark:border-slate-700 dark:text-indigo-400"
              />
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-400" htmlFor="barcode-text-check">
                Show the number under the bars
              </label>
            </div>
          </div>
        </div>

        {/* Preview + downloads */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex-1 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/50 p-6 min-h-[350px] dark:border-slate-800 dark:bg-slate-950/40">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-4 block">
              Your barcode
            </span>

            {barcodeSvg ? (
              <>
                {/* max-w-full + overflow-x-auto so wide barcodes scroll rather than overflow */}
                <div
                  ref={containerRef}
                  className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200/50 w-full max-w-full overflow-x-auto dark:bg-slate-900 dark:border-slate-800"
                  role="img"
                  aria-label={`Generated barcode representing ${inputText}`}
                  dangerouslySetInnerHTML={{ __html: barcodeSvg }}
                  style={{ lineHeight: 0 }} // prevents extra whitespace under inline SVG
                />
                <div className="mt-4 p-3 bg-slate-100 rounded-xl border border-slate-200 text-xs w-full max-w-sm text-left dark:bg-slate-800 dark:border-slate-800" aria-live="polite">
                  <span className="font-bold text-slate-700 block mb-1 dark:text-slate-300">It contains:</span>
                  <p className="font-mono text-slate-800 break-all select-all dark:text-slate-200">{inputText}</p>
                </div>
              </>
            ) : (
              <div className="text-center text-slate-400 max-w-xs m-auto">
                <Info className="h-10 w-10 text-slate-300 mx-auto mb-2" aria-hidden="true" />
                <p className="text-xs font-semibold">Please correct the inputs on the left to preview the barcode.</p>
              </div>
            )}

            {barcodeSvg && (
              <div className="mt-6 flex flex-col w-full max-w-sm gap-2">
                <button
                  type="button"
                  onClick={handleExportPng}
                  className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-md shadow-indigo-100 hover:bg-indigo-700 transition"
                >
                  <Download className="h-4 w-4" /> Save PNG (3× High-Res)
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleExportSvg}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    Save SVG
                  </button>
                  <button
                    type="button"
                    onClick={handleExportPdf}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    Save PDF
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
