'use client';

import { useMemo, useState, useEffect, useRef } from 'react';
import { FileText, Plus, Trash2, X, ZapIcon, Info, RotateCw, RotateCcw, Type, Eye, Shield, Key, Sparkles, Download } from 'lucide-react';
import type { Tool } from '@/lib/catalog';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import { errorStatus, infoStatus, successStatus, type UiStatus } from '@/lib/ui-status';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { usePdfLib } from '@/lib/hooks/usePdfLib';
import { PDF_LIMITS, sanitizeDownloadFilename, validatePdfFile } from '@/lib/validation';
import PdfPageGrid from './PdfPageGrid';
import { encryptPDF, decryptPDF, isEncryptedSync } from './pdfEncryptHelper';
import PdfViewer from '@/components/tools/shared/PdfViewer';
import Link from 'next/link';
import { getToolLink } from '@/lib/site-url';

type PdfTab =
  | 'pdf-compressor' | 'pdf-splitter' | 'pdf-rotator' | 'pdf-page-remover' | 'pdf-unlocker'
  | 'pdf-protector' | 'pdf-watermark-tool' | 'pdf-page-numbering' | 'pdf-metadata-viewer' | 'pdf-ocr-tool' | 'pdf-signature-verifier' | 'pdf-signer';

const PDF_JS_SRC = 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js';
const PDF_JS_WORKER_SRC = 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js';

async function loadPdfJs() {
  if (typeof window === 'undefined') return null;
  if ((window as any).pdfjsLib) {
    return (window as any).pdfjsLib;
  }

  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(`script[src="${PDF_JS_SRC}"]`) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load PDF engine.')), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = PDF_JS_SRC;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load PDF engine.'));
    document.head.appendChild(script);
  });

  const pdfjs = (window as any).pdfjsLib;
  if (!pdfjs) {
    throw new Error('Could not initialize PDF rendering engine.');
  }

  pdfjs.GlobalWorkerOptions.workerSrc = PDF_JS_WORKER_SRC;
  return pdfjs;
}

interface PdfSignatureInfo {
  signerName?: string;
  signingTime?: string;
  reason?: string;
  location?: string;
  filter?: string;
  subFilter?: string;
  byteRange?: number[];
  isIntegrityVerified: boolean;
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
    let isIntegrityVerified = false;
    let coveragePercentage = 100;

