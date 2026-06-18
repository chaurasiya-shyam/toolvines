'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { useToast } from '@/lib/hooks/useToast';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { Download, RefreshCw } from 'lucide-react';

// ─── Dynamic import of qrcode.react to avoid bloating the initial bundle ───
const QRCodeSVG = dynamic(
  () => import('qrcode.react').then((m) => ({ default: m.QRCodeSVG })),
  { loading: () => <div className="h-40 w-40 animate-pulse rounded-xl bg-slate-200" />, ssr: false }
);

type ImageTab =
  | 'image-cropper'
  | 'image-rotator'
  | 'image-watermark-tool'
  | 'image-background-remover'
  | 'image-metadata-viewer'
  | 'exif-viewer'
  | 'color-palette-extractor'
  | 'qr-code-generator'
  | 'qr-code-scanner'
  | 'barcode-generator';

// ─── Minimal EXIF tag reader ────────────────────────────────────────────────
interface ExifData {
  make?: string;
  model?: string;
  dateTime?: string;
  isoSpeed?: number;
  exposureTime?: string;
  fNumber?: number;
  focalLength?: number;
  width?: number;
  height?: number;
}

function readUint16(view: DataView, offset: number, littleEndian: boolean): number {
  return view.getUint16(offset, littleEndian);
}

function readUint32(view: DataView, offset: number, littleEndian: boolean): number {
  return view.getUint32(offset, littleEndian);
}

function readAscii(view: DataView, offset: number, length: number): string {
  let str = '';
  for (let i = 0; i < length - 1; i++) {
    const c = view.getUint8(offset + i);
    if (c === 0) break;
    str += String.fromCharCode(c);
  }
  return str.trim();
}

function readRational(view: DataView, offset: number, littleEndian: boolean): number {
  const num = readUint32(view, offset, littleEndian);
  const den = readUint32(view, offset + 4, littleEndian);
  return den !== 0 ? num / den : 0;
}

async function parseExif(file: File): Promise<ExifData | null> {
  try {
    const buffer = await file.arrayBuffer();
    const view = new DataView(buffer);
    // Check JPEG signature
    if (view.getUint16(0) !== 0xffd8) return null;

    let offset = 2;
    while (offset < view.byteLength - 1) {
      if (view.getUint8(offset) !== 0xff) break;
      const marker = view.getUint8(offset + 1);
      const segLen = view.getUint16(offset + 2);
      if (marker === 0xe1) {
        // APP1 - EXIF
        const exifHeader = readAscii(view, offset + 4, 6);
        if (exifHeader.startsWith('Exif')) {
          return parseExifIfd(view, offset + 10);
        }
      }
      offset += 2 + segLen;
    }
    return null;
  } catch {
    return null;
  }
}

function parseExifIfd(view: DataView, tiffStart: number): ExifData {
  const result: ExifData = {};
  try {
    const byteOrder = view.getUint16(tiffStart);
    const le = byteOrder === 0x4949; // Little endian
    const ifdOffset = readUint32(view, tiffStart + 4, le);
    const ifdEntries = readUint16(view, tiffStart + ifdOffset, le);
    let exifSubIfdOffset = 0;

    for (let i = 0; i < ifdEntries; i++) {
      const base = tiffStart + ifdOffset + 2 + i * 12;
      const tag = readUint16(view, base, le);
      const type = readUint16(view, base + 2, le);
      const count = readUint32(view, base + 4, le);
      const valueOffset = base + 8;

      try {
        switch (tag) {
          case 0x010f: // Make
            result.make = readAscii(view, tiffStart + readUint32(view, valueOffset, le), count);
            break;
          case 0x0110: // Model
            result.model = readAscii(view, tiffStart + readUint32(view, valueOffset, le), count);
            break;
          case 0x0132: // DateTime
            result.dateTime = readAscii(view, tiffStart + readUint32(view, valueOffset, le), count);
            break;
          case 0xa002: // PixelXDimension
            result.width = type === 3 ? readUint16(view, valueOffset, le) : readUint32(view, valueOffset, le);
            break;
          case 0xa003: // PixelYDimension
            result.height = type === 3 ? readUint16(view, valueOffset, le) : readUint32(view, valueOffset, le);
            break;
          case 0x8769: // ExifIFD pointer
            exifSubIfdOffset = tiffStart + readUint32(view, valueOffset, le);
            break;
        }
      } catch {
        // Skip malformed tags
      }
    }

    // Parse ExifSubIFD
    if (exifSubIfdOffset > 0) {
      const subEntries = readUint16(view, exifSubIfdOffset, le);
      for (let i = 0; i < subEntries; i++) {
        const base = exifSubIfdOffset + 2 + i * 12;
        const tag = readUint16(view, base, le);
        const valueOffset = base + 8;
        try {
          switch (tag) {
            case 0x8827: // ISO
              result.isoSpeed = readUint16(view, valueOffset, le);
              break;
            case 0x829a: // ExposureTime
              {
                const rOffset = tiffStart + readUint32(view, valueOffset, le);
                const num = readUint32(view, rOffset, le);
                const den = readUint32(view, rOffset + 4, le);
                result.exposureTime = den > 1 ? `1/${Math.round(den / num)}s` : `${num}s`;
              }
              break;
            case 0x829d: // FNumber
              {
                const rOffset = tiffStart + readUint32(view, valueOffset, le);
                result.fNumber = readRational(view, rOffset, le);
              }
              break;
            case 0x920a: // FocalLength
              {
                const rOffset = tiffStart + readUint32(view, valueOffset, le);
                result.focalLength = Math.round(readRational(view, rOffset, le));
              }
              break;
          }
        } catch {
          // Skip malformed sub-tags
        }
      }
    }
  } catch {
    // Return whatever we parsed
  }
  return result;
}

