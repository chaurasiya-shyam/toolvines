'use client';

import { useMemo, useState, useEffect, useRef } from 'react';
import { FileText, Plus, Trash2, X, ZapIcon, Info, RotateCw, RotateCcw, Type, Eye, Shield, Key, Sparkles, Download, Maximize2, Minimize2, ChevronDown, ChevronUp, ZoomIn, ZoomOut, FileUp, PanelLeftClose, PanelLeftOpen, Upload } from 'lucide-react';
import type { Tool } from '@/lib/catalog';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import { errorStatus, infoStatus, successStatus, type UiStatus } from '@/lib/ui-status';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { usePdfLib } from '@/lib/hooks/usePdfLib';
import { PDF_LIMITS, sanitizeDownloadFilename, validatePdfFile } from '@/lib/validation';
import PdfPageGrid from './PdfPageGrid';
import { extractPdfText, OCR_LANGUAGES } from './pdfOcr';
import { encryptPDF, decryptPDF, isEncryptedSync } from './pdfEncryptHelper';
import PdfViewer from '@/components/tools/shared/PdfViewer';
import { PasswordInput } from '@/components/ui/PasswordInput';

type PdfTab =
  | 'pdf-compressor' | 'pdf-splitter' | 'pdf-rotator' | 'pdf-page-remover' | 'pdf-unlocker'
  | 'pdf-protector' | 'pdf-watermark-tool' | 'pdf-page-numbering' | 'pdf-metadata-viewer' | 'pdf-ocr-tool' | 'pdf-signature-verifier' | 'pdf-signer';

const PDF_JS_SRC = '/libs/pdf/pdf.min.js';
const PDF_JS_WORKER_SRC = '/libs/pdf/pdf.worker.min.js';

