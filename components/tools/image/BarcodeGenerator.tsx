'use client';

import { useState, useMemo, useRef } from 'react';
import { Download, Sliders, Info, Check, FileText } from 'lucide-react';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { useToast } from '@/lib/hooks/useToast';
import { exportOutputFile } from '@/lib/tool-utils';
import { trackDownload, trackSuccess, trackError } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';

type BarcodeType = 'code128' | 'code39' | 'ean13' | 'upca' | 'upce';

// Barcode constant tables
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

function renderBinaryBarcodeSvg(binary: string, code: string, showText = true, height = 80, topLabel = ''): string {
  const moduleWidth = 2;
  const padding = 20;
  const totalWidth = binary.length * moduleWidth + padding * 2;
  const rects: string[] = [];
  const startY = topLabel ? 30 : 10;

  for (let i = 0; i < binary.length; i++) {
    if (binary[i] === '1') {
      const x = padding + i * moduleWidth;
      rects.push(`<rect x="${x}" y="${startY}" width="${moduleWidth}" height="${height}" fill="#111827"/>`);
    }
  }

  let topLabelElement = '';
  if (topLabel) {
    const textX = totalWidth / 2;
    topLabelElement = `<text x="${textX}" y="20" font-family="sans-serif" font-size="11" font-weight="bold" fill="#4B5563" text-anchor="middle">${topLabel}</text>`;
  }

  let textElement = '';
  if (showText) {
    const textX = totalWidth / 2;
    textElement = `<text x="${textX}" y="${startY + height + 15}" font-family="monospace" font-size="12" fill="#374151" text-anchor="middle" letter-spacing="3">${code}</text>`;
  }

  const svgHeight = height + (showText ? 25 : 10) + (topLabel ? 35 : 15);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${svgHeight}" width="${totalWidth}" height="${svgHeight}">${topLabelElement}${rects.join('')}${textElement}</svg>`;
}

function buildCode128Svg(text: string, showText = true, height = 80, topLabel = ''): string | null {
  try {
    const codes: number[] = [104];
    let checksum = 104;

    for (let i = 0; i < text.length; i++) {
      const charCode = text.charCodeAt(i) - 32;
      if (charCode < 0 || charCode > 95) return null;
      codes.push(charCode);
      checksum += (i + 1) * charCode;
    }

    codes.push(checksum % 103);
    const bars: { width: number; isBar: boolean }[] = [];
    const startPattern = [2, 1, 1, 4, 1, 2];
    let isBar = true;
    for (const w of startPattern) {
      bars.push({ width: w, isBar });
      isBar = !isBar;
    }

    for (let i = 1; i < codes.length; i++) {
      const pattern = CODE128_TABLE[codes[i]];
      if (!pattern) return null;
      for (const w of pattern) {
        bars.push({ width: w, isBar });
        isBar = !isBar;
      }
    }

    const stopPattern = [2, 3, 3, 1, 1, 1, 2];
    for (const w of stopPattern) {
      bars.push({ width: w, isBar });
      isBar = !isBar;
    }

    const moduleWidth = 2;
    const totalWidth = bars.reduce((sum, b) => sum + b.width * moduleWidth, 0) + 40;
    let x = 20;
    const rects: string[] = [];
    const startY = topLabel ? 30 : 10;

    for (const bar of bars) {
      const w = bar.width * moduleWidth;
      if (bar.isBar) {
        rects.push(`<rect x="${x}" y="${startY}" width="${w}" height="${height}" fill="#111827"/>`);
      }
      x += w;
    }

    let topLabelElement = '';
    if (topLabel) {
      topLabelElement = `<text x="${totalWidth / 2}" y="20" font-family="sans-serif" font-size="11" font-weight="bold" fill="#4B5563" text-anchor="middle">${topLabel}</text>`;
    }

    let textElement = '';
    if (showText) {
      textElement = `<text x="${totalWidth / 2}" y="${startY + height + 15}" font-family="monospace" font-size="12" fill="#374151" text-anchor="middle" letter-spacing="3">${text}</text>`;
    }

    const svgHeight = height + (showText ? 25 : 10) + (topLabel ? 35 : 15);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${svgHeight}" width="${totalWidth}" height="${svgHeight}">${topLabelElement}${rects.join('')}${textElement}</svg>`;
  } catch {
    return null;
  }
}

