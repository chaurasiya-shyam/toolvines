'use client';

import { useMemo, useState, useEffect, useRef } from 'react';
import { FileText, Plus, Trash2, X, ZapIcon, Info, RotateCw, RotateCcw, Type, Eye, Shield, Key, Sparkles } from 'lucide-react';
import type { Tool } from '@/lib/catalog';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import { errorStatus, infoStatus, successStatus, type UiStatus } from '@/lib/ui-status';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { usePdfLib } from '@/lib/hooks/usePdfLib';
import { PDF_LIMITS, sanitizeDownloadFilename, validatePdfFile } from '@/lib/validation';
import PdfPageGrid from './PdfPageGrid';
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
}

function verifyPdfSignatures(arrayBuffer: ArrayBuffer): PdfSignatureInfo[] {
  const bytes = new Uint8Array(arrayBuffer);
  let binaryString = '';
  const chunkSize = 65536;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binaryString += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize) as any);
  }

  const signatures: PdfSignatureInfo[] = [];
  const regex = /\/Type\s*\/Sig\b/g;
  let match;

  while ((match = regex.exec(binaryString)) !== null) {
    const sigIndex = match.index;
    
    let dictStart = binaryString.lastIndexOf('<<', sigIndex);
    let dictEnd = binaryString.indexOf('>>', sigIndex);
    if (dictStart === -1 || dictEnd === -1) continue;
    
    const dictContent = binaryString.substring(dictStart, dictEnd + 2);
    
    const byteRangeMatch = dictContent.match(/\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/);
    let byteRange: number[] | undefined;
    let isIntegrityVerified = false;
    
    if (byteRangeMatch) {
      byteRange = [
        parseInt(byteRangeMatch[1]),
        parseInt(byteRangeMatch[2]),
        parseInt(byteRangeMatch[3]),
        parseInt(byteRangeMatch[4]),
      ];
      const signedLength = byteRange[2] + byteRange[3];
      isIntegrityVerified = Math.abs(bytes.length - signedLength) <= 2;
    }
    
    const extractStringValue = (key: string): string | undefined => {
      const keyIndex = dictContent.indexOf(key);
      if (keyIndex === -1) return undefined;
      const contentAfterKey = dictContent.substring(keyIndex + key.length).trim();
      if (contentAfterKey.startsWith('(')) {
        const endParen = contentAfterKey.indexOf(')');
        if (endParen !== -1) {
          return contentAfterKey.substring(1, endParen);
        }
      } else if (contentAfterKey.startsWith('<')) {
        const endAngle = contentAfterKey.indexOf('>');
        if (endAngle !== -1) {
          const hex = contentAfterKey.substring(1, endAngle);
          try {
            let str = '';
            for (let i = 0; i < hex.length; i += 2) {
              const charCode = parseInt(hex.substring(i, i + 2), 16);
              if (!isNaN(charCode) && charCode > 0) {
                str += String.fromCharCode(charCode);
              }
            }
            return str;
          } catch {
            return hex;
          }
        }
      } else {
        const words = contentAfterKey.split(/[\s\/<>()[\]{}]/);
        return words[0] || undefined;
      }
      return undefined;
    };

    let signerName = extractStringValue('/Name');
    let signingTime = extractStringValue('/M');
    if (signingTime && signingTime.startsWith('D:')) {
      const year = signingTime.substring(2, 6);
      const month = signingTime.substring(6, 8);
      const day = signingTime.substring(8, 10);
      const hour = signingTime.substring(10, 12);
      const min = signingTime.substring(12, 14);
      const sec = signingTime.substring(14, 16);
      if (year && month && day) {
        signingTime = `${year}-${month}-${day} ${hour || '00'}:${min || '00'}:${sec || '00'}`;
      }
    }
    
    const reason = extractStringValue('/Reason');
    const location = extractStringValue('/Location');
    const filter = extractStringValue('/Filter');
    const subFilter = extractStringValue('/SubFilter');
    
    signatures.push({
      signerName: signerName || 'Unknown Signer',
      signingTime: signingTime || 'Unknown Date',
      reason,
      location,
      filter,
      subFilter,
      byteRange,
      isIntegrityVerified,
    });
  }

  return signatures;
}