async function loadPdfJs() {
  if (typeof window === 'undefined') return null;
  if ((window as any).pdfjsLib) {
    return (window as any).pdfjsLib;
  }

  const loadScript = (src: string) => {
    return new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Failed to load ${src}`));
      document.head.appendChild(script);
    });
  };

  try {
    await loadScript(PDF_JS_SRC);
    const pdfjs = (window as any).pdfjsLib;
    if (pdfjs) {
      pdfjs.GlobalWorkerOptions.workerSrc = PDF_JS_WORKER_SRC;
      return pdfjs;
    }
  } catch {
    throw new Error('Failed to load PDF engine. Check your connection.');
  }
  throw new Error('Could not initialize PDF rendering engine.');
}

interface PdfSignatureInfo {
  signerName?: string;
  signingTime?: string;
  reason?: string;
  location?: string;
  filter?: string;
  subFilter?: string;
  byteRange?: number[];
  isByteRangeInFile: boolean;
  isExpired?: boolean;
  contactInfo?: string;
  certificateSerial?: string;
  signatureAppearance?: { page: number; rect: number[] };
  incrementalUpdates?: number;
  coveragePercentage?: number;
  warnings?: string[];
  signingTimeRaw?: string;
}

function getEnclosingDict(binaryString: string, brIndex: number): { start: number; end: number; content: string } | null {
  let dictStart = -1;
  let idx = brIndex;
  let depth = 0;
  
  while (idx >= 0) {
    const char2 = binaryString.substring(idx, idx + 2);
    const char2Prev = binaryString.substring(idx - 1, idx + 1);
    
    if (char2 === '>>') {
      depth++;
      idx--;
    } else if (char2Prev === '<<') {
      if (depth === 0) {
        dictStart = idx - 1;
        break;
      }
      depth--;
      idx -= 2;
    } else {
      idx--;
    }
  }

  if (dictStart === -1) return null;

  let dictEnd = -1;
  let bracketDepth = 0;
  for (let i = dictStart; i < binaryString.length - 1; i++) {
    const c2 = binaryString.substring(i, i + 2);
    if (c2 === '<<') {
      bracketDepth++;
      i++;
    } else if (c2 === '>>') {
      bracketDepth--;
      i++;
      if (bracketDepth === 0) {
        dictEnd = i;
        break;
      }
    }
  }

  if (dictEnd === -1) return null;

  return {
    start: dictStart,
    end: dictEnd,
    content: binaryString.substring(dictStart, dictEnd)
  };
}

function decodePdfString(str: string): string {
  if (str.startsWith('\xFE\xFF')) {
    let result = '';
    for (let i = 2; i < str.length - 1; i += 2) {
      const code = (str.charCodeAt(i) << 8) | str.charCodeAt(i + 1);
      result += String.fromCharCode(code);
    }
    return result;
  }
  return str;
}

function decodePdfHexString(hex: string): string {
  const cleanHex = hex.replace(/[^0-9A-Fa-f]/g, '');
  
  if (cleanHex.startsWith('FEFF') || cleanHex.startsWith('feff')) {
    let result = '';
    for (let i = 4; i < cleanHex.length - 3; i += 4) {
      const code = parseInt(cleanHex.substring(i, i + 4), 16);
      if (!isNaN(code)) {
        result += String.fromCharCode(code);
      }
    }
    return result;
  }
  
  let result = '';
  for (let i = 0; i < cleanHex.length - 1; i += 2) {
    const code = parseInt(cleanHex.substring(i, i + 2), 16);
    if (!isNaN(code) && code > 0) {
      result += String.fromCharCode(code);
    }
  }
  return result;
}

function extractByteRange(dictContent: string): number[] | undefined {
  const keyIdx = dictContent.indexOf('/ByteRange');
  if (keyIdx === -1) return undefined;
  
  const startBracket = dictContent.indexOf('[', keyIdx);
  const endBracket = dictContent.indexOf(']', startBracket);
  if (startBracket === -1 || endBracket === -1) return undefined;
  
  const rangeStr = dictContent.substring(startBracket + 1, endBracket).trim();
  const parts = rangeStr.split(/\s+/).map(Number);
  if (parts.length === 4 && parts.every(n => !isNaN(n))) {
    return parts;
  }
  return undefined;
}

function verifyPdfSignatures(arrayBuffer: ArrayBuffer): PdfSignatureInfo[] {
  const bytes = new Uint8Array(arrayBuffer);
  const binaryString = new TextDecoder('latin1').decode(bytes);

  const signatures: PdfSignatureInfo[] = [];
  const regex = /\/ByteRange\s*\[/g;
  let match;

  while ((match = regex.exec(binaryString)) !== null) {
    const brIndex = match.index;
    const dict = getEnclosingDict(binaryString, brIndex);
    if (!dict) continue;

    const dictContent = dict.content;
    const dictEnd = dict.end;

    const byteRange = extractByteRange(dictContent);
    let isByteRangeInFile = false;
    let coveragePercentage = 100;

    if (byteRange) {
      const signedLength = byteRange[2] + byteRange[3];
      // Structural integrity check validates that ranges are bounded within the file limits
      isByteRangeInFile = signedLength <= bytes.length;
      coveragePercentage = Math.round((signedLength / bytes.length) * 100);
    }

    const extractStringValue = (keyName: string): string | undefined => {
      const keyRegex = new RegExp('\\/' + keyName + '(?=[\\s/()\\[\\]{}<>])', 'g');
      let kMatch;
      while ((kMatch = keyRegex.exec(dictContent)) !== null) {
        const contentAfterKey = dictContent.substring(kMatch.index + keyName.length + 1).trim();
        
        if (contentAfterKey.startsWith('(')) {
          let depth = 0;
          let str = '';
          for (let i = 0; i < contentAfterKey.length; i++) {
            const char = contentAfterKey[i];
            if (char === '(') {
              depth++;
              if (depth > 1) str += char;
            } else if (char === ')') {
              depth--;
              if (depth === 0) {
                return decodePdfString(str);
              }
              str += char;
            } else {
              str += char;
            }
          }
        } else if (contentAfterKey.startsWith('<')) {
          const endAngle = contentAfterKey.indexOf('>');
          if (endAngle !== -1) {
            const hex = contentAfterKey.substring(1, endAngle);
            return decodePdfHexString(hex);
          }
        } else {
          const words = contentAfterKey.split(/[\s\/<>()[\]{}]/);
          return words[0] || undefined;
        }
      }
      return undefined;
    };

    const signerName = extractStringValue('Name');
    const signingTimeRaw = extractStringValue('M');
    const signingTime = parsePdfDate(signingTimeRaw);
    const contactInfo = extractStringValue('ContactInfo');
    const reason = extractStringValue('Reason');
    const location = extractStringValue('Location');
    const filter = extractStringValue('Filter');
    const subFilter = extractStringValue('SubFilter');

    // Detect modifications made after this signature version
    const incrementalUpdates = detectIncrementalUpdates(binaryString, dictEnd);

    // Check expiration warning
    let isExpired = false;
    if (signingTime && signingTime !== 'Unknown Date') {
      try {
        const parsedDate = new Date(signingTime);
        const now = new Date();
        isExpired = parsedDate > now;
        
        const fiveYearsAgo = new Date();
        fiveYearsAgo.setFullYear(fiveYearsAgo.getFullYear() - 5);
        if (parsedDate < fiveYearsAgo) {
          isExpired = true;
        }
      } catch (e) {
        // Safe bypass
      }
    }

    // Compile semantic warning list
    const warnings: string[] = [];
    if (byteRange) {
      const signedLength = byteRange[2] + byteRange[3];
      if (bytes.length > signedLength + 2) {
        warnings.push(`Document modified after signing (incremental update detected)`);
      }
    }
    if (incrementalUpdates > 0) {
      warnings.push(`${incrementalUpdates} modification markers detected after this signature`);
    }
    if (coveragePercentage < 100) {
      warnings.push(`Only ${coveragePercentage}% of document is signed`);
    }
    if (!filter || !subFilter) {
      warnings.push('Missing signature filter or subfilter encoding keys');
    }

    signatures.push({
      signerName: signerName || 'Unknown Signer',
      signingTime: signingTime || 'Unknown Date',
      signingTimeRaw,
      reason,
      location,
      filter,
      subFilter,
      byteRange,
      isByteRangeInFile,
      isExpired,
      contactInfo,
      coveragePercentage,
      incrementalUpdates,
      warnings,
    });
  }

  return signatures;
}

/**
 * Parse PDF date format: D:YYYYMMDDHHmmSSOHH'mm'
 * Handles UTC, timezone offsets, and various formats
 */
function parsePdfDate(dateStr: string | undefined): string {
  if (!dateStr) return 'Unknown Date';
  
  // Handle D:YYYYMMDDHHmmSSOHH'mm' format
  const match = dateStr.match(/D:(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?(\d{2})?(Z|[+-]\d{2}'?\d{2}'?)?/);
  if (!match) return dateStr;
  
  const [, year, month, day, hour = '00', min = '00', sec = '00', tz] = match;
  let isoDate = `${year}-${month}-${day}T${hour}:${min}:${sec}`;
  
  if (tz === 'Z') {
    isoDate += 'Z';
  } else if (tz && /[+-]/.test(tz)) {
    // Handle timezone like +05'30' or +0530
    const cleanTz = tz.replace(/'/g, '');
    const tzHours = cleanTz.slice(0, 3);
    const tzMins = cleanTz.slice(3);
    isoDate += `${tzHours}:${tzMins || '00'}`;
  }
  
  try {
    const date = new Date(isoDate);
    if (isNaN(date.getTime())) return dateStr;
    
    // Format: "2024-01-15 14:30:00 UTC"
    return date.toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, ' UTC');
  } catch {
    return dateStr;
  }
}

/**
 * Detect incremental updates after a signature
 * Returns count of %%EOF markers after the signature position
 */
function detectIncrementalUpdates(pdfContent: string, sigPosition: number): number {
  const afterSig = pdfContent.substring(sigPosition);
  const eofMatches = afterSig.match(/%%EOF/g);
  // Subtract 1 because the signature itself has an EOF
  return eofMatches ? Math.max(0, eofMatches.length - 1) : 0;
}

function toRoman(num: number, uppercase = false): string {
  if (num <= 0 || num > 3999) return String(num);
  const val = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1];
  const syb = ["M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"];
  let roman = "";
  for (let i = 0; i < val.length; i++) {
    while (num >= val[i]) {
      roman += syb[i];
      num -= val[i];
    }
  }
  return uppercase ? roman : roman.toLowerCase();
}

function generateTypeSignatureImage(text: string, fontName: string): string {
  if (typeof window === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 700;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const fontMap: Record<string, string> = {
    'Caveat': 'Caveat, cursive',
    'Dancing Script': '"Dancing Script", cursive',
    'Pacifico': 'Pacifico, cursive',
    'Brush Script MT': '"Brush Script MT", cursive',
    'Sacramento': 'Sacramento, cursive',
    'Great Vibes': '"Great Vibes", cursive',
    'Satisfy': 'Satisfy, cursive',
    'Lobster': 'Lobster, cursive',
    'Allura': 'Allura, cursive',
    'Pinyon Script': '"Pinyon Script", cursive',
  };
  const fontFamily = fontMap[fontName] || 'cursive';

  ctx.font = `italic 72px ${fontFamily}`;
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  return canvas.toDataURL('image/png');
}


function isPageInRange(pageNum: number, rangeStr: string, totalPages: number): boolean {
  if (!rangeStr || !rangeStr.trim()) return false;
  const parts = rangeStr.split(',');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.includes('-')) {
      const [startStr, endStr] = trimmed.split('-');
      const start = parseInt(startStr, 10);
      const end = parseInt(endStr, 10);
      if (!isNaN(start) && !isNaN(end) && pageNum >= start && pageNum <= end) {
        return true;
      }
    } else {
      const single = parseInt(trimmed, 10);
      if (!isNaN(single) && pageNum === single) {
        return true;
      }
    }
  }
  return false;
}

function SinglePagePreview({
  doc,
  pageNumber,
  zoom,
  activeTab,
  isActivePage,
  onActivatePage,
  watermarkType,
  watermarkText,
  watermarkSize,
  setWatermarkSize,
  watermarkColor,
  watermarkRotation,
  watermarkOpacity,
  watermarkImagePreview,
  watermarkImageScale,
  setWatermarkImageScale,
  watermarkImageOpacity,
  watermarkPosition,
  setWatermarkPosition,
  watermarkOffsetX,
  setWatermarkOffsetX,
  watermarkOffsetY,
  setWatermarkOffsetY,
  signatureType,
  signatureText,
  signatureFont,
  setSignatureFont,
  signatureImagePreview,
  signatureScale,
  setSignatureScale,
  signaturePosition,
  setSignaturePosition,
  signatureOffsetX,
  setSignatureOffsetX,
  signatureOffsetY,
  setSignatureOffsetY,
  signatureRotation,
  pageSignatureOffsets,
  setPageSignatureOffsets,
  watermarkImgRef,
  signatureImgRef,
  shouldShowWatermark,
  overlayTrigger,
}: any) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pdfCacheCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendered, setRendered] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [contextMenuPos, setContextMenuPos] = useState<{ x: number; y: number } | null>(null);
  const safeSetPageSignatureOffsets = typeof setPageSignatureOffsets === 'function' ? setPageSignatureOffsets : () => {};

  const textWRef = useRef(100);
  const dragModeRef = useRef<'none' | 'drag' | 'resize'>('none');
  const startMouseRef = useRef({ x: 0, y: 0 });
  const startOffsetRef = useRef({ x: 0, y: 0 });
  const startScaleRef = useRef(0);
  const startWidthRef = useRef(0);
  const activeRenderTaskRef = useRef<any>(null);

  const pixelRatio = typeof window !== 'undefined' ? Math.max(window.devicePixelRatio || 1, 2) : 2;
  const renderScale = 0.8 * zoom * pixelRatio;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (activeTab === 'pdf-watermark-tool' && watermarkType === 'text') {
      const fontSize = watermarkSize * renderScale;
      ctx.font = `bold ${fontSize}px sans-serif`;
      textWRef.current = ctx.measureText(watermarkText).width;
    } else if (activeTab === 'pdf-signer' && signatureType === 'type') {
      const fontSize = 28 * renderScale;
      const fontMap: Record<string, string> = {
        'Caveat': 'Caveat, cursive',
        'Dancing Script': '"Dancing Script", cursive',
        'Pacifico': 'Pacifico, cursive',
        'Brush Script MT': '"Brush Script MT", cursive',
        'Sacramento': 'Sacramento, cursive',
        'Great Vibes': '"Great Vibes", cursive',
        'Satisfy': 'Satisfy, cursive',
        'Lobster': 'Lobster, cursive',
        'Allura': 'Allura, cursive',
        'Pinyon Script': '"Pinyon Script", cursive',
      };
      const fontFamily = fontMap[signatureFont] || 'cursive';
      ctx.font = `italic ${fontSize}px ${fontFamily}`;
      textWRef.current = ctx.measureText(signatureText).width;
    }
  }, [activeTab, watermarkType, watermarkText, watermarkSize, zoom, signatureType, signatureText, signatureFont]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          if (entry.intersectionRatio > 0.6) {
            onActivatePage(pageNumber);
          }
        }
      });
    }, { threshold: [0.1, 0.6] });
    observer.observe(el);
    return () => observer.disconnect();
  }, [pageNumber, onActivatePage]);

  useEffect(() => {
    if (!isVisible || !doc) return;
    let active = true;

    async function renderPageToCache() {
      try {
        const page = await doc.getPage(pageNumber);
        const viewport = page.getViewport({ scale: renderScale });

        let cacheCanvas = pdfCacheCanvasRef.current;
        if (!cacheCanvas) {
          cacheCanvas = document.createElement('canvas');
          pdfCacheCanvasRef.current = cacheCanvas;
        }

        cacheCanvas.width = viewport.width;
        cacheCanvas.height = viewport.height;
        const ctx = cacheCanvas.getContext('2d');
        if (!ctx || !active) return;

        if (activeRenderTaskRef.current) {
          try {
            await activeRenderTaskRef.current.cancel();
          } catch (e) {}
        }

        const renderTask = page.render({ canvasContext: ctx, viewport });
        activeRenderTaskRef.current = renderTask;
        await renderTask.promise;

        if (active) {
          setRendered(true);
        }
      } catch (err: any) {
        if (err && (err.name === 'RenderingCancelledException' || err.message?.includes('cancelled'))) {
          return;
        }
        console.error('Error rendering page:', pageNumber, err);
      }
    }

    renderPageToCache();
    return () => {
      active = false;
    };
  }, [doc, pageNumber, zoom, isVisible]);

  const getPdfCoordinates = (pos: string, pageW: number, pageH: number, itemW: number, itemH: number, offX: number, offY: number) => {
    let x = pageW / 2 - itemW / 2;
    let y = pageH / 2 - itemH / 2;
    if (pos === 'topLeft') {
      x = offX;
      y = offY;
    } else if (pos === 'topRight') {
      x = pageW - itemW - offX;
      y = offY;
    } else if (pos === 'bottomLeft') {
      x = offX;
      y = pageH - itemH - offY;
    } else if (pos === 'bottomRight') {
      x = pageW - itemW - offX;
      y = pageH - itemH - offY;
    }
    return { x, y };
  };

  const getElementCoords = () => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const canvasW = canvas.width;
    const canvasH = canvas.height;

    let elW = 80;
    let elH = 40;
    if (activeTab === 'pdf-watermark-tool') {
      if (watermarkType === 'image') {
        const img = watermarkImgRef.current;
        if (img) {
          const scaleFactor = (watermarkImageScale / 100) * renderScale;
          elW = img.width * scaleFactor;
          elH = img.height * scaleFactor;
        }
      } else {
        const fontSize = watermarkSize * renderScale;
        elW = textWRef.current || 100;
        elH = fontSize;
      }
      const { x, y } = getPdfCoordinates(watermarkPosition, canvasW, canvasH, elW, elH, watermarkOffsetX * renderScale, watermarkOffsetY * renderScale);
      return { x, y, w: elW, h: elH };
    } else {
      if (signatureType === 'type') {
        const fontSize = 28 * renderScale;
        elW = signatureText.length * fontSize * 0.6;
        elH = fontSize * 1.5;
      } else if (signatureImagePreview) {
        const img = signatureImgRef.current;
        if (img) {
          const scaleFactor = (signatureScale / 100) * renderScale;
          elW = img.width * scaleFactor;
          elH = img.height * scaleFactor;
        }
      }
      const curSigOffsetX = pageSignatureOffsets?.[pageNumber]?.x ?? signatureOffsetX;
      const curSigOffsetY = pageSignatureOffsets?.[pageNumber]?.y ?? signatureOffsetY;
      const { x, y } = getPdfCoordinates(signaturePosition, canvasW, canvasH, elW, elH, curSigOffsetX * renderScale, curSigOffsetY * renderScale);
      return { x, y, w: elW, h: elH };
    }
  };

  const handleContextMenu = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    const coords = getElementCoords();
    if (coords && mx >= coords.x && mx <= coords.x + coords.w && my >= coords.y && my <= coords.y + coords.h) {
      onActivatePage(pageNumber);
      setContextMenuPos({ x: mx, y: my });
    } else {
      setContextMenuPos(null);
    }
  };

  // ── Window-level drag tracking (Figma/Canva style) ──────────────────────
  // Attaching move/up to window means drag never breaks when cursor leaves
  // the canvas boundary — even at high speed.
  const getDragOffsets = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { mx: (clientX - rect.left) * scaleX, my: (clientY - rect.top) * scaleY };
  };

  const applyDragMove = (clientX: number, clientY: number) => {
    const pos = getDragOffsets(clientX, clientY);
    if (!pos) return;
    const { mx, my } = pos;
    const coords = getElementCoords();
    if (!coords) return;
    const { w } = coords;

    if (dragModeRef.current === 'drag') {
      const dx = mx - startMouseRef.current.x;
      const dy = my - startMouseRef.current.y;
      const offsetDx = dx / (renderScale);
      const offsetDy = dy / (renderScale);
      if (activeTab === 'pdf-watermark-tool') {
        setWatermarkOffsetX(startOffsetRef.current.x + offsetDx);
        setWatermarkOffsetY(startOffsetRef.current.y + offsetDy);
      } else {
        safeSetPageSignatureOffsets((prev: any) => ({
          ...prev,
          [pageNumber]: {
            x: startOffsetRef.current.x + offsetDx,
            y: startOffsetRef.current.y + offsetDy,
          },
        }));
      }
    } else if (dragModeRef.current === 'resize') {
      const dx = mx - startMouseRef.current.x;
      const startW = startWidthRef.current || w;
      const scaleMultiplier = Math.max(0.05, (startW + dx) / startW);
      const newScale = startScaleRef.current * scaleMultiplier;
      if (activeTab === 'pdf-watermark-tool') {
        if (watermarkType === 'text') setWatermarkSize(Math.max(10, Math.min(150, newScale)));
        else setWatermarkImageScale(Math.max(5, Math.min(300, newScale)));
      } else {
        setSignatureScale(Math.max(5, Math.min(300, newScale)));
      }
    }
  };

  // Cursor style on hover (canvas-local mousemove, not window)
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || dragModeRef.current !== 'none') return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;
    const coords = getElementCoords();
    if (!coords) { canvas.style.cursor = 'default'; return; }
    const { x, y, w, h } = coords;
    const rx = x + w;
    const ry = y + h;
    if (isActivePage && Math.hypot(mx - rx, my - ry) <= 14) {
      canvas.style.cursor = 'nwse-resize';
    } else if (isActivePage && mx >= x && mx <= x + w && my >= y && my <= y + h) {
      canvas.style.cursor = 'grab';
    } else {
      canvas.style.cursor = 'default';
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    const coords = getElementCoords();
    if (!coords) return;
    const { x, y, w, h } = coords;

    // Resize handle — bottom-right corner
    const distToResize = Math.hypot(mx - (x + w), my - (y + h));
    if (isActivePage && distToResize <= 14) {
      dragModeRef.current = 'resize';
      startMouseRef.current = { x: mx, y: my };
      startScaleRef.current = activeTab === 'pdf-watermark-tool'
        ? (watermarkType === 'text' ? watermarkSize : watermarkImageScale)
        : signatureScale;
      startWidthRef.current = w;
      canvas.style.cursor = 'nwse-resize';
      e.preventDefault();
      return;
    }

    // Drag — inside signature/stamp bounds
    if (isActivePage && mx >= x && mx <= x + w && my >= y && my <= y + h) {
      dragModeRef.current = 'drag';
      startMouseRef.current = { x: mx, y: my };
      canvas.style.cursor = 'grabbing';

      // Always convert to topLeft anchor so delta math is clean regardless of
      // which alignment preset was previously active.
      if (activeTab === 'pdf-watermark-tool') {
        setWatermarkPosition('topLeft');
        const absX = x / (renderScale);
        const absY = y / (renderScale);
        setWatermarkOffsetX(absX);
        setWatermarkOffsetY(absY);
        startOffsetRef.current = { x: absX, y: absY };
      } else {
        setSignaturePosition('topLeft');
        const absX = x / (renderScale);
        const absY = y / (renderScale);
        safeSetPageSignatureOffsets((prev: any) => ({ ...prev, [pageNumber]: { x: absX, y: absY } }));
        startOffsetRef.current = { x: absX, y: absY };
      }
      e.preventDefault();
      return;
    }

    // Clicking outside element — just activate the page
    onActivatePage(pageNumber);
  };

  // Window-level listeners registered on mousedown, cleaned up on mouseup
  useEffect(() => {
    const onWindowMove = (e: MouseEvent) => {
      if (dragModeRef.current === 'none') return;
      applyDragMove(e.clientX, e.clientY);
    };
    const onWindowUp = () => {
      if (dragModeRef.current === 'none') return;
      dragModeRef.current = 'none';
      const canvas = canvasRef.current;
      if (canvas) canvas.style.cursor = 'default';
    };
    window.addEventListener('mousemove', onWindowMove);
    window.addEventListener('mouseup', onWindowUp);
    return () => {
      window.removeEventListener('mousemove', onWindowMove);
      window.removeEventListener('mouseup', onWindowUp);
    };
  });

  const handleMouseUp = () => { dragModeRef.current = 'none'; };

  // Touch handlers
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const touch = e.touches[0];
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (touch.clientX - rect.left) * scaleX;
    const my = (touch.clientY - rect.top) * scaleY;
    const coords = getElementCoords();
    if (!coords) return;
    const { x, y, w, h } = coords;
    const distToResize = Math.hypot(mx - (x + w), my - (y + h));
    if (isActivePage && distToResize <= 18) {
      dragModeRef.current = 'resize';
      startMouseRef.current = { x: mx, y: my };
      startScaleRef.current = activeTab === 'pdf-watermark-tool'
        ? (watermarkType === 'text' ? watermarkSize : watermarkImageScale)
        : signatureScale;
      startWidthRef.current = w;
      e.preventDefault();
      return;
    }
    if (isActivePage && mx >= x && mx <= x + w && my >= y && my <= y + h) {
      dragModeRef.current = 'drag';
      startMouseRef.current = { x: mx, y: my };
      if (activeTab === 'pdf-watermark-tool') {
        setWatermarkPosition('topLeft');
        const absX = x / (renderScale);
        const absY = y / (renderScale);
        setWatermarkOffsetX(absX);
        setWatermarkOffsetY(absY);
        startOffsetRef.current = { x: absX, y: absY };
      } else {
        setSignaturePosition('topLeft');
        const absX = x / (renderScale);
        const absY = y / (renderScale);
        safeSetPageSignatureOffsets((prev: any) => ({ ...prev, [pageNumber]: { x: absX, y: absY } }));
        startOffsetRef.current = { x: absX, y: absY };
      }
      e.preventDefault();
    } else {
      onActivatePage(pageNumber);
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (dragModeRef.current === 'none') return;
    const touch = e.touches[0];
    applyDragMove(touch.clientX, touch.clientY);
    e.preventDefault();
  };


  useEffect(() => {
    if (!rendered || !canvasRef.current || !pdfCacheCanvasRef.current) return;

    const canvas = canvasRef.current;
    const cacheCanvas = pdfCacheCanvasRef.current;

    canvas.width = cacheCanvas.width;
    canvas.height = cacheCanvas.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(cacheCanvas, 0, 0);

    const showWatermark = shouldShowWatermark(pageNumber);

    if (showWatermark && activeTab === 'pdf-watermark-tool') {
      ctx.save();
      const rotRad = (watermarkRotation * Math.PI) / 180;

      if (watermarkType === 'image' && watermarkImagePreview) {
        const img = watermarkImgRef.current;
        if (img) {
          const scaleFactor = (watermarkImageScale / 100) * renderScale;
          const wWidth = img.width * scaleFactor;
          const wHeight = img.height * scaleFactor;

          const { x, y } = getPdfCoordinates(
            watermarkPosition,
            canvas.width,
            canvas.height,
            wWidth,
            wHeight,
            watermarkOffsetX * renderScale,
            watermarkOffsetY * renderScale
          );

          ctx.globalAlpha = watermarkImageOpacity / 100;
          ctx.translate(x + wWidth / 2, y + wHeight / 2);
          ctx.rotate(rotRad);
          ctx.drawImage(img, -wWidth / 2, -wHeight / 2, wWidth, wHeight);

          if (isActivePage) {
            ctx.globalAlpha = 1.0;
            ctx.fillStyle = 'rgba(99, 102, 241, 0.1)';
            ctx.fillRect(-wWidth / 2, -wHeight / 2, wWidth, wHeight);
            ctx.strokeStyle = '#6366f1';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([4, 4]);
            ctx.strokeRect(-wWidth / 2, -wHeight / 2, wWidth, wHeight);

            ctx.fillStyle = '#6366f1';
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2;
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.arc(wWidth / 2, wHeight / 2, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }

          ctx.restore();
        } else {
          ctx.restore();
        }
      } else if (watermarkType === 'text') {
        const fontSize = watermarkSize * renderScale;
        ctx.font = `bold ${fontSize}px sans-serif`;
        ctx.fillStyle = watermarkColor;
        ctx.globalAlpha = watermarkOpacity / 100;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        const metrics = ctx.measureText(watermarkText);
        const wWidth = metrics.width;
        const wHeight = fontSize;

        const { x, y } = getPdfCoordinates(
          watermarkPosition,
          canvas.width,
          canvas.height,
          wWidth,
          wHeight,
          watermarkOffsetX * renderScale,
          watermarkOffsetY * renderScale
        );

        ctx.translate(x + wWidth / 2, y + wHeight / 2);
        ctx.rotate(rotRad);
        ctx.fillText(watermarkText, -wWidth / 2, -wHeight / 2);

        if (isActivePage) {
          ctx.globalAlpha = 1.0;
          ctx.fillStyle = 'rgba(99, 102, 241, 0.1)';
          ctx.fillRect(-wWidth / 2, -wHeight / 2, wWidth, wHeight);
          ctx.strokeStyle = '#6366f1';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(-wWidth / 2, -wHeight / 2, wWidth, wHeight);

          ctx.fillStyle = '#6366f1';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.arc(wWidth / 2, wHeight / 2, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        ctx.restore();
      } else {
        ctx.restore();
      }
    }

    if (isActivePage && activeTab === 'pdf-signer') {
      if (signatureType === 'type') {
        ctx.save();
        const fontSize = 28 * renderScale;
        const fontMap: Record<string, string> = {
          'Caveat': 'Caveat, cursive',
          'Dancing Script': '"Dancing Script", cursive',
          'Pacifico': 'Pacifico, cursive',
          'Brush Script MT': '"Brush Script MT", cursive',
          'Sacramento': 'Sacramento, cursive',
          'Great Vibes': '"Great Vibes", cursive',
          'Satisfy': 'Satisfy, cursive',
          'Lobster': 'Lobster, cursive',
          'Allura': 'Allura, cursive',
          'Pinyon Script': '"Pinyon Script", cursive',
        };
        const fontFamily = fontMap[signatureFont] || 'cursive';

        ctx.font = `italic ${fontSize}px ${fontFamily}`;
        ctx.fillStyle = '#000000';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        const metrics = ctx.measureText(signatureText);
        const wWidth = metrics.width;
        const wHeight = fontSize * 1.5;

        const curSigX = pageSignatureOffsets?.[pageNumber]?.x ?? signatureOffsetX;
        const curSigY = pageSignatureOffsets?.[pageNumber]?.y ?? signatureOffsetY;
        const { x, y } = getPdfCoordinates(
          signaturePosition,
          canvas.width,
          canvas.height,
          wWidth,
          wHeight,
          curSigX * renderScale,
          curSigY * renderScale
        );

        ctx.translate(x + wWidth / 2, y + wHeight / 2);
        ctx.rotate((signatureRotation * Math.PI) / 180);
        ctx.fillText(signatureText, -wWidth / 2, -wHeight / 2);

        ctx.fillStyle = 'rgba(99, 102, 241, 0.1)';
        ctx.fillRect(-wWidth / 2, -wHeight / 2, wWidth, wHeight);

        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(-wWidth / 2, -wHeight / 2, wWidth, wHeight);

        ctx.fillStyle = '#6366f1';
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(wWidth / 2, wHeight / 2, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
      } else if (signatureImagePreview) {
        const img = signatureImgRef.current;
        if (img) {
          const scaleFactor = (signatureScale / 100) * renderScale;
          const wWidth = img.width * scaleFactor;
          const wHeight = img.height * scaleFactor;

          const curSigX = pageSignatureOffsets?.[pageNumber]?.x ?? signatureOffsetX;
          const curSigY = pageSignatureOffsets?.[pageNumber]?.y ?? signatureOffsetY;
          const { x, y } = getPdfCoordinates(
            signaturePosition,
            canvas.width,
            canvas.height,
            wWidth,
            wHeight,
            curSigX * renderScale,
            curSigY * renderScale
          );

          ctx.save();
          ctx.translate(x + wWidth / 2, y + wHeight / 2);
          ctx.rotate((signatureRotation * Math.PI) / 180);
          ctx.drawImage(img, -wWidth / 2, -wHeight / 2, wWidth, wHeight);

          ctx.fillStyle = 'rgba(99, 102, 241, 0.1)';
          ctx.fillRect(-wWidth / 2, -wHeight / 2, wWidth, wHeight);

          ctx.strokeStyle = '#6366f1';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(-wWidth / 2, -wHeight / 2, wWidth, wHeight);

          ctx.fillStyle = '#6366f1';
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2;
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.arc(wWidth / 2, wHeight / 2, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.restore();
        }
      }
    }
  }, [
    rendered,
    activeTab,
    zoom,
    watermarkType,
    watermarkText,
    watermarkSize,
    watermarkColor,
    watermarkRotation,
    watermarkOpacity,
    watermarkImageScale,
    watermarkImageOpacity,
    watermarkPosition,
    watermarkOffsetX,
    watermarkOffsetY,
    signatureType,
    signatureText,
    signatureFont,
    signatureScale,
    signaturePosition,
    signatureOffsetX,
    signatureOffsetY,
    signatureRotation,
    pageSignatureOffsets,
    isActivePage,
    overlayTrigger,
  ]);

  return (
    <div
      ref={containerRef}
      className={`relative flex flex-col items-center bg-white dark:bg-slate-900 p-5 rounded-2xl border transition-all duration-300 transform ease-out ${
        isActivePage
          ? 'border-indigo-500 dark:border-indigo-400 ring-4 ring-indigo-500/15 shadow-xl shadow-indigo-100/50 dark:shadow-none scale-[1.002]'
          : 'border-slate-200/90 dark:border-slate-800 shadow-md hover:shadow-lg hover:border-slate-300'
      }`}
    >
      {isActivePage && (
        <div className="w-full flex items-center justify-between pb-2 mb-2 border-b border-indigo-100 dark:border-indigo-900/50">
          <span className="text-[10px] font-black tracking-wider text-indigo-700 dark:text-indigo-300 bg-indigo-100 dark:bg-indigo-950/80 px-2.5 py-1 rounded-full uppercase shadow-2xs flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse" />
            {activeTab === 'pdf-signer' ? 'Active Signing Page' : 'Active Watermark Page'}
          </span>
          <div className="flex items-center gap-2">
            {activeTab === 'pdf-signer' && pageSignatureOffsets?.[pageNumber] && (
              <button
                type="button"
                onClick={() => {
                  safeSetPageSignatureOffsets((prev: any) => {
                    const next = { ...prev };
                    delete next[pageNumber];
                    return next;
                  });
                }}
                className="text-[9px] font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-2 py-0.5 rounded-md transition"
                title="Reset custom drag position for this page"
              >
                ↺ Reset Position
              </button>
            )}
            <span className="text-[10px] font-bold text-slate-400 font-mono">#{pageNumber}</span>
          </div>
        </div>
      )}
      {!rendered ? (
        <div className="flex items-center justify-center bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-xl w-[300px] h-[400px]">
          <div className="flex flex-col items-center gap-2">
            <div className="h-5 w-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-[10px] text-slate-400 font-semibold font-sans tracking-wide">Loading Page {pageNumber}…</span>
          </div>
        </div>
      ) : (
        <div className="relative shadow-xs rounded-lg overflow-hidden border border-slate-100 dark:border-slate-800 bg-white">
          <canvas
            ref={canvasRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onContextMenu={handleContextMenu}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleMouseUp}
            className="bg-white select-none touch-none max-w-full"
          />

          {/* Inline Right-Click Context Menu Popover */}
          {contextMenuPos && isActivePage && (
            <div
              className="absolute z-50 bg-slate-900/95 text-white p-3 rounded-2xl shadow-2xl border border-indigo-500/40 backdrop-blur-md space-y-2.5 animate-in fade-in zoom-in-95"
              style={{
                // eslint-disable-next-line react-hooks/refs
                left: `${Math.min(contextMenuPos.x, (canvasRef.current?.width || 300) - 200)}px`,
                // eslint-disable-next-line react-hooks/refs
                top: `${Math.min(contextMenuPos.y, (canvasRef.current?.height || 400) - 150)}px`,
              }}
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5 gap-3">
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-300">✍️ Signature Options</span>
                <button
                  type="button"
                  onClick={() => setContextMenuPos(null)}
                  className="text-slate-400 hover:text-white text-xs font-bold"
                >
                  ✕
                </button>
              </div>

              {activeTab === 'pdf-signer' && (
                <div className="space-y-2 text-xs">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Font Style</label>
                    <select aria-label="Font Style"
                      value={signatureFont}
                      onChange={(e) => setSignatureFont(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white"
                    >
                      <option value="Caveat">Caveat</option>
                      <option value="Dancing Script">Dancing Script</option>
                      <option value="Sacramento">Sacramento</option>
                      <option value="Great Vibes">Great Vibes</option>
                      <option value="Satisfy">Satisfy</option>
                      <option value="Allura">Allura</option>
                      <option value="Pinyon Script">Pinyon Script</option>
                      <option value="Pacifico">Pacifico</option>
                      <option value="Lobster">Lobster</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Scale ({signatureScale}%)</label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSignatureScale((s: number) => Math.max(10, s - 10))}
                        className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 rounded text-xs font-bold"
                      >
                        -
                      </button>
                      <input aria-label="Signature scale"
                        type="range"
                        min={10}
                        max={300}
                        value={signatureScale}
                        onChange={(e) => setSignatureScale(Number(e.target.value))}
                        className="flex-1 accent-indigo-500"
                      />
                      <button
                        type="button"
                        onClick={() => setSignatureScale((s: number) => Math.min(300, s + 10))}
                        className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 rounded text-xs font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        safeSetPageSignatureOffsets((prev: any) => {
                          const next = { ...prev };
                          delete next[pageNumber];
                          return next;
                        });
                        setContextMenuPos(null);
                      }}
                      className="text-[10px] text-indigo-300 hover:text-indigo-100 font-bold"
                    >
                      ↺ Reset Position
                    </button>
                    <button
                      type="button"
                      onClick={() => setContextMenuPos(null)}
                      className="px-2 py-0.5 bg-indigo-600 hover:bg-indigo-500 rounded text-[10px] font-bold text-white"
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
      <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 mt-2 font-mono">
        Page {pageNumber} of {doc.numPages}
      </span>
    </div>
  );
}

function LiveWatermarkPreview({
  file,
  password,
  activeTab,
  zoom = 1.0,
  watermarkType,
  text,
  size,
  setSize,
  color,
  rotation,
  opacity,
  watermarkImagePreview,
  watermarkImageScale,
  setImageScale,
  watermarkImageOpacity,
  watermarkPosition,
  setPosition,
  watermarkOffsetX,
  setOffsetX,
  watermarkOffsetY,
  setOffsetY,
  watermarkTarget,
  watermarkRange,
  signatureType,
  signatureText,
  signatureFont,
  setSignatureFont,
  signatureImagePreview,
  signatureScale,
  setSignatureScale,
  signaturePosition,
  setSignaturePosition,
  signatureOffsetX,
  setSignatureOffsetX,
  signatureOffsetY,
  setSignatureOffsetY,
  signaturePage,
  setSignaturePage,
  signatureRotation,
  pageSignatureOffsets,
  setPageSignatureOffsets,
}: any) {
  const [doc, setDoc] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const watermarkImgRef = useRef<HTMLImageElement | null>(null);
  const signatureImgRef = useRef<HTMLImageElement | null>(null);
  const [imagesLoadedTrigger, setImagesLoadedTrigger] = useState(0);

  useEffect(() => {
    async function load() {
      if (doc && doc._file === file) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const pdfjs = await loadPdfJs();
        if (!pdfjs) return;
        
        const buffer = await file.arrayBuffer();
        const pdfDoc = await pdfjs.getDocument({ data: buffer, password }).promise;
        pdfDoc._file = file;
        setDoc(pdfDoc);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    if (file) load();
  }, [file, password, doc]);

  useEffect(() => {
    if (watermarkType !== 'image' || !watermarkImagePreview) {
      watermarkImgRef.current = null;
      return;
    }
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (!active) return;
      watermarkImgRef.current = img;
      setImagesLoadedTrigger((prev) => prev + 1);
    };
    img.src = watermarkImagePreview;
    return () => {
      active = false;
    };
  }, [watermarkType, watermarkImagePreview]);

  useEffect(() => {
    if (!signatureImagePreview) {
      signatureImgRef.current = null;
      return;
    }
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (!active) return;
      signatureImgRef.current = img;
      setImagesLoadedTrigger((prev) => prev + 1);
    };
    img.src = signatureImagePreview;
    return () => {
      active = false;
    };
  }, [signatureImagePreview]);

  const shouldShowWatermark = (pageNum: number) => {
    if (activeTab !== 'pdf-watermark-tool') return false;
    if (watermarkTarget === 'all') return true;
    if (watermarkTarget === 'odd') return pageNum % 2 !== 0;
    if (watermarkTarget === 'even') return pageNum % 2 === 0;
    if (watermarkTarget === 'custom') {
      return isPageInRange(pageNum, watermarkRange, doc?.numPages ?? 0);
    }
    return false;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 bg-white/50 border border-slate-200 rounded-xl aspect-3/4 w-full animate-pulse">
        <div className="h-6 w-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const numPages = doc ? doc.numPages : 0;

  return (
    <div className="flex flex-col gap-6 items-center overflow-y-auto min-h-[600px] max-h-[85vh] bg-slate-100/70 dark:bg-slate-950 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-inner w-full relative scroll-smooth scrollbar-thin">
      {Array.from({ length: numPages }, (_, i) => {
        const pageNum = i + 1;
        return (
          <SinglePagePreview
            key={pageNum}
            doc={doc}
            pageNumber={pageNum}
            zoom={zoom}
            activeTab={activeTab}
            isActivePage={signaturePage === pageNum}
            onActivatePage={(page: number) => {
              if (signaturePage !== page) {
                setSignaturePage(page);
              }
            }}
            watermarkType={watermarkType}
            watermarkText={text}
            watermarkSize={size}
            setWatermarkSize={setSize}
            watermarkColor={color}
            watermarkRotation={rotation}
            watermarkOpacity={opacity}
            watermarkImagePreview={watermarkImagePreview}
            watermarkImageScale={watermarkImageScale}
            setWatermarkImageScale={setImageScale}
            watermarkImageOpacity={watermarkImageOpacity}
            watermarkPosition={watermarkPosition}
            setWatermarkPosition={setPosition}
            watermarkOffsetX={watermarkOffsetX}
            setWatermarkOffsetX={setOffsetX}
            watermarkOffsetY={watermarkOffsetY}
            setWatermarkOffsetY={setOffsetY}
            signatureType={signatureType}
            signatureText={signatureText}
            signatureFont={signatureFont}
            setSignatureFont={setSignatureFont}
            signatureImagePreview={signatureImagePreview}
            signatureScale={signatureScale}
            setSignatureScale={setSignatureScale}
            signaturePosition={signaturePosition}
            setSignaturePosition={setSignaturePosition}
            signatureOffsetX={signatureOffsetX}
            setSignatureOffsetX={setSignatureOffsetX}
            signatureOffsetY={signatureOffsetY}
            setSignatureOffsetY={setSignatureOffsetY}
            signaturePage={signaturePage}
            setSignaturePage={setSignaturePage}
            signatureRotation={signatureRotation}
            pageSignatureOffsets={pageSignatureOffsets}
            setPageSignatureOffsets={setPageSignatureOffsets}
            watermarkImgRef={watermarkImgRef}
            signatureImgRef={signatureImgRef}
            shouldShowWatermark={shouldShowWatermark}
            overlayTrigger={imagesLoadedTrigger}
          />
        );
      })}
    </div>
  );
}

function formatRanges(selected: Set<number>): string {
  const sorted = Array.from(selected).sort((a, b) => a - b);
  if (sorted.length === 0) return '';
  
  const parts: string[] = [];
  let start = sorted[0];
  let prev = start;
  
  for (let i = 1; i < sorted.length; i++) {
    const curr = sorted[i];
    if (curr === prev + 1) {
      prev = curr;
    } else {
      if (start === prev) {
        parts.push(`${start + 1}`);
      } else {
        parts.push(`${start + 1}-${prev + 1}`);
      }
      start = curr;
      prev = curr;
    }
  }
  
  if (start === prev) {
    parts.push(`${start + 1}`);
  } else {
    parts.push(`${start + 1}-${prev + 1}`);
  }
  
  return parts.join(', ');
}

export default function PdfToolsEngine({ tool, workflowConfig }: ToolRendererProps) {
  const [activeTab, setActiveTab] = useState<PdfTab>(() => {
    if (!tool?.id) return 'pdf-compressor';
    return tool.id as PdfTab;
  });

  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfPagesCount, setPdfPagesCount] = useState<number>(0);
  const [status, setStatus] = useState<UiStatus>(null);
  const [processedBlob, setProcessedBlob] = useState<Blob | null>(null);

  // Selections, Deletions, Rotations for visual grid
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set());
  const [deletedPages, setDeletedPages] = useState<Set<number>>(new Set());
  const [rotations, setRotations] = useState<Record<number, number>>({});

  // Compressor options
  const [compressLevel, setCompressLevel] = useState<'low' | 'medium' | 'high' | 'custom' | 'target'>('medium');
  const [compressQuality, setCompressQuality] = useState<number>(75);
  const [compressScale, setCompressScale] = useState<number>(1.5);
  const [targetSizeVal, setTargetSizeVal] = useState<string>('200');
  const [targetSizeUnit, setTargetSizeUnit] = useState<'MB' | 'KB'>('KB');

  // Splitter/Remover range inputs
  const [pageRange, setPageRange] = useState<string>('');

  // Password Options
  const [pdfPassword, setPdfPassword] = useState<string>('');
  const [requiresPassword, setRequiresPassword] = useState<boolean>(false);

  // Watermark Options
  const [watermarkText, setWatermarkText] = useState<string>('CONFIDENTIAL');
  const [watermarkSize, setWatermarkSize] = useState<number>(50);
  const [watermarkColor, setWatermarkColor] = useState<string>('#000000');
  const [watermarkRotation, setWatermarkRotation] = useState<number>(-45);
  const [watermarkOpacity, setWatermarkOpacity] = useState<number>(30);
  const [watermarkTarget, setWatermarkTarget] = useState<'all' | 'odd' | 'even' | 'custom'>('all');
  const [watermarkRange, setWatermarkRange] = useState<string>('');
  const [watermarkType, setWatermarkType] = useState<'text' | 'image'>('text');
  const [watermarkImageFile, setWatermarkImageFile] = useState<File | null>(null);
  const [watermarkImagePreview, setWatermarkImagePreview] = useState<string>('');
  const [watermarkImageScale, setWatermarkImageScale] = useState<number>(50);
  const [watermarkImageOpacity, setWatermarkImageOpacity] = useState<number>(30);
  const [watermarkPosition, setWatermarkPosition] = useState<'center' | 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight'>('center');
  const [watermarkOffsetX, setWatermarkOffsetX] = useState<number>(20);
  const [watermarkOffsetY, setWatermarkOffsetY] = useState<number>(20);

  // Page Numbering Options
  const [pageNumberPosition, setPageNumberPosition] = useState<'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-center' | 'top-right' | 'top-left'>('bottom-center');
  const [pageNumberFormat, setPageNumberFormat] = useState<string>('Page {page} of {total}');
  const [pageNumberFontSize, setPageNumberFontSize] = useState<number>(9);
  const [pageNumberColor, setPageNumberColor] = useState<string>('#666666');
  const [pageNumberStyle, setPageNumberStyle] = useState<'arabic' | 'roman' | 'roman-upper'>('arabic');
  const [skipFirstPage, setSkipFirstPage] = useState<boolean>(false);

  // Compressor size tracking
  const [originalSize, setOriginalSize] = useState<number | null>(null);
  const [compressedSize, setCompressedSize] = useState<number | null>(null);

  // Metadata state
  const [pdfMetadata, setPdfMetadata] = useState<any>(null);

  // OCR state
  const [ocrText, setOcrText] = useState<string>('');
  const [ocrLanguage, setOcrLanguage] = useState<string>('eng');
  const [ocrForce, setOcrForce] = useState<boolean>(false);
  const ocrAbortRef = useRef<AbortController | null>(null);
  useEffect(() => () => ocrAbortRef.current?.abort(), []);
  const [formattedOcrText, setFormattedOcrText] = useState<string>('');
  const [isFormattingAi, setIsFormattingAi] = useState<boolean>(false);
  const [showFormatted, setShowFormatted] = useState<boolean>(false);

  // Zoom & UI state
  const [zoom, setZoom] = useState<number>(1.0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isFullscreenSidebarOpen, setIsFullscreenSidebarOpen] = useState<boolean>(true);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const fullscreenContainerRef = useRef<HTMLDivElement | null>(null);

  const isFilePickerActiveRef = useRef<boolean>(false);

  // Global listener for file input clicks to prevent OS file dialog from unmounting fullscreen UI
  useEffect(() => {
    const handleFileInputClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' && (target as HTMLInputElement).type === 'file')) {
        isFilePickerActiveRef.current = true;
      }
    };
    document.addEventListener('click', handleFileInputClick, true);
    return () => document.removeEventListener('click', handleFileInputClick, true);
  }, []);

  // Window focus listener to clear file picker active ref and re-engage native fullscreen if needed
  useEffect(() => {
    const handleWindowFocus = () => {
      if (isFilePickerActiveRef.current) {
        setTimeout(() => {
          isFilePickerActiveRef.current = false;
          if (isFullscreen && fullscreenContainerRef.current && !document.fullscreenElement) {
            fullscreenContainerRef.current.requestFullscreen().catch(() => {});
          }
        }, 300);
      }
    };
    window.addEventListener('focus', handleWindowFocus);
    return () => window.removeEventListener('focus', handleWindowFocus);
  }, [isFullscreen]);

  // Sync React state with native browser fullscreen changes
  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && isFilePickerActiveRef.current) {
        return;
      }
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const enterFullscreen = () => {
    setIsFullscreen(true);
    setTimeout(() => {
      const el = fullscreenContainerRef.current;
      if (el && el.requestFullscreen) {
        el.requestFullscreen().catch(() => {});
      }
    }, 50);
  };

  const exitFullscreen = () => {
    isFilePickerActiveRef.current = false;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    setIsFullscreen(false);
  };

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isFullscreen) {
        if (e.key === 'Escape') {
          exitFullscreen();
        } else if (e.key === 'ArrowDown' || e.key === 'PageDown') {
          setSignaturePage((p) => Math.min(pdfPagesCount || 1, (p || 1) + 1));
        } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
          setSignaturePage((p) => Math.max(1, (p || 1) - 1));
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen, pdfPagesCount]);

  // Signer Options
  const [signatureType, setSignatureType] = useState<'draw' | 'type' | 'upload'>('type');
  const [signatureText, setSignatureText] = useState<string>('Authorized Signatory');
  const [signatureFont, setSignatureFont] = useState<string>('Caveat');
  const [signatureImagePreview, setSignatureImagePreview] = useState<string>('');
  const [signatureScale, setSignatureScale] = useState<number>(100);
  const [signaturePosition, setSignaturePosition] = useState<'center' | 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight'>('bottomRight');
  const [signatureOffsetX, setSignatureOffsetX] = useState<number>(50);
  const [signatureOffsetY, setSignatureOffsetY] = useState<number>(50);
  const [signaturePage, setSignaturePage] = useState<number>(1);
  const [signaturePageMode, setSignaturePageMode] = useState<'current' | 'selected' | 'all'>('current');
  const [signatureRotation, setSignatureRotation] = useState<number>(0);
  const [pageSignatureOffsets, setPageSignatureOffsets] = useState<Record<number, { x: number; y: number }>>({});

  // Signature Draw Pad Ref
  const sigPadRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef<boolean>(false);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = sigPadRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    isDrawingRef.current = true;
    ctx.beginPath();
    
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    
    ctx.moveTo(x, y);
    if ('touches' in e) {
      e.preventDefault();
    }
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = sigPadRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    
    ctx.lineTo(x, y);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    if ('touches' in e) {
      e.preventDefault();
    }
  };

  const stopDrawing = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = sigPadRef.current;
    if (canvas) {
      setSignatureImagePreview(canvas.toDataURL());
      setSignatureScale(35);
    }
  };

  const clearSigPad = () => {
    const canvas = sigPadRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      setSignatureImagePreview('');
    }
  };

  useEffect(() => {
    if (activeTab === 'pdf-signer' && signatureType === 'draw') {
      const timer = setTimeout(() => {
        const canvas = sigPadRef.current;
        if (canvas) {
          canvas.width = canvas.offsetWidth;
          canvas.height = canvas.offsetHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [activeTab, signatureType]);

  // Synchronize suggestions / presets from AI assistant
  useEffect(() => {
    if (!workflowConfig) return;
    const {
      compressLevel: cL,
      quality: q,
      pageRange: pR,
      password: pwd,
      watermarkText: wT,
      watermarkColor: wC,
      watermarkSize: wS,
      watermarkOpacity: wO,
      watermarkPosition: wP,
      pageNumberFormat: pNF,
      signatureText: sT,
    } = workflowConfig;

    const timer = setTimeout(() => {
      // 1. pdf-compressor
      if (activeTab === 'pdf-compressor') {
        if (cL) setCompressLevel(cL);
        if (q) setCompressQuality(q);
      }

      // 2. pdf-splitter or pdf-page-remover
      if (activeTab === 'pdf-splitter' || activeTab === 'pdf-page-remover') {
        if (pR) {
          setPageRange(pR);
          const parsed = parseRanges(pR, pdfPagesCount);
          if (parsed !== null) {
            if (activeTab === 'pdf-splitter') {
              setSelectedPages(new Set(parsed));
            } else {
              setDeletedPages(new Set(parsed));
            }
          }
        }
      }

      // 3. pdf-unlocker or pdf-protector
      if (activeTab === 'pdf-unlocker' || activeTab === 'pdf-protector') {
        if (pwd) setPdfPassword(pwd);
      }

      // 4. pdf-watermark-tool
      if (activeTab === 'pdf-watermark-tool') {
        if (wT) setWatermarkText(wT);
        if (wS) setWatermarkSize(wS);
        if (wC) setWatermarkColor(wC);
        if (wO) {
          setWatermarkOpacity(wO);
          setWatermarkImageOpacity(wO);
        }
        if (wP) setWatermarkPosition(wP);
      }

      // 5. pdf-page-numbering
      if (activeTab === 'pdf-page-numbering') {
        if (pNF) setPageNumberFormat(pNF);
      }

      // 6. pdf-signer
      if (activeTab === 'pdf-signer') {
        if (sT) {
          setSignatureText(sT);
          setSignatureType('type');
        }
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [workflowConfig, activeTab, pdfPagesCount]);

  const { loadPdfLib, loading: pdfLibLoading, error: pdfLibError } = usePdfLib();
  const [running, setRunning] = useState(false);

  // Reset tool configurations on file changes or tab shifts
  const resetFileState = () => {
    setProcessedBlob(null);
    setStatus(null);
    setSelectedPages(new Set());
    setDeletedPages(new Set());
    setRotations({});
    setPdfMetadata(null);
    setOcrText('');
    setFormattedOcrText('');
    setShowFormatted(false);
    setOriginalSize(null);
    setCompressedSize(null);
    setSignatureImagePreview('');
    setSignatureText('Authorized Signatory');
    setSignatureOffsetX(50);
    setSignatureOffsetY(50);
    setSignatureScale(100);
    setSignaturePage(1);
    setZoom(1.0);
  };

  const tryLoadPdf = async (file: File, passwordKey: string): Promise<boolean> => {
    try {
      const buffer = await file.arrayBuffer();
      const rawBytes = new Uint8Array(buffer);
      const encrypted = isEncryptedSync(rawBytes);

      if (encrypted) {
        setRequiresPassword(true);
        if (!passwordKey) return false;
        setStatus(infoStatus('Decrypting PDF…'));
        const docBytes = await decryptPDF(rawBytes, passwordKey);
        const decryptedFile = new File([docBytes as BlobPart], file.name, { type: 'application/pdf' });
        setPdfFile(decryptedFile);
        setRequiresPassword(false);
        // Count pages for the decrypted document
        try {
          const pdfLib = await loadPdfLib();
          const doc = await pdfLib.PDFDocument.load(docBytes.buffer as ArrayBuffer, { ignoreEncryption: true });
          const count = doc.getPageCount();
          setPdfPagesCount(count);
          setPageRange(`1-${count}`);
          setSelectedPages(new Set(Array.from({ length: count }, (_: any, i: number) => i)));
        } catch {
          setPdfPagesCount(0);
        }
      } else {
        // Plain PDF — let PdfViewer handle rendering immediately.
        // Do NOT call pdfLib.PDFDocument.load() here; it can block/hang on large or unusual PDFs.
        setRequiresPassword(false);
        // Defer page counting — run it in background without blocking return
        loadPdfLib().then(pdfLib =>
          pdfLib.PDFDocument.load(rawBytes.buffer as ArrayBuffer, { ignoreEncryption: true })
            .then((doc: any) => {
              const count = doc.getPageCount();
              setPdfPagesCount(count);
              setPageRange(`1-${count}`);
              setSelectedPages(new Set(Array.from({ length: count }, (_: any, i: number) => i)));
            })
            .catch(() => setPdfPagesCount(0))
        ).catch(() => {});
      }
      return true;
    } catch (err: any) {
      if (
        err.message?.toLowerCase().includes('password') ||
        err.message?.toLowerCase().includes('incorrect') ||
        err.message?.toLowerCase().includes('encrypt') ||
        err.message?.toLowerCase().includes('decrypt')
      ) {
        setRequiresPassword(true);
        return false;
      }
      throw err;
    }
  };

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const err = await validatePdfFile(file);
      if (err) {
        setStatus(errorStatus(err));
        return;
      }

      setPdfFile(file);
      resetFileState();
      setRequiresPassword(false);
      setPdfPassword('');

      try {
        await tryLoadPdf(file, '');
      } catch (err: any) {
        setStatus(errorStatus('Could not read PDF file properties. The file may be corrupted.'));
      }
    }
  };

  useEffect(() => {
    if (tool?.id) {
      const nextTab = tool.id as PdfTab;
      setTimeout(() => {
        setActiveTab(nextTab);
        resetFileState();
        if (pdfFile) {
          tryLoadPdf(pdfFile, pdfPassword).catch(() => {});
        } else {
          setPdfPassword('');
          setRequiresPassword(false);
        }
      }, 0);
    }
  }, [tool?.id]);

  function parseRanges(input: string, max: number) {
    const parts = input.split(',').map((value) => value.trim()).filter(Boolean);
    const indices: number[] = [];

    for (const part of parts) {
      if (/^\d+$/.test(part)) {
        const value = Number(part);
        if (value < 1 || value > max) {
          return null;
        }
        indices.push(value - 1);
        continue;
      }

      const match = part.match(/^(\d+)-(\d+)$/);
      if (!match) {
        return null;
      }

      const start = Number(match[1]);
      const end = Number(match[2]);
      if (start < 1 || end > max || start > end) {
        return null;
      }

      for (let value = start; value <= end; value += 1) {
        indices.push(value - 1);
      }
    }

    const deduped = [...new Set(indices)].sort((left, right) => left - right);
    if (deduped.length > PDF_LIMITS.maxPageSelection) {
      return null;
    }
    return deduped;
  }

  // Handle visual grid selections
  const handleSplitSelectionChange = (newSelected: Set<number>) => {
    setSelectedPages(newSelected);
    setPageRange(formatRanges(newSelected));
  };

  const handleRemoveDeletedChange = (newDeleted: Set<number>) => {
    setDeletedPages(newDeleted);
    // Page remover range box holds deleted pages
    setPageRange(formatRanges(newDeleted));
  };

  // Synchronize range input changes back to the visual selection sets
  const handleRangeInputChange = (val: string) => {
    setPageRange(val);
    const parsed = parseRanges(val, pdfPagesCount);
    if (parsed !== null) {
      if (activeTab === 'pdf-splitter') {
        setSelectedPages(new Set(parsed));
      } else if (activeTab === 'pdf-page-remover') {
        setDeletedPages(new Set(parsed));
      }
    }
  };

  const executeAction = async () => {
    if (!pdfFile) return;
    if (activeTab === 'pdf-protector' && !pdfPassword) {
      setStatus(errorStatus('Please enter a password key to secure this PDF.'));
      return;
    }
    if (activeTab === 'pdf-unlocker' && !pdfPassword) {
      // Quick pre-check: only hard-block if the file is actually encrypted
      const preCheckBuffer = await pdfFile.arrayBuffer();
      if (isEncryptedSync(new Uint8Array(preCheckBuffer))) {
        setStatus(errorStatus('This PDF is password-protected. Please enter the correct password to unlock it.'));
        setRequiresPassword(true);
        return;
      }
    }
    setRunning(true);
    setStatus(null);
    setProcessedBlob(null);

    try {
      let arrayBuffer = await pdfFile.arrayBuffer();
      let rawBytes = new Uint8Array(arrayBuffer);

      // --- Handle encrypted input PDF ---
      const encrypted = isEncryptedSync(rawBytes);
      if (encrypted) {
        if (!pdfPassword) {
          setRequiresPassword(true);
          throw new Error('This PDF is password-protected. Please enter the correct password to continue.');
        }
        setStatus(infoStatus('Decrypting PDF…'));
        rawBytes = new Uint8Array(await decryptPDF(rawBytes, pdfPassword));
        arrayBuffer = rawBytes.buffer as ArrayBuffer;
        setRequiresPassword(false);
      }

      // -----------------------------------------------------------------------
      // FAST PATH: pdf-protector and pdf-unlocker bypass pdf-lib entirely.
      // They operate directly on raw bytes via QPDF WASM for maximum fidelity.
      // -----------------------------------------------------------------------
      if (activeTab === 'pdf-protector') {
        setStatus(infoStatus('Applying AES-256 password protection…'));
        const encBytes = await encryptPDF(rawBytes, pdfPassword);
        const blob = new Blob([encBytes as BlobPart], { type: 'application/pdf' });
        
        setProcessedBlob(blob);
        setStatus(successStatus('PDF password-protected successfully! Click "Download Result" below.'));
        setRunning(false);
        return;
      }

      if (activeTab === 'pdf-unlocker') {
        // rawBytes are already decrypted above (if the PDF was encrypted).
        // If the file was NOT encrypted, inform the user — still provide the file.
        const blob = new Blob([rawBytes], { type: 'application/pdf' });
        
        setProcessedBlob(blob);

        if (encrypted) {
          const decryptedFile = new File([rawBytes], pdfFile.name, { type: 'application/pdf' });
          setPdfFile(decryptedFile);
          setRequiresPassword(false);
          setPdfPassword('');
          try {
            const pdfLib = await loadPdfLib();
            const doc = await pdfLib.PDFDocument.load(rawBytes.buffer as ArrayBuffer, { ignoreEncryption: true });
            const count = doc.getPageCount();
            setPdfPagesCount(count);
            setPageRange(`1-${count}`);
            setSelectedPages(new Set(Array.from({ length: count }, (_, i) => i)));
          } catch (e) {
            console.error('Failed to parse pages of decrypted file:', e);
          }
        }

        const msg = encrypted
          ? 'PDF unlocked successfully! Download your password-free file below.'
          : 'This PDF was already unlocked (no password protection found). File is ready to download.';
        setStatus(successStatus(msg));
        setRunning(false);
        return;
      }

      // -----------------------------------------------------------------------
      // STANDARD PATH: All other tools use pdf-lib for content manipulation.
      // -----------------------------------------------------------------------
      const pdfLib = (await loadPdfLib()) as any;
      let doc = await pdfLib.PDFDocument.load(arrayBuffer.slice(0), { ignoreEncryption: true });

      let outputDoc = doc;
      let actionLabel = 'processed';

      if (activeTab === 'pdf-compressor') {
        actionLabel = 'compressed';
        if (compressLevel === 'low') {
          outputDoc = await pdfLib.PDFDocument.create();
          const copied = await outputDoc.copyPages(doc, doc.getPageIndices());
          copied.forEach((p: any) => outputDoc.addPage(p));
          outputDoc.setTitle('');
          outputDoc.setAuthor('');
          outputDoc.setSubject('');
          outputDoc.setCreator('');
          outputDoc.setProducer('');
        } else if (compressLevel === 'target') {
          const parsedTarget = Math.max(0.1, parseFloat(String(targetSizeVal)) || (targetSizeUnit === 'MB' ? 1 : 200));
          const targetBytes = parsedTarget * (targetSizeUnit === 'MB' ? 1024 * 1024 : 1024);

          const runCompressionPass = async (s: number, q: number) => {
            const tempDoc = await pdfLib.PDFDocument.create();
            const pdfjs = await loadPdfJs();
            const pdoc = await pdfjs.getDocument({ data: arrayBuffer.slice(0), password: pdfPassword }).promise;

            for (let pageNum = 1; pageNum <= pdoc.numPages; pageNum++) {
              setStatus(infoStatus(`Compressing page ${pageNum} of ${pdoc.numPages} (quality: ${Math.round(q * 100)}%)...`));
              const page = await pdoc.getPage(pageNum);
              const originalViewport = page.getViewport({ scale: 1.0 });
              const viewport = page.getViewport({ scale: s });
              const canvas = document.createElement('canvas');
              canvas.width = Math.ceil(viewport.width);
              canvas.height = Math.ceil(viewport.height);
              const ctx = canvas.getContext('2d');
              if (!ctx) throw new Error('Could not create canvas context for page rendering');

              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, canvas.width, canvas.height);

              await page.render({ canvasContext: ctx, viewport }).promise;

              const imgBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', q));
              if (!imgBlob) throw new Error('Failed to generate page compressed image');

              const imgBytes = await imgBlob.arrayBuffer();
              const embeddedImg = await tempDoc.embedJpg(imgBytes);
              const newPage = tempDoc.addPage([originalViewport.width, originalViewport.height]);
              newPage.drawImage(embeddedImg, {
                x: 0,
                y: 0,
                width: originalViewport.width,
                height: originalViewport.height,
              });

              canvas.width = 0;
              canvas.height = 0;
            }
            const bytes = await tempDoc.save({ useObjectStreams: true });
            return new Blob([bytes as any], { type: 'application/pdf' });
          };

          const ratioNeeded = targetBytes / arrayBuffer.byteLength;
          let scale = 1.5;
          let quality = 0.75;

          if (ratioNeeded >= 1.0) {
            scale = 1.8;
            quality = 0.85;
          } else if (ratioNeeded >= 0.7) {
            scale = 1.75;
            quality = 0.8;
          } else if (ratioNeeded >= 0.5) {
            scale = 1.5;
            quality = 0.75;
          } else if (ratioNeeded >= 0.3) {
            scale = 1.25;
            quality = 0.65;
          } else if (ratioNeeded >= 0.15) {
            scale = 1.0;
            quality = 0.5;
          } else {
            scale = 0.75;
            quality = 0.4;
          }

          let compressedBlob = await runCompressionPass(scale, quality);

          if (compressedBlob.size > targetBytes && (scale > 0.5 || quality > 0.2)) {
            setStatus(infoStatus('Target size exceeded on first pass. Adjusting compression...'));
            const exceedFactor = compressedBlob.size / targetBytes;
            scale = Math.max(0.5, scale / Math.sqrt(exceedFactor));
            quality = Math.max(0.2, quality / exceedFactor);
            compressedBlob = await runCompressionPass(scale, quality);
          }

          outputDoc = await pdfLib.PDFDocument.load(await compressedBlob.arrayBuffer());
        } else {
          outputDoc = await pdfLib.PDFDocument.create();
          const pdfjs = await loadPdfJs();
          const pdoc = await pdfjs.getDocument({ data: arrayBuffer.slice(0), password: pdfPassword }).promise;
          
          for (let pageNum = 1; pageNum <= pdoc.numPages; pageNum++) {
            setStatus(infoStatus(`Compressing page ${pageNum} of ${pdoc.numPages}...`));
            const page = await pdoc.getPage(pageNum);
            
            let scale = 1.5;
            let quality = 0.75;
            if (compressLevel === 'high') {
              scale = 1.25;
              quality = 0.55;
            } else if (compressLevel === 'medium') {
              scale = 1.75;
              quality = 0.75;
            } else if (compressLevel === 'custom') {
              quality = compressQuality / 100;
              scale = compressScale;
            }
            
            const originalViewport = page.getViewport({ scale: 1.0 });
            const viewport = page.getViewport({ scale });
            const canvas = document.createElement('canvas');
            canvas.width = Math.ceil(viewport.width);
            canvas.height = Math.ceil(viewport.height);
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Could not create canvas context for page rendering');
            
            // Draw a white background to avoid transparent regions turning black in JPEG
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            await page.render({ canvasContext: ctx, viewport }).promise;
            
            const imgBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
            if (!imgBlob) throw new Error('Failed to generate page compressed image');
            
            const imgBytes = await imgBlob.arrayBuffer();
            const embeddedImg = await outputDoc.embedJpg(imgBytes);
            const newPage = outputDoc.addPage([originalViewport.width, originalViewport.height]);
            newPage.drawImage(embeddedImg, {
              x: 0,
              y: 0,
              width: originalViewport.width,
              height: originalViewport.height,
            });
            
            canvas.width = 0;
            canvas.height = 0;
          }
        }
      } else if (activeTab === 'pdf-splitter') {
        actionLabel = 'split';
        const indices = parseRanges(pageRange, pdfPagesCount);
        if (!indices || indices.length === 0) {
          throw new Error('Invalid page range selection.');
        }
        outputDoc = await pdfLib.PDFDocument.create();
        const copied = await outputDoc.copyPages(doc, indices);
        copied.forEach((p: any) => outputDoc.addPage(p));
      } else if (activeTab === 'pdf-page-remover') {
        actionLabel = 'remains';
        const activeIndices = doc.getPageIndices().filter((idx: number) => !deletedPages.has(idx));
        if (activeIndices.length === 0) {
          throw new Error('Cannot delete all pages of a PDF document.');
        }
        outputDoc = await pdfLib.PDFDocument.create();
        const copied = await outputDoc.copyPages(doc, activeIndices);
        copied.forEach((p: any) => outputDoc.addPage(p));
      } else if (activeTab === 'pdf-rotator') {
        actionLabel = 'rotated';
        doc.getPageIndices().forEach((idx: number) => {
          const deg = rotations[idx] || 0;
          if (deg !== 0) {
            const page = doc.getPage(idx);
            const currentRot = page.getRotation().angle;
            page.setRotation(pdfLib.degrees((currentRot + deg) % 360));
          }
        });
      } else if (activeTab === 'pdf-watermark-tool') {
        actionLabel = 'watermarked';
        let watermarkImage: any = null;
        if (watermarkType === 'image' && watermarkImageFile) {
          const imgBytes = await watermarkImageFile.arrayBuffer();
          if (watermarkImageFile.type === 'image/png') {
            watermarkImage = await doc.embedPng(imgBytes);
          } else if (watermarkImageFile.type === 'image/jpeg' || watermarkImageFile.type === 'image/jpg') {
            watermarkImage = await doc.embedJpg(imgBytes);
          } else {
            try {
              watermarkImage = await doc.embedPng(imgBytes);
            } catch {
              watermarkImage = await doc.embedJpg(imgBytes);
            }
          }
        }

        const font = await doc.embedFont(pdfLib.StandardFonts.HelveticaBold);
        
        // Parse custom color
        let r = 0.5, g = 0.5, b = 0.5;
        const hex = watermarkColor.replace('#', '');
        if (hex.length === 6) {
          r = parseInt(hex.substring(0, 2), 16) / 255;
          g = parseInt(hex.substring(2, 4), 16) / 255;
          b = parseInt(hex.substring(4, 6), 16) / 255;
        }

        const pages = doc.getPages();
        const watermarkIndices = new Set<number>();

        if (watermarkTarget === 'all') {
          pages.forEach((_: any, idx: number) => watermarkIndices.add(idx));
        } else if (watermarkTarget === 'odd') {
          pages.forEach((_: any, idx: number) => {
            if (idx % 2 === 0) watermarkIndices.add(idx);
          });
        } else if (watermarkTarget === 'even') {
          pages.forEach((_: any, idx: number) => {
            if (idx % 2 === 1) watermarkIndices.add(idx);
          });
        } else if (watermarkTarget === 'custom') {
          const parsed = parseRanges(watermarkRange, pages.length);
          if (parsed) {
            parsed.forEach((idx) => watermarkIndices.add(idx));
          }
        }

        const getActualPdfCoordinates = (pos: string, pageW: number, pageH: number, itemW: number, itemH: number, offX: number, offY: number) => {
          let x = pageW / 2 - itemW / 2;
          let y = pageH / 2 - itemH / 2;
          if (pos === 'topLeft') {
            x = offX;
            y = pageH - itemH - offY;
          } else if (pos === 'topRight') {
            x = pageW - itemW - offX;
            y = pageH - itemH - offY;
          } else if (pos === 'bottomLeft') {
            x = offX;
            y = offY;
          } else if (pos === 'bottomRight') {
            x = pageW - itemW - offX;
            y = offY;
          }
          return { x, y };
        };

        pages.forEach((page: any, idx: number) => {
          if (!watermarkIndices.has(idx)) return;
          const { width, height } = page.getSize();
          if (watermarkType === 'image' && watermarkImage) {
            const scaleFactor = watermarkImageScale / 100;
            const wWidth = watermarkImage.width * scaleFactor;
            const wHeight = watermarkImage.height * scaleFactor;
            
            const { x, y } = getActualPdfCoordinates(watermarkPosition, width, height, wWidth, wHeight, watermarkOffsetX, watermarkOffsetY);
            
            page.drawImage(watermarkImage, {
              x,
              y,
              width: wWidth,
              height: wHeight,
              opacity: watermarkImageOpacity / 100,
              rotate: pdfLib.degrees(watermarkRotation),
            });
          } else {
            const textWidth = watermarkText.length * watermarkSize * 0.35;
            const textHeight = watermarkSize;
            const { x, y } = getActualPdfCoordinates(watermarkPosition, width, height, textWidth, textHeight, watermarkOffsetX, watermarkOffsetY);

            page.drawText(watermarkText, {
              x,
              y,
              size: watermarkSize,
              font,
              color: pdfLib.rgb(r, g, b),
              opacity: watermarkOpacity / 100,
              rotate: pdfLib.degrees(watermarkRotation),
            });
          }
        });
      } else if (activeTab === 'pdf-page-numbering') {
        actionLabel = 'numbered';
        const font = await doc.embedFont(pdfLib.StandardFonts.Helvetica);
        const pages = doc.getPages();
        
        let rgbColor = pdfLib.rgb(0.4, 0.4, 0.4);
        const hex = pageNumberColor.replace('#', '');
        if (hex.length === 6) {
          const r = parseInt(hex.substring(0, 2), 16) / 255;
          const g = parseInt(hex.substring(2, 4), 16) / 255;
          const b = parseInt(hex.substring(4, 6), 16) / 255;
          rgbColor = pdfLib.rgb(r, g, b);
        }

        pages.forEach((page: any, idx: number) => {
          if (skipFirstPage && idx === 0) {
            return;
          }

          const pageNumValue = skipFirstPage ? idx : idx + 1;
          const totalNumValue = skipFirstPage ? pages.length - 1 : pages.length;

          const pageValStr = pageNumberStyle !== 'arabic'
            ? toRoman(pageNumValue, pageNumberStyle === 'roman-upper')
            : String(pageNumValue);
          const totalValStr = pageNumberStyle !== 'arabic'
            ? toRoman(totalNumValue, pageNumberStyle === 'roman-upper')
            : String(totalNumValue);

          const text = pageNumberFormat
            .replace('{page}', pageValStr)
            .replace('{total}', totalValStr);
          const { width, height } = page.getSize();
          
          let x = width / 2 - 30;
          let y = 20;
          const textWidth = text.length * pageNumberFontSize * 0.5;
          
          if (pageNumberPosition === 'bottom-center') {
            x = width / 2 - textWidth / 2;
            y = 20;
          } else if (pageNumberPosition === 'bottom-right') {
            x = width - textWidth - 30;
            y = 20;
          } else if (pageNumberPosition === 'bottom-left') {
            x = 30;
            y = 20;
          } else if (pageNumberPosition === 'top-center') {
            x = width / 2 - textWidth / 2;
            y = height - 30;
          } else if (pageNumberPosition === 'top-right') {
            x = width - textWidth - 30;
            y = height - 30;
          } else if (pageNumberPosition === 'top-left') {
            x = 30;
            y = height - 30;
          }

          page.drawText(text, {
            x,
            y,
            size: pageNumberFontSize,
            font,
            color: rgbColor,
          });
        });
      } else if (activeTab === 'pdf-metadata-viewer') {
        setPdfMetadata({
          title: doc.getTitle() || 'None',
          author: doc.getAuthor() || 'None',
          subject: doc.getSubject() || 'None',
          creator: doc.getCreator() || 'None',
          producer: doc.getProducer() || 'None',
          creationDate: doc.getCreationDate()?.toLocaleString('en-US') || 'None',
          modificationDate: doc.getModificationDate()?.toLocaleString('en-US') || 'None',
          pageCount: doc.getPageCount(),
          fileSize: formatBytes(arrayBuffer.byteLength),
          isEncrypted: isEncryptedSync(new Uint8Array(arrayBuffer)),
        });
        setStatus(successStatus('Metadata successfully extracted.'));
        setRunning(false);
        return;
      } else if (activeTab === 'pdf-ocr-tool') {
        const pdfjs = await loadPdfJs();
        const pdoc = await pdfjs.getDocument({ data: arrayBuffer.slice(0), password: pdfPassword }).promise;
        const controller = new AbortController();
        ocrAbortRef.current = controller;
        try {
          const result = await extractPdfText(pdoc, {
            language: ocrLanguage,
            forceOcr: ocrForce,
            signal: controller.signal,
            onProgress: (message) => setStatus(infoStatus(message)),
          });
          if (result.pagesRead > 0) setOcrText(result.text);
          setFormattedOcrText('');
          setShowFormatted(false);
          const pages = `${result.pagesRead} of ${result.totalPages} page${result.totalPages === 1 ? '' : 's'}`;
          if (result.stopped) {
            setStatus(infoStatus(`Stopped after ${pages}.`));
          } else if (result.emptyPages === result.totalPages) {
            setStatus(errorStatus('No text was found. Check the language setting or try a clearer scan.'));
          } else {
            setStatus(successStatus(`Read ${pages}, ${result.ocrPages} with OCR. Check important details against the original.`));
          }
        } finally {
          ocrAbortRef.current = null;
          await pdoc.destroy?.();
        }
        setRunning(false);
        return;
      } else if (activeTab === 'pdf-signature-verifier') {
        const sigs = verifyPdfSignatures(arrayBuffer);
        setPdfMetadata({ signatures: sigs });
        if (sigs.length > 0) {
          const invalid = sigs.filter(s => !s.isByteRangeInFile);
          if (invalid.length > 0) {
            setStatus(errorStatus(`Found ${sigs.length} signature field(s). Some have a byte range that does not fit this file.`));
          } else {
            setStatus(infoStatus(`Found ${sigs.length} signature field(s). Their validity has not been checked.`));
          }
        } else {
          setStatus(infoStatus('No digital signatures detected in this PDF.'));
        }
        setRunning(false);
        return;
      }

      let bytes;
      if (activeTab === 'pdf-signer') {
        const signatureDataUrl = signatureType === 'type'
          ? generateTypeSignatureImage(signatureText, signatureFont)
          : signatureImagePreview;
          
        if (!signatureDataUrl) {
          throw new Error('Please type, draw or upload a signature before signing.');
        }
        
        const dataUrlToUint8Array = async (dataUrl: string): Promise<Uint8Array> => {
          if (!dataUrl.startsWith('data:')) {
            const res = await fetch(dataUrl);
            const buf = await res.arrayBuffer();
            return new Uint8Array(buf);
          }
          const parts = dataUrl.split(',');
          const isBase64 = parts[0].indexOf('base64') >= 0;
          if (!isBase64) {
            const str = decodeURIComponent(parts[1]);
            const arr = new Uint8Array(str.length);
            for (let i = 0; i < str.length; i++) {
              arr[i] = str.charCodeAt(i);
            }
            return arr;
          }
          const str = atob(parts[1]);
          const arr = new Uint8Array(str.length);
          for (let i = 0; i < str.length; i++) {
            arr[i] = str.charCodeAt(i);
          }
          return arr;
        };

        let signatureBytes: Uint8Array;
        let isJpeg = false;
        
        if (signatureDataUrl.startsWith('data:image/jpeg') || signatureDataUrl.startsWith('data:image/jpg')) {
          signatureBytes = await dataUrlToUint8Array(signatureDataUrl);
          isJpeg = true;
        } else if (signatureDataUrl.startsWith('data:image/png')) {
          signatureBytes = await dataUrlToUint8Array(signatureDataUrl);
        } else {
          // Convert blob, webp, gif, svg to PNG using canvas
          let processedDataUrl = signatureDataUrl;
          if (signatureDataUrl.startsWith('data:image/svg+xml')) {
            try {
              const bytes = await dataUrlToUint8Array(signatureDataUrl);
              const text = new TextDecoder().decode(bytes);
              const parser = new DOMParser();
              const svgDoc = parser.parseFromString(text, 'image/svg+xml');
              const svgNode = svgDoc.documentElement;
              if (svgNode.tagName.toLowerCase() === 'svg') {
                if (!svgNode.hasAttribute('width')) svgNode.setAttribute('width', '500');
                if (!svgNode.hasAttribute('height')) svgNode.setAttribute('height', '150');
                const serializer = new XMLSerializer();
                const newSvgText = serializer.serializeToString(svgDoc);
                processedDataUrl = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(newSvgText)));
              }
            } catch (err) {
              console.warn('Failed to parse and patch SVG width/height', err);
            }
          }

          signatureBytes = await new Promise<Uint8Array>((resolve, reject) => {
            const img = new Image();
            img.onload = async () => {
              const canvas = document.createElement('canvas');
              const width = img.width || 500;
              const height = img.height || 150;
              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext('2d');
              if (!ctx) return reject(new Error('Canvas context error'));
              ctx.drawImage(img, 0, 0, width, height);
              const pngDataUrl = canvas.toDataURL('image/png');
              try {
                const buf = await dataUrlToUint8Array(pngDataUrl);
                resolve(buf);
              } catch (e) {
                reject(e);
              }
            };
            img.onerror = () => reject(new Error('Invalid signature image format.'));
            img.src = processedDataUrl;
          });
        }

        let embeddedSigImage;
        if (isJpeg) {
          try {
            embeddedSigImage = await doc.embedJpg(signatureBytes);
          } catch (e) {
            // Fallback for unsupported JPEGs (e.g. CMYK)
            signatureBytes = await new Promise<Uint8Array>((resolve, reject) => {
              const img = new Image();
              img.onload = async () => {
                const canvas = document.createElement('canvas');
                const width = img.width || 500;
                const height = img.height || 150;
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (!ctx) return reject(new Error('Canvas context error'));
                ctx.drawImage(img, 0, 0, width, height);
                const pngDataUrl = canvas.toDataURL('image/png');
                try {
                  const buf = await dataUrlToUint8Array(pngDataUrl);
                  resolve(buf);
                } catch (err) {
                  reject(err);
                }
              };
              img.onerror = () => reject(new Error('Invalid signature image format.'));
              img.src = signatureDataUrl;
            });
            embeddedSigImage = await doc.embedPng(signatureBytes);
          }
        } else {
          embeddedSigImage = await doc.embedPng(signatureBytes);
        }
        
        let targetPageIndices: number[] = [];
        if (signaturePageMode === 'all') {
          targetPageIndices = Array.from({ length: doc.getPageCount() }, (_, i) => i);
        } else if (signaturePageMode === 'selected') {
          targetPageIndices = selectedPages.size > 0
            ? Array.from(selectedPages)
            : [Math.min(signaturePage - 1, doc.getPageCount() - 1)];
        } else {
          targetPageIndices = [Math.min(signaturePage - 1, doc.getPageCount() - 1)];
        }

        const getActualPdfCoordinates = (pos: string, pageW: number, pageH: number, itemW: number, itemH: number, offX: number, offY: number) => {
          let x = pageW / 2 - itemW / 2;
          let y = pageH / 2 - itemH / 2;
          if (pos === 'topLeft') {
            x = offX;
            y = pageH - itemH - offY;
          } else if (pos === 'topRight') {
            x = pageW - itemW - offX;
            y = pageH - itemH - offY;
          } else if (pos === 'bottomLeft') {
            x = offX;
            y = offY;
          } else if (pos === 'bottomRight') {
            x = pageW - itemW - offX;
            y = offY;
          }
          return { x, y };
        };

        for (const targetPageIdx of targetPageIndices) {
          const targetPage = doc.getPage(targetPageIdx);
          const { width: pageW, height: pageH } = targetPage.getSize();
          
          const scaleFactor = signatureScale / 100;
          const maxSigW = pageW * 0.4;
          const rawW = embeddedSigImage.width * scaleFactor;
          const rawH = embeddedSigImage.height * scaleFactor;
          const clampRatio = rawW > maxSigW ? maxSigW / rawW : 1;
          const wWidth = rawW * clampRatio;
          const wHeight = rawH * clampRatio;

          const curPageNum = targetPageIdx + 1;
          const curSigOffsetX = pageSignatureOffsets[curPageNum]?.x ?? signatureOffsetX;
          const curSigOffsetY = pageSignatureOffsets[curPageNum]?.y ?? signatureOffsetY;

          const { x, y } = getActualPdfCoordinates(signaturePosition, pageW, pageH, wWidth, wHeight, curSigOffsetX, curSigOffsetY);

          targetPage.drawImage(embeddedSigImage, {
            x,
            y,
            width: wWidth,
            height: wHeight,
            rotate: pdfLib.degrees(signatureRotation),
          });
        }
        
        // The signature is an image on the page. Never write a /Sig object here without a real certificate.
        bytes = await doc.save({ useObjectStreams: false });
      } else {
        bytes = await outputDoc.save({ useObjectStreams: compressLevel !== 'low' });
      }

      const blob = new Blob([bytes as any], { type: 'application/pdf' });
      setProcessedBlob(blob);

      if (activeTab === 'pdf-compressor') {
        setOriginalSize(pdfFile.size);
        setCompressedSize(blob.size);
      }

      setStatus(successStatus(`PDF ${actionLabel} successfully. Use the download button in the preview panel.`));
    } catch (err: any) {
      const raw = String(err?.message || '');
      const damaged = /Cannot read propert|Invalid PDF|No PDF header|Failed to parse|undefined/i.test(raw);
      setStatus(errorStatus(damaged ? 'This PDF is damaged or incomplete, so it could not be processed. Please try another copy.' : raw || 'Processing task failed.'));
    } finally {
      setRunning(false);
    }
  };

  const handleDownload = () => {
    if (!pdfFile || !processedBlob) return;
    const nameWithoutExt = pdfFile.name.replace(/\.[^.]+$/, '');
    const suffixMap: Record<string, string> = {
      'pdf-signer': 'signed',
      'pdf-watermark-tool': 'watermarked',
      'pdf-compressor': 'compressed',
      'pdf-splitter': 'split',
      'pdf-rotator': 'rotated',
      'pdf-page-remover': 'trimmed',
      'pdf-unlocker': 'unlocked',
      'pdf-protector': 'protected',
      'pdf-page-numbering': 'numbered',
    };
    const suffix = suffixMap[activeTab] || activeTab.replace('pdf-', '');
    const outputName = sanitizeDownloadFilename(`${nameWithoutExt}-${suffix}.pdf`, 'output.pdf');
    triggerDownload(processedBlob, outputName);
  };

  const actionButtonText = useMemo(() => {
    switch (activeTab) {
      case 'pdf-compressor': return 'Compress PDF File';
      case 'pdf-splitter': return 'Split PDF Pages';
      case 'pdf-rotator': return 'Apply Rotation';
      case 'pdf-page-remover': return 'Remove PDF Pages';
      case 'pdf-unlocker': return 'Unlock Secure PDF';
      case 'pdf-protector': return 'Password Protect PDF';
      case 'pdf-watermark-tool': return 'Stamp PDF Watermark';
      case 'pdf-signer': return 'Sign PDF Document';
      case 'pdf-page-numbering': return 'Number PDF Pages';
      case 'pdf-ocr-tool': return 'Extract Text via OCR';
      case 'pdf-signature-verifier': return 'Inspect Signature Fields';
      default: return 'Process PDF';
    }
  }, [activeTab]);

  return (
    <>
      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.googleapis.com/css2?family=Caveat:wght@400;700&family=Dancing+Script:wght@400;700&family=Pacifico&family=Sacramento&family=Great+Vibes&family=Satisfy&family=Lobster&family=Allura&family=Pinyon+Script&display=swap');
        .scrollbar-thin::-webkit-scrollbar { width: 4px; }
        .scrollbar-thin::-webkit-scrollbar-track { background: transparent; }
        .scrollbar-thin::-webkit-scrollbar-thumb { background: #c7d2fe; border-radius: 9999px; }
        .scrollbar-thin::-webkit-scrollbar-thumb:hover { background: #818cf8; }
      `}} />

      {/* Full-screen preview overlay */}
      {isFullscreen && (
        <div ref={fullscreenContainerRef} className="fixed inset-0 z-[999] bg-slate-950 flex flex-col" style={{overscrollBehavior:'contain'}}>
          {/* Fullscreen top bar */}
          <div className="flex items-center justify-between px-6 py-3 border-b border-white/10 bg-slate-900/80 backdrop-blur">
            <div className="flex items-center gap-3">
              <div className="h-2 w-2 rounded-full bg-indigo-400 animate-pulse" />
              <span className="text-xs font-black uppercase tracking-widest text-indigo-300 select-none">
                {activeTab === 'pdf-signer' ? '✍️ Signature Placement' : '🏷️ Watermark Preview'} — Full Screen Mode
              </span>
              {pdfFile && (
                <span className="text-[10px] text-slate-500 font-mono truncate max-w-48 hidden md:block">{pdfFile.name}</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {/* Sidebar toggle button */}
              <button
                type="button"
                onClick={() => setIsFullscreenSidebarOpen((open) => !open)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition border ${
                  isFullscreenSidebarOpen
                    ? 'bg-indigo-600/30 text-indigo-200 border-indigo-500/50 hover:bg-indigo-600/50'
                    : 'bg-white/10 text-white border-white/20 hover:bg-white/20'
                }`}
                title={isFullscreenSidebarOpen ? 'Hide controls sidebar' : 'Show controls sidebar'}
              >
                {isFullscreenSidebarOpen ? <PanelLeftClose className="w-3.5 h-3.5" /> : <PanelLeftOpen className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{isFullscreenSidebarOpen ? 'Hide Sidebar' : 'Show Sidebar'}</span>
              </button>

              {/* Zoom controls */}
              <div className="flex items-center gap-1 bg-white/5 rounded-xl border border-white/10 p-1">
                <button type="button" onClick={() => setZoom(z => Math.max(0.5, z - 0.1))}
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition text-sm font-bold">
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                {[50, 75, 100, 150, 200].map(pct => (
                  <button key={pct} type="button" onClick={() => setZoom(pct / 100)}
                    className={`px-2.5 h-7 rounded-lg text-[10px] font-black transition ${Math.round(zoom * 100) === pct ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-white/10 hover:text-white'}`}>
                    {pct}%
                  </button>
                ))}
                <button type="button" onClick={() => setZoom(z => Math.min(2.0, z + 0.1))}
                  className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white transition text-sm font-bold">
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
              <button type="button" onClick={exitFullscreen}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition border border-white/20">
                <Minimize2 className="w-3.5 h-3.5" />
                Exit Full Screen
              </button>
            </div>
          </div>

          {/* Fullscreen body: Split form sidebar + Wide PDF Viewport */}
          <div className="flex-1 overflow-hidden flex">
            {/* Fullscreen Collapsible Form Sidebar — Full Form */}
            {isFullscreenSidebarOpen && (
              <div className="w-[340px] shrink-0 border-r border-white/10 bg-slate-900 flex flex-col overflow-hidden md:flex">
                <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                  <span className="text-xs font-black uppercase tracking-widest text-indigo-300">✍️ Signature Setup</span>
                  <span className="text-[10px] text-slate-500 font-mono">{pdfFile?.name?.slice(0,20)}{pdfFile && pdfFile.name.length > 20 ? '…' : ''}</span>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin text-slate-200 text-xs">

                  {/* Signature Type Tabs */}
                  <div className="bg-slate-800/60 rounded-xl p-1 flex gap-1">
                    {(['type','draw','upload'] as const).map(t => (
                      <button key={t} type="button" onClick={() => setSignatureType(t)}
                        className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition-all ${signatureType === t ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}>
                        {t === 'type' ? 'Type' : t === 'draw' ? 'Draw' : 'Upload'}
                      </button>
                    ))}
                  </div>

                  {/* Type mode */}
                  {signatureType === 'type' && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Signature Name</label>
                        <input aria-label="Signature Name" type="text" value={signatureText} onChange={e => setSignatureText(e.target.value)}
                          className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-medium focus:border-indigo-500 focus:outline-none text-sm"
                          placeholder="e.g. Authorized Signatory" />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Font Style</label>
                        <select aria-label="Font Style" value={signatureFont} onChange={e => setSignatureFont(e.target.value)}
                          className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:border-indigo-500 focus:outline-none">
                          <option value="Caveat">Caveat — Elegant Cursive</option>
                          <option value="Dancing Script">Dancing Script — Playful</option>
                          <option value="Sacramento">Sacramento — Thin Script</option>
                          <option value="Great Vibes">Great Vibes — Flowing</option>
                          <option value="Satisfy">Satisfy — Smooth Script</option>
                          <option value="Allura">Allura — Calligraphy</option>
                          <option value="Pinyon Script">Pinyon Script — Formal</option>
                          <option value="Pacifico">Pacifico — Retro</option>
                          <option value="Lobster">Lobster — Bold Script</option>
                        </select>
                      </div>
                      {signatureText && (
                        <div className="h-16 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center overflow-hidden">
                          <span className="text-white px-3 leading-none drop-shadow text-2xl" style={{ fontFamily: signatureFont }}>{signatureText}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Draw mode */}
                  {signatureType === 'draw' && (
                    <div className="space-y-2">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Draw Signature</label>
                      <div className="border border-slate-700 rounded-xl bg-white p-2">
                        <canvas ref={sigPadRef} onMouseDown={startDrawing} onMouseMove={draw} onMouseUp={stopDrawing} onMouseLeave={stopDrawing}
                          onTouchStart={startDrawing} onTouchMove={draw} onTouchEnd={stopDrawing}
                          className="w-full h-28 cursor-crosshair touch-none rounded-lg" />
                      </div>
                      <button type="button" onClick={clearSigPad} className="text-[10px] text-slate-400 hover:text-white">Clear</button>
                    </div>
                  )}

                  {/* Upload mode */}
                  {signatureType === 'upload' && (
                    <div className="space-y-2">
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Upload Signature Image</label>
                      <label className="flex flex-col items-center justify-center h-24 border-2 border-dashed border-slate-700 hover:border-indigo-500 rounded-xl cursor-pointer transition bg-slate-800/40">
                        <Upload className="w-5 h-5 text-slate-500 mb-1" />
                        <span className="text-[10px] text-slate-500">Click to upload PNG/JPG</span>
                        <input type="file" accept="image/*" className="hidden" onChange={e => {
                          const f = e.target.files?.[0]; if (!f) return;
                          const reader = new FileReader();
                          reader.onload = (ev) => {
                            setSignatureImagePreview(ev.target?.result as string || '');
                            setSignatureScale(35);
                          };
                          reader.readAsDataURL(f);
                        }} />
                      </label>
                      {signatureImagePreview && <img src={signatureImagePreview} alt="sig" className="max-h-20 rounded-xl border border-slate-700 mx-auto" />}
                    </div>
                  )}

                  <div className="border-t border-white/10 pt-3 space-y-3">
                    {/* Scale */}
                    <div>
                      <div className="flex justify-between mb-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Scale</label>
                        <span className="text-[10px] text-indigo-300 font-mono">{signatureScale}%</span>
                      </div>
                      <input aria-label="Scale" type="range" min={10} max={300} value={signatureScale} onChange={e => setSignatureScale(Number(e.target.value))} className="w-full accent-indigo-500" />
                    </div>

                    {/* Rotation */}
                    <div>
                      <div className="flex justify-between mb-1">
                        <label className="text-[10px] font-bold text-slate-400 uppercase">Rotation</label>
                        <span className="text-[10px] text-indigo-300 font-mono">{signatureRotation}°</span>
                      </div>
                      <input aria-label="Rotation" type="range" min={-180} max={180} value={signatureRotation} onChange={e => setSignatureRotation(Number(e.target.value))} className="w-full accent-indigo-500" />
                    </div>
                  </div>

                  {/* Page Scope */}
                  <div className="border-t border-white/10 pt-3 space-y-2">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase">Which Pages</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['current','selected','all'] as const).map(mode => (
                        <button key={mode} type="button" onClick={() => setSignaturePageMode(mode)}
                          className={`py-2 rounded-xl border text-center text-[10px] font-bold transition-all ${signaturePageMode === mode ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500'}`}>
                          {mode === 'current' ? 'Single' : mode === 'selected' ? 'Pick' : 'All'}
                          <span className="block text-[8px] opacity-60 mt-0.5">{mode === 'current' ? '1 page' : mode === 'selected' ? 'Choose' : `${pdfPagesCount || '—'} pages`}</span>
                        </button>
                      ))}
                    </div>

                    {signaturePageMode === 'current' && (
                      <div className="flex items-center gap-2 mt-1">
                        <button type="button" onClick={() => setSignaturePage(p => Math.max(1, (p||1)-1))} disabled={(signaturePage||1)<=1}
                          className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 text-white font-bold disabled:opacity-40 flex items-center justify-center">-</button>
                        <input aria-label="Signature page" type="text" inputMode="numeric" value={signaturePage===0||Number.isNaN(signaturePage)?'':signaturePage}
                          onChange={e => { const v=e.target.value.replace(/\D/g, ''); if(v==='') setSignaturePage(0); else { const n=parseInt(v,10); if(!isNaN(n)) setSignaturePage(n); }}}
                          onBlur={() => { if(!signaturePage||signaturePage<1) setSignaturePage(1); else if(pdfPagesCount>0&&signaturePage>pdfPagesCount) setSignaturePage(pdfPagesCount); }}
                          className="flex-1 text-center bg-slate-800 border border-slate-700 rounded-xl py-1.5 text-white font-mono font-bold text-sm" placeholder="#" />
                        <button type="button" onClick={() => setSignaturePage(p => Math.min(pdfPagesCount||1,(p||1)+1))} disabled={(signaturePage||1)>=(pdfPagesCount||1)}
                          className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 text-white font-bold disabled:opacity-40 flex items-center justify-center">+</button>
                      </div>
                    )}

                    {signaturePageMode === 'selected' && (
                      <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto bg-slate-800/50 rounded-xl p-2 border border-slate-700">
                        {Array.from({length: pdfPagesCount}, (_, i) => (
                          <button key={i} type="button" onClick={() => {
                            const next = new Set(selectedPages);
                            if(next.has(i)) next.delete(i); else next.add(i);
                            setSelectedPages(next);
                          }} className={`w-8 h-8 rounded-lg text-[10px] font-bold transition-all ${selectedPages.has(i) ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-400 hover:bg-slate-600'}`}>
                            {i+1}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Sign PDF Action Button */}
                <div className="p-4 border-t border-white/10 bg-slate-900">
                  <button type="button" disabled={running || pdfLibLoading} onClick={executeAction}
                    className="w-full py-3 px-6 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-black text-sm shadow-lg shadow-indigo-900/50 transition-all transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                    {running || pdfLibLoading ? (
                      <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Processing…</>
                    ) : (
                      <><ZapIcon className="w-4 h-4" /> {processedBlob ? 'Re-sign PDF' : 'Attach Sign'}</>
                    )}
                  </button>
                  {processedBlob && (
                    <a href={URL.createObjectURL(processedBlob)} download={`signed-${pdfFile?.name || 'document.pdf'}`}
                      className="mt-2 w-full py-2.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 font-bold text-xs transition-all flex items-center justify-center gap-2">
                      ⬇ Download Signed PDF
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Wide High-Resolution Document Canvas */}
            {(activeTab === 'pdf-watermark-tool' || activeTab === 'pdf-signer') && pdfFile ? (
              <div className="flex-1 overflow-auto flex justify-center py-8 px-6 bg-slate-950/60">
                <div className="w-full max-w-5xl">
                  <LiveWatermarkPreview
                    file={pdfFile}
                    password={pdfPassword}
                    activeTab={activeTab}
                    zoom={zoom}
                    watermarkType={watermarkType}
                    text={watermarkText}
                    size={watermarkSize}
                    setSize={setWatermarkSize}
                    color={watermarkColor}
                    rotation={watermarkRotation}
                    opacity={watermarkOpacity}
                    watermarkImagePreview={watermarkImagePreview}
                    watermarkImageScale={watermarkImageScale}
                    setImageScale={setWatermarkImageScale}
                    watermarkImageOpacity={watermarkImageOpacity}
                    watermarkPosition={watermarkPosition}
                    setPosition={setWatermarkPosition}
                    watermarkOffsetX={watermarkOffsetX}
                    setOffsetX={setWatermarkOffsetX}
                    watermarkOffsetY={watermarkOffsetY}
                    setOffsetY={setWatermarkOffsetY}
                    watermarkTarget={watermarkTarget}
                    watermarkRange={watermarkRange}
                    signatureType={signatureType}
                    signatureText={signatureText}
                    signatureFont={signatureFont}
                    setSignatureFont={setSignatureFont}
                    signatureImagePreview={signatureImagePreview}
                    signatureScale={signatureScale}
                    setSignatureScale={setSignatureScale}
                    signaturePosition={signaturePosition}
                    setSignaturePosition={setSignaturePosition}
                    signatureOffsetX={signatureOffsetX}
                    setSignatureOffsetX={setSignatureOffsetX}
                    signatureOffsetY={signatureOffsetY}
                    setSignatureOffsetY={setSignatureOffsetY}
                    signaturePage={signaturePage}
                    setSignaturePage={setSignaturePage}
                    signatureRotation={signatureRotation}
                    pageSignatureOffsets={pageSignatureOffsets}
                    setPageSignatureOffsets={setPageSignatureOffsets}
                  />
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
                Upload a PDF to preview it here.
              </div>
            )}
          </div>

          {/* Fullscreen bottom status bar */}
          <div className="flex items-center justify-between gap-4 px-6 py-2.5 border-t border-white/10 bg-slate-900/80 text-[10px] font-mono text-slate-500">
            <span>Page <span className="text-indigo-400 font-bold">{signaturePage}</span> of <span className="text-slate-400">{pdfPagesCount}</span></span>
            <span>Scale: <span className="text-indigo-400 font-bold">{Math.round(zoom * 100)}%</span></span>
            <span>Scroll document to navigate pages · Click a page to sign it</span>
          </div>
        </div>
      )}

      <div className="space-y-4">

      <div className={`grid gap-5 ${(activeTab === 'pdf-signer' || activeTab === 'pdf-watermark-tool') && pdfFile ? 'lg:grid-cols-12' : 'lg:grid-cols-12'}`}>
        {/* Left Inputs Panel */}
        <div className={`space-y-4 rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden ${(activeTab === 'pdf-signer' || activeTab === 'pdf-watermark-tool') && pdfFile ? 'lg:col-span-5' : 'lg:col-span-6'}`}>
          {/* Panel header */}
          <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-3">
            <FileText className="h-4 w-4 text-indigo-600 shrink-0" />
            <h3 className="text-xs font-black text-slate-700 uppercase tracking-widest">Source PDF File</h3>
          </div>

          <div className="px-5 pb-5 space-y-4">
            {/* Premium drag and drop zone */}
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                const f = e.dataTransfer.files?.[0];
                if (f && f.type === 'application/pdf') {
                  const fakeEv = { target: { files: [f] } } as any;
                  handlePdfUpload(fakeEv);
                }
              }}
              className={`relative rounded-2xl border-2 border-dashed transition-all duration-300 cursor-pointer ${
                isDragOver
                  ? 'border-indigo-500 bg-indigo-50/80 dark:bg-indigo-950/30 shadow-lg shadow-indigo-200/50 scale-[1.01]'
                  : pdfFile
                  ? 'border-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/20'
                  : 'border-slate-200 bg-slate-50/50 hover:border-indigo-300 hover:bg-indigo-50/30'
              }`}
            >
              <input
                aria-label="PDF file upload"
                type="file"
                accept="application/pdf"
                onChange={handlePdfUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div className="p-5 text-center space-y-2">
                {pdfFile ? (
                  <>
                    <div className="flex items-center justify-center w-10 h-10 mx-auto rounded-xl bg-emerald-100 text-emerald-600">
                      <FileText className="h-5 w-5" />
                    </div>
                    <p className="text-xs font-bold text-slate-700 truncate max-w-full">{pdfFile.name}</p>
                    <p className="text-[10px] text-slate-400 font-mono">
                      {(pdfFile.size / 1024).toFixed(1)} KB · {pdfPagesCount > 0 ? `${pdfPagesCount} page${pdfPagesCount !== 1 ? 's' : ''}` : 'Loading…'}
                    </p>
                    <p className="text-[10px] text-indigo-500 font-semibold hover:underline">Click to replace file</p>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-center w-10 h-10 mx-auto rounded-xl bg-indigo-100 text-indigo-600">
                      <FileUp className="h-5 w-5" />
                    </div>
                    <p className="text-xs font-bold text-slate-700">
                      {isDragOver ? 'Drop your PDF here' : 'Drag & drop PDF here'}
                    </p>
                    <p className="text-[10px] text-slate-400">or click to browse files · Max {Math.round(PDF_LIMITS.maxFileBytes / 1024 / 1024)}MB</p>
                  </>
                )}
              </div>
            </div>

            {/* Password input when PDF is encrypted */}
            {requiresPassword && activeTab !== 'pdf-unlocker' && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3 animate-fade-in">
                <div className="flex items-center gap-2 text-amber-800 text-xs font-bold uppercase tracking-wider">
                  <Key className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>Password Required</span>
                </div>
                <p className="text-xs text-amber-700 leading-relaxed">
                  This PDF is password-protected. Enter the password to load and preview it.
                </p>
                <div className="flex gap-2 items-center">
                  <PasswordInput
                    placeholder="Enter PDF password…"
                    value={pdfPassword}
                    onChange={(e) => setPdfPassword(e.target.value)}
                    containerClassName="flex-1"
                    className="tv-input py-1.5!"
                    autoComplete="current-password"
                    onKeyDown={async (e) => {
                      if (e.key === 'Enter' && !running) {
                        e.preventDefault();
                        setRunning(true);
                        setStatus(infoStatus('Decrypting PDF…'));
                        try {
                          const unlocked = await tryLoadPdf(pdfFile!, pdfPassword);
                          setStatus(unlocked
                            ? successStatus('PDF unlocked — you can now preview and process it.')
                            : errorStatus('Incorrect password. Please try again.'));
                        } finally { setRunning(false); }
                      }
                    }}
                  />
                  <ActionBtn
                    onClick={async () => {
                      if (running) return;
                      setRunning(true);
                      setStatus(infoStatus('Decrypting PDF…'));
                      try {
                        const unlocked = await tryLoadPdf(pdfFile!, pdfPassword);
                        setStatus(unlocked
                          ? successStatus('PDF unlocked — you can now preview and process it.')
                          : errorStatus('Incorrect password. Please try again.'));
                      } finally { setRunning(false); }
                    }}
                    className="py-1.5! px-4! shrink-0"
                    disabled={running || !pdfPassword}
                  >
                    {running ? (
                      <span className="flex items-center gap-1.5">
                        <svg className="animate-spin h-3.5 w-3.5" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                        </svg>
                        Unlocking…
                      </span>
                    ) : 'Unlock'}
                  </ActionBtn>
                </div>
              </div>
            )}


            {/* Compressor options */}
            {activeTab === 'pdf-compressor' && pdfFile && (() => {
              const compressionOptions = [
                { id: 'low', name: 'Low Compression', desc: 'Lossless quality, clears metadata', icon: '💎' },
                { id: 'medium', name: 'Recommended Compression', desc: 'Optimal balance of size & quality', icon: '⚖️' },
                { id: 'high', name: 'High Compression', desc: 'Maximum compression, lower quality', icon: '📦' },
                { id: 'target', name: 'Target File Size', desc: 'Specify maximum limit (e.g. 1MB)', icon: '🎯' },
                { id: 'custom', name: 'Custom Quality', desc: 'Manual quality & scale adjustment', icon: '⚙️' },
              ] as const;
              
              return (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-[11px] font-black uppercase tracking-wider text-slate-500">Compression Method</label>
                    <div className="grid grid-cols-1 gap-2">
                      {compressionOptions.map((opt) => {
                        const isActive = compressLevel === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setCompressLevel(opt.id)}
                            className={`flex items-start gap-3 p-3 rounded-xl border text-left transition-all ${
                              isActive
                                ? 'bg-indigo-50 border-indigo-200 ring-2 ring-indigo-500/20'
                                : 'bg-white border-slate-200 hover:border-slate-350 hover:bg-slate-50/50'
                            }`}
                          >
                            <span className="text-xl shrink-0 mt-0.5">{opt.icon}</span>
                            <div>
                              <p className={`text-xs font-bold ${isActive ? 'text-indigo-650' : 'text-slate-700'}`}>{opt.name}</p>
                              <p className="text-[10px] text-slate-400 mt-0.5 leading-relaxed">{opt.desc}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {compressLevel === 'target' && (
                    <div className="space-y-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200 animate-fade-in text-slate-800">
                      <div className="space-y-2.5">
                        <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Target Size Limit</label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            { label: '100 KB', val: '100', unit: 'KB' as const },
                            { label: '200 KB', val: '200', unit: 'KB' as const },
                            { label: '300 KB', val: '300', unit: 'KB' as const },
                            { label: '500 KB', val: '500', unit: 'KB' as const },
                            { label: '1 MB', val: '1', unit: 'MB' as const },
                            { label: '2 MB', val: '2', unit: 'MB' as const },
                          ].map((preset) => {
                            const isSelected = targetSizeVal === preset.val && targetSizeUnit === preset.unit;
                            return (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() => {
                                  setTargetSizeVal(preset.val);
                                  setTargetSizeUnit(preset.unit);
                                }}
                                className={`rounded-lg border py-1.5 px-2 text-[11px] font-bold transition-all ${
                                  isSelected
                                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50'
                                }`}
                              >
                                {preset.label}
                              </button>
                            );
                          })}
                        </div>
                        <div className="flex gap-2">
                          <input aria-label="Target file size"
                            type="text"
                            inputMode="decimal"
                            placeholder={targetSizeUnit === 'MB' ? 'e.g. 1.5' : 'e.g. 200'}
                            value={targetSizeVal}
                            onChange={(e) => setTargetSizeVal(e.target.value.replace(/[^0-9.]/g, ''))}
                            onBlur={() => {
                              const num = parseFloat(targetSizeVal);
                              if (Number.isNaN(num) || num <= 0) {
                                setTargetSizeVal(targetSizeUnit === 'MB' ? '1' : '200');
                              }
                            }}
                            className="tv-input flex-1 font-bold"
                          />
                          <select aria-label="Target size unit"
                            value={targetSizeUnit}
                            onChange={(e) => {
                              const nextUnit = e.target.value as 'MB' | 'KB';
                              setTargetSizeUnit(nextUnit);
                              if (nextUnit === 'KB' && (targetSizeVal === '1' || targetSizeVal === '1.0' || targetSizeVal === '2')) {
                                setTargetSizeVal('200');
                              } else if (nextUnit === 'MB' && (targetSizeVal === '200' || targetSizeVal === '100' || targetSizeVal === '500')) {
                                setTargetSizeVal('1');
                              }
                            }}
                            className="tv-input w-24 font-bold"
                          >
                            <option value="KB">KB</option>
                            <option value="MB">MB</option>
                          </select>
                        </div>
                        <p className="text-[10px] text-slate-500 leading-relaxed">
                          Pick a quick preset or type any custom size. The compressor automatically tunes quality &amp; resolution to fit under your limit.
                        </p>
                      </div>
                    </div>
                  )}

                  {compressLevel === 'custom' && (
                    <div className="space-y-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200 animate-fade-in">
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Compression Quality (JPEG)</span>
                          <span className="text-xs font-black text-indigo-650 bg-indigo-50 px-2.5 py-0.5 rounded-lg">{compressQuality}%</span>
                        </div>
                        <input aria-label="Compression Quality (JPEG)"
                          type="range"
                          min={5}
                          max={100}
                          value={compressQuality}
                          onChange={(e) => setCompressQuality(Number(e.target.value))}
                          className="w-full accent-indigo-600 cursor-pointer"
                        />
                        <div className="flex justify-between text-[9px] font-semibold text-slate-400 uppercase tracking-wider">
                          <span>Smallest Size</span>
                          <span>Best Quality</span>
                        </div>
                      </div>

                      <div className="space-y-2 border-t border-slate-200/60 pt-3">
                        <div className="flex justify-between items-center">
                          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Resolution Scale</span>
                          <span className="text-xs font-black text-indigo-650 bg-indigo-50 px-2.5 py-0.5 rounded-lg">{compressScale.toFixed(1)}x</span>
                        </div>
                        <input aria-label="Resolution Scale"
                          type="range"
                          min={0.5}
                          max={3.0}
                          step={0.1}
                          value={compressScale}
                          onChange={(e) => setCompressScale(Number(e.target.value))}
                          className="w-full accent-indigo-600 cursor-pointer"
                        />
                        <div className="flex justify-between text-[9px] font-semibold text-slate-400 uppercase tracking-wider">
                          <span>Lower Res (Smaller Size)</span>
                          <span>Higher Res (Crisper Text)</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Page Ranges options */}
            {['pdf-splitter', 'pdf-page-remover'].includes(activeTab) && pdfFile && (
              <div>
                <label className="tv-label" htmlFor="page-range-input">Page Range (e.g. 1-3, 5)</label>
                <input
                  id="page-range-input"
                  type="text"
                  value={pageRange}
                  onChange={(e) => handleRangeInputChange(e.target.value)}
                  className="tv-input"
                />
              </div>
            )}

            {/* Unlocked status notice for pdf-unlocker */}
            {activeTab === 'pdf-unlocker' && !requiresPassword && pdfFile && (
              <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                🔓 This PDF has no password protection. You can download the copy or proceed to other operations.
              </p>
            )}

            {/* Password security options */}
            {((activeTab === 'pdf-unlocker' && requiresPassword) || activeTab === 'pdf-protector') && pdfFile && (
              <div className="space-y-2">
                {/* Encrypted-PDF notice for unlocker */}
                {activeTab === 'pdf-unlocker' && requiresPassword && (
                  <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                    🔒 This PDF is password-protected. Enter the password below, then click <strong>Unlock Secure PDF</strong>.
                  </p>
                )}
                <form onSubmit={(e) => { e.preventDefault(); }} autoComplete="off">
                  <div>
                    <label className="tv-label" htmlFor="pdf-password-input">Password Key</label>
                    <PasswordInput
                      id="pdf-password-input"
                      value={pdfPassword}
                      onChange={(e) => setPdfPassword(e.target.value)}
                      placeholder={activeTab === 'pdf-unlocker' ? 'Enter the PDF\'s current password' : 'Set a new password'}
                      className="tv-input"
                      autoComplete="new-password"
                    />
                    {activeTab === 'pdf-protector' && (
                      <p className="text-[10px] text-slate-400 mt-1">This key will be required to open and decrypt the output document.</p>
                    )}
                    {activeTab === 'pdf-unlocker' && (
                      <p className="text-[10px] text-slate-400 mt-1">Enter the existing password to remove protection from this PDF.</p>
                    )}
                  </div>
                </form>
              </div>
            )}

            {/* Watermark text/image and properties */}
            {activeTab === 'pdf-watermark-tool' && pdfFile && (
              <div className="space-y-4">
                <div>
                  <label className="tv-label">Watermark Type</label>
                  <div className="flex rounded-xl bg-slate-100 p-0.5 gap-0.5">
                    <button
                      type="button"
                      onClick={() => setWatermarkType('text')}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-[10px] transition-all ${
                        watermarkType === 'text' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      Text Stamp
                    </button>
                    <button
                      type="button"
                      onClick={() => setWatermarkType('image')}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-[10px] transition-all ${
                        watermarkType === 'image' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      Logo Image
                    </button>
                  </div>
                </div>

                {watermarkType === 'text' ? (
                  <div className="space-y-4">
                    <div>
                      <label className="tv-label" htmlFor="pdf-watermark-text-input">Watermark Text Stamp</label>
                      <input
                        id="pdf-watermark-text-input"
                        type="text"
                        value={watermarkText}
                        onChange={(e) => setWatermarkText(e.target.value)}
                        className="tv-input"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="tv-label">Text Size ({watermarkSize}px)</label>
                        <input aria-label="Text Size"
                          type="range"
                          min={10}
                          max={120}
                          value={watermarkSize}
                          onChange={(e) => setWatermarkSize(Number(e.target.value))}
                          className="w-full accent-indigo-600"
                        />
                      </div>
                      <div>
                        <label className="tv-label">Stamp Color</label>
                        <input aria-label="Stamp Color"
                          type="color"
                          value={watermarkColor}
                          onChange={(e) => setWatermarkColor(e.target.value)}
                          className="w-full h-10 border rounded-lg cursor-pointer p-1"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <label className="tv-label">Select Watermark Image</label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setWatermarkImageFile(file);
                            const reader = new FileReader();
                            reader.onload = (ev) => {
                              setWatermarkImagePreview(ev.target?.result as string || '');
                              setWatermarkImageScale(35);
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                        className="tv-input"
                      />
                    </div>
                    <div>
                      <label className="tv-label">Image Scale ({watermarkImageScale}%)</label>
                      <input aria-label="Image Scale"
                        type="range"
                        min={5}
                        max={200}
                        value={watermarkImageScale}
                        onChange={(e) => setWatermarkImageScale(Number(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </div>
                  </div>
                )}

                {/* Shared Watermark Placement & Effects */}
                <div className="border-t border-slate-100 pt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="tv-label">Opacity ({watermarkType === 'text' ? watermarkOpacity : watermarkImageOpacity}%)</label>
                      <input aria-label="Opacity"
                        type="range"
                        min={5}
                        max={100}
                        value={watermarkType === 'text' ? watermarkOpacity : watermarkImageOpacity}
                        onChange={(e) => {
                          if (watermarkType === 'text') {
                            setWatermarkOpacity(Number(e.target.value));
                          } else {
                            setWatermarkImageOpacity(Number(e.target.value));
                          }
                        }}
                        className="w-full accent-indigo-600"
                      />
                    </div>
                    <div>
                      <label className="tv-label">Rotation Angle ({watermarkRotation}°)</label>
                      <input aria-label="Rotation Angle"
                        type="range"
                        min={-90}
                        max={90}
                        value={watermarkRotation}
                        onChange={(e) => setWatermarkRotation(Number(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="tv-label" htmlFor="watermark-position-select">Watermark Position</label>
                    <select
                      id="watermark-position-select"
                      value={watermarkPosition}
                      onChange={(e) => setWatermarkPosition(e.target.value as any)}
                      className="tv-input"
                    >
                      <option value="center">Center</option>
                      <option value="topLeft">Top Left</option>
                      <option value="topRight">Top Right</option>
                      <option value="bottomLeft">Bottom Left</option>
                      <option value="bottomRight">Bottom Right</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="tv-label">Offset X ({watermarkOffsetX}px)</label>
                      <input aria-label="Offset X"
                        type="range"
                        min={0}
                        max={300}
                        value={watermarkOffsetX}
                        onChange={(e) => setWatermarkOffsetX(Number(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </div>
                    <div>
                      <label className="tv-label">Offset Y ({watermarkOffsetY}px)</label>
                      <input aria-label="Offset Y"
                        type="range"
                        min={0}
                        max={300}
                        value={watermarkOffsetY}
                        onChange={(e) => setWatermarkOffsetY(Number(e.target.value))}
                        className="w-full accent-indigo-600"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="tv-label" htmlFor="watermark-pages-select">Watermark Pages</label>
                  <select
                    id="watermark-pages-select"
                    value={watermarkTarget}
                    onChange={(e) => setWatermarkTarget(e.target.value as any)}
                    className="tv-input"
                  >
                    <option value="all">All Pages</option>
                    <option value="odd">Odd Pages Only</option>
                    <option value="even">Even Pages Only</option>
                    <option value="custom">Custom Range</option>
                  </select>
                </div>
                {watermarkTarget === 'custom' && (
                  <div>
                    <label className="tv-label" htmlFor="watermark-range-input">Watermark Range (e.g. 1-3, 5)</label>
                    <input
                      id="watermark-range-input"
                      type="text"
                      value={watermarkRange}
                      onChange={(e) => setWatermarkRange(e.target.value)}
                      className="tv-input"
                      placeholder="e.g. 1-3, 5"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Signature options */}
            {activeTab === 'pdf-signer' && pdfFile && (
              <div className="space-y-4 animate-fade-in">
                <div>
                  <label className="tv-label">Signature Type</label>
                  <div className="flex rounded-xl bg-slate-100 p-0.5 gap-0.5 select-none">
                    <button
                      type="button"
                      onClick={() => setSignatureType('type')}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-[10px] transition-all ${
                        signatureType === 'type' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      Cursive Text
                    </button>
                    <button
                      type="button"
                      onClick={() => setSignatureType('draw')}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-[10px] transition-all ${
                        signatureType === 'draw' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      Draw Sign
                    </button>
                    <button
                      type="button"
                      onClick={() => setSignatureType('upload')}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-[10px] transition-all ${
                        signatureType === 'upload' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      Upload Image
                    </button>
                  </div>
                </div>

                {signatureType === 'type' && (
                  <div className="space-y-4">
                    <div>
                      <label className="tv-label" htmlFor="signature-text-input">Type Signature Name</label>
                      <input
                        id="signature-text-input"
                        type="text"
                        value={signatureText}
                        onChange={(e) => setSignatureText(e.target.value)}
                        className="tv-input"
                        placeholder="e.g. Authorized Signatory / Full Name"
                      />
                    </div>
                    <div>
                      <label className="tv-label" htmlFor="signature-font-select">Signature Font Style</label>
                      <select
                        id="signature-font-select"
                        value={signatureFont}
                        onChange={(e) => setSignatureFont(e.target.value)}
                        className="tv-input"
                      >
                        <option value="Caveat">Caveat — Elegant Cursive</option>
                        <option value="Dancing Script">Dancing Script — Playful Cursive</option>
                        <option value="Sacramento">Sacramento — Thin Script</option>
                        <option value="Great Vibes">Great Vibes — Flowing Cursive</option>
                        <option value="Satisfy">Satisfy — Smooth Script</option>
                        <option value="Allura">Allura — Classic Calligraphy</option>
                        <option value="Pinyon Script">Pinyon Script — Formal Script</option>
                        <option value="Pacifico">Pacifico — Retro Cursive</option>
                        <option value="Lobster">Lobster — Bold Script</option>
                        <option value="Brush Script MT">Brush Script MT — Standard Cursive</option>
                      </select>
                    </div>
                    {/* Live signature preview */}
                    {signatureText && (
                      <div className="relative h-20 bg-slate-50 border border-dashed border-slate-200 rounded-xl flex items-center justify-center overflow-hidden">
                        <div className="absolute inset-x-0 bottom-0 h-px bg-slate-200/80" />
                        <span
                          className="text-slate-800 px-4 text-center leading-none drop-shadow-sm select-none"
                          style={{ fontFamily: signatureFont, fontSize: '32px' }}
                        >
                          {signatureText}
                        </span>
                        <span className="absolute bottom-1.5 right-2 text-[9px] text-slate-300 font-mono">{signatureFont}</span>
                      </div>
                    )}
                  </div>
                )}

                {signatureType === 'draw' && (
                  <div className="space-y-3">
                    <label className="tv-label">Draw Signature Below</label>
                    <div className="border border-slate-200 rounded-xl bg-white p-2">
                      <canvas
                        ref={sigPadRef}
                        onMouseDown={startDrawing}
                        onMouseMove={draw}
                        onMouseUp={stopDrawing}
                        onMouseLeave={stopDrawing}
                        onTouchStart={startDrawing}
                        onTouchMove={draw}
                        onTouchEnd={stopDrawing}
                        className="w-full h-32 border border-slate-100 rounded-lg cursor-crosshair bg-white touch-none"
                      />
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={clearSigPad}
                        className="px-3 py-1 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-lg text-xs font-bold border border-slate-200 transition"
                      >
                        Clear Canvas
                      </button>
                    </div>
                  </div>
                )}

                {signatureType === 'upload' && (
                  <div>
                    <label className="tv-label">Select Signature Image</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (ev) => {
                            setSignatureImagePreview(ev.target?.result as string || '');
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="tv-input"
                    />
                  </div>
                )}

                {/* Multi-Page Scope & Placement options */}
                <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-4">
                  <div>
                    <label className="tv-label">Which Pages Should Receive This Signature?</label>
                    <div className="grid grid-cols-3 gap-2 select-none">
                      <button
                        type="button"
                        onClick={() => setSignaturePageMode('current')}
                        className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
                          signaturePageMode === 'current'
                            ? 'bg-indigo-50/70 border-indigo-500 text-indigo-700 dark:bg-indigo-950/40 dark:border-indigo-400 dark:text-indigo-300 font-bold shadow-2xs ring-1 ring-indigo-500/20'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400'
                        }`}
                      >
                        <span className="text-[11px] font-bold">Single Page</span>
                        <span className="text-[9px] text-slate-400 font-mono mt-0.5">Page #{signaturePage || 1}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSignaturePageMode('selected')}
                        className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
                          signaturePageMode === 'selected'
                            ? 'bg-indigo-50/70 border-indigo-500 text-indigo-700 dark:bg-indigo-950/40 dark:border-indigo-400 dark:text-indigo-300 font-bold shadow-2xs ring-1 ring-indigo-500/20'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400'
                        }`}
                      >
                        <span className="text-[11px] font-bold">Pick Pages</span>
                        <span className="text-[9px] text-slate-400 font-mono mt-0.5">
                          {selectedPages.size > 0 ? `${selectedPages.size} selected` : 'Choose pages'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSignaturePageMode('all')}
                        className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
                          signaturePageMode === 'all'
                            ? 'bg-indigo-50/70 border-indigo-500 text-indigo-700 dark:bg-indigo-950/40 dark:border-indigo-400 dark:text-indigo-300 font-bold shadow-2xs ring-1 ring-indigo-500/20'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400'
                        }`}
                      >
                        <span className="text-[11px] font-bold">All Pages</span>
                        <span className="text-[9px] text-slate-400 font-mono mt-0.5">All {pdfPagesCount || '—'} pages</span>
                      </button>
                    </div>
                  </div>

                  {/* Target Page Index Input — Fix clear input bug */}
                  {signaturePageMode === 'current' && (
                    <div className="bg-slate-50 dark:bg-slate-850 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="tv-label text-xs mb-0">Target Page Number</label>
                        <span className="text-[10px] text-slate-400 font-mono">1 to {pdfPagesCount || 1}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSignaturePage((p) => Math.max(1, (p || 1) - 1))}
                          disabled={(signaturePage || 1) <= 1}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold disabled:opacity-40 transition"
                        >
                          -
                        </button>
                        <input aria-label="Signature page"
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={signaturePage === 0 || Number.isNaN(signaturePage) ? '' : signaturePage}
                          onChange={(e) => {
                            const val = e.target.value.replace(/\D/g, '');
                            if (val === '') {
                              setSignaturePage(0); // clearable
                            } else {
                              const num = parseInt(val, 10);
                              if (!Number.isNaN(num)) {
                                setSignaturePage(num);
                              }
                            }
                          }}
                          onBlur={() => {
                            if (!signaturePage || signaturePage < 1) {
                              setSignaturePage(1);
                            } else if (pdfPagesCount > 0 && signaturePage > pdfPagesCount) {
                              setSignaturePage(pdfPagesCount);
                            }
                          }}
                          className="tv-input text-center font-mono text-sm font-bold flex-1"
                          placeholder="Page #"
                        />
                        <button
                          type="button"
                          onClick={() => setSignaturePage((p) => Math.min(pdfPagesCount || 1, (p || 1) + 1))}
                          disabled={(signaturePage || 1) >= (pdfPagesCount || 1)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold disabled:opacity-40 transition"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Multi Page Selection visual picker when mode is 'selected' */}
                  {signaturePageMode === 'selected' && (
                    <div className="bg-slate-50 dark:bg-slate-850 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="tv-label text-xs mb-0">Click Pages to Sign</label>
                        <div className="flex gap-2 text-[10px]">
                          <button
                            type="button"
                            onClick={() => {
                              const all = new Set<number>();
                              for (let i = 0; i < pdfPagesCount; i++) all.add(i);
                              setSelectedPages(all);
                            }}
                            className="text-indigo-600 hover:underline font-bold"
                          >
                            Select All
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedPages(new Set())}
                            className="text-slate-400 hover:underline"
                          >
                            Clear
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-1 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                        {Array.from({ length: pdfPagesCount }, (_, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => {
                              const next = new Set(selectedPages);
                              if (next.has(i)) next.delete(i);
                              else next.add(i);
                              setSelectedPages(next);
                            }}
                            className={`w-8 h-8 rounded-lg text-xs font-mono font-bold transition-all border ${
                              selectedPages.has(i)
                                ? 'bg-indigo-600 border-indigo-600 text-white shadow-2xs'
                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {i + 1}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="tv-label">Signature Scale ({signatureScale}%)</label>
                      <input aria-label="Signature Scale"
                        type="range"
                        min={10}
                        max={300}
                        value={signatureScale}
                        onChange={(e) => setSignatureScale(Number(e.target.value))}
                        className="w-full accent-indigo-600 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="tv-label">Signature Rotation ({signatureRotation}°)</label>
                      <input aria-label="Signature Rotation"
                        type="range"
                        min={0}
                        max={360}
                        step={5}
                        value={signatureRotation}
                        onChange={(e) => setSignatureRotation(Number(e.target.value))}
                        className="w-full accent-indigo-600 cursor-pointer"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="tv-label" htmlFor="signature-position-select">Initial Align Position</label>
                    <select
                      id="signature-position-select"
                      value={signaturePosition}
                      onChange={(e) => setSignaturePosition(e.target.value as any)}
                      className="tv-input"
                    >
                      <option value="topLeft">Top Left</option>
                      <option value="topRight">Top Right</option>
                      <option value="bottomLeft">Bottom Left</option>
                      <option value="bottomRight">Bottom Right</option>
                      <option value="center">Center</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="tv-label">Offset X ({signatureOffsetX}px)</label>
                      <input aria-label="Offset X"
                        type="range"
                        min={0}
                        max={300}
                        value={signatureOffsetX}
                        onChange={(e) => setSignatureOffsetX(Number(e.target.value))}
                        className="w-full accent-indigo-600 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="tv-label">Offset Y ({signatureOffsetY}px)</label>
                      <input aria-label="Offset Y"
                        type="range"
                        min={0}
                        max={300}
                        value={signatureOffsetY}
                        onChange={(e) => setSignatureOffsetY(Number(e.target.value))}
                        className="w-full accent-indigo-600 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Page Numbering Options */}
            {activeTab === 'pdf-page-numbering' && pdfFile && (
              <div className="space-y-5 animate-fade-in">
                {/* Numbering format & presets */}
                <div className="space-y-2">
                  <label className="tv-label" htmlFor="page-num-format-input">Numbering Format</label>
                  <input
                    id="page-num-format-input"
                    type="text"
                    value={pageNumberFormat}
                    onChange={(e) => setPageNumberFormat(e.target.value)}
                    className="tv-input font-mono text-sm"
                    placeholder="e.g. Page {page} of {total}"
                  />
                  {/* Live stamp preview */}
                  {pageNumberFormat && (
                    <div className="relative mt-2 h-24 bg-slate-100 rounded-xl border border-slate-200 overflow-hidden select-none">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="grid grid-cols-3 grid-rows-2 w-full h-full opacity-[0.03] bg-slate-500" />
                        <span className="absolute text-[9px] font-mono text-slate-300 top-1 left-2">📄 Preview</span>
                      </div>
                      {/* Position the stamp label based on position setting */}
                      <div
                        className={`absolute px-2 py-0.5 font-mono whitespace-nowrap text-center transition-all ${
                          pageNumberPosition.includes('top') ? 'top-2' : 'bottom-2'
                        } ${
                          pageNumberPosition.includes('left') ? 'left-2' :
                          pageNumberPosition.includes('right') ? 'right-2' :
                          'left-1/2 -translate-x-1/2'
                        }`}
                        style={{ color: pageNumberColor, fontSize: `${Math.min(16, Math.max(10, pageNumberFontSize))}px` }}
                      >
                        {pageNumberFormat.replace('{page}', '1').replace('{total}', String(pdfPagesCount || 5))}
                      </div>
                    </div>
                  )}
                  <div className="flex flex-wrap gap-1.5 pt-1.5 select-none">
                    {([
                      'Page {page} of {total}',
                      'Page {page}',
                      '- {page} -',
                      '{page}',
                    ]).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setPageNumberFormat(fmt)}
                        className={`px-3 py-1.5 rounded-xl text-[10px] font-black transition-all border uppercase tracking-wider ${
                          pageNumberFormat === fmt
                            ? 'bg-indigo-650 border-indigo-650 text-white shadow-xs'
                            : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100 hover:text-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700 dark:hover:bg-slate-700'
                        }`}
                      >
                        {fmt.replace('{page}', '1').replace('{total}', '12')}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Visual quadrant positioning grid */}
                <div className="space-y-2">
                  <label className="tv-label">Select Stamp Placement Position</label>
                  <div className="grid grid-cols-3 gap-2 bg-slate-50/50 dark:bg-slate-900/50 p-2.5 rounded-2xl border border-slate-200/60 dark:border-slate-800 w-full max-w-md mx-auto">
                    {([
                      ['top-left', '↖️ Top Left'],
                      ['top-center', '⬆️ Top Center'],
                      ['top-right', '↗️ Top Right'],
                      ['bottom-left', '↙️ Bottom Left'],
                      ['bottom-center', '⬇️ Bottom Center'],
                      ['bottom-right', '↘️ Bottom Right'],
                    ] as const).map(([pos, label]) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => setPageNumberPosition(pos)}
                        className={`flex flex-col items-center justify-center p-2.5 rounded-xl border text-[9px] font-black transition-all ${
                          pageNumberPosition === pos
                            ? 'bg-white border-indigo-500 text-indigo-700 dark:bg-slate-950 dark:border-indigo-500 dark:text-indigo-300 shadow-sm ring-2 ring-indigo-500/10'
                            : 'bg-white border-slate-200 text-slate-400 hover:text-slate-600 hover:bg-slate-100/50 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-500'
                        }`}
                      >
                        <span className="font-sans text-[8px] tracking-wider uppercase font-semibold text-center">{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Style and Cover Skip Option */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="tv-label">Numbering Style</label>
                    <div className="flex rounded-xl bg-slate-100 dark:bg-slate-850 p-1 gap-1 select-none">
                      {([
                        ['arabic', '1, 2, 3'],
                        ['roman', 'i, ii, iii'],
                        ['roman-upper', 'I, II, III']
                      ] as const).map(([styleVal, label]) => (
                        <button
                          key={styleVal}
                          type="button"
                          onClick={() => setPageNumberStyle(styleVal)}
                          className={`flex-1 py-1.5 text-[10px] font-black rounded-lg transition-all text-center uppercase tracking-wider ${
                            pageNumberStyle === styleVal
                              ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-xs'
                              : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-450'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-slate-600 dark:text-slate-400 select-none">
                      <input
                        type="checkbox"
                        checked={skipFirstPage}
                        onChange={(e) => setSkipFirstPage(e.target.checked)}
                        className="rounded border-slate-300 dark:border-slate-800 text-indigo-650 focus:ring-indigo-500 h-4.5 w-4.5 accent-indigo-600 cursor-pointer"
                      />
                      <span>Skip first page (Cover)</span>
                    </label>
                  </div>
                </div>

                {/* Font Size & Color Pickers */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="tv-label">Font Size ({pageNumberFontSize}px)</label>
                    <input aria-label="Font Size"
                      type="range"
                      min={6}
                      max={24}
                      value={pageNumberFontSize}
                      onChange={(e) => setPageNumberFontSize(Number(e.target.value))}
                      className="w-full accent-indigo-600 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="tv-label">Number Color</label>
                    <div className="flex gap-2">
                      <input aria-label="Number Color"
                        type="color"
                        value={pageNumberColor}
                        onChange={(e) => setPageNumberColor(e.target.value)}
                        className="w-12 h-10 border border-slate-200 dark:border-slate-800 rounded-xl cursor-pointer p-1 bg-white dark:bg-slate-900"
                      />
                      <input
                        aria-label="Hex color picker"
                        type="text"
                        value={pageNumberColor}
                        onChange={(e) => setPageNumberColor(e.target.value)}
                        className="tv-input py-1.5 flex-1 font-mono uppercase text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'pdf-ocr-tool' && pdfFile && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="tv-label" htmlFor="pdf-ocr-language">Language in the document</label>
                  <select
                    id="pdf-ocr-language"
                    value={ocrLanguage}
                    onChange={(e) => setOcrLanguage(e.target.value)}
                    disabled={running}
                    className="tv-input"
                  >
                    {OCR_LANGUAGES.map((language) => (
                      <option key={language.code} value={language.code}>{language.label}</option>
                    ))}
                  </select>
                </div>
                <label className="flex items-start gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={ocrForce}
                    onChange={(e) => setOcrForce(e.target.checked)}
                    disabled={running}
                    className="mt-0.5 accent-indigo-600"
                  />
                  Use OCR on every page, even pages that already have text. Choose this if the result looks garbled.
                </label>
                {running && (
                  <button
                    type="button"
                    onClick={() => ocrAbortRef.current?.abort()}
                    className="tv-btn-secondary text-xs"
                  >
                    Stop after this page
                  </button>
                )}
              </div>
            )}

            {/* Visual Page Selector Grid for Splitter, Rotator, Remover */}
            {pdfFile && !requiresPassword && ['pdf-splitter', 'pdf-rotator', 'pdf-page-remover'].includes(activeTab) && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="tv-label">
                  {activeTab === 'pdf-splitter' && 'Visual Selection Grid (Pick pages to keep)'}
                  {activeTab === 'pdf-page-remover' && 'Visual Removal Grid (Pick pages to delete)'}
                  {activeTab === 'pdf-rotator' && 'Visual Rotation Grid (Click thumbnail rotate icon)'}
                </label>
                <PdfPageGrid
                  file={pdfFile}
                  pageCount={pdfPagesCount}
                  password={pdfPassword}
                  selectable={activeTab === 'pdf-splitter'}
                  selectedPages={selectedPages}
                  onSelectionChange={handleSplitSelectionChange}
                  deletable={activeTab === 'pdf-page-remover'}
                  deletedPages={deletedPages}
                  onDeletedChange={handleRemoveDeletedChange}
                  rotatable={activeTab === 'pdf-rotator'}
                  rotations={rotations}
                  onRotationChange={setRotations}
                />
              </div>
            )}
          </div>

          {/* Action Bar inside Left Inputs Panel */}
          <div className="p-4 bg-slate-50/90 dark:bg-slate-900/90 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 no-print mt-6 rounded-b-2xl">
            <div>
              {pdfFile && (
                <ActionBtn
                  variant="ghost"
                  onClick={() => {
                    setPdfFile(null);
                    resetFileState();
                  }}
                  icon={<RotateCcw className="h-4 w-4" />}
                  className="text-slate-500 text-xs hover:bg-slate-200/60"
                >
                  Start Over
                </ActionBtn>
              )}
            </div>
            <ActionBtn
              disabled={!pdfFile || running || pdfLibLoading}
              onClick={executeAction}
              loading={running || pdfLibLoading}
              icon={<ZapIcon className="h-4 w-4" />}
              className="py-3 px-6 text-sm font-bold shadow-md shadow-indigo-200/50 dark:shadow-none transition-all transform hover:scale-[1.02] active:scale-[0.98]"
            >
              {processedBlob
                ? (activeTab === 'pdf-metadata-viewer' ? 'Re-inspect Metadata' : activeTab === 'pdf-signature-verifier' ? 'Re-inspect Signatures' : `Re-run`)
                : (activeTab === 'pdf-metadata-viewer' ? 'Inspect PDF Metadata' : activeTab === 'pdf-signature-verifier' ? 'Inspect Signature Fields' : actionButtonText)}
            </ActionBtn>
          </div>
        </div>

        {/* Right Output Panel / Split Live Preview */}
        <div className={`space-y-4 ${(activeTab === 'pdf-signer' || activeTab === 'pdf-watermark-tool') && pdfFile ? 'lg:col-span-7' : 'lg:col-span-6'}`}>
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-violet-50/50 to-sky-50/30 shadow-sm overflow-hidden flex flex-col" style={{minHeight: '680px'}}>
            {/* Preview Panel Header */}
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-indigo-100/70 bg-white/70 backdrop-blur-sm">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
                <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest select-none">
                  {activeTab === 'pdf-signer' ? 'Live Signature Preview' : activeTab === 'pdf-watermark-tool' ? 'Live Stamp Preview' : 'PDF Workspace'}
                </span>
                {pdfFile && pdfPagesCount > 0 && (
                  <span className="text-[10px] font-mono text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                    {pdfPagesCount} page{pdfPagesCount !== 1 ? 's' : ''}
                  </span>
                )}
              </div>
              {(activeTab === 'pdf-watermark-tool' || activeTab === 'pdf-signer') && pdfFile && (
                <div className="flex items-center gap-1.5">
                  {/* Zoom preset buttons */}
                  <div className="flex items-center gap-0.5 bg-white rounded-lg border border-slate-200 p-0.5 shadow-xs">
                    <button type="button" onClick={() => setZoom(z => Math.max(0.5, z - 0.1))}
                      className="w-6 h-6 flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-indigo-600 transition">
                      <ZoomOut className="w-3 h-3" />
                    </button>
                    {[75, 100, 150].map(pct => (
                      <button key={pct} type="button" onClick={() => setZoom(pct / 100)}
                        className={`px-2 h-6 rounded-md text-[10px] font-black transition ${Math.round(zoom * 100) === pct ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'}`}>
                        {pct}%
                      </button>
                    ))}
                    <button type="button" onClick={() => setZoom(z => Math.min(2.0, z + 0.1))}
                      className="w-6 h-6 flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-indigo-600 transition">
                      <ZoomIn className="w-3 h-3" />
                    </button>
                  </div>
                  <button type="button" onClick={enterFullscreen}
                    title="Enter full screen preview"
                    className="flex items-center gap-1.5 px-2.5 h-7 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black transition shadow-sm shadow-indigo-300/50">
                    <Maximize2 className="w-3 h-3" />
                    Full Screen
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 p-3 flex flex-col justify-start">

              {/* LIVE PREVIEW SECTION */}
              {(activeTab === 'pdf-watermark-tool' || (activeTab === 'pdf-signer' && !processedBlob)) && pdfFile ? (
                <div className="space-y-2">
                  {activeTab === 'pdf-watermark-tool' && processedBlob && !running && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                      <p className="text-xs text-emerald-900">
                        <strong className="block text-sm">Your watermarked PDF is ready</strong>
                        Changed the stamp? Press Re-run before you download.
                      </p>
                      <ActionBtn onClick={handleDownload} icon={<span>⬇</span>}>
                        Download Watermarked PDF
                      </ActionBtn>
                    </div>
                  )}
                  <div className="flex items-center justify-between mb-1">
                    <span className="block text-[10px] font-sans font-bold text-slate-400 uppercase tracking-wider">
                      {activeTab === 'pdf-signer' ? 'Drag signature to reposition · Scroll to change page' : 'Drag to reposition stamp'}
                    </span>
                  </div>
                  <LiveWatermarkPreview
                    file={pdfFile}
                    password={pdfPassword}
                    activeTab={activeTab}
                    zoom={zoom}
                    // Watermark props
                    watermarkType={watermarkType}
                    text={watermarkText}
                    size={watermarkSize}
                    setSize={setWatermarkSize}
                    color={watermarkColor}
                    rotation={watermarkRotation}
                    opacity={watermarkOpacity}
                    watermarkImagePreview={watermarkImagePreview}
                    watermarkImageScale={watermarkImageScale}
                    setImageScale={setWatermarkImageScale}
                    watermarkImageOpacity={watermarkImageOpacity}
                    watermarkPosition={watermarkPosition}
                    setPosition={setWatermarkPosition}
                    watermarkOffsetX={watermarkOffsetX}
                    setOffsetX={setWatermarkOffsetX}
                    watermarkOffsetY={watermarkOffsetY}
                    setOffsetY={setWatermarkOffsetY}
                    // Signer props
                    signatureType={signatureType}
                    signatureText={signatureText}
                    signatureFont={signatureFont}
                    setSignatureFont={setSignatureFont}
                    signatureImagePreview={signatureImagePreview}
                    signatureScale={signatureScale}
                    setSignatureScale={setSignatureScale}
                    signaturePosition={signaturePosition}
                    setSignaturePosition={setSignaturePosition}
                    signatureOffsetX={signatureOffsetX}
                    setSignatureOffsetX={setSignatureOffsetX}
                    signatureOffsetY={signatureOffsetY}
                    setSignatureOffsetY={setSignatureOffsetY}
                    signaturePage={signaturePage}
                    setSignaturePage={setSignaturePage}
                    watermarkTarget={watermarkTarget}
                    watermarkRange={watermarkRange}
                    pageSignatureOffsets={pageSignatureOffsets}
                    setPageSignatureOffsets={setPageSignatureOffsets}
                  />
                </div>
              ) : activeTab === 'pdf-metadata-viewer' && (pdfMetadata || pdfFile) ? (
                <div className="space-y-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
                  {pdfMetadata ? (
                    <>
                      <div className="border-b border-slate-100 px-4 py-2.5 flex items-center justify-between">
                        <p className="text-xs font-black text-slate-700 tracking-wide">Document Metadata</p>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          pdfMetadata.isEncrypted ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {pdfMetadata.isEncrypted ? '🔒 Encrypted' : '🔓 Not Encrypted'}
                        </span>
                      </div>
                      {([
                        { label: 'File Name', value: pdfFile?.name ?? 'Unknown' },
                        { label: 'File Size', value: pdfMetadata.fileSize },
                        { label: 'Total Pages', value: String(pdfMetadata.pageCount) },
                        { label: 'Title', value: pdfMetadata.title },
                        { label: 'Author', value: pdfMetadata.author },
                        { label: 'Subject', value: pdfMetadata.subject },
                        { label: 'Creator', value: pdfMetadata.creator },
                        { label: 'Producer', value: pdfMetadata.producer },
                        { label: 'Created', value: pdfMetadata.creationDate },
                        { label: 'Modified', value: pdfMetadata.modificationDate },
                      ] as { label: string; value: string }[]).map(({ label, value }) => (
                        <div key={label} className="flex items-center justify-between gap-2 px-4 py-2 odd:bg-slate-50/60 group">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest w-28 shrink-0">{label}</span>
                          <span className="text-xs font-mono text-slate-700 flex-1 truncate" title={value}>{value}</span>
                          <button
                            type="button"
                            aria-label={`Copy ${label}`}
                            onClick={() => navigator.clipboard.writeText(value)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-indigo-600 shrink-0 p-1 rounded"
                          >
                            <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
                          </button>
                        </div>
                      ))}
                    </>
                  ) : (
                    <p className="text-slate-400 text-xs px-4 py-3">Click &quot;Inspect PDF Metadata&quot; to begin parsing headers.</p>
                  )}
                </div>
              ) : activeTab === 'pdf-ocr-tool' && (ocrText || pdfFile) ? (
                <div className="space-y-4">
                  {ocrText ? (
                    <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-2xs text-left space-y-4">
                      {/* OCR Header Bar */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                        <div>
                          <h4 className="text-sm font-bold text-slate-800">Extracted Document Text</h4>
                          <p className="text-[10px] text-slate-405 mt-0.5 font-sans font-medium">
                            {showFormatted ? 'Formatted by AI (no words modified)' : 'Raw extracted characters'}
                          </p>
                        </div>
                        
                        {/* Tab Toggle if formatted text exists */}
                        {formattedOcrText && (
                          <div className="flex rounded-xl bg-slate-100 p-0.5 gap-0.5 text-[10px] font-sans font-bold select-none">
                            <button
                              type="button"
                              onClick={() => setShowFormatted(false)}
                              className={`px-3 py-1 rounded-[10px] transition-all ${
                                !showFormatted ? 'bg-white text-indigo-705 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                              }`}
                            >
                              Raw Text
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowFormatted(true)}
                              className={`px-3 py-1 rounded-[10px] transition-all flex items-center gap-1 ${
                                showFormatted ? 'bg-white text-indigo-705 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                              }`}
                            >
                              <Sparkles className="h-2.5 w-2.5" />
                              AI Formatted
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Text Display Panel */}
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 max-h-87.5 overflow-y-auto font-mono text-[11px] leading-relaxed relative">
                        <pre className="text-slate-700 whitespace-pre-wrap wrap-break-word font-mono">
                          {showFormatted ? formattedOcrText : ocrText}
                        </pre>
                      </div>

                      {/* Action Bar for copy, download and AI formatting */}
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 font-sans">
                        <button
                          type="button"
                          onClick={() => {
                            const textToCopy = showFormatted ? formattedOcrText : ocrText;
                            navigator.clipboard.writeText(textToCopy);
                            setStatus(successStatus('Text copied to clipboard!'));
                          }}
                          className="px-3.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-slate-200"
                        >
                          Copy Text
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const textToDownload = showFormatted ? formattedOcrText : ocrText;
                            const blob = new Blob([textToDownload], { type: 'text/plain;charset=utf-8' });
                            const url = URL.createObjectURL(blob);
                            const link = document.createElement('a');
                            link.href = url;
                            const nameWithoutExt = pdfFile ? pdfFile.name.replace(/\.[^.]+$/, '') : 'extracted-text';
                            link.download = `${nameWithoutExt}-${showFormatted ? 'ai-formatted' : 'raw'}.txt`;
                            document.body.appendChild(link);
                            link.click();
                            setTimeout(() => {
                              document.body.removeChild(link);
                              URL.revokeObjectURL(url);
                            }, 100);
                            setStatus(successStatus('TXT file download started.'));
                          }}
                          className="px-3.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-slate-200"
                        >
                          Download TXT
                        </button>

                        {/* Format with AI Button */}
                        {!formattedOcrText && (
                          <button
                            type="button"
                            disabled={isFormattingAi}
                            onClick={async () => {
                              try {
                                setIsFormattingAi(true);
                                setStatus(infoStatus('AI is formatting the text... Please wait.'));
                                const { formatExtractedTextChunked } = await import('@/lib/ai-service');
                                const { formattedText, providerLabel, chunksProcessed } = await formatExtractedTextChunked(
                                  ocrText,
                                  {
                                    onProgress: (current, total) => {
                                      if (total > 1) {
                                        setStatus(infoStatus(`Formatting section ${current} of ${total}...`));
                                      }
                                    },
                                  },
                                );
                                if (!formattedText) {
                                  throw new Error('AI returned empty response.');
                                }
                                setFormattedOcrText(formattedText);
                                setShowFormatted(true);
                                setStatus(successStatus(`Formatted cleanly (${providerLabel}, ${chunksProcessed} section${chunksProcessed === 1 ? '' : 's'})!`));
                              } catch (err: any) {
                                setStatus(errorStatus(err.message || 'AI formatting failed.'));
                              } finally {
                                setIsFormattingAi(false);
                              }
                            }}
                            className={`px-3.5 py-1.5 bg-linear-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm shrink-0 ${
                              isFormattingAi ? 'opacity-70 cursor-not-allowed' : ''
                            }`}
                          >
                            {isFormattingAi ? (
                              <>
                                <RotateCw className="h-3.5 w-3.5 animate-spin" />
                                Formatting...
                              </>
                            ) : (
                              <>
                                <Sparkles className="h-3.5 w-3.5" />
                                Format with AI
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500 leading-relaxed">
                      <p className="text-slate-400">{running ? 'Reading the document. Scanned pages take a few seconds each.' : 'Click "Extract Text via OCR" to read every page.'}</p>
                    </div>
                  )}
                </div>
              ) : activeTab === 'pdf-signature-verifier' && (pdfMetadata?.signatures || pdfFile) ? (
                <div className="space-y-4">
                  {pdfMetadata?.signatures && pdfMetadata.signatures.length > 0 ? (
                    pdfMetadata.signatures.map((sig: any, sIdx: number) => (
                      <div key={sIdx} className="bg-white p-5 border border-slate-200 rounded-2xl shadow-sm text-xs space-y-3 text-left transition hover:shadow-md animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                          <span className="font-semibold text-slate-800 text-sm font-sans">Signature #{sIdx + 1}</span>
                          <div>
                            {!sig.isByteRangeInFile ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                <span>❌</span> Byte range error
                              </span>
                            ) : sig.isExpired ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                <span>⚠️</span> Not validated, unusual date
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-50 text-slate-700 border border-slate-200">
                                Not validated
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2.5 font-sans">
                          <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase block">Signer Name</span>
                            <span className="text-slate-700 font-medium text-sm">{sig.signerName}</span>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase block">Signing Date</span>
                            <span className="text-slate-700 font-medium text-sm">{sig.signingTime}</span>
                          </div>
                          {sig.contactInfo && (
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase block">Contact Info</span>
                              <span className="text-slate-700 font-medium">{sig.contactInfo}</span>
                            </div>
                          )}
                          {sig.coveragePercentage !== undefined && (
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase block">Document Coverage</span>
                              <div className="flex items-center gap-2">
                                <span className="text-slate-700 font-medium">{sig.coveragePercentage}%</span>
                                {sig.coveragePercentage < 100 && (
                                  <span className="text-[9px] text-amber-600 font-bold">⚠️ Partial</span>
                                )}
                              </div>
                            </div>
                          )}
                          {sig.reason && (
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase block">Reason</span>
                              <span className="text-slate-700 font-medium">{sig.reason}</span>
                            </div>
                          )}
                          {sig.location && (
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase block">Location</span>
                              <span className="text-slate-700 font-medium">{sig.location}</span>
                            </div>
                          )}
                          {sig.filter && (
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase block">Filter</span>
                              <span className="text-slate-600 font-mono">{sig.filter}</span>
                            </div>
                          )}
                          {sig.subFilter && (
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase block">SubFilter</span>
                              <span className="text-slate-600 font-mono">{sig.subFilter}</span>
                            </div>
                          )}
                        </div>

                        {sig.byteRange && (
                          <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100/80 font-mono text-[10px] text-slate-500">
                            <span className="text-slate-400 font-bold block uppercase tracking-wider mb-1">ByteRange Details</span>
                            [{sig.byteRange.join(', ')}]
                          </div>
                        )}

                        <div className={`p-3 rounded-xl border text-[11px] leading-relaxed flex items-start gap-2 ${
                          !sig.isByteRangeInFile
                            ? 'bg-rose-50/50 border-rose-100 text-rose-800'
                            : sig.isExpired
                              ? 'bg-amber-50/50 border-amber-100 text-amber-800'
                              : 'bg-slate-50 border-slate-200 text-slate-800'
                        }`}>
                          <span className="text-sm shrink-0">
                            {!sig.isByteRangeInFile ? '🚨' : sig.isExpired ? '⌛' : 'ℹ️'}
                          </span>
                          <div>
                            <p className="font-semibold mb-0.5">
                              {!sig.isByteRangeInFile 
                                ? 'Byte range does not fit this file' 
                                : sig.isExpired 
                                  ? 'Unusual signing date' 
                                  : 'Signature not validated'}
                            </p>
                            <p className="text-slate-600">
                              {!sig.isByteRangeInFile 
                                ? 'The signed range is larger than the file. The file may be cut short or damaged.'
                                : sig.isExpired 
                                  ? 'The signing date is in the future or more than 5 years ago. The signature itself was not checked.'
                                  : 'These details are read from the file and could be forged. Use Adobe Acrobat or another certified validator to check the signature and certificate.'}
                            </p>
                          </div>
                        </div>

                        {/* Warnings Section */}
                        {sig.warnings && sig.warnings.length > 0 && (
                          <div className="bg-amber-50/50 border border-amber-200 rounded-xl p-3 space-y-1">
                            <span className="text-[10px] font-bold text-amber-700 uppercase block mb-1.5">⚠️ Warnings</span>
                            {sig.warnings.map((warning: string, wIdx: number) => (
                              <div key={wIdx} className="flex items-start gap-2 text-[11px] text-amber-800">
                                <span className="shrink-0 mt-0.5">•</span>
                                <span>{warning}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Export Signature Details Button */}
                        <button
                          onClick={() => {
                            const exportData = {
                              signatureIndex: sIdx + 1,
                              fileName: pdfFile?.name,
                              inspectedAt: new Date().toISOString(),
                              ...sig,
                            };
                            const dataStr = JSON.stringify(exportData, null, 2);
                            const blob = new Blob([dataStr], { type: 'application/json' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `signature-${sIdx + 1}-details.json`;
                            a.click();
                            URL.revokeObjectURL(url);
                          }}
                          className="w-full py-2 px-4 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 transition flex items-center justify-center gap-2"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Export Signature Details (JSON)
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="bg-white p-6 border border-slate-200 rounded-xl text-center text-xs text-slate-500">
                      ⚠️ No Digital Signatures Found. Click &quot;Inspect Signature Fields&quot; to check.
                    </div>
                  )}
                  {pdfMetadata?.signatures && pdfMetadata.signatures.length > 0 && (
                    <button
                      onClick={() => {
                        const exportData = {
                          fileName: pdfFile?.name,
                          inspectedAt: new Date().toISOString(),
                          totalSignatures: pdfMetadata.signatures.length,
                          signatures: pdfMetadata.signatures,
                        };
                        const dataStr = JSON.stringify(exportData, null, 2);
                        const blob = new Blob([dataStr], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `${pdfFile?.name || 'document'}-signatures-report.json`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold transition flex items-center justify-center gap-2 shadow-sm"
                    >
                      <Download className="h-4 w-4" />
                      Export All Signatures Report
                    </button>
                  )}
                </div>
              ) : running ? (
                <div className="text-center py-10 space-y-3">
                  <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs font-semibold text-slate-600">Processing document content...</p>
                </div>
              ) : processedBlob ? (
                <div className="text-center py-6 space-y-4 bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                  <span className="text-3xl">🎉</span>
                  <p className="text-sm font-bold text-slate-800">Task Completed Successfully</p>

                  {/* PDF Page Numbering — show inline viewer of the numbered output */}
                  {activeTab === 'pdf-page-numbering' && processedBlob && (
                    <div className="text-left space-y-2">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Numbered PDF Preview</p>
                    <div className="min-h-[560px] w-full">
                        <PdfViewer file={new File([processedBlob], pdfFile?.name ?? 'numbered.pdf', { type: 'application/pdf' })} filename={pdfFile?.name ?? 'numbered.pdf'} />
                      </div>
                    </div>
                  )}

                  {/* PDF Unlocker — show inline viewer of the unlocked output */}
                  {activeTab === 'pdf-unlocker' && processedBlob && (
                    <div className="text-left space-y-2">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Unlocked PDF Preview</p>
                      <div className="min-h-[560px] w-full border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                        <PdfViewer
                          file={new File([processedBlob], pdfFile?.name ?? 'unlocked.pdf', { type: 'application/pdf' })}
                          filename={pdfFile?.name ?? 'unlocked.pdf'}
                        />
                      </div>
                    </div>
                  )}

                  {/* PDF Signer — signed output preview with download */}
                  {activeTab === 'pdf-signer' && processedBlob && (
                    <div className="space-y-3 text-left">
                      {/* Single download button at the very top */}
                      <div className="flex flex-col sm:flex-row gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            const nameWithoutExt = pdfFile!.name.replace(/\.[^.]+$/, '');
                            triggerDownload(processedBlob!, `${nameWithoutExt}-signed.pdf`);
                          }}
                          className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-sm font-bold shadow-md shadow-emerald-100 transition-all duration-150 select-none"
                        >
                          <span className="text-base">⬇</span> Download Signed PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProcessedBlob(null);
                            setStatus(null);
                          }}
                          className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 active:scale-[0.98] text-slate-700 text-sm font-bold shadow-sm transition-all duration-150 select-none"
                        >
                          <span className="text-base">✏️</span> Edit Again
                        </button>
                      </div>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Signed PDF Preview</p>
                      <div className="min-h-[600px] w-full rounded-xl overflow-hidden border border-slate-200 shadow-sm">
                        <PdfViewer
                          file={new File([processedBlob], pdfFile?.name ?? 'signed.pdf', { type: 'application/pdf' })}
                          filename={pdfFile?.name ?? 'signed.pdf'}
                        />
                      </div>
                      <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                        ℹ️ Visual signature only — not a PKI/certificate-authority signature. Will not show as &quot;trusted&quot; in Adobe Acrobat.
                      </p>
                    </div>
                  )}

                  {/* Size Comparison Card */}
                  {activeTab === 'pdf-compressor' && originalSize && compressedSize && (
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-3 text-left">
                      <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Compression Statistics</p>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white p-3 rounded-lg border border-slate-200/60">
                          <p className="text-[10px] font-bold text-slate-400 uppercase">Original Size</p>
                          <p className="text-base font-bold text-slate-700 mt-1">{formatBytes(originalSize)}</p>
                        </div>
                        <div className="bg-white p-3 rounded-lg border border-indigo-100">
                          <p className="text-[10px] font-bold text-indigo-500 uppercase">Compressed Size</p>
                          <p className="text-base font-bold text-indigo-700 mt-1">{formatBytes(compressedSize)}</p>
                        </div>
                      </div>
                      
                      {/* Progress/Ratio Bar */}
                      <div>
                        <div className="flex justify-between text-[11px] font-semibold text-slate-500 mb-1">
                          <span>Size Optimization Ratio</span>
                          <span className="text-emerald-600 font-bold">
                            {originalSize > compressedSize
                              ? `${Math.round(((originalSize - compressedSize) / originalSize) * 100)}% Reduced`
                              : 'Optimized (Already minimal)'}
                          </span>
                        </div>
                        <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 transition-all duration-500"
                            style={{
                              width: `${Math.min(100, Math.max(5, Math.round((compressedSize / originalSize) * 100)))}%`
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <p className="text-xs text-slate-500 font-medium">
                    {activeTab === 'pdf-signer' ? null : 'Your modified PDF is ready for download.'}
                  </p>
                  {activeTab !== 'pdf-signer' && (
                    <div className="pt-2 flex justify-center gap-2">
                      <ActionBtn
                        onClick={handleDownload}
                        icon={<span>⬇</span>}
                      >
                        Download Result
                      </ActionBtn>
                      <ActionBtn
                        variant="ghost"
                        onClick={() => setProcessedBlob(null)}
                      >
                        Clear Preview
                      </ActionBtn>
                    </div>
                  )}
                  {activeTab === 'pdf-protector' && (
                    <p className="text-[11px] text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-xl px-3 py-2 mt-1">
                      🔐 When you open the downloaded PDF, your viewer will ask for the password you set. Enter it to access the document.
                    </p>
                  )}
                </div>
              ) : pdfFile && requiresPassword ? (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center space-y-4 shadow-inner">
                  <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto text-2xl border border-amber-100 shadow-sm animate-pulse">
                    🔒
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">Secure PDF Locked</p>
                    <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1 leading-relaxed">
                      This file is encrypted. Enter the correct password in the input field to access it.
                    </p>
                  </div>
                </div>
              ) : pdfFile ? (
                <div className="min-h-[560px] w-full">
                  {/* Do NOT pass live pdfPassword — causes PdfViewer to reload on every keystroke */}
                  <PdfViewer file={pdfFile} filename={pdfFile.name} pageRotations={activeTab === 'pdf-rotator' ? rotations : undefined} />
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500 leading-relaxed">
                  <p className="text-slate-400">No PDF file loaded. Upload a document to unlock tool operations.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      </div>
      {status ? <div className="mt-3"><StatusBadge type={status.type}>{status.message}</StatusBadge></div> : null}
      {(pdfLibError) ? <div className="mt-3"><StatusBadge type="error">{pdfLibError}</StatusBadge></div> : null}
    </>
  );
}