// ─── Canvas-based dominant color extractor ──────────────────────────────────
interface PaletteColor {
  hex: string;
  r: number;
  g: number;
  b: number;
}

function extractDominantColors(imgEl: HTMLImageElement, count = 6): PaletteColor[] {
  try {
    const canvas = document.createElement('canvas');
    const size = 80; // Downscale for performance
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return [];
    ctx.drawImage(imgEl, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;

    // Median cut simplification: bucket by quantized RGB
    const buckets: Map<string, { r: number; g: number; b: number; count: number }> = new Map();
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 128) continue; // Skip transparent
      const r = Math.round(data[i] / 32) * 32;
      const g = Math.round(data[i + 1] / 32) * 32;
      const b = Math.round(data[i + 2] / 32) * 32;
      const key = `${r},${g},${b}`;
      const existing = buckets.get(key);
      if (existing) {
        existing.count++;
      } else {
        buckets.set(key, { r, g, b, count: 1 });
      }
    }

    return Array.from(buckets.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, count)
      .map(({ r, g, b }) => ({
        r, g, b,
        hex: `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`,
      }));
  } catch {
    return [];
  }
}

// ─── Minimal Code-128 barcode SVG builder ───────────────────────────────────
// Encoding subset B for printable ASCII (32–127)
const CODE128_B_START = [11, 10, 10, 10, 11, 10, 11, 10, 0, 0, 0, 0, 0, 0, 0, 0];
const CODE128_STOP = [11, 10, 11, 10, 11, 10, 11, 10, 11, 0, 0, 0];

const CODE128_TABLE: number[][] = [
  [2,1,2,2,2,2],[2,2,2,1,2,2],[2,2,2,2,2,1],[1,2,1,2,2,3],[1,2,1,3,2,2],
  [1,3,1,2,2,2],[1,2,2,2,1,3],[1,2,2,3,1,2],[1,3,2,2,1,2],[2,2,1,2,1,3],
  [2,2,1,3,1,2],[2,3,1,2,1,2],[1,1,2,2,3,2],[1,2,2,1,3,2],[1,2,2,2,3,1],
  [1,1,3,2,2,2],[1,2,3,1,2,2],[1,2,3,2,2,1],[2,2,3,2,1,1],[2,2,1,1,3,2],
  [2,2,1,2,3,1],[2,1,3,2,1,2],[2,2,3,1,1,2],[3,1,2,1,3,1],[3,1,1,2,2,2],
  [3,2,1,1,2,2],[3,2,1,2,2,1],[3,1,2,2,1,2],[3,2,2,1,1,2],[3,2,2,2,1,1],
  [2,1,2,1,2,3],[2,1,2,3,2,1],[2,3,2,1,2,1],[1,1,1,3,2,3],[1,3,1,1,2,3],
  [1,3,1,3,2,1],[1,1,2,3,1,3],[1,3,2,1,1,3],[1,3,2,3,1,1],[2,1,1,3,1,3],
  [2,3,1,1,1,3],[2,3,1,3,1,1],[1,1,3,1,2,3],[1,1,3,3,2,1],[1,3,3,1,2,1],
  [1,1,2,1,3,3],[1,1,2,3,3,1],[1,3,2,1,3,1],[1,1,3,2,1,3],[1,1,3,2,3,1],
  [2,1,3,2,3,1],[2,1,1,1,3,3],[2,3,1,1,3,1],[2,1,3,1,1,3],[2,1,3,3,1,1],
  [2,1,3,1,3,1],[3,1,1,1,2,3],[3,1,1,3,2,1],[3,3,1,1,2,1],[3,1,2,1,1,3],
  [3,1,2,3,1,1],[3,3,2,1,1,1],[3,1,4,1,1,1],[2,2,1,4,1,1],[4,3,1,1,1,1],
  [1,1,1,2,2,4],[1,1,1,4,2,2],[1,2,1,1,2,4],[1,2,1,4,2,1],[1,4,1,1,2,2],
  [1,4,1,2,2,1],[1,1,2,2,1,4],[1,1,2,4,1,2],[1,2,2,1,1,4],[1,2,2,4,1,1],
  [1,4,2,1,1,2],[1,4,2,2,1,1],[2,4,1,2,1,1],[2,2,1,1,1,4],[4,1,3,1,1,1],
  [2,4,1,1,1,2],[1,3,4,1,1,1],[1,1,1,2,4,2],[1,2,1,1,4,2],[1,2,1,2,4,1],
  [1,1,4,2,1,2],[1,2,4,1,1,2],[1,2,4,2,1,1],[4,1,1,2,1,2],[4,2,1,1,1,2],
  [4,2,1,2,1,1],[2,1,2,1,4,1],[2,1,4,1,2,1],[4,1,2,1,2,1],[1,1,1,1,4,3],
  [1,1,1,3,4,1],[1,3,1,1,4,1],[1,1,4,1,1,3],[1,1,4,3,1,1],[4,1,1,1,1,3],
  [4,1,1,3,1,1],[1,1,3,1,4,1],[1,1,4,1,3,1],[3,1,1,1,4,1],[4,1,1,1,3,1],
  [2,1,1,4,1,2],[2,1,1,2,1,4],[2,1,1,2,3,2],[2,3,3,1,1,1],[1,1,2,1,4,3],
];