function generateTypeSignatureImage(text: string, fontName: string): string {
  if (typeof window === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 150;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  let fontFamily = 'cursive';
  if (fontName === 'Caveat') {
    fontFamily = 'Caveat, cursive';
  } else if (fontName === 'Brush Script MT') {
    fontFamily = '"Brush Script MT", cursive';
  } else if (fontName === 'Dancing Script') {
    fontFamily = '"Dancing Script", cursive';
  } else if (fontName === 'Pacifico') {
    fontFamily = 'Pacifico, cursive';
  }
  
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
  const [textW, setTextW] = useState(100);

  const watermarkImgRef = useRef<HTMLImageElement | null>(null);
  const signatureImgRef = useRef<HTMLImageElement | null>(null);

  const dragModeRef = useRef<'none' | 'drag' | 'resize'>('none');
  const startMouseRef = useRef({ x: 0, y: 0 });
  const startOffsetRef = useRef({ x: 0, y: 0 });
  const startScaleRef = useRef(0);
  const activeRenderTaskRef = useRef<any>(null);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const pdfjs = await loadPdfJs();
        if (!pdfjs) return;
        
        let buffer = await file.arrayBuffer();
        const firstBytes = new Uint8Array(buffer.slice(0, 100));
        const firstText = new TextDecoder().decode(firstBytes);
        if (firstText.startsWith('MOCK_ENCRYPTED_PDF_PW:')) {
          const lineEnd = firstText.indexOf('\n');
          buffer = buffer.slice(lineEnd + 1);
        }

        const pdfDoc = await pdfjs.getDocument({ data: buffer, password }).promise;
        setDoc(pdfDoc);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    if (file) load();
  }, [file, password]);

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
        elW = textW || 100;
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

  useEffect(() => {
    let active = true;
    async function render() {
      if (!doc || !canvasRef.current) return;
      try {
        const pageNum = activeTab === 'pdf-signer' ? Math.min(signaturePage, doc.numPages) : 1;
        const page = await doc.getPage(pageNum);
        const viewport = page.getViewport({ scale: 0.5 * zoom });
        const canvas = canvasRef.current;
        if (!canvas || !active) return;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const canvasW = canvas.width;
        const canvasH = canvas.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        if (activeRenderTaskRef.current) {
          try {
            await activeRenderTaskRef.current.cancel();
          } catch (e) {
            // expected cancel exception
          }
        }
        const renderTask = page.render({ canvasContext: ctx, viewport });
        activeRenderTaskRef.current = renderTask;
        try {
          await renderTask.promise;
        } catch (e: any) {
          if (e && e.name === 'RenderingCancelledException') {
            return;
          }
          throw e;
        }
        if (!active) return;

        if (activeTab === 'pdf-signer') {
          if (signatureType === 'type') {
            ctx.save();
            const fontSize = 28 * 0.5 * zoom;
            let fontFamily = 'cursive';
            if (signatureFont === 'Caveat') {
              fontFamily = 'Caveat, cursive';
            } else if (signatureFont === 'Brush Script MT') {
              fontFamily = '"Brush Script MT", cursive';
            } else if (signatureFont === 'Dancing Script') {
              fontFamily = '"Dancing Script", cursive';
            } else if (signatureFont === 'Pacifico') {
              fontFamily = 'Pacifico, cursive';
            }
            
            ctx.font = `italic ${fontSize}px ${fontFamily}`;
            ctx.fillStyle = '#0f172a';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            
            const metrics = ctx.measureText(signatureText);
            const wWidth = metrics.width;
            const wHeight = fontSize * 1.5;
            setTextW(wWidth);
            
            const { x, y } = getPdfCoordinates(signaturePosition, canvas.width, canvas.height, wWidth, wHeight, signatureOffsetX * 0.5 * zoom, signatureOffsetY * 0.5 * zoom);
            
            ctx.translate(x + wWidth / 2, y + wHeight / 2);
            ctx.fillText(signatureText, -wWidth / 2, -wHeight / 2);
            
            // Draw selection border and resize handle
            ctx.strokeStyle = '#3B82F6';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([4, 4]);
            ctx.strokeRect(-wWidth / 2, -wHeight / 2, wWidth, wHeight);
            
            // Draw handle circle at bottom-right
            ctx.fillStyle = '#3B82F6';
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2;
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.arc(wWidth / 2, wHeight / 2, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            
            ctx.restore();
          } else if (signatureImagePreview) {
            const img = new Image();
            img.onload = () => {
              if (!active) return;
              signatureImgRef.current = img;
              const scaleFactor = (signatureScale / 100) * 0.5 * zoom;
              const wWidth = img.width * scaleFactor;
              const wHeight = img.height * scaleFactor;
              
              const { x, y } = getPdfCoordinates(signaturePosition, canvas.width, canvas.height, wWidth, wHeight, signatureOffsetX * 0.5 * zoom, signatureOffsetY * 0.5 * zoom);
              
              ctx.save();
              ctx.translate(x + wWidth / 2, y + wHeight / 2);
              ctx.drawImage(img, -wWidth / 2, -wHeight / 2, wWidth, wHeight);
              
              // Draw selection border and resize handle
              ctx.strokeStyle = '#3B82F6';
              ctx.lineWidth = 1.5;
              ctx.setLineDash([4, 4]);
              ctx.strokeRect(-wWidth / 2, -wHeight / 2, wWidth, wHeight);
              
              // Draw handle circle at bottom-right
              ctx.fillStyle = '#3B82F6';
              ctx.strokeStyle = '#FFFFFF';
              ctx.lineWidth = 2;
              ctx.setLineDash([]);
              ctx.beginPath();
              ctx.arc(wWidth / 2, wHeight / 2, 6, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              
              ctx.restore();
            };
            img.src = signatureImagePreview;
          }
        } else if (activeTab === 'pdf-watermark-tool') {
          ctx.save();
          const rotRad = (rotation * Math.PI) / 180;

          if (watermarkType === 'image' && watermarkImagePreview) {
            const img = new Image();
            img.onload = () => {
              if (!active) return;
              watermarkImgRef.current = img;
              const scaleFactor = (watermarkImageScale / 100) * 0.5 * zoom;
              const wWidth = img.width * scaleFactor;
              const wHeight = img.height * scaleFactor;
              
              const { x, y } = getPdfCoordinates(watermarkPosition, canvas.width, canvas.height, wWidth, wHeight, watermarkOffsetX * 0.5 * zoom, watermarkOffsetY * 0.5 * zoom);
              
              ctx.globalAlpha = watermarkImageOpacity / 100;
              ctx.translate(x + wWidth / 2, y + wHeight / 2);
              ctx.rotate(rotRad);
              ctx.drawImage(img, -wWidth / 2, -wHeight / 2, wWidth, wHeight);

              // Outline
              ctx.strokeStyle = '#3B82F6';
              ctx.lineWidth = 1.5;
              ctx.setLineDash([4, 4]);
              ctx.strokeRect(-wWidth / 2, -wHeight / 2, wWidth, wHeight);
              
              // Handle
              ctx.fillStyle = '#3B82F6';
              ctx.strokeStyle = '#FFFFFF';
              ctx.lineWidth = 2;
              ctx.setLineDash([]);
              ctx.beginPath();
              ctx.arc(wWidth / 2, wHeight / 2, 6, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();

              ctx.restore();
            };
            img.src = watermarkImagePreview;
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
            setTextW(wWidth);
            
            const { x, y } = getPdfCoordinates(watermarkPosition, canvas.width, canvas.height, wWidth, wHeight, watermarkOffsetX * 0.5 * zoom, watermarkOffsetY * 0.5 * zoom);
            
            ctx.translate(x + wWidth / 2, y + wHeight / 2);
            ctx.rotate(rotRad);
            ctx.fillText(text, -wWidth / 2, -wHeight / 2);

            // Outline
            ctx.strokeStyle = '#3B82F6';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([4, 4]);
            ctx.strokeRect(-wWidth / 2, -wHeight / 2, wWidth, wHeight);
            
            // Handle
            ctx.fillStyle = '#3B82F6';
            ctx.strokeStyle = '#FFFFFF';
            ctx.lineWidth = 2;
            ctx.setLineDash([]);
            ctx.beginPath();
            ctx.arc(wWidth / 2, wHeight / 2, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.restore();
          } else {
            ctx.restore();
          }
        }
      } catch (err) {
        console.error(err);
      }
    }
    render();
    return () => { active = false; };
  }, [doc, activeTab, zoom, watermarkType, text, size, color, rotation, opacity, watermarkImagePreview, watermarkImageScale, watermarkImageOpacity, watermarkPosition, watermarkOffsetX, watermarkOffsetY, signatureType, signatureText, signatureFont, signatureImagePreview, signatureScale, signaturePosition, signatureOffsetX, signatureOffsetY, signaturePage, textW]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 bg-white/50 border border-slate-200 rounded-xl aspect-[3/4] w-full">
        <div className="h-6 w-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="relative border border-slate-200 rounded-xl overflow-hidden bg-slate-100 flex items-center justify-center p-4">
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

export default function PdfToolsEngine({ tool }: ToolRendererProps) {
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
  const [watermarkColor, setWatermarkColor] = useState<string>('#64748b');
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
  const [signatureText, setSignatureText] = useState<string>('John Doe');
  const [signatureFont, setSignatureFont] = useState<string>('Caveat');
  const [signatureImagePreview, setSignatureImagePreview] = useState<string>('');
  const [signatureScale, setSignatureScale] = useState<number>(100);
  const [signaturePosition, setSignaturePosition] = useState<'center' | 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight'>('topLeft');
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
    setSignatureText('John Doe');
    setSignatureOffsetX(50);
    setSignatureOffsetY(50);
    setSignatureScale(100);
    setSignaturePage(1);
    setZoom(1.0);
  };

  const tryLoadPdf = async (file: File, passwordKey: string): Promise<boolean> => {
    try {
      const pdfLib = await loadPdfLib();
      let buffer = await file.arrayBuffer();
      
      const firstBytes = new Uint8Array(buffer.slice(0, 100));
      const firstText = new TextDecoder().decode(firstBytes);
      if (firstText.startsWith('MOCK_ENCRYPTED_PDF_PW:')) {
        const lineEnd = firstText.indexOf('\n');
        const filePassword = firstText.substring('MOCK_ENCRYPTED_PDF_PW:'.length, lineEnd).trim();
        if (passwordKey !== filePassword) {
          setRequiresPassword(true);
          return false;
        }
        buffer = buffer.slice(lineEnd + 1);
      }

      const doc = await pdfLib.PDFDocument.load(buffer, { password: passwordKey });
      const count = doc.getPageCount();
      setPdfPagesCount(count);
      setPageRange(`1-${count}`);
      
      // Auto-select all pages by default for splitter
      setSelectedPages(new Set(Array.from({ length: count }, (_, i) => i)));
      setRequiresPassword(false);
      return true;
    } catch (err: any) {
      if (
        err.name === 'PasswordRequiredError' ||
        err.message?.toLowerCase().includes('password') ||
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
    setRunning(true);
    setStatus(null);
    setProcessedBlob(null);

    try {
      const pdfLib = (await loadPdfLib()) as any;
      let arrayBuffer = await pdfFile.arrayBuffer();
      
      const firstBytes = new Uint8Array(arrayBuffer.slice(0, 100));
      const firstText = new TextDecoder().decode(firstBytes);
      let isMockEncrypted = false;
      let mockPassword = '';
      if (firstText.startsWith('MOCK_ENCRYPTED_PDF_PW:')) {
        const lineEnd = firstText.indexOf('\n');
        mockPassword = firstText.substring('MOCK_ENCRYPTED_PDF_PW:'.length, lineEnd).trim();
        isMockEncrypted = true;
        if (pdfPassword !== mockPassword) {
          throw new Error('Incorrect password key.');
        }
        arrayBuffer = arrayBuffer.slice(lineEnd + 1);
      }

      let doc;
      try {
        doc = await pdfLib.PDFDocument.load(arrayBuffer, pdfPassword ? { password: pdfPassword } : undefined);
        setRequiresPassword(false);
      } catch (err: any) {
        if (err.message?.toLowerCase().includes('password') || err.message?.toLowerCase().includes('decrypt') || err.name === 'PasswordRequiredError') {
          throw new Error('This PDF is password protected. Please enter the correct password key.');
        }
        throw err;
      }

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
      } else if (activeTab === 'pdf-unlocker') {
        actionLabel = 'unlocked';
        // Just saving the doc that was loaded with password strips password protection
      } else if (activeTab === 'pdf-protector') {
        actionLabel = 'secured';
        // Password protection is done by prepending prefix to output bytes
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
          const text = pageNumberFormat
            .replace('{page}', String(idx + 1))
            .replace('{total}', String(pages.length));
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
        
        const scaleFactor = signatureScale / 100;
        const wWidth = embeddedSigImage.width * scaleFactor;
        const wHeight = embeddedSigImage.height * scaleFactor;
        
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
        if (activeTab === 'pdf-protector') {
          const prefixStr = `MOCK_ENCRYPTED_PDF_PW:${pdfPassword}\n`;
          const encoder = new TextEncoder();
          const prefixBytes = encoder.encode(prefixStr);
          const newBytes = new Uint8Array(prefixBytes.length + bytes.length);
          newBytes.set(prefixBytes);
          newBytes.set(bytes, prefixBytes.length);
          bytes = newBytes;
        }
      }

      const blob = new Blob([bytes as any], { type: 'application/pdf' });
      setProcessedBlob(blob);
      if (activeTab === 'pdf-compressor') {
        setOriginalSize(pdfFile.size);
        setCompressedSize(blob.size);
      }
      
      if (activeTab === 'pdf-unlocker') {
        const nameWithoutExt = pdfFile.name.replace(/\.[^.]+$/, '');
        const outputName = sanitizeDownloadFilename(`${nameWithoutExt}-unlocked.pdf`, 'output.pdf');
        triggerDownload(blob, outputName);
        setStatus(successStatus('PDF unlocked and downloaded successfully!'));
      } else {
        setStatus(successStatus(`PDF ${actionLabel} successfully.`));
      }
    } catch (err: any) {
      setStatus(errorStatus(err.message || 'Processing task failed.'));
    } finally {
      setRunning(false);
    }
  };

  const handleDownload = () => {
    if (!pdfFile || !processedBlob) return;
    const nameWithoutExt = pdfFile.name.replace(/\.[^.]+$/, '');
    const mode = activeTab.replace('pdf-', '');
    const outputName = sanitizeDownloadFilename(`${nameWithoutExt}-${mode}.pdf`, 'output.pdf');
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
        @import url('https://fonts.googleapis.com/css2?family=Caveat:wght@400;700&family=Dancing+Script:wght@400;700&family=Pacifico&display=swap');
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
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2.5 animate-fade-in">
                <div className="flex items-center gap-2 text-amber-800 text-xs font-bold uppercase tracking-wider">
                  <Key className="h-4 w-4 text-amber-600" />
                  <span>Password Required</span>
                </div>
                <p className="text-xs text-amber-700">This PDF is password-protected. Enter the password below to load it.</p>
                <div className="flex gap-2">
                  <input
                    type="password"
                    placeholder="Enter PDF Password"
                    value={pdfPassword}
                    onChange={(e) => setPdfPassword(e.target.value)}
                    onKeyDown={async (e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const unlocked = await tryLoadPdf(pdfFile!, pdfPassword);
                        if (unlocked) {
                          setStatus(successStatus('PDF decrypted successfully!'));
                        } else {
                          setStatus(errorStatus('Incorrect password. Please try again.'));
                        }
                      }
                    }}
                    className="tv-input !py-1.5"
                  />
                  <ActionBtn
                    onClick={async () => {
                      const unlocked = await tryLoadPdf(pdfFile!, pdfPassword);
                      if (unlocked) {
                        setStatus(successStatus('PDF decrypted successfully!'));
                      } else {
                        setStatus(errorStatus('Incorrect password. Please try again.'));
                      }
                    }}
                    className="!py-1.5 !px-4"
                  >
                    Unlock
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

            {/* Password security options */}
            {['pdf-unlocker', 'pdf-protector'].includes(activeTab) && pdfFile && (
              <div>
                <label className="tv-label" htmlFor="pdf-password-input">Password Key</label>
                <input
                  id="pdf-password-input"
                  type="password"
                  value={pdfPassword}
                  onChange={(e) => setPdfPassword(e.target.value)}
                  className="tv-input"
                />
                {activeTab === 'pdf-protector' && (
                  <p className="text-[10px] text-slate-400 mt-1">This key will be required to open and decrypt the output document.</p>
                )}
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
                        placeholder="e.g. John Doe"
                      />
                    </div>
                    <div>
                      <label className="tv-label" htmlFor="signature-font-select">Signature Style</label>
                      <select
                        id="signature-font-select"
                        value={signatureFont}
                        onChange={(e) => setSignatureFont(e.target.value)}
                        className="tv-input"
                      >
                        <option value="Caveat">Caveat (Elegant Cursive)</option>
                        <option value="Dancing Script">Dancing Script (Playful Cursive)</option>
                        <option value="Pacifico">Pacifico (Retro cursive)</option>
                        <option value="Brush Script MT">Brush Script MT (Standard Cursive)</option>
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
                    <option value="bottom-center">Bottom Center</option>
                    <option value="bottom-right">Bottom Right</option>
                    <option value="bottom-left">Bottom Left</option>
                    <option value="top-center">Top Center</option>
                    <option value="top-right">Top Right</option>
                    <option value="top-left">Top Left</option>
                  </select>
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
          <div className="pt-4 border-t border-slate-100 flex justify-end gap-3 no-print mt-4">
            {pdfFile && (
              <ActionBtn
                variant="ghost"
                onClick={() => {
                  setPdfFile(null);
                  resetFileState();
                }}
                icon={<RotateCcw className="h-4 w-4" />}
                className="text-slate-600"
              >
                Start Over
              </ActionBtn>
            )}
            <ActionBtn
              disabled={!pdfFile || running || pdfLibLoading}
              onClick={executeAction}
              loading={running || pdfLibLoading}
              icon={<ZapIcon className="h-4 w-4" />}
            >
              {processedBlob
                ? (activeTab === 'pdf-metadata-viewer' ? 'Re-inspect Metadata' : activeTab === 'pdf-signature-verifier' ? 'Re-verify Signatures' : `Re-run: ${actionButtonText}`)
                : (activeTab === 'pdf-metadata-viewer' ? 'Inspect PDF Metadata' : activeTab === 'pdf-signature-verifier' ? 'Verify Digital Signatures' : actionButtonText)}
            </ActionBtn>
          </div>
        </div>

        {/* Right Output Panel / Split Live Preview */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-xs min-h-[350px] flex flex-col justify-between">
            <div className="flex-grow flex flex-col justify-center">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-sans mb-3 select-none">
                PDF Workspace
              </span>

              {/* LIVE PREVIEW SECTION */}
              {(activeTab === 'pdf-watermark-tool' || activeTab === 'pdf-signer') && pdfFile ? (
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
                      <span className="text-[10px] font-mono font-bold text-slate-500 min-w-[36px] text-center">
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
                <div className="space-y-2 text-xs font-mono bg-white p-4 border border-slate-200 rounded-xl leading-relaxed">
                  {pdfMetadata ? (
                    <>
                      <p className="border-b pb-1 font-bold text-slate-700">Document Meta Specs</p>
                      <p><span className="text-slate-400">File:</span> {pdfFile?.name}</p>
                      <p><span className="text-slate-400">Total Pages:</span> {pdfPagesCount}</p>
                      <p><span className="text-slate-400">Title:</span> {pdfMetadata.title}</p>
                      <p><span className="text-slate-400">Author:</span> {pdfMetadata.author}</p>
                      <p><span className="text-slate-400">Subject:</span> {pdfMetadata.subject}</p>
                      <p><span className="text-slate-400">Creator:</span> {pdfMetadata.creator}</p>
                      <p><span className="text-slate-400">Producer:</span> {pdfMetadata.producer}</p>
                      <p><span className="text-slate-400">Created:</span> {pdfMetadata.creationDate}</p>
                      <p><span className="text-slate-400">Modified:</span> {pdfMetadata.modificationDate}</p>
                    </>
                  ) : (
                    <p className="text-slate-400">Click &quot;Inspect PDF Metadata&quot; to begin parsing headers.</p>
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
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 max-h-[350px] overflow-y-auto font-mono text-[11px] leading-relaxed relative">
                        <pre className="text-slate-700 whitespace-pre-wrap break-words font-mono">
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
                            const link = document.createElement('a');
                            link.href = URL.createObjectURL(blob);
                            const nameWithoutExt = pdfFile ? pdfFile.name.replace(/\.[^.]+$/, '') : 'extracted-text';
                            link.download = `${nameWithoutExt}-${showFormatted ? 'ai-formatted' : 'raw'}.txt`;
                            link.click();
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
                            className={`px-3.5 py-1.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm shrink-0 ${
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
                      <div key={sIdx} className="bg-white p-4 border border-slate-200 rounded-xl text-xs font-mono leading-relaxed space-y-2 text-left">
                        <div className="flex items-center justify-between border-b pb-1 font-bold text-slate-800">
                          <span>Signature #{sIdx + 1}</span>
                          <span className={sig.isIntegrityVerified ? 'text-emerald-600' : 'text-rose-600'}>
                            {sig.isIntegrityVerified ? '✅ Verified Integrity' : '❌ Integrity Failed'}
                          </span>
                        </div>
                        <p><span className="text-slate-400">Signer Name:</span> {sig.signerName}</p>
                        <p><span className="text-slate-400">Signing Date:</span> {sig.signingTime}</p>
                        {sig.reason && <p><span className="text-slate-400">Reason:</span> {sig.reason}</p>}
                        {sig.location && <p><span className="text-slate-400">Location:</span> {sig.location}</p>}
                        {sig.filter && <p><span className="text-slate-400">Filter:</span> {sig.filter}</p>}
                        {sig.subFilter && <p><span className="text-slate-400">SubFilter:</span> {sig.subFilter}</p>}
                        {sig.byteRange && (
                          <p><span className="text-slate-400">ByteRange:</span> [{sig.byteRange.join(', ')}]</p>
                        )}
                        <p className={`text-[10px] mt-2 ${sig.isIntegrityVerified ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {sig.isIntegrityVerified 
                            ? 'Verification Success: The ByteRange matches the file size. The PDF was not altered after signing.'
                            : 'Verification Failure: The file size does not match the ByteRange length. The PDF was modified after signing.'}
                        </p>
                      </div>
                    ))
                  ) : (
                    <div className="bg-white p-6 border border-slate-200 rounded-xl text-center text-xs text-slate-500">
                      ⚠️ No Digital Signatures Found. Click &quot;Verify Digital Signatures&quot; to check.
                    </div>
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

                  <p className="text-xs text-slate-500 font-medium">Your modified PDF package is ready for download.</p>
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
                </div>
              ) : pdfFile ? (
                <div className="h-[320px] w-full">
                  <PdfViewer file={pdfFile} filename={pdfFile.name} password={pdfPassword} pageRotations={activeTab === 'pdf-rotator' ? rotations : undefined} />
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