function buildCode39Svg(text: string, showText = true, height = 80, topLabel = ''): string | null {
  const upper = text.toUpperCase();
  if (!upper) return null;
  const formatted = `*${upper}*`;
  let binary = '';
  
  for (let i = 0; i < formatted.length; i++) {
    const char = formatted[i];
    const pattern = CODE39_DICT[char];
    if (!pattern) return null;
    binary += pattern + '0';
  }

  return renderBinaryBarcodeSvg(binary, upper, showText, height, topLabel);
}

function buildEan13Svg(text: string, showText = true, height = 80, topLabel = ''): string | null {
  const clean = text.replace(/[^0-9]/g, '');
  if (clean.length < 12) return null;
  const digits = clean.slice(0, 12).split('').map(Number);
  
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += digits[i] * (i % 2 === 0 ? 1 : 3);
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  const fullDigits = [...digits, checkDigit];
  const code = fullDigits.join('');

  const parities = [
    ['L', 'L', 'L', 'L', 'L', 'L'],
    ['L', 'L', 'G', 'L', 'G', 'G'],
    ['L', 'L', 'G', 'G', 'L', 'G'],
    ['L', 'L', 'G', 'G', 'G', 'L'],
    ['L', 'G', 'L', 'L', 'G', 'G'],
    ['L', 'G', 'G', 'L', 'L', 'G'],
    ['L', 'G', 'G', 'G', 'L', 'L'],
    ['L', 'G', 'L', 'G', 'L', 'G'],
    ['L', 'G', 'L', 'G', 'G', 'L'],
    ['L', 'G', 'G', 'L', 'G', 'L'],
  ];

  const L_PATTERNS = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
  const G_PATTERNS = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
  const R_PATTERNS = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];

  let binary = '101';
  for (let i = 1; i <= 6; i++) {
    binary += parities[fullDigits[0]][i - 1] === 'L' ? L_PATTERNS[fullDigits[i]] : G_PATTERNS[fullDigits[i]];
  }
  binary += '01010';
  for (let i = 7; i <= 12; i++) {
    binary += R_PATTERNS[fullDigits[i]];
  }
  binary += '101';

  return renderBinaryBarcodeSvg(binary, code, showText, height, topLabel);
}

function buildUpcaSvg(text: string, showText = true, height = 80, topLabel = ''): string | null {
  const clean = text.replace(/[^0-9]/g, '');
  if (clean.length < 11) return null;
  const digits = clean.slice(0, 11).split('').map(Number);
  
  let sum = 0;
  for (let i = 0; i < 11; i++) {
    sum += digits[i] * (i % 2 === 0 ? 3 : 1);
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  const fullDigits = [...digits, checkDigit];
  const code = fullDigits.join('');

  const L_PATTERNS = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
  const R_PATTERNS = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];

  let binary = '101';
  for (let i = 0; i < 6; i++) {
    binary += L_PATTERNS[fullDigits[i]];
  }
  binary += '01010';
  for (let i = 6; i < 12; i++) {
    binary += R_PATTERNS[fullDigits[i]];
  }
  binary += '101';

  return renderBinaryBarcodeSvg(binary, code, showText, height, topLabel);
}