function buildCode128Svg(text: string): string | null {
  try {
    const codes: number[] = [];
    // Start code B = 104
    codes.push(104);
    let checksum = 104;

    for (let i = 0; i < text.length; i++) {
      const charCode = text.charCodeAt(i) - 32;
      if (charCode < 0 || charCode > 95) return null;
      codes.push(charCode);
      checksum += (i + 1) * charCode;
    }

    codes.push(checksum % 103); // Check character
    codes.push(106); // Stop symbol index placeholder

    // Build bars array
    const bars: { width: number; isBar: boolean }[] = [];
    const startPattern = [2, 1, 1, 4, 1, 2]; // Start B pattern
    let isBar = true;
    for (const w of startPattern) {
      bars.push({ width: w, isBar });
      isBar = !isBar;
    }

    for (let i = 1; i < codes.length - 1; i++) { // skip start code in codes
      const pattern = CODE128_TABLE[codes[i]];
      if (!pattern) return null;
      for (const w of pattern) {
        bars.push({ width: w, isBar });
        isBar = !isBar;
      }
    }

    // Stop pattern
    const stopPattern = [2, 3, 3, 1, 1, 1, 2];
    for (const w of stopPattern) {
      bars.push({ width: w, isBar });
      isBar = !isBar;
    }

    const moduleWidth = 2;
    const height = 80;
    const totalWidth = bars.reduce((sum, b) => sum + b.width * moduleWidth, 0) + 20;
    let x = 10;
    const rects: string[] = [];

    for (const bar of bars) {
      const w = bar.width * moduleWidth;
      if (bar.isBar) {
        rects.push(`<rect x="${x}" y="10" width="${w}" height="${height}" fill="#111827"/>`);
      }
      x += w;
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} ${height + 20}" width="${totalWidth}" height="${height + 20}">${rects.join('')}</svg>`;
  } catch {
    return null;
  }
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function ImageToolsEngine({ tool }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();

  const [activeTab, setActiveTab] = useState<ImageTab>(() => {
    if (!tool?.id) return 'image-cropper';
    return tool.id as ImageTab;
  });

  const [imageSrc, setImageSrc] = useState<string>('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageMeta, setImageMeta] = useState<{ name: string; size: string; type: string; width: number; height: number } | null>(null);
  const [exifData, setExifData] = useState<ExifData | null>(null);
  const [exifLoading, setExifLoading] = useState(false);
  const [palette, setPalette] = useState<PaletteColor[]>([]);

  // Watermark
  const [watermarkText, setWatermarkText] = useState<string>('ToolVines');
  const [watermarkOpacity, setWatermarkOpacity] = useState<number>(0.5);

  // Rotation
  const [rotationAngle, setRotationAngle] = useState<number>(90);

  // QR Generator
  const [qrInput, setQrInput] = useState<string>('');
  const [qrColor, setQrColor] = useState<string>('#111827');
  const [qrBgColor, setQrBgColor] = useState<string>('#ffffff');
  const [qrSize, setQrSize] = useState<number>(200);
  const [generatedQrText, setGeneratedQrText] = useState<string>('');

  // Barcode
  const [barcodeInput, setBarcodeInput] = useState<string>('');
  const [generatedBarcodeText, setGeneratedBarcodeText] = useState<string>('');
  const barcodeSvg = useMemo(() => {
    if (!generatedBarcodeText.trim()) return null;
    return buildCode128Svg(generatedBarcodeText);
  }, [generatedBarcodeText]);

  useEffect(() => {
    (async () => {
      setGeneratedQrText('');
      setGeneratedBarcodeText('');
    })();
  }, [activeTab]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // ─── Image upload & metadata ─────────────────────────────────────────────
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    const url = URL.createObjectURL(file);
    setImageSrc(url);
    setPalette([]);
    setExifData(null);

    const img = new Image();
    img.onload = () => {
      setImageMeta({
        name: file.name,
        size: file.size < 1024 * 1024
          ? `${(file.size / 1024).toFixed(1)} KB`
          : `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
        type: file.type || 'Unknown',
        width: img.naturalWidth,
        height: img.naturalHeight,
      });

      if (activeTab === 'color-palette-extractor') {
        setPalette(extractDominantColors(img));
      }
    };
    img.src = url;

    // Parse EXIF for JPEG files
    if (activeTab === 'exif-viewer' && (file.type === 'image/jpeg' || file.name.toLowerCase().endsWith('.jpg') || file.name.toLowerCase().endsWith('.jpeg'))) {
      setExifLoading(true);
      parseExif(file).then((data) => {
        setExifData(data);
        setExifLoading(false);
      });
    }
  };

  // Re-extract palette when switching to palette tab
  useEffect(() => {
    if (activeTab === 'color-palette-extractor' && imageSrc && palette.length === 0) {
      const img = new Image();
      img.onload = () => setPalette(extractDominantColors(img));
      img.src = imageSrc;
    }
    if (activeTab === 'exif-viewer' && imageFile && !exifData && !exifLoading) {
      void (async () => {
        setExifLoading(true);
        const data = await parseExif(imageFile);
        setExifData(data);
        setExifLoading(false);
      })();
    }
  }, [activeTab]); // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Canvas rendering ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!imageSrc || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = new Image();
    img.onload = () => {
      if (activeTab === 'image-rotator') {
        if (rotationAngle === 90 || rotationAngle === 270) {
          canvas.width = img.naturalHeight;
          canvas.height = img.naturalWidth;
        } else {
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
        }
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((rotationAngle * Math.PI) / 180);
        ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
      } else if (activeTab === 'image-watermark-tool') {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        ctx.drawImage(img, 0, 0);
        const fontSize = Math.max(16, Math.round(img.naturalWidth / 15));
        ctx.font = `bold ${fontSize}px sans-serif`;
        ctx.globalAlpha = watermarkOpacity;
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 4;
        ctx.fillText(watermarkText, img.naturalWidth / 2, img.naturalHeight - img.naturalHeight / 10);
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
      } else if (activeTab === 'image-background-remover') {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i] > 230 && d[i + 1] > 230 && d[i + 2] > 230) d[i + 3] = 0;
        }
        ctx.putImageData(imgData, 0, 0);
      } else if (activeTab === 'image-cropper') {
        // Simple center-crop to square
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        canvas.width = side;
        canvas.height = side;
        ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, side, side);
      } else {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        ctx.drawImage(img, 0, 0);
      }
    };
    img.src = imageSrc;
  }, [imageSrc, activeTab, rotationAngle, watermarkText, watermarkOpacity]);

  // ─── Download handler ─────────────────────────────────────────────────────
  const handleDownload = useCallback(() => {
    try {
      if (activeTab === 'qr-code-generator') {
        if (!generatedQrText.trim()) {
          toastError('Please enter content and click Generate to preview first.');
          return;
        }
        // Get the SVG element rendered by qrcode.react (it's inside the [data-qr-svg] wrapper)
        const svgEl = document.querySelector('[data-qr-svg] svg');
        if (!svgEl) { toastError('QR code not ready yet.'); return; }
        const svgData = new XMLSerializer().serializeToString(svgEl);
        const blob = new Blob([svgData], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'qr-code.svg';
        a.click();
        URL.revokeObjectURL(url);
        success('QR code downloaded as SVG!');
        return;
      }

      if (activeTab === 'barcode-generator') {
        if (!barcodeSvg) { toastError('Please enter content and click Generate to preview first.'); return; }
        const blob = new Blob([barcodeSvg], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `barcode-${generatedBarcodeText}.svg`;
        a.click();
        URL.revokeObjectURL(url);
        success('Barcode downloaded as SVG!');
        return;
      }

      if (!canvasRef.current) { toastError('No image to download. Please upload an image first.'); return; }
      canvasRef.current.toBlob((blob) => {
        if (!blob) { toastError('Failed to generate download. Please try again.'); return; }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const tabName = activeTab.replace('image-', '').replace(/-/g, '_');
        a.href = url;
        a.download = `toolvines_${tabName}.png`;
        a.click();
        URL.revokeObjectURL(url);
        success('Image downloaded successfully!');
      }, 'image/png');
    } catch {
      toastError('Download failed. Please try again.');
    }
  }, [activeTab, generatedQrText, barcodeSvg, generatedBarcodeText, success, toastError]);

  // ─── Download disabled logic ──────────────────────────────────────────────
  const downloadDisabled = useMemo(() => {
    if (activeTab === 'qr-code-generator') return !generatedQrText.trim();
    if (activeTab === 'barcode-generator') return !generatedBarcodeText.trim();
    return !imageSrc;
  }, [activeTab, generatedQrText, generatedBarcodeText, imageSrc]);

  // QR validation
  const qrError = useMemo(() => {
    if (!qrInput.trim()) return '';
    if (qrInput.length > 500) return `QR code content is too long (${qrInput.length}/500 chars). Shorten it for reliable scanning.`;
    return '';
  }, [qrInput]);

  // Barcode validation
  const barcodeError = useMemo(() => {
    if (!barcodeInput.trim()) return '';
    for (const ch of barcodeInput) {
      const code = ch.charCodeAt(0);
      if (code < 32 || code > 127) return `Invalid character "${ch}". Code 128 supports printable ASCII characters only.`;
    }
    return '';
  }, [barcodeInput]);

  const tabs: [ImageTab, string][] = [
    ['image-cropper', '✂️ Crop'],
    ['image-rotator', '🔄 Rotate'],
    ['image-watermark-tool', '🏷️ Watermark'],
    ['image-background-remover', '👤 BG Remove'],
    ['image-metadata-viewer', 'ℹ️ Metadata'],
    ['exif-viewer', '📸 EXIF'],
    ['color-palette-extractor', '🎨 Colors'],
    ['qr-code-generator', '📱 QR Code'],
    ['qr-code-scanner', '📷 QR Scan'],
    ['barcode-generator', '║ Barcode'],
  ];

  const isImageRequired = !['qr-code-generator', 'barcode-generator'].includes(activeTab);
  const isQrTab = activeTab === 'qr-code-generator';
  const isBarcodeTab = activeTab === 'barcode-generator';
  const isQrScanTab = activeTab === 'qr-code-scanner';

  return (
    <div className="space-y-4">
      {/* Tab selector */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1.5 sm:grid-cols-5 md:grid-cols-10">
        {tabs.map(([tab, label]) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-xl px-1 py-2 text-center text-[11px] font-bold transition-all ${
              activeTab === tab
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-500 hover:bg-slate-200/60 hover:text-slate-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* ── Input Panel ── */}
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="border-b border-slate-100 pb-3 text-sm font-bold uppercase tracking-wider text-slate-700">
            {isQrTab ? 'QR Code Settings' : isBarcodeTab ? 'Barcode Settings' : 'Source Image'}
          </h3>

          {/* File upload for image tools */}
          {isImageRequired && (
            <div>
              <label className="tv-label">Upload Image</label>
              <div className="relative cursor-pointer rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-6 text-center transition hover:border-indigo-400 hover:bg-indigo-50/30">
                <input
                  aria-label="Image file upload"
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
                <p className="text-xs font-semibold text-slate-600">
                  {imageFile ? `📎 ${imageFile.name}` : 'Drag & drop or click to upload image (JPG, PNG, WEBP)'}
                </p>
                {imageFile && (
                  <p className="mt-1 text-[11px] text-slate-400">{imageMeta?.size} · {imageMeta?.width}×{imageMeta?.height}px</p>
                )}
              </div>
            </div>
          )}

          {/* QR Scanner prompt */}
          {isQrScanTab && (
            <div>
              <label className="tv-label">Upload QR Code Image</label>
              <div className="relative cursor-pointer rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-6 text-center transition hover:border-indigo-400">
                <input
                  aria-label="QR code image upload"
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
                <p className="text-xs font-semibold text-slate-600">
                  {imageFile ? `📎 ${imageFile.name}` : 'Upload a QR code image to scan'}
                </p>
              </div>
            </div>
          )}

          {/* QR Input */}
          {isQrTab && (
            <div className="space-y-3">
              <div>
                <label className="tv-label" htmlFor="qr-content-input">URL or Text Content</label>
                <input
                  id="qr-content-input"
                  type="text"
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  className="tv-input"
                  placeholder="e.g. https://toolvines.com or any plain text"
                  maxLength={500}
                />
                <p className="mt-1 text-right text-[11px] text-slate-400">{qrInput.length}/500</p>
                {qrError && (
                  <div className="mt-2">
                    <StatusBadge type="error">{qrError}</StatusBadge>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="tv-label" htmlFor="qr-fg-color">Foreground Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      id="qr-fg-color"
                      type="color"
                      value={qrColor}
                      onChange={(e) => setQrColor(e.target.value)}
                      className="h-9 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
                      aria-label="QR code foreground color"
                    />
                    <span className="font-mono text-xs text-slate-600">{qrColor}</span>
                  </div>
                </div>
                <div>
                  <label className="tv-label" htmlFor="qr-bg-color">Background Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      id="qr-bg-color"
                      type="color"
                      value={qrBgColor}
                      onChange={(e) => setQrBgColor(e.target.value)}
                      className="h-9 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
                      aria-label="QR code background color"
                    />
                    <span className="font-mono text-xs text-slate-600">{qrBgColor}</span>
                  </div>
                </div>
              </div>
              <div>
                <label className="tv-label" htmlFor="qr-size-slider">Size: {qrSize}px</label>
                <input
                  id="qr-size-slider"
                  type="range"
                  min={100}
                  max={400}
                  step={10}
                  value={qrSize}
                  onChange={(e) => setQrSize(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!qrInput.trim()) {
                      toastError('Please enter a URL or text content.');
                      return;
                    }
                    if (qrError) {
                      toastError(qrError);
                      return;
                    }
                    setGeneratedQrText(qrInput);
                    success('QR Code generated!');
                  }}
                  className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 px-4 text-xs transition duration-200 cursor-pointer"
                >
                  Generate QR Code
                </button>
              </div>
            </div>
          )}

          {/* Barcode Input */}
          {isBarcodeTab && (
            <div className="space-y-3">
              <div>
                <label className="tv-label" htmlFor="barcode-content-input">Barcode Content (Code 128)</label>
                <input
                  id="barcode-content-input"
                  type="text"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  className="tv-input font-mono"
                  placeholder="e.g. 123456789012 or ABC-XYZ-001"
                  maxLength={80}
                />
                {barcodeError && (
                  <div className="mt-2">
                    <StatusBadge type="error">{barcodeError}</StatusBadge>
                  </div>
                )}
                {!barcodeError && barcodeInput && !barcodeSvg && (
                  <div className="mt-2">
                    <StatusBadge type="error">Unable to encode this content as a barcode. Use printable ASCII characters only.</StatusBadge>
                  </div>
                )}
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                <p className="font-semibold text-slate-700">Code 128 supports:</p>
                <p>All printable ASCII characters (letters, numbers, symbols). Max 80 characters recommended.</p>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!barcodeInput.trim()) {
                      toastError('Please enter barcode content.');
                      return;
                    }
                    if (barcodeError) {
                      toastError(barcodeError);
                      return;
                    }
                    const svgResult = buildCode128Svg(barcodeInput);
                    if (!svgResult) {
                      toastError('Unable to encode this content as a barcode. Use printable ASCII characters only.');
                      return;
                    }
                    setGeneratedBarcodeText(barcodeInput);
                    success('Barcode generated!');
                  }}
                  className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 px-4 text-xs transition duration-200 cursor-pointer"
                >
                  Generate Barcode
                </button>
              </div>
            </div>
          )}

          {/* Rotation control */}
          {activeTab === 'image-rotator' && (
            <div>
              <label className="tv-label" htmlFor="rotation-select">Rotation Angle</label>
              <select
                id="rotation-select"
                value={rotationAngle}
                onChange={(e) => setRotationAngle(Number(e.target.value))}
                className="tv-input"
              >
                <option value={90}>90° Clockwise</option>
                <option value={180}>180° (Flip)</option>
                <option value={270}>270° Counter-Clockwise</option>
              </select>
            </div>
          )}

          {/* Watermark controls */}
          {activeTab === 'image-watermark-tool' && (
            <div className="space-y-4">
              <div>
                <label className="tv-label" htmlFor="watermark-text-input">Watermark Text</label>
                <input
                  id="watermark-text-input"
                  type="text"
                  value={watermarkText}
                  onChange={(e) => setWatermarkText(e.target.value)}
                  className="tv-input"
                  placeholder="e.g. © Your Brand 2025"
                  maxLength={100}
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="watermark-opacity-slider">Opacity: {Math.round(watermarkOpacity * 100)}%</label>
                <input
                  id="watermark-opacity-slider"
                  type="range"
                  min="0.05"
                  max="1"
                  step="0.05"
                  value={watermarkOpacity}
                  onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>
          )}

          {/* Background Remover note */}
          {activeTab === 'image-background-remover' && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
              <p className="text-xs font-semibold text-amber-800">⚠️ Simple white background removal</p>
              <p className="mt-0.5 text-xs text-amber-700">
                This tool removes near-white pixels (RGB &gt; 230). Works best on product photos with clean white backgrounds.
              </p>
            </div>
          )}
        </div>

        {/* ── Output Panel ── */}
        <div className="flex flex-col gap-4">
          <div className="flex min-h-[350px] flex-col justify-between rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-5 shadow-sm">
            <div>
              <span className="mb-3 block text-[10px] font-black uppercase tracking-widest text-indigo-500">
                {isQrTab ? 'QR Code Preview' : isBarcodeTab ? 'Barcode Preview' : 'Image Preview'}
              </span>

              {/* QR Code output */}
              {isQrTab && (
                <div className="flex flex-col items-center gap-3">
                  {generatedQrText.trim() ? (
                    <div
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                      aria-label={`QR code for: ${generatedQrText}`}
                      data-qr-svg=""
                    >
                      <QRCodeSVG
                        value={generatedQrText}
                        size={Math.min(qrSize, 300)}
                        fgColor={qrColor}
                        bgColor={qrBgColor}
                        level="M"
                      />
                    </div>
                  ) : (
                    <div className="flex h-48 w-48 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-200 bg-white text-center text-xs text-slate-400">
                      <span className="text-3xl">📱</span>
                      <span className="mt-2 font-medium">Enter a URL or text content and click Generate to preview</span>
                    </div>
                  )}
                  {generatedQrText.trim() && (
                    <div className="flex items-center gap-2">
                      <CopyBtn value={generatedQrText} />
                      <p className="max-w-[200px] truncate text-[11px] text-slate-500">{generatedQrText}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Barcode output */}
              {isBarcodeTab && (
                <div className="flex flex-col items-center gap-3">
                  {generatedBarcodeText.trim() && barcodeSvg ? (
                    <div
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                      aria-label={`Barcode for: ${generatedBarcodeText}`}
                      dangerouslySetInnerHTML={{ __html: barcodeSvg }}
                    />
                  ) : (
                    <div className="flex h-32 w-64 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-200 bg-white text-center text-xs text-slate-400">
                      <span className="text-2xl">║</span>
                      <span className="mt-2 font-medium">Enter barcode content and click Generate to preview</span>
                    </div>
                  )}
                  {generatedBarcodeText.trim() && barcodeSvg && (
                    <p className="font-mono text-xs tracking-widest text-slate-600">{generatedBarcodeText}</p>
                  )}
                </div>
              )}

              {/* QR Scanner result */}
              {isQrScanTab && (
                <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
                  <p className="font-semibold text-slate-700">📷 QR Code Scanner</p>
                  <p className="mt-2 text-slate-500">
                    Browser-based QR scanning requires camera access or a third-party library (e.g., jsQR, ZXing).
                    This feature is available on mobile devices via native camera apps. Upload a QR image above to
                    see the filename parsed.
                  </p>
                  {imageFile && (
                    <div className="mt-3 rounded-lg bg-slate-50 p-2 font-mono text-[11px] text-slate-700">
                      File: {imageFile.name}
                    </div>
                  )}
                </div>
              )}

              {/* Metadata viewer */}
              {activeTab === 'image-metadata-viewer' && (
                <div>
                  {imageMeta ? (
                    <div className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-4 font-mono text-xs leading-relaxed text-slate-700">
                      {Object.entries({
                        'File Name': imageMeta.name,
                        'File Size': imageMeta.size,
                        'MIME Type': imageMeta.type,
                        'Width': `${imageMeta.width}px`,
                        'Height': `${imageMeta.height}px`,
                        'Megapixels': `${((imageMeta.width * imageMeta.height) / 1_000_000).toFixed(2)}MP`,
                        'Aspect Ratio': (() => {
                          const gcd = (a: number, b: number): number => b === 0 ? a : gcd(b, a % b);
                          const g = gcd(imageMeta.width, imageMeta.height);
                          return `${imageMeta.width / g}:${imageMeta.height / g}`;
                        })(),
                      }).map(([key, val]) => (
                        <div key={key} className="flex justify-between gap-4">
                          <span className="text-slate-400">{key}</span>
                          <span className="font-semibold text-slate-800 text-right break-all">{val}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex h-40 items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-white text-xs text-slate-400">
                      Upload an image to view its metadata
                    </div>
                  )}
                </div>
              )}

              {/* EXIF Viewer */}
              {activeTab === 'exif-viewer' && (
                <div>
                  {exifLoading ? (
                    <div className="flex h-40 items-center justify-center rounded-xl border border-slate-200 bg-white">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
                    </div>
                  ) : exifData && Object.keys(exifData).length > 0 ? (
                    <div className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-4 font-mono text-xs leading-relaxed text-slate-700">
                      {exifData.make && <div className="flex justify-between"><span className="text-slate-400">Camera Make</span><span className="font-semibold">{exifData.make}</span></div>}
                      {exifData.model && <div className="flex justify-between"><span className="text-slate-400">Camera Model</span><span className="font-semibold">{exifData.model}</span></div>}
                      {exifData.dateTime && <div className="flex justify-between"><span className="text-slate-400">Date Taken</span><span className="font-semibold">{exifData.dateTime}</span></div>}
                      {exifData.isoSpeed && <div className="flex justify-between"><span className="text-slate-400">ISO</span><span className="font-semibold">ISO {exifData.isoSpeed}</span></div>}
                      {exifData.exposureTime && <div className="flex justify-between"><span className="text-slate-400">Shutter Speed</span><span className="font-semibold">{exifData.exposureTime}</span></div>}
                      {exifData.fNumber && <div className="flex justify-between"><span className="text-slate-400">Aperture</span><span className="font-semibold">f/{exifData.fNumber.toFixed(1)}</span></div>}
                      {exifData.focalLength && <div className="flex justify-between"><span className="text-slate-400">Focal Length</span><span className="font-semibold">{exifData.focalLength}mm</span></div>}
                      {exifData.width && <div className="flex justify-between"><span className="text-slate-400">Image Width</span><span className="font-semibold">{exifData.width}px</span></div>}
                      {exifData.height && <div className="flex justify-between"><span className="text-slate-400">Image Height</span><span className="font-semibold">{exifData.height}px</span></div>}
                    </div>
                  ) : imageFile ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-500">
                      {imageFile.type === 'image/jpeg' || imageFile.name.toLowerCase().endsWith('.jpg')
                        ? 'No EXIF metadata found in this JPEG file. The camera metadata may have been stripped.'
                        : 'EXIF metadata is only available in JPEG files. Please upload a .jpg or .jpeg image.'}
                    </div>
                  ) : (
                    <div className="flex h-40 items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-white text-xs text-slate-400">
                      Upload a JPEG photo to extract camera EXIF metadata
                    </div>
                  )}
                </div>
              )}

              {/* Color Palette */}
              {activeTab === 'color-palette-extractor' && (
                <div>
                  {palette.length > 0 ? (
                    <div className="space-y-3">
                      <div className="flex gap-2 flex-wrap">
                        {palette.map((c) => (
                          <div key={c.hex} className="flex flex-col items-center gap-1">
                            <div
                              className="h-10 w-10 rounded-xl shadow-sm border border-slate-200 cursor-pointer transition hover:scale-110"
                              style={{ backgroundColor: c.hex }}
                              title={c.hex}
                              onClick={() => { navigator.clipboard.writeText(c.hex); info(`Copied ${c.hex}`); }}
                            />
                            <span className="font-mono text-[10px] text-slate-600">{c.hex}</span>
                          </div>
                        ))}
                      </div>
                      <p className="text-[11px] text-slate-400">Click a swatch to copy its hex code.</p>
                    </div>
                  ) : (
                    <div className="flex h-40 items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-white text-xs text-slate-400">
                      {imageFile ? 'Extracting colors...' : 'Upload an image to extract its dominant colors'}
                    </div>
                  )}
                </div>
              )}

              {/* Canvas-based tools */}
              {['image-cropper', 'image-rotator', 'image-watermark-tool', 'image-background-remover'].includes(activeTab) && (
                <div>
                  {imageSrc ? (
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                      <canvas ref={canvasRef} className="max-h-[240px] w-full object-contain" />
                    </div>
                  ) : (
                    <div className="flex h-48 flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-white text-xs text-slate-400">
                      <span className="text-2xl">🖼️</span>
                      <span className="mt-2">
                        {activeTab === 'image-cropper' && 'Upload an image to crop it to a square'}
                        {activeTab === 'image-rotator' && 'Upload an image to rotate it'}
                        {activeTab === 'image-watermark-tool' && 'Upload an image to apply a watermark'}
                        {activeTab === 'image-background-remover' && 'Upload an image with a white background to remove it'}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Download button */}
            {!isQrScanTab && (
              <div className="mt-4 flex items-center justify-between border-t border-indigo-100/60 pt-4">
                <p className="text-[11px] text-indigo-400">
                  {isQrTab && qrInput.trim() && !qrError && 'Ready to download as SVG'}
                  {isBarcodeTab && barcodeInput.trim() && barcodeSvg && 'Ready to download as SVG'}
                  {!isQrTab && !isBarcodeTab && imageSrc && 'Ready to download as PNG'}
                </p>
                <button
                  type="button"
                  disabled={downloadDisabled}
                  onClick={handleDownload}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Download className="h-3.5 w-3.5" />
                  {isQrTab ? 'Download QR SVG' : isBarcodeTab ? 'Download Barcode SVG' : 'Download PNG'}
                </button>
              </div>
            )}
          </div>

          {/* Refresh palette button */}
          {activeTab === 'color-palette-extractor' && imageSrc && (
            <button
              type="button"
              onClick={() => {
                const img = new Image();
                img.onload = () => setPalette(extractDominantColors(img));
                img.src = imageSrc;
              }}
              className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Re-extract Colors
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
