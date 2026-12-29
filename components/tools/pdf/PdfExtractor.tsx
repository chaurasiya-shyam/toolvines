'use client';

import { useRevealResult } from '@/lib/hooks/useRevealResult';
import { Download, FileText, X, Key, RotateCcw, Eye } from 'lucide-react';
import { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { Tool } from '@/lib/catalog';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { DropZone } from '@/components/tools/shared/DropZone';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import { errorStatus, successStatus, type UiStatus } from '@/lib/ui-status';
import { usePdfLib } from '@/lib/hooks/usePdfLib';
import { PDF_LIMITS, sanitizeDownloadFilename, validatePdfFile } from '@/lib/validation';
import PdfPageGrid from './PdfPageGrid';
import PdfViewer from '@/components/tools/shared/PdfViewer';
import { PasswordInput } from '@/components/ui/PasswordInput';

import { loadPdfJs } from '@/lib/pdf/loader';

function PdfSelectedPagesPreviewModal({
  file,
  selectedPages,
  pdfPassword,
  onClose,
}: {
  file: File;
  selectedPages: Set<number>;
  pdfPassword: string;
  onClose: () => void;
}) {
  const [currentPageIdx, setCurrentPageIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [doc, setDoc] = useState<any>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const selectedPagesArray = useMemo(() => {
    return Array.from(selectedPages).sort((a, b) => a - b);
  }, [selectedPages]);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const pdfjs = await loadPdfJs();
        if (!pdfjs) return;
        const buffer = await file.arrayBuffer();
        const pdfDoc = await pdfjs.getDocument({ isEvalSupported: false, data: buffer, password: pdfPassword }).promise;
        setDoc(pdfDoc);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    if (file) load();
  }, [file, pdfPassword]);

  useEffect(() => {
    let active = true;
    async function renderPage() {
      if (!doc || !canvasRef.current || selectedPagesArray.length === 0) return;
      try {
        const pageNum = selectedPagesArray[currentPageIdx] + 1;
        const page = await doc.getPage(pageNum);
        
        const unscaledViewport = page.getViewport({ scale: 1.0 });
        const containerMaxW = Math.min(window.innerWidth - 80, 480);
        const containerMaxH = window.innerHeight - 240;
        const scaleX = containerMaxW / unscaledViewport.width;
        const scaleY = containerMaxH / unscaledViewport.height;
        const scale = Math.min(scaleX, scaleY, 1.25);
        
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        if (!canvas || !active) return;
        
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const renderTask = page.render({ canvas: null, canvasContext: ctx, viewport });
        await renderTask.promise;
      } catch (err) {
        console.error(err);
      }
    }
    renderPage();
    return () => {
      active = false;
    };
  }, [doc, currentPageIdx, selectedPagesArray]);

  if (selectedPagesArray.length === 0) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-fade-in"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="relative flex flex-col bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-hidden border border-slate-200 animate-scale-up dark:bg-slate-900 dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 p-4 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40">
          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Preview Selected Pages</h3>
            <p className="text-[10px] text-slate-500 font-semibold mt-0.5 uppercase tracking-wider dark:text-slate-400">
              Previewing page {currentPageIdx + 1} of {selectedPagesArray.length} (Original Page {selectedPagesArray[currentPageIdx] + 1})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 hover:text-slate-700 transition dark:text-slate-400 dark:hover:text-slate-200"
            aria-label="Close preview"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-grow overflow-auto p-4 bg-slate-100/50 flex items-center justify-center min-h-[300px] dark:bg-slate-800">
          {loading ? (
            <div className="flex flex-col items-center gap-2">
              <div className="h-7 w-7 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Loading preview engine...</span>
            </div>
          ) : (
            <div className="relative shadow-lg border border-slate-200 bg-white rounded-lg overflow-hidden dark:border-slate-800 dark:bg-slate-900">
              <canvas ref={canvasRef} />
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 p-4 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40">
          <button
            type="button"
            disabled={currentPageIdx === 0 || loading}
            onClick={() => setCurrentPageIdx((p) => p - 1)}
            className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white text-slate-700 rounded-xl text-xs font-bold transition shadow-xs dark:bg-slate-900 dark:border-slate-800 dark:hover:bg-slate-800 dark:text-slate-300"
          >
            Previous Page
          </button>
          
          <span className="text-xs font-bold text-slate-650 bg-slate-200/60 px-3 py-1.5 rounded-lg">
            {currentPageIdx + 1} / {selectedPagesArray.length}
          </span>

          <button
            type="button"
            disabled={currentPageIdx === selectedPagesArray.length - 1 || loading}
            onClick={() => setCurrentPageIdx((p) => p + 1)}
            className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white text-slate-700 rounded-xl text-xs font-bold transition shadow-xs dark:bg-slate-900 dark:border-slate-800 dark:hover:bg-slate-800 dark:text-slate-300"
          >
            Next Page
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

function formatRanges(selected: Set<number>, max: number): string {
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

export default function PdfExtractor({ tool: _tool }: { tool: Tool }) {
  void _tool;
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [ranges, setRanges] = useState('');
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set());
  const [outputName, setOutputName] = useState('extracted-pages.pdf');
  const [status, setStatus] = useState<UiStatus>(null);
  const [extractedBlob, setExtractedBlob] = useState<Blob | null>(null);
  const resultRef = useRevealResult(extractedBlob);
  const [pdfPassword, setPdfPassword] = useState('');
  const [requiresPassword, setRequiresPassword] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const { loadPdfLib, loading, error } = usePdfLib();

  async function tryLoadPdf(fileToLoad: File, passwordKey: string): Promise<boolean> {
    try {
      const pdfLib = await loadPdfLib();
      const buffer = await fileToLoad.arrayBuffer();
      const document = await pdfLib.PDFDocument.load(buffer, { password: passwordKey });
      const nextPageCount = document.getPageCount();
      setPageCount(nextPageCount);
      setRanges(`1-${nextPageCount}`);
      setSelectedPages(new Set(Array.from({ length: nextPageCount }, (_, i) => i)));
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
  }

  async function onFiles(files: File[]) {
    const nextFile = files[0];
    if (!nextFile) {
      return;
    }

    setExtractedBlob(null);
    setStatus(null);
    setPdfPassword('');
    setRequiresPassword(false);

    const validationError = await validatePdfFile(nextFile);
    if (validationError) {
      setStatus(errorStatus(validationError));
      return;
    }

    setFile(nextFile);

    try {
      await tryLoadPdf(nextFile, '');
    } catch (err) {
      setFile(null);
      setStatus(errorStatus('Could not read PDF. The file may be corrupted.'));
    }
  }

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

  function handleSelectionChange(newSelected: Set<number>) {
    setSelectedPages(newSelected);
    setRanges(formatRanges(newSelected, pageCount));
  }

  function handleRangeChange(val: string) {
    setRanges(val);
    if (status?.type === 'error') setStatus(null);
    const parsed = parseRanges(val, pageCount);
    if (parsed !== null) {
      setSelectedPages(new Set(parsed));
    }
  }

  function applyPreset(presetVal: string) {
    setRanges(presetVal);
    if (status?.type === 'error') setStatus(null);
    const parsed = parseRanges(presetVal, pageCount);
    if (parsed !== null) {
      setSelectedPages(new Set(parsed));
    }
  }

  async function extract() {
    if (loading) {
      return;
    }

    if (!file) {
      setStatus(errorStatus('Upload a PDF before extracting pages.'));
      return;
    }

    const indices = parseRanges(ranges, pageCount);
    if (!indices || indices.length === 0) {
      setStatus(errorStatus('Invalid page range. Example: 1-3, 5, 7-9.'));
      return;
    }

    try {
      setStatus(null);
      setExtractedBlob(null);
      const pdfLib = await loadPdfLib();
      const input = await pdfLib.PDFDocument.load(await file.arrayBuffer(), pdfPassword ? { password: pdfPassword } : undefined);
      const output = await pdfLib.PDFDocument.create();
      const pages = await output.copyPages(input, indices);
      pages.forEach((page) => output.addPage(page));
      const bytes = await output.save();
      const safeName = sanitizeDownloadFilename(outputName, 'extracted-pages.pdf');
      const blob = new Blob([bytes as any], { type: 'application/pdf' });
      setExtractedBlob(blob);
      setStatus(successStatus(`Pages extracted to ${safeName}.`));
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Extraction failed';
      setStatus(errorStatus(message));
    }
  }

  return (
    <div className="space-y-5">
      {!file && status ? <div className="mb-4" role="alert"><StatusBadge type={status.type}>{status.message}</StatusBadge></div> : null}
      {!file ? (
        <DropZone accept="application/pdf" onFiles={onFiles} icon={<FileText className="h-5 w-5" />} />
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3 dark:border-slate-800">
            <div>
              <p className="font-semibold text-slate-800 dark:text-slate-200">{file.name}</p>
              {requiresPassword ? (
                <p className="text-sm font-semibold text-amber-600 flex items-center gap-1.5 mt-0.5 dark:text-amber-400">
                  <Key className="h-4 w-4" /> Password Required
                </p>
              ) : (
                <p className="text-sm text-slate-500 dark:text-slate-400">{formatBytes(file.size)} · {pageCount} pages</p>
              )}
            </div>
            <button type="button" onClick={() => { setFile(null); setPageCount(0); setRanges(''); setSelectedPages(new Set()); setStatus(null); setExtractedBlob(null); setRequiresPassword(false); setPdfPassword(''); }} className="tv-icon-btn hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/60"><X className="h-4 w-4" /></button>
          </div>

          {requiresPassword ? (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2.5 animate-fade-in dark:bg-amber-950/40 dark:border-amber-900">
              <p className="text-xs text-amber-700 font-medium dark:text-amber-300">This PDF is password-protected. Type the password to open it.</p>
              <div className="flex gap-2">
                <PasswordInput
                  placeholder="Enter PDF Password"
                  value={pdfPassword}
                  onChange={(e) => setPdfPassword(e.target.value)}
                  containerClassName="flex-1"
                  className="tv-input"
                  onKeyDown={async (e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      setStatus(null);
                      try {
                        const unlocked = await tryLoadPdf(file, pdfPassword);
                        if (unlocked) {
                          setStatus(successStatus('PDF opened.'));
                        } else {
                          setStatus(errorStatus('Incorrect password. Please try again.'));
                        }
                      } catch {
                        setStatus(errorStatus('That did not work. Please check the password.'));
                      }
                    }
                  }}
                />
                <ActionBtn
                  onClick={async () => {
                    setStatus(null);
                    try {
                      const unlocked = await tryLoadPdf(file, pdfPassword);
                      if (unlocked) {
                        setStatus(successStatus('PDF opened.'));
                      } else {
                        setStatus(errorStatus('Incorrect password. Please try again.'));
                      }
                    } catch {
                      setStatus(errorStatus('That did not work. Please check the password.'));
                    }
                  }}
                  className="!py-1.5 !px-4"
                >
                  Unlock
                </ActionBtn>
              </div>
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="tv-label">Page range</label>
                  <input aria-label="Page range" type="text" value={ranges} onChange={(event) => handleRangeChange(event.target.value)} placeholder="1-3, 5, 7-9" className="tv-input" maxLength={200} pattern="[0-9,\-\s]+" inputMode="text" />
                </div>
                <div>
                  <label className="tv-label">File name</label>
                  <input aria-label="Output filename" type="text" value={outputName} onChange={(event) => setOutputName(event.target.value)} className="tv-input" maxLength={120} />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                {[{ label: 'First page', value: '1' }, { label: 'Last page', value: `${pageCount}` }, { label: 'All pages', value: `1-${pageCount}` }].map((preset) => (
                  <button key={preset.label} type="button" onClick={() => applyPreset(preset.value)} className="min-h-11 rounded-full border border-slate-300 bg-white px-3 py-1 font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-indigo-300">{preset.label}</button>
                ))}
              </div>

              {/* Visual page grid checkbox selector */}
              {file && pageCount > 0 && (
                <div className="space-y-2">
                  <label className="tv-label">Tap the pages you want</label>
                  <PdfPageGrid
                    file={file}
                    pageCount={pageCount}
                    password={pdfPassword}
                    selectable
                    selectedPages={selectedPages}
                    onSelectionChange={handleSelectionChange}
                  />
                </div>
              )}

              <div className="tv-main-action flex flex-wrap gap-2 rounded-xl bg-white dark:bg-slate-900">
                <ActionBtn
                  onClick={extract}
                  loading={loading}
                  icon={<Download className="h-4 w-4" />}
                >
                  {extractedBlob ? 'Extract again' : 'Extract pages'}
                </ActionBtn>
                <ActionBtn
                  variant="ghost"
                  onClick={() => {
                    if (selectedPages.size === 0) {
                      setStatus(errorStatus('Please select at least one page to preview.'));
                      return;
                    }
                    setIsPreviewOpen(true);
                  }}
                  icon={<Eye className="h-4 w-4" />}
                >
                  Preview Selected
                </ActionBtn>
                <ActionBtn
                  variant="ghost"
                  onClick={() => { setFile(null); setPageCount(0); setRanges(''); setSelectedPages(new Set()); setStatus(null); setExtractedBlob(null); setRequiresPassword(false); setPdfPassword(''); }}
                  icon={<RotateCcw className="h-4 w-4" />}
                >
                  Start Over
                </ActionBtn>
              </div>
            </>
          )}

          {status ? <div className="mt-4"><StatusBadge type={status.type}>{status.message}</StatusBadge></div> : null}
          {error ? <div className="mt-4"><StatusBadge type="error">{error}</StatusBadge></div> : null}

          {extractedBlob && (
            <div ref={resultRef} className="mt-6 scroll-mt-24 space-y-3 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 dark:bg-emerald-950/40 dark:border-emerald-900">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h4 className="text-sm font-semibold text-emerald-900 dark:text-emerald-300">Your PDF is ready</h4>
                  <p className="text-xs text-slate-600 mt-0.5 dark:text-slate-400">Check it below, then download.</p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <ActionBtn
                    onClick={() => triggerDownload(extractedBlob, sanitizeDownloadFilename(outputName, 'extracted-pages.pdf'))}
                    icon={<Download className="h-4 w-4" />}
                  >
                    Download PDF
                  </ActionBtn>
                  <ActionBtn
                    variant="ghost"
                    onClick={extract}
                    loading={loading}
                    icon={<Download className="h-4 w-4" />}
                  >
                    Extract again
                  </ActionBtn>
                </div>
              </div>
              <div className="h-[380px] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
                <PdfViewer file={extractedBlob} filename={outputName} />
              </div>
            </div>
          )}
        </div>
      )}

      {isPreviewOpen && file && (
        <PdfSelectedPagesPreviewModal
          file={file}
          selectedPages={selectedPages}
          pdfPassword={pdfPassword}
          onClose={() => setIsPreviewOpen(false)}
        />
      )}
    </div>
  );
}