function buildUpceSvg(text: string, showText = true, height = 80, topLabel = ''): string | null {
  const clean = text.replace(/[^0-9]/g, '');
  if (clean.length < 6) return null;
  const code = clean.slice(0, 6);
  
  const L_PATTERNS = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
  const G_PATTERNS = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];

  // UPC-E Parity patterns depending on check digit (we assume check digit = 0 for simple local code rendering)
  const pattern = ['G', 'G', 'L', 'L', 'G', 'L'];
  let binary = '101';
  for (let i = 0; i < 6; i++) {
    const digit = Number(code[i]);
    binary += pattern[i] === 'L' ? L_PATTERNS[digit] : G_PATTERNS[digit];
  }
  binary += '010101'; // Stop pattern

  return renderBinaryBarcodeSvg(binary, code, showText, height, topLabel);
}

export default function BarcodeGenerator({ tool }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();

  const [barcodeType, setBarcodeType] = useState<BarcodeType>('code128');
  const [inputText, setInputText] = useState<string>('TOOLVINES-1234');
  const [topLabel, setTopLabel] = useState<string>('');
  const [showText, setShowText] = useState<boolean>(true);
  const [barHeight, setBarHeight] = useState<number>(80);

  const containerRef = useRef<HTMLDivElement | null>(null);

  // Auto-fill defaults depending on types to guide user inputs
  const handleTypeChange = (type: BarcodeType) => {
    setBarcodeType(type);
    switch (type) {
      case 'ean13':
        setInputText('978020137962'); // 12 digits
        break;
      case 'upca':
        setInputText('01234567890'); // 11 digits
        break;
      case 'upce':
        setInputText('012345'); // 6 digits
        break;
      case 'code39':
        setInputText('BARCODE 39');
        break;
      case 'code128':
      default:
        setInputText('TOOLVINES-1234');
        break;
    }
  };

  // Input validation hooks
  const validationError = useMemo(() => {
    const clean = inputText.trim();
    if (!clean) return 'Input content is required.';

    if (barcodeType === 'ean13') {
      const digitsOnly = clean.replace(/[^0-9]/g, '');
      if (digitsOnly.length < 12) return 'EAN-13 requires at least 12 numeric digits.';
    }

    if (barcodeType === 'upca') {
      const digitsOnly = clean.replace(/[^0-9]/g, '');
      if (digitsOnly.length < 11) return 'UPC-A requires at least 11 numeric digits.';
    }

    if (barcodeType === 'upce') {
      const digitsOnly = clean.replace(/[^0-9]/g, '');
      if (digitsOnly.length < 6) return 'UPC-E requires at least 6 numeric digits.';
    }

    if (barcodeType === 'code39') {
      const allowed = /^[A-Z0-9\-\.\ \$\/\+\%]+$/i;
      if (!allowed.test(clean)) return 'Code 39 only supports numbers, uppercase letters, and symbols: - . $ / + % [space]';
    }

    return null;
  }, [inputText, barcodeType]);

  const barcodeSvg = useMemo(() => {
    if (validationError) return null;
    switch (barcodeType) {
      case 'code39':
        return buildCode39Svg(inputText, showText, barHeight, topLabel);
      case 'ean13':
        return buildEan13Svg(inputText, showText, barHeight, topLabel);
      case 'upca':
        return buildUpcaSvg(inputText, showText, barHeight, topLabel);
      case 'upce':
        return buildUpceSvg(inputText, showText, barHeight, topLabel);
      case 'code128':
      default:
        return buildCode128Svg(inputText, showText, barHeight, topLabel);
    }
  }, [inputText, barcodeType, showText, barHeight, topLabel, validationError]);

  // Save as PNG
  const handleExportPng = () => {
    if (!barcodeSvg) return;
    const startMs = Date.now();

    const svgBlob = new Blob([barcodeSvg], { type: 'image/svg+xml;charset=utf-8' });
    const URLObject = window.URL || window.webkitURL || window;
    const blobURL = URLObject.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      
      // Extract dimensions from SVG to set canvas size correctly
      const parser = new DOMParser();
      const doc = parser.parseFromString(barcodeSvg, 'image/svg+xml');
      const svgEl = doc.querySelector('svg');
      const svgW = Number(svgEl?.getAttribute('width')) || 400;
      const svgH = Number(svgEl?.getAttribute('height')) || 120;

      canvas.width = svgW;
      canvas.height = svgH;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Draw background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, svgW, svgH);
      ctx.drawImage(img, 0, 0);

      canvas.toBlob((pngBlob) => {
        if (pngBlob) {
          const filename = `barcode_${Date.now()}.png`;
          exportOutputFile({ blob: pngBlob, filename, mimeType: 'image/png' });
          trackDownload(tool.id, filename, pngBlob.size);
          trackSuccess(tool.id, Date.now() - startMs);
          success('Barcode label exported as PNG.');
        }
      }, 'image/png');
    };
    img.src = blobURL;
  };

  // Save as SVG
  const handleExportSvg = () => {
    if (!barcodeSvg) return;
    const startMs = Date.now();
    const blob = new Blob([barcodeSvg], { type: 'image/svg+xml;charset=utf-8' });
    const filename = `barcode_${Date.now()}.svg`;
    exportOutputFile({ blob, filename, mimeType: 'image/svg+xml' });
    trackDownload(tool.id, filename, blob.size);
    trackSuccess(tool.id, Date.now() - startMs);
    success('Barcode label exported as SVG.');
  };

  // Save as PDF
  const handleExportPdf = async () => {
    if (!barcodeSvg) return;
    const startMs = Date.now();

    try {
      const pdfLib = (window as any).PDFLib;
      if (!pdfLib) {
        // Fallback print mode if PDFLib is unsupported on browser
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(`<html><body>${barcodeSvg}</body></html>`);
          printWindow.document.close();
          printWindow.print();
        }
        return;
      }

      const svgBlob = new Blob([barcodeSvg], { type: 'image/svg+xml;charset=utf-8' });
      const blobURL = URL.createObjectURL(svgBlob);

      const img = new Image();
      img.onload = async () => {
        const parser = new DOMParser();
        const doc = parser.parseFromString(barcodeSvg, 'image/svg+xml');
        const svgEl = doc.querySelector('svg');
        const svgW = Number(svgEl?.getAttribute('width')) || 400;
        const svgH = Number(svgEl?.getAttribute('height')) || 120;

        const canvas = document.createElement('canvas');
        canvas.width = svgW;
        canvas.height = svgH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, svgW, svgH);
        ctx.drawImage(img, 0, 0);

        canvas.toBlob(async (pngBlob) => {
          if (!pngBlob) return;
          const pdfBytes = await new Promise<Uint8Array>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
            reader.readAsArrayBuffer(pngBlob);
          });

          const pdfDoc = await pdfLib.PDFDocument.create();
          const page = pdfDoc.addPage([svgW + 100, svgH + 100]);
          const pngImage = await pdfDoc.embedPng(pdfBytes);
          page.drawImage(pngImage, {
            x: 50,
            y: 50,
            width: svgW,
            height: svgH,
          });

          const savedBytes = await pdfDoc.save();
          const fileBlob = new Blob([savedBytes], { type: 'application/pdf' });
          const filename = `barcode_${Date.now()}.pdf`;
          exportOutputFile({ blob: fileBlob, filename, mimeType: 'application/pdf' });
          trackDownload(tool.id, filename, fileBlob.size);
          success('Barcode label exported as PDF.');
        }, 'image/png');
      };
      img.src = blobURL;
    } catch (err: any) {
      trackError(tool.id, err.message || 'Barcode PDF export failure');
      toastError('Failed to generate PDF layout.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Settings panel side */}
        <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 border-b border-slate-100 pb-3">
            Barcode Settings
          </h2>

          {/* Formats selectors */}
          <div>
            <label className="tv-label" htmlFor="barcode-format-select">Barcode Format</label>
            <select
              id="barcode-format-select"
              value={barcodeType}
              onChange={(e) => handleTypeChange(e.target.value as BarcodeType)}
              className="tv-input mt-1"
            >
              <option value="code128">Code-128 (General alphanumeric)</option>
              <option value="code39">Code-39 (Industrial alphanumeric)</option>
              <option value="ean13">EAN-13 (Standard retail - 12 digits)</option>
              <option value="upca">UPC-A (Standard retail US - 11 digits)</option>
              <option value="upce">UPC-E (Standard compressed retail US - 6 digits)</option>
            </select>
          </div>

          {/* Inputs field */}
          <div>
            <label className="tv-label" htmlFor="barcode-data-input">Barcode Code / Data</label>
            <input
              id="barcode-data-input"
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              aria-invalid={validationError ? "true" : "false"}
              aria-describedby={validationError ? "barcode-validation-error" : undefined}
              className="tv-input mt-1 font-mono text-xs uppercase"
            />
            {validationError && (
              <p id="barcode-validation-error" role="alert" className="mt-1 text-xs text-rose-600 font-medium">{validationError}</p>
            )}
          </div>

          {/* Top Tag / Label */}
          <div>
            <label className="tv-label" htmlFor="barcode-top-label-input">Top Label / Tag (Optional)</label>
            <input
              id="barcode-top-label-input"
              type="text"
              value={topLabel}
              onChange={(e) => setTopLabel(e.target.value)}
              className="tv-input mt-1"
              placeholder="e.g. PROPERTY OF COMPANY"
            />
          </div>

          {/* Sizing customizations */}
          <div className="border-t border-slate-100 pt-4 space-y-4">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-slate-400" />
              <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                Sizing & text
              </span>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-600">
                <span id="barcode-height-label">Barcode Height (px)</span>
                <span className="font-mono">{barHeight}px</span>
              </div>
              <input
                type="range"
                min="40"
                max="150"
                value={barHeight}
                onChange={(e) => setBarHeight(Number(e.target.value))}
                aria-label="Barcode Height in pixels"
                aria-describedby="barcode-height-label"
                className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer mt-1 accent-indigo-600"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                id="barcode-text-check"
                type="checkbox"
                checked={showText}
                onChange={(e) => setShowText(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
              />
              <label className="text-xs font-semibold text-slate-600" htmlFor="barcode-text-check">
                Render human-readable text labels underneath
              </label>
            </div>
          </div>
        </div>

        {/* Preview and downloads Panel */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex-1 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/50 p-6 min-h-[350px]">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-4 block">
              Vector Barcode Label Preview
            </span>

            {barcodeSvg ? (
              <>
                <div
                  ref={containerRef}
                  className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/50"
                  role="img"
                  aria-label={`Generated barcode representing ${inputText}`}
                  dangerouslySetInnerHTML={{ __html: barcodeSvg }}
                />
                <div className="mt-4 p-3 bg-slate-100 rounded-xl border border-slate-200 text-xs w-full max-w-xs text-left" aria-live="polite">
                  <span className="font-bold text-slate-700 block mb-1">Encoded Content Text:</span>
                  <p className="font-mono text-slate-800 break-all select-all">{inputText}</p>
                </div>
              </>
            ) : (
              <div className="text-center text-slate-400 max-w-xs m-auto">
                <Info className="h-10 w-10 text-slate-300 mx-auto mb-2" aria-hidden="true" />
                <p className="text-xs font-semibold">Please correct the inputs on the left to review the vector barcode preview.</p>
              </div>
            )}

            {barcodeSvg && (
              <div className="mt-6 flex flex-col w-full max-w-xs gap-2">
                <button
                  type="button"
                  onClick={handleExportPng}
                  className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-md shadow-indigo-100 hover:bg-indigo-700 transition"
                >
                  <Download className="h-4 w-4" /> Save PNG
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleExportSvg}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
                  >
                    Save SVG
                  </button>
                  <button
                    type="button"
                    onClick={handleExportPdf}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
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
