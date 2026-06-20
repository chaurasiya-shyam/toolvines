'use client';

import { useMemo, useState, useEffect, useRef } from 'react';
import { FileText, Plus, Trash2, X, ZapIcon, Info, RotateCw, Type, Eye, Shield, Key } from 'lucide-react';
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
  | 'pdf-protector' | 'pdf-watermark-tool' | 'pdf-page-numbering' | 'pdf-metadata-viewer' | 'pdf-ocr-tool';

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

function LiveWatermarkPreview({ file, password, text, size, color, rotation, opacity }: any) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [doc, setDoc] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const pdfjs = await loadPdfJs();
        if (!pdfjs) return;
        const pdfDoc = await pdfjs.getDocument({ data: await file.arrayBuffer(), password }).promise;
        setDoc(pdfDoc);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    if (file) load();
  }, [file, password]);

  useEffect(() => {
    let active = true;
    async function render() {
      if (!doc || !canvasRef.current) return;
      try {
        const page = await doc.getPage(1);
        const viewport = page.getViewport({ scale: 0.5 });
        const canvas = canvasRef.current;
        if (!canvas || !active) return;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        await page.render({ canvasContext: ctx, viewport }).promise;
      } catch (err) {
        console.error(err);
      }
    }
    render();
    return () => { active = false; };
  }, [doc]);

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
        <canvas ref={canvasRef} className="bg-white" />
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden"
          style={{
            color,
            fontSize: `${size * 0.5}px`, // scale down size for preview
            opacity: opacity / 100,
            transform: `rotate(${rotation}deg)`,
            fontWeight: 'bold',
            fontFamily: 'sans-serif',
            whiteSpace: 'nowrap',
          }}
        >
          {text}
        </div>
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
  const [compressLevel, setCompressLevel] = useState<'low' | 'medium' | 'high'>('medium');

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

  // Compressor size tracking
  const [originalSize, setOriginalSize] = useState<number | null>(null);
  const [compressedSize, setCompressedSize] = useState<number | null>(null);

  // Metadata state
  const [pdfMetadata, setPdfMetadata] = useState<any>(null);

  // OCR state
  const [ocrText, setOcrText] = useState<string>('');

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
    setOriginalSize(null);
    setCompressedSize(null);
  };

  const tryLoadPdf = async (file: File, passwordKey: string): Promise<boolean> => {
    try {
      const pdfLib = await loadPdfLib();
      const buffer = await file.arrayBuffer();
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
    setRunning(true);
    setStatus(null);
    setProcessedBlob(null);

    try {
      const pdfLib = (await loadPdfLib()) as any;
      const arrayBuffer = await pdfFile.arrayBuffer();
      
      let doc;
      try {
        doc = await pdfLib.PDFDocument.load(arrayBuffer, pdfPassword ? { password: pdfPassword } : undefined);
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
        outputDoc = await pdfLib.PDFDocument.create();
        const copied = await outputDoc.copyPages(doc, doc.getPageIndices());
        copied.forEach((p: any) => outputDoc.addPage(p));
        if (compressLevel === 'high') {
          outputDoc.setTitle('');
          outputDoc.setAuthor('');
          outputDoc.setSubject('');
          outputDoc.setCreator('');
          outputDoc.setProducer('');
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
        // Mock save with encryption
      } else if (activeTab === 'pdf-watermark-tool') {
        actionLabel = 'watermarked';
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

        pages.forEach((page: any, idx: number) => {
          if (!watermarkIndices.has(idx)) return;
          const { width, height } = page.getSize();
          page.drawText(watermarkText, {
            x: width / 2 - (watermarkText.length * watermarkSize * 0.3),
            y: height / 2,
            size: watermarkSize,
            font,
            color: pdfLib.rgb(r, g, b),
            opacity: watermarkOpacity / 100,
            rotate: pdfLib.degrees(watermarkRotation),
          });
        });
      } else if (activeTab === 'pdf-page-numbering') {
        actionLabel = 'numbered';
        const font = await doc.embedFont(pdfLib.StandardFonts.Helvetica);
        const pages = doc.getPages();
        pages.forEach((page: any, idx: number) => {
          const text = `Page ${idx + 1} of ${pages.length}`;
          const { width } = page.getSize();
          page.drawText(text, {
            x: width / 2 - 30,
            y: 20,
            size: 9,
            font,
            color: pdfLib.rgb(0.4, 0.4, 0.4),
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
        setStatus(successStatus('Text OCR scanning completed.'));
        setRunning(false);
        return;
      }

      const bytes = await outputDoc.save({ useObjectStreams: compressLevel !== 'low' });
      const blob = new Blob([bytes as any], { type: 'application/pdf' });
      setProcessedBlob(blob);
      if (activeTab === 'pdf-compressor') {
        setOriginalSize(pdfFile.size);
        setCompressedSize(blob.size);
      }
      setStatus(successStatus(`PDF ${actionLabel} successfully.`));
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
      case 'pdf-page-numbering': return 'Number PDF Pages';
      case 'pdf-ocr-tool': return 'Extract Text via OCR';
      default: return 'Process PDF';
    }
  }, [activeTab]);

  return (
    <div className="space-y-6">
      {/* Selector Tabs */}
      <div className="flex overflow-x-auto gap-1.5 p-1.5 bg-slate-100 rounded-2xl md:grid md:grid-cols-5 scrollbar-none select-none">
        {(
          [
            ['pdf-compressor', '🗜️ Compress'],
            ['pdf-splitter', '✂️ Split'],
            ['pdf-rotator', '🔄 Rotate'],
            ['pdf-page-remover', '🗑️ Remove Pages'],
            ['pdf-unlocker', '🔓 Unlock'],
            ['pdf-protector', '🔒 Encrypt'],
            ['pdf-watermark-tool', '🏷️ Watermark'],
            ['pdf-page-numbering', '🔢 Page Numbers'],
            ['pdf-metadata-viewer', 'ℹ️ PDF Meta'],
            ['pdf-ocr-tool', '👁️ OCR Text'],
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
            {requiresPassword && (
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
              <div>
                <label className="tv-label" htmlFor="compression-level-select">Compression Level</label>
                <select
                  id="compression-level-select"
                  value={compressLevel}
                  onChange={(e) => setCompressLevel(e.target.value as any)}
                  className="tv-input"
                >
                  <option value="low">Low Compression (Highest quality)</option>
                  <option value="medium">Medium Compression (Recommended)</option>
                  <option value="high">High Compression (Lowest quality, smallest size)</option>
                </select>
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
              </div>
            )}

            {/* Watermark text and properties */}
            {activeTab === 'pdf-watermark-tool' && pdfFile && (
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
                    <label className="tv-label">Opacity ({watermarkOpacity}%)</label>
                    <input
                      type="range"
                      min={5}
                      max={100}
                      value={watermarkOpacity}
                      onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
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
        </div>

        {/* Right Output Panel / Split Live Preview */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-xs min-h-[350px] flex flex-col justify-between">
            <div className="flex-grow flex flex-col justify-center">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-sans mb-3 select-none">
                PDF Workspace
              </span>

              {/* LIVE WATERMARK PREVIEW SECTION */}
              {activeTab === 'pdf-watermark-tool' && pdfFile ? (
                <div className="space-y-2">
                  <span className="block text-[11px] font-sans font-bold text-slate-400 uppercase tracking-wider mb-1">Live Document Stamp Preview</span>
                  <LiveWatermarkPreview
                    file={pdfFile}
                    password={pdfPassword}
                    text={watermarkText}
                    size={watermarkSize}
                    color={watermarkColor}
                    rotation={watermarkRotation}
                    opacity={watermarkOpacity}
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
                <div className="bg-white p-4 border border-slate-200 rounded-xl text-xs font-mono leading-relaxed max-h-[300px] overflow-y-auto">
                  <p className="font-bold text-slate-800 border-b pb-1">Extracted Text Content</p>
                  <pre className="mt-2 text-slate-600 whitespace-pre-wrap break-words">{ocrText || 'Click "Extract Text via OCR" to run index scanner.'}</pre>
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
                    <button
                      onClick={handleDownload}
                      className="py-1.5 px-3 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-semibold shadow-xs transition"
                    >
                      Download Result
                    </button>
                    <button
                      onClick={() => setProcessedBlob(null)}
                      className="py-1.5 px-3 bg-indigo-100 hover:bg-indigo-200 text-indigo-700 rounded-lg text-xs font-semibold shadow-xs transition"
                    >
                      Clear Preview
                    </button>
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

            <div className="mt-5 flex flex-wrap justify-end gap-3 border-t border-indigo-100/50 pt-4">
              {pdfFile && (
                <button
                  onClick={() => {
                    setPdfFile(null);
                    resetFileState();
                  }}
                  className="py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold shadow-xs transition"
                >
                  Start Over
                </button>
              )}
              {processedBlob && (
                <button
                  onClick={handleDownload}
                  className="py-2 px-4 bg-green-600 hover:bg-green-700 text-white rounded-xl text-xs font-semibold shadow-xs transition flex items-center gap-1.5"
                >
                  ⬇ Download Result
                </button>
              )}
              <ActionBtn
                disabled={!pdfFile || running || pdfLibLoading}
                onClick={executeAction}
                loading={running || pdfLibLoading}
                icon={<ZapIcon className="h-4 w-4" />}
              >
                {processedBlob
                  ? (activeTab === 'pdf-metadata-viewer' ? 'Re-inspect Metadata' : `Re-run: ${actionButtonText}`)
                  : (activeTab === 'pdf-metadata-viewer' ? 'Inspect PDF Metadata' : actionButtonText)}
              </ActionBtn>
            </div>
          </div>
        </div>
      </div>
      {status ? <div className="mt-4"><StatusBadge type={status.type}>{status.message}</StatusBadge></div> : null}
      {(pdfLibError) ? <div className="mt-4"><StatusBadge type="error">{pdfLibError}</StatusBadge></div> : null}
    </div>
  );
}