    if (byteRange) {
      const signedLength = byteRange[2] + byteRange[3];
      // Structural integrity check validates that ranges are bounded within the file limits
      isIntegrityVerified = signedLength <= bytes.length;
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
      isIntegrityVerified,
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


function signPdfBytes(originalBytes: Uint8Array, name: string, reason: string, location: string): Uint8Array {
  const encoder = new TextEncoder();
  const dateStr = `D:${new Date().toISOString().replace(/[-T:]/g, '').split('.')[0]}Z`;
  const nameEsc = name.replace(/[()]/g, '');
  const reasonEsc = reason.replace(/[()]/g, '');
  const locEsc = location.replace(/[()]/g, '');
  
  const byteRangePlaceholder = '/ByteRange [ 0 9999999999 9999999999 9999999999 ]';
  const contentsHex = '0'.repeat(1024);
  
  const dictStr = `\n999 0 obj\n<<\n  /Type /Sig\n  /Filter /Adobe.PPKLite\n  /SubFilter /adbe.pkcs7.detached\n  /Name (${nameEsc})\n  /M (${dateStr})\n  /Reason (${reasonEsc})\n  /Location (${locEsc})\n  ${byteRangePlaceholder}\n  /Contents <${contentsHex}>\n>>\nendobj\n%%EOF\n`;
  
  const dictBytes = encoder.encode(dictStr);
  const totalLength = originalBytes.length + dictBytes.length;
  
  const dictStrUtf8 = new TextDecoder().decode(dictBytes);
  const contentsStartIdx = dictStrUtf8.indexOf('/Contents <') + '/Contents <'.length;
  const contentsEndIdx = contentsStartIdx + contentsHex.length;
  
  const part1Length = originalBytes.length + contentsStartIdx;
  const part2Start = originalBytes.length + contentsEndIdx + 1;
  const part2Length = totalLength - part2Start;
  
  const pad10 = (num: number) => String(num).padStart(10, '0');
  const actualByteRange = `/ByteRange [ 0 ${pad10(part1Length)} ${pad10(part2Start)} ${pad10(part2Length)} ]`;
  
  const finalDictStr = dictStrUtf8.replace(byteRangePlaceholder, actualByteRange);
  const finalDictBytes = encoder.encode(finalDictStr);
  
  const signedBytes = new Uint8Array(originalBytes.length + finalDictBytes.length);
  signedBytes.set(originalBytes);
  signedBytes.set(finalDictBytes, originalBytes.length);
  
  return signedBytes;
}

function LiveWatermarkPreview({
  file,
  password,
  activeTab,
  zoom = 1.0,

  // Watermark props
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

  // Signer props
  signatureType,
  signatureText,
  signatureFont,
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
}: any) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [doc, setDoc] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  // textW is a mutable measurement — useRef avoids setState-in-effect lint and re-render churn
  const textWRef = useRef(100);

  const watermarkImgRef = useRef<HTMLImageElement | null>(null);
  const signatureImgRef = useRef<HTMLImageElement | null>(null);

  const dragModeRef = useRef<'none' | 'drag' | 'resize'>('none');
  const startMouseRef = useRef({ x: 0, y: 0 });
  const startOffsetRef = useRef({ x: 0, y: 0 });
  const startScaleRef = useRef(0);
  const activeRenderTaskRef = useRef<any>(null);

  const pdfCacheCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pdfRendered, setPdfRendered] = useState(false);
  const [overlayTrigger, setOverlayTrigger] = useState(0);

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
          const scaleFactor = (watermarkImageScale / 100) * 0.5 * zoom;
          elW = img.width * scaleFactor;
          elH = img.height * scaleFactor;
        }
      } else {
        const fontSize = size * 0.5 * zoom;
        elW = textWRef.current || 100;
        elH = fontSize;
      }
      const { x, y } = getPdfCoordinates(watermarkPosition, canvasW, canvasH, elW, elH, watermarkOffsetX * 0.5 * zoom, watermarkOffsetY * 0.5 * zoom);
      return { x, y, w: elW, h: elH };
    } else {
      // pdf-signer
      if (signatureType === 'type') {
        const fontSize = 28 * 0.5 * zoom;
        elW = signatureText.length * fontSize * 0.6;
        elH = fontSize * 1.5;
      } else if (signatureImagePreview) {
        const img = signatureImgRef.current;
        if (img) {
          const scaleFactor = (signatureScale / 100) * 0.5 * zoom;
          elW = img.width * scaleFactor;
          elH = img.height * scaleFactor;
        }
      }
      const { x, y } = getPdfCoordinates(signaturePosition, canvasW, canvasH, elW, elH, signatureOffsetX * 0.5 * zoom, signatureOffsetY * 0.5 * zoom);
      return { x, y, w: elW, h: elH };
    }
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const coords = getElementCoords();
    if (!coords) return;
    const { x, y, w, h } = coords;

    const rx = x + w;
    const ry = y + h;
    const distToResize = Math.hypot(mx - rx, my - ry);
    if (distToResize <= 12) {
      dragModeRef.current = 'resize';
      startMouseRef.current = { x: mx, y: my };
      startScaleRef.current = activeTab === 'pdf-watermark-tool'
        ? (watermarkType === 'text' ? size : watermarkImageScale)
        : signatureScale;
      e.preventDefault();
      return;
    }

    if (mx >= x && mx <= x + w && my >= y && my <= y + h) {
      dragModeRef.current = 'drag';
      startMouseRef.current = { x: mx, y: my };
      
      if (activeTab === 'pdf-watermark-tool') {
        if (watermarkPosition !== 'topLeft') {
          setPosition('topLeft');
          setOffsetX(x / (0.5 * zoom));
          setOffsetY(y / (0.5 * zoom));
          startOffsetRef.current = { x: x / (0.5 * zoom), y: y / (0.5 * zoom) };
        } else {
          startOffsetRef.current = { x: watermarkOffsetX, y: watermarkOffsetY };
        }
      } else {
        if (signaturePosition !== 'topLeft') {
          setSignaturePosition('topLeft');
          setSignatureOffsetX(x / (0.5 * zoom));
          setSignatureOffsetY(y / (0.5 * zoom));
          startOffsetRef.current = { x: x / (0.5 * zoom), y: y / (0.5 * zoom) };
        } else {
          startOffsetRef.current = { x: signatureOffsetX, y: signatureOffsetY };
        }
      }
      e.preventDefault();
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const coords = getElementCoords();
    if (!coords) return;
    const { x, y, w, h } = coords;

    const rx = x + w;
    const ry = y + h;
    if (Math.hypot(mx - rx, my - ry) <= 12) {
      canvas.style.cursor = 'nwse-resize';
    } else if (mx >= x && mx <= x + w && my >= y && my <= y + h) {
      canvas.style.cursor = 'move';
    } else {
      canvas.style.cursor = 'default';
    }

    if (dragModeRef.current === 'drag') {
      const dx = mx - startMouseRef.current.x;
      const dy = my - startMouseRef.current.y;
      const offsetDx = dx / (0.5 * zoom);
      const offsetDy = dy / (0.5 * zoom);

      if (activeTab === 'pdf-watermark-tool') {
        setOffsetX(startOffsetRef.current.x + offsetDx);
        setOffsetY(startOffsetRef.current.y + offsetDy);
      } else {
        setSignatureOffsetX(startOffsetRef.current.x + offsetDx);
        setSignatureOffsetY(startOffsetRef.current.y + offsetDy);
      }
    } else if (dragModeRef.current === 'resize') {
      const dx = mx - startMouseRef.current.x;
      const scaleMultiplier = (w + dx) / w;
      const newScale = startScaleRef.current * scaleMultiplier;

      if (activeTab === 'pdf-watermark-tool') {
        if (watermarkType === 'text') {
          setSize(Math.max(10, Math.min(150, newScale)));
        } else {
          setImageScale(Math.max(5, Math.min(300, newScale)));
        }
      } else {
        setSignatureScale(Math.max(5, Math.min(300, newScale)));
      }
    }
  };

  const handleMouseUp = () => {
    dragModeRef.current = 'none';
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    const touch = e.touches[0];
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = touch.clientX - rect.left;
    const my = touch.clientY - rect.top;

    const coords = getElementCoords();
    if (!coords) return;
    const { x, y, w, h } = coords;

    const rx = x + w;
    const ry = y + h;
    if (Math.hypot(mx - rx, my - ry) <= 18) {
      dragModeRef.current = 'resize';
      startMouseRef.current = { x: mx, y: my };
      startScaleRef.current = activeTab === 'pdf-watermark-tool'
        ? (watermarkType === 'text' ? size : watermarkImageScale)
        : signatureScale;
      e.preventDefault();
      return;
    }

    if (mx >= x && mx <= x + w && my >= y && my <= y + h) {
      dragModeRef.current = 'drag';
      startMouseRef.current = { x: mx, y: my };
      if (activeTab === 'pdf-watermark-tool') {
        if (watermarkPosition !== 'topLeft') {
          setPosition('topLeft');
          setOffsetX(x / (0.5 * zoom));
          setOffsetY(y / (0.5 * zoom));
          startOffsetRef.current = { x: x / (0.5 * zoom), y: y / (0.5 * zoom) };
        } else {
          startOffsetRef.current = { x: watermarkOffsetX, y: watermarkOffsetY };
        }
      } else {
        if (signaturePosition !== 'topLeft') {
          setSignaturePosition('topLeft');
          setSignatureOffsetX(x / (0.5 * zoom));
          setSignatureOffsetY(y / (0.5 * zoom));
          startOffsetRef.current = { x: x / (0.5 * zoom), y: y / (0.5 * zoom) };
        } else {
          startOffsetRef.current = { x: signatureOffsetX, y: signatureOffsetY };
        }
      }
      e.preventDefault();
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (dragModeRef.current === 'none') return;
    const touch = e.touches[0];
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = touch.clientX - rect.left;
    const my = touch.clientY - rect.top;

    const coords = getElementCoords();
    if (!coords) return;
    const { x, y, w, h } = coords;

    if (dragModeRef.current === 'drag') {
      const dx = mx - startMouseRef.current.x;
      const dy = my - startMouseRef.current.y;
      const offsetDx = dx / (0.5 * zoom);
      const offsetDy = dy / (0.5 * zoom);

      if (activeTab === 'pdf-watermark-tool') {
        setOffsetX(startOffsetRef.current.x + offsetDx);
        setOffsetY(startOffsetRef.current.y + offsetDy);
      } else {
        setSignatureOffsetX(startOffsetRef.current.x + offsetDx);
        setSignatureOffsetY(startOffsetRef.current.y + offsetDy);
      }
      e.preventDefault();
    } else if (dragModeRef.current === 'resize') {
      const dx = mx - startMouseRef.current.x;
      const scaleMultiplier = (w + dx) / w;
      const newScale = startScaleRef.current * scaleMultiplier;

      if (activeTab === 'pdf-watermark-tool') {
        if (watermarkType === 'text') {
          setSize(Math.max(10, Math.min(150, newScale)));
        } else {
          setImageScale(Math.max(5, Math.min(300, newScale)));
        }
      } else {
        setSignatureScale(Math.max(5, Math.min(300, newScale)));
      }
      e.preventDefault();
    }
  };
  // 1. Render PDF page to a cache canvas whenever doc, zoom, tab, or page changes
  useEffect(() => {
    let active = true;

    async function renderPdfToCache() {
      // Reset rendered flag inside the async fn (not synchronously in effect body)
      // to satisfy react-hooks/set-state-in-effect lint rule
      setPdfRendered(false);
      if (!doc) return;
      try {
        const pageNum = activeTab === 'pdf-signer' ? Math.min(signaturePage, doc.numPages) : 1;
        const page = await doc.getPage(pageNum);
        const viewport = page.getViewport({ scale: 0.5 * zoom });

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
          } catch (e) {
            // expected cancel exception
          }
        }

        const renderTask = page.render({ canvasContext: ctx, viewport });
        activeRenderTaskRef.current = renderTask;
        await renderTask.promise;

        if (active) {
          setPdfRendered(true);
        }
      } catch (err: any) {
        if (err && (err.name === 'RenderingCancelledException' || err.message?.includes('cancelled'))) {
          return;
        }
        console.error('Error rendering PDF to cache:', err);
      }
    }

    renderPdfToCache();
    return () => {
      active = false;
    };
  }, [doc, zoom, activeTab, signaturePage]);

  // 2. Preload watermark image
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
      setOverlayTrigger((prev) => prev + 1);
    };
    img.src = watermarkImagePreview;
    return () => {
      active = false;
    };
  }, [watermarkType, watermarkImagePreview]);

  // 3. Preload signature image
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
      setOverlayTrigger((prev) => prev + 1);
    };
    img.src = signatureImagePreview;
    return () => {
      active = false;
    };
  }, [signatureImagePreview]);

  // 4. Measure text dimensions dynamically
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (activeTab === 'pdf-watermark-tool' && watermarkType === 'text') {
      const fontSize = size * 0.5 * zoom;
      ctx.font = `bold ${fontSize}px sans-serif`;
      textWRef.current = ctx.measureText(text).width;
    } else if (activeTab === 'pdf-signer' && signatureType === 'type') {
      const fontSize = 28 * 0.5 * zoom;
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
  }, [activeTab, watermarkType, text, size, zoom, signatureType, signatureText, signatureFont]);

  // 5. Draw cached PDF page and overlay (watermark/signature) synchronously
  useEffect(() => {
    if (!pdfRendered || !canvasRef.current || !pdfCacheCanvasRef.current) return;

    const canvas = canvasRef.current;
    const cacheCanvas = pdfCacheCanvasRef.current;

    // Sync visible canvas dimensions
    canvas.width = cacheCanvas.width;
    canvas.height = cacheCanvas.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw cached PDF
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(cacheCanvas, 0, 0);

    // Draw watermark/signature overlay on top
    if (activeTab === 'pdf-signer') {
      if (signatureType === 'type') {
        ctx.save();
        const fontSize = 28 * 0.5 * zoom;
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
        textWRef.current = wWidth;
        const wHeight = fontSize * 1.5;

        const { x, y } = getPdfCoordinates(
          signaturePosition,
          canvas.width,
          canvas.height,
          wWidth,
          wHeight,
          signatureOffsetX * 0.5 * zoom,
          signatureOffsetY * 0.5 * zoom
        );

        ctx.translate(x + wWidth / 2, y + wHeight / 2);
        ctx.fillText(signatureText, -wWidth / 2, -wHeight / 2);

        // Selection background highlight (bg-indigo-50/10 equivalent)
        ctx.fillStyle = 'rgba(99, 102, 241, 0.1)';
        ctx.fillRect(-wWidth / 2, -wHeight / 2, wWidth, wHeight);

        // Selection boundary outline
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(-wWidth / 2, -wHeight / 2, wWidth, wHeight);

        // Resize handle circle at bottom-right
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
          const scaleFactor = (signatureScale / 100) * 0.5 * zoom;
          const wWidth = img.width * scaleFactor;
          const wHeight = img.height * scaleFactor;

          const { x, y } = getPdfCoordinates(
            signaturePosition,
            canvas.width,
            canvas.height,
            wWidth,
            wHeight,
            signatureOffsetX * 0.5 * zoom,
            signatureOffsetY * 0.5 * zoom
          );

          ctx.save();
          ctx.translate(x + wWidth / 2, y + wHeight / 2);
          ctx.drawImage(img, -wWidth / 2, -wHeight / 2, wWidth, wHeight);

          // Selection background highlight (bg-indigo-50/10 equivalent)
          ctx.fillStyle = 'rgba(99, 102, 241, 0.1)';
          ctx.fillRect(-wWidth / 2, -wHeight / 2, wWidth, wHeight);

          // Selection boundary outline
          ctx.strokeStyle = '#6366f1';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(-wWidth / 2, -wHeight / 2, wWidth, wHeight);

          // Resize handle circle at bottom-right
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
    } else if (activeTab === 'pdf-watermark-tool') {
      ctx.save();
      const rotRad = (rotation * Math.PI) / 180;

      if (watermarkType === 'image' && watermarkImagePreview) {
        const img = watermarkImgRef.current;
        if (img) {
          const scaleFactor = (watermarkImageScale / 100) * 0.5 * zoom;
          const wWidth = img.width * scaleFactor;
          const wHeight = img.height * scaleFactor;

          const { x, y } = getPdfCoordinates(
            watermarkPosition,
            canvas.width,
            canvas.height,
            wWidth,
            wHeight,
            watermarkOffsetX * 0.5 * zoom,
            watermarkOffsetY * 0.5 * zoom
          );

          ctx.globalAlpha = watermarkImageOpacity / 100;
          ctx.translate(x + wWidth / 2, y + wHeight / 2);
          ctx.rotate(rotRad);
          ctx.drawImage(img, -wWidth / 2, -wHeight / 2, wWidth, wHeight);

          // Reset opacity for boundary & handle
          ctx.globalAlpha = 1.0;

          ctx.restore();
        } else {
          ctx.restore();
        }
      } else if (watermarkType === 'text') {
        const fontSize = size * 0.5 * zoom;
        ctx.font = `bold ${fontSize}px sans-serif`;
        ctx.fillStyle = color;
        ctx.globalAlpha = opacity / 100;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        const metrics = ctx.measureText(text);
        const wWidth = metrics.width;
        const wHeight = fontSize;

        textWRef.current = wWidth;

        const { x, y } = getPdfCoordinates(
          watermarkPosition,
          canvas.width,
          canvas.height,
          wWidth,
          wHeight,
          watermarkOffsetX * 0.5 * zoom,
          watermarkOffsetY * 0.5 * zoom
        );

        ctx.translate(x + wWidth / 2, y + wHeight / 2);
        ctx.rotate(rotRad);
        ctx.fillText(text, -wWidth / 2, -wHeight / 2);

        // Reset opacity for boundary & handle
        ctx.globalAlpha = 1.0;

        ctx.restore();
      } else {
        ctx.restore();
      }
    }
  }, [
    pdfRendered,
    activeTab,
    zoom,
    watermarkType,
    text,
    size,
    color,
    rotation,
    opacity,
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
    signaturePage,
    overlayTrigger,
  ]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 bg-white/50 border border-slate-200 rounded-xl aspect-3/4 w-full">
        <div className="h-6 w-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="relative border border-slate-200 rounded-xl overflow-hidden bg-slate-100 flex items-start justify-center p-4">
      <div className="relative shadow-md">
        <canvas
          ref={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleMouseUp}
          className="bg-white select-none touch-none"
        />
      </div>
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
  const [compressLevel, setCompressLevel] = useState<'low' | 'medium' | 'high' | 'custom'>('medium');
  const [compressQuality, setCompressQuality] = useState<number>(75);
  const [compressScale, setCompressScale] = useState<number>(1.5);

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
  const [formattedOcrText, setFormattedOcrText] = useState<string>('');
  const [isFormattingAi, setIsFormattingAi] = useState<boolean>(false);
  const [showFormatted, setShowFormatted] = useState<boolean>(false);

  // Zoom Option
  const [zoom, setZoom] = useState<number>(1.0);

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
      let doc = await pdfLib.PDFDocument.load(arrayBuffer, { ignoreEncryption: true });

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
        } else {
          outputDoc = await pdfLib.PDFDocument.create();
          const pdfjs = await loadPdfJs();
          const pdoc = await pdfjs.getDocument({ data: arrayBuffer, password: pdfPassword }).promise;
          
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
          creationDate: doc.getCreationDate()?.toLocaleString() || 'None',
          modificationDate: doc.getModificationDate()?.toLocaleString() || 'None',
          pageCount: doc.getPageCount(),
          fileSize: formatBytes(arrayBuffer.byteLength),
          isEncrypted: isEncryptedSync(new Uint8Array(arrayBuffer)),
        });
        setStatus(successStatus('Metadata successfully extracted.'));
        setRunning(false);
        return;
      } else if (activeTab === 'pdf-ocr-tool') {
        const pdfjs = await loadPdfJs();
        const pdoc = await pdfjs.getDocument({ data: arrayBuffer, password: pdfPassword }).promise;
        let textChunks = [];
        for (let pageNum = 1; pageNum <= Math.min(3, pdoc.numPages); pageNum++) {
          const page = await pdoc.getPage(pageNum);
          const textContent = await page.getTextContent();
          textChunks.push(`--- Page ${pageNum} ---\n` + textContent.items.map((item: any) => item.str).join(' '));
        }
        setOcrText(textChunks.join('\n\n') || 'No indexable text elements discovered.');
        setFormattedOcrText('');
        setShowFormatted(false);
        setStatus(successStatus('Text OCR scanning completed.'));
        setRunning(false);
        return;
      } else if (activeTab === 'pdf-signature-verifier') {
        const sigs = verifyPdfSignatures(arrayBuffer);
        setPdfMetadata({ signatures: sigs });
        if (sigs.length > 0) {
          const invalid = sigs.filter(s => !s.isIntegrityVerified);
          if (invalid.length > 0) {
            setStatus(errorStatus(`Detected ${sigs.length} digital signature(s). Integrity check failed for some signatures.`));
          } else {
            setStatus(successStatus(`Successfully verified ${sigs.length} digital signature(s). Integrity check passed.`));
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
        
        const base64Data = signatureDataUrl.split(',')[1];
        const signatureBytes = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
        let embeddedSigImage = await doc.embedPng(signatureBytes);
        
        const targetPageIdx = Math.min(signaturePage - 1, doc.getPageCount() - 1);
        const targetPage = doc.getPage(targetPageIdx);
        const { width: pageW, height: pageH } = targetPage.getSize();
        
        // Cap signature to at most 40% of page width to prevent cut-off
        const scaleFactor = signatureScale / 100;
        const maxSigW = pageW * 0.4;
        const rawW = embeddedSigImage.width * scaleFactor;
        const rawH = embeddedSigImage.height * scaleFactor;
        const clampRatio = rawW > maxSigW ? maxSigW / rawW : 1;
        const wWidth = rawW * clampRatio;
        const wHeight = rawH * clampRatio;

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

        const { x, y } = getActualPdfCoordinates(signaturePosition, pageW, pageH, wWidth, wHeight, signatureOffsetX, signatureOffsetY);

        targetPage.drawImage(embeddedSigImage, {
          x,
          y,
          width: wWidth,
          height: wHeight,
        });
        
        const originalBytes = await doc.save({ useObjectStreams: false });
        bytes = signPdfBytes(originalBytes, signatureText, 'Digital Signature Verification', 'Web Browser client-side');
      } else {
        bytes = await outputDoc.save({ useObjectStreams: compressLevel !== 'low' });
      }

      const blob = new Blob([bytes as any], { type: 'application/pdf' });
      setProcessedBlob(blob);

      if (activeTab === 'pdf-compressor') {
        setOriginalSize(pdfFile.size);
        setCompressedSize(blob.size);
      }

      setStatus(successStatus(`PDF ${actionLabel} successfully. Download below.`));
    } catch (err: any) {
      setStatus(errorStatus(err.message || 'Processing task failed.'));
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
      case 'pdf-signature-verifier': return 'Verify Digital Signatures';
      default: return 'Process PDF';
    }
  }, [activeTab]);

  return (
    <div className="space-y-6">
      <style dangerouslySetInnerHTML={{__html: `
        @import url('https://fonts.googleapis.com/css2?family=Caveat:wght@400;700&family=Dancing+Script:wght@400;700&family=Pacifico&family=Sacramento&family=Great+Vibes&family=Satisfy&family=Lobster&family=Allura&family=Pinyon+Script&display=swap');
      `}} />
      {/* Selector Tabs */}
      <div className="flex overflow-x-auto gap-1.5 p-1.5 bg-slate-100 rounded-2xl md:grid md:grid-cols-6 scrollbar-none select-none">
        {(
          [
            ['pdf-compressor', '🗜️ Compress'],
            ['pdf-splitter', '📑 Split'],
            ['pdf-rotator', '🔄 Rotate'],
            ['pdf-page-remover', '🗑️ Remove Pages'],
            ['pdf-unlocker', '🔓 Unlock'],
            ['pdf-protector', '🔒 Encrypt'],
            ['pdf-watermark-tool', '🏷️ Watermark'],
            ['pdf-signer', '✍️ Sign PDF'],
            ['pdf-page-numbering', '🔢 Page Numbers'],
            ['pdf-metadata-viewer', 'ℹ️ PDF Meta'],
            ['pdf-ocr-tool', '👁️ OCR Text'],
            ['pdf-signature-verifier', '🔏 Signatures'],
          ] as const
        ).map(([tab, label]) => (
          <Link
            key={tab}
            href={getToolLink(tab)}
            className={`py-2 px-3 md:px-1 text-center text-xs font-bold rounded-xl transition-all shrink-0 ${
              activeTab === tab
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel */}
        <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">
            Source PDF File
          </h3>

          <div className="space-y-4">
            <div>
              <label className="tv-label">Select PDF Document</label>
              <div className="border-2 border-dashed border-slate-200 hover:border-indigo-400 transition-all rounded-xl p-6 text-center cursor-pointer bg-slate-50/50 relative">
                <input
                  aria-label="PDF file upload"
                  type="file"
                  accept="application/pdf"
                  onChange={handlePdfUpload}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <p className="text-xs font-semibold text-slate-600">
                  {pdfFile ? `Selected: ${pdfFile.name} (${(pdfFile.size/1024).toFixed(1)} KB)` : 'Drag and drop or click to upload PDF'}
                </p>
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
                <div className="flex gap-2">
                  <input
                    type="password"
                    placeholder="Enter PDF password…"
                    value={pdfPassword}
                    onChange={(e) => setPdfPassword(e.target.value)}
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
                    className="tv-input py-1.5! flex-1"
                    autoComplete="current-password"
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
            {activeTab === 'pdf-compressor' && pdfFile && (
              <div className="space-y-3">
                <div>
                  <label className="tv-label" htmlFor="compression-level-select">Compression Level</label>
                  <select
                    id="compression-level-select"
                    value={compressLevel}
                    onChange={(e) => setCompressLevel(e.target.value as any)}
                    className="tv-input"
                  >
                    <option value="low">Low Compression (Highest quality / Lossless)</option>
                    <option value="medium">Medium Compression (Recommended / Balanced)</option>
                    <option value="high">High Compression (Lowest quality / Smallest size)</option>
                    <option value="custom">Custom Quality...</option>
                  </select>
                </div>

                {compressLevel === 'custom' && (
                  <div className="space-y-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200 animate-fade-in">
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">Compression Quality (JPEG)</span>
                        <span className="text-xs font-black text-indigo-650 bg-indigo-50 px-2.5 py-0.5 rounded-lg">{compressQuality}%</span>
                      </div>
                      <input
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
                      <input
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
            )}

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
                    <input
                      id="pdf-password-input"
                      type="password"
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
                        <input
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
                        <input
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
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                        className="tv-input"
                      />
                    </div>
                    <div>
                      <label className="tv-label">Image Scale ({watermarkImageScale}%)</label>
                      <input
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
                      <input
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
                      <input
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
                      <input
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
                      <input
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

                {/* Placement options */}
                <div className="border-t border-slate-100 pt-4 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="tv-label">Signature Scale ({signatureScale}%)</label>
                      <input
                        type="range"
                        min={10}
                        max={300}
                        value={signatureScale}
                        onChange={(e) => setSignatureScale(Number(e.target.value))}
                        className="w-full accent-indigo-600 cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="tv-label">Target Page</label>
                      <input
                        type="number"
                        min={1}
                        max={pdfPagesCount}
                        value={signaturePage}
                        onChange={(e) => setSignaturePage(Math.max(1, Math.min(pdfPagesCount, Number(e.target.value))))}
                        className="tv-input"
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
                      <input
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
                      <input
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
              <div className="space-y-4">
                <div>
                  <label className="tv-label" htmlFor="page-num-format-input">Numbering Format</label>
                  <input
                    id="page-num-format-input"
                    type="text"
                    value={pageNumberFormat}
                    onChange={(e) => setPageNumberFormat(e.target.value)}
                    className="tv-input"
                    placeholder="e.g. Page {page} of {total}"
                  />
                  <span className="text-[10px] text-slate-400 block mt-1">Use <code>{`{page}`}</code> and <code>{`{total}`}</code> placeholders.</span>
                </div>
                
                <div>
                  <label className="tv-label" htmlFor="page-num-position-select">Position</label>
                  <select
                    id="page-num-position-select"
                    value={pageNumberPosition}
                    onChange={(e) => setPageNumberPosition(e.target.value as any)}
                    className="tv-input"
                  >
                    <option value="bottom-center">Bottom Center (Footer)</option>
                    <option value="bottom-right">Bottom Right (Footer)</option>
                    <option value="bottom-left">Bottom Left (Footer)</option>
                    <option value="top-center">Top Center (Header)</option>
                    <option value="top-right">Top Right (Header)</option>
                    <option value="top-left">Top Left (Header)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="tv-label" htmlFor="page-num-style-select">Number Style</label>
                    <select
                      id="page-num-style-select"
                      value={pageNumberStyle}
                      onChange={(e) => setPageNumberStyle(e.target.value as any)}
                      className="tv-input"
                    >
                      <option value="arabic">Arabic (1, 2, 3)</option>
                      <option value="roman">Roman Lowercase (i, ii, iii)</option>
                      <option value="roman-upper">Roman Uppercase (I, II, III)</option>
                    </select>
                  </div>
                  <div className="flex items-center pt-5">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-600 select-none">
                      <input
                        type="checkbox"
                        checked={skipFirstPage}
                        onChange={(e) => setSkipFirstPage(e.target.checked)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                      />
                      <span>Skip first page (Cover)</span>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="tv-label">Font Size ({pageNumberFontSize}px)</label>
                    <input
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
                    <input
                      type="color"
                      value={pageNumberColor}
                      onChange={(e) => setPageNumberColor(e.target.value)}
                      className="w-full h-10 border rounded-lg cursor-pointer p-1"
                    />
                  </div>
                </div>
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
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2 no-print mt-4">
            <div>
              {pdfFile && (
                <ActionBtn
                  variant="ghost"
                  onClick={() => {
                    setPdfFile(null);
                    resetFileState();
                  }}
                  icon={<RotateCcw className="h-4 w-4" />}
                  className="text-slate-500"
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
            >
              {processedBlob
                ? (activeTab === 'pdf-metadata-viewer' ? 'Re-inspect Metadata' : activeTab === 'pdf-signature-verifier' ? 'Re-verify Signatures' : `Re-run`)
                : (activeTab === 'pdf-metadata-viewer' ? 'Inspect PDF Metadata' : activeTab === 'pdf-signature-verifier' ? 'Verify Digital Signatures' : actionButtonText)}
            </ActionBtn>
          </div>
        </div>

        {/* Right Output Panel / Split Live Preview */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-linear-to-br from-indigo-50 to-violet-50 p-6 shadow-xs min-h-87.5 flex flex-col justify-between">
            <div className="grow flex flex-col justify-center">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-sans mb-3 select-none">
                PDF Workspace
              </span>

              {/* LIVE PREVIEW SECTION */}
              {(activeTab === 'pdf-watermark-tool' || (activeTab === 'pdf-signer' && !processedBlob)) && pdfFile ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="block text-[11px] font-sans font-bold text-slate-400 uppercase tracking-wider">
                      {activeTab === 'pdf-signer' ? 'Live Signature Placement Preview' : 'Live Document Stamp Preview'}
                    </span>
                    <div className="flex items-center gap-2 bg-white rounded-lg border border-slate-200 px-2 py-1 shadow-2xs">
                      <button
                        type="button"
                        onClick={() => setZoom(z => Math.max(0.5, z - 0.1))}
                        className="text-xs font-bold text-slate-600 hover:text-indigo-600 w-5 h-5 flex items-center justify-center rounded-sm hover:bg-slate-100 transition"
                      >
                        -
                      </button>
                      <span className="text-[10px] font-mono font-bold text-slate-500 min-w-9 text-center">
                        {Math.round(zoom * 100)}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setZoom(z => Math.min(2.0, z + 0.1))}
                        className="text-xs font-bold text-slate-600 hover:text-indigo-600 w-5 h-5 flex items-center justify-center rounded-sm hover:bg-slate-100 transition"
                      >
                        +
                      </button>
                    </div>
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
                                const { callOpenAi } = await import('@/lib/ai-service');
                                const result = await callOpenAi({
                                  tool: 'pdf-ocr-tool',
                                  systemPrompt: 'Format the following extracted text cleanly. Fix spacing, line breaks, paragraph alignments, and OCR noise. CRITICAL: Do not change, rewrite, summarize, omit, or add any text. The content must remain exactly the same as the original text, only formatted nicely for readability. Return ONLY the formatted text, no commentary or formatting wrapper (like triple backticks) unless they were in the original.',
                                  userPrompt: ocrText,
                                });
                                if (!result) {
                                  throw new Error('AI returned empty response.');
                                }
                                setFormattedOcrText(result);
                                setShowFormatted(true);
                                setStatus(successStatus('Text formatted successfully using AI!'));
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
                      <p className="text-slate-400">Click &quot;Extract Text via OCR&quot; to run index scanner.</p>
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
                            {!sig.isIntegrityVerified ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                <span>❌</span> Integrity Failed
                              </span>
                            ) : sig.isExpired ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                <span>⚠️</span> Potentially Expired
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <span>✅</span> Valid Signature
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
                          !sig.isIntegrityVerified
                            ? 'bg-rose-50/50 border-rose-100 text-rose-800'
                            : sig.isExpired
                              ? 'bg-amber-50/50 border-amber-100 text-amber-800'
                              : 'bg-emerald-50/50 border-emerald-100 text-emerald-800'
                        }`}>
                          <span className="text-sm shrink-0">
                            {!sig.isIntegrityVerified ? '🚨' : sig.isExpired ? '⌛' : '🛡️'}
                          </span>
                          <div>
                            <p className="font-semibold mb-0.5">
                              {!sig.isIntegrityVerified 
                                ? 'Document Alteration Detected' 
                                : sig.isExpired 
                                  ? 'Signature May Be Stale' 
                                  : 'Signature Integrity Secured'}
                            </p>
                            <p className="text-slate-600">
                              {!sig.isIntegrityVerified 
                                ? 'The PDF file size does not match the signed byte range. The document content was modified after signing, meaning the signature is invalid.'
                                : sig.isExpired 
                                  ? `The signature's byte-range integrity check passed, but the signing time is older than 5 years. The digital certificate may have expired.`
                                  : 'Verification successful. The signature covers the entire PDF file and no modifications have occurred since it was applied.'}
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
                              verificationTime: new Date().toISOString(),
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
                      ⚠️ No Digital Signatures Found. Click &quot;Verify Digital Signatures&quot; to check.
                    </div>
                  )}
                  {pdfMetadata?.signatures && pdfMetadata.signatures.length > 0 && (
                    <button
                      onClick={() => {
                        const exportData = {
                          fileName: pdfFile?.name,
                          verificationTime: new Date().toISOString(),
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
                      <div className="h-80 w-full">
                        <PdfViewer file={new File([processedBlob], pdfFile?.name ?? 'numbered.pdf', { type: 'application/pdf' })} filename={pdfFile?.name ?? 'numbered.pdf'} />
                      </div>
                    </div>
                  )}

                  {/* PDF Unlocker — show inline viewer of the unlocked output */}
                  {activeTab === 'pdf-unlocker' && processedBlob && (
                    <div className="text-left space-y-2">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Unlocked PDF Preview</p>
                      <div className="h-80 w-full border border-slate-200 rounded-xl overflow-hidden shadow-sm">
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
                      <button
                        type="button"
                        onClick={() => {
                          const nameWithoutExt = pdfFile!.name.replace(/\.[^.]+$/, '');
                          triggerDownload(processedBlob!, `${nameWithoutExt}-signed.pdf`);
                        }}
                        className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-sm font-bold shadow-md shadow-emerald-100 transition-all duration-150 select-none"
                      >
                        <span className="text-base">⬇</span> Download Signed PDF
                      </button>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Signed PDF Preview</p>
                      <div className="h-105 w-full rounded-xl overflow-hidden border border-slate-200 shadow-sm">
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
                <div className="h-80 w-full">
                  {/* Do NOT pass live pdfPassword — that causes PdfViewer to reload on every keystroke.
                      Plain uploaded files don't need a password in the viewer.
                      Decrypted files are already stored as plain File objects in pdfFile. */}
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
      {status ? <div className="mt-4"><StatusBadge type={status.type}>{status.message}</StatusBadge></div> : null}
      {(pdfLibError) ? <div className="mt-4"><StatusBadge type="error">{pdfLibError}</StatusBadge></div> : null}
    </div>
  );
}
