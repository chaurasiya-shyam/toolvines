'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import {
  Eye, FileText, Loader2, Trash2, ZoomIn, ZoomOut,
  Moon, Sun, Book, Printer, Download, Sparkles, Copy, FileCode
} from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { useToast } from '@/lib/hooks/useToast';
import { formatBytes } from '@/lib/tool-utils';
import { trackUpload, trackDownload, trackSuccess, trackError } from '@/lib/analytics/tool-events';
import { sanitizeHtml } from '@/lib/sanitize-client';
import type { ToolRendererProps } from '@/components/tools/registry-types';

async function loadMammoth(): Promise<any> {
  if (typeof window === 'undefined') return null;
  if ((window as any).mammoth) return (window as any).mammoth;
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/mammoth@1.8.0/mammoth.browser.min.js';
    script.onload = () => resolve((window as any).mammoth);
    script.onerror = () => reject(new Error('Failed to load mammoth.js'));
    document.head.appendChild(script);
  });
}

type ReaderTheme = 'light' | 'dark' | 'sepia' | 'highcontrast';

export default function WordDocumentViewer({ tool }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();
  const toolId = tool?.id || 'word-document-viewer';

  const [docxFile, setDocxFile] = useState<File | null>(null);
  const [htmlContent, setHtmlContent] = useState<string>('');
  const [rawText, setRawText] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  
  // Custom Viewer states
  const [zoom, setZoom] = useState<number>(100);
  const [theme, setTheme] = useState<ReaderTheme>('light');
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);
  const viewerContainerRef = useRef<HTMLDivElement>(null);

  const handleFilesSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'docx') {
      toastError('Only .docx Word files are supported.');
      return;
    }

    setDocxFile(file);
    setHtmlContent('');
    setRawText('');
    setIsProcessing(true);
    trackUpload(toolId, file.name, file.size);

    try {
      const mammoth = await loadMammoth();
      const arrayBuffer = await file.arrayBuffer();

      // Extract raw text
      const textResult = await mammoth.extractRawText({ arrayBuffer });
      setRawText(textResult.value || '');

      // Convert to HTML and sanitize against XSS/script injection
      const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
      const rawHtml = htmlResult.value || `<p>${textResult.value.replace(/\n/g, '<br/>')}</p>`;
      setHtmlContent(sanitizeHtml(rawHtml));

      trackSuccess(toolId, 0);
      success('Word document loaded successfully.');
    } catch (err: any) {
      trackError(toolId, err.message || 'Docx parse error');
      toastError(err.message || 'Could not parse the uploaded Word document.');
      setDocxFile(null);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClear = () => {
    setDocxFile(null);
    setHtmlContent('');
    setRawText('');
    setZoom(100);
    info('Workspace cleared.');
  };

  const handlePrint = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toastError('Popups are blocked on your browser. Enable them to print.');
      return;
    }
    printWindow.document.write(`
      <html>
        <head>
          <title>${docxFile ? docxFile.name : 'Word Document'}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; padding: 40px; color: #333; }
            h1, h2, h3 { color: #111; }
            p { margin-bottom: 1em; }
          </style>
        </head>
        <body>
          ${htmlContent || `<pre>${rawText}</pre>`}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  const handleExportText = () => {
    if (!rawText) return;
    const blob = new Blob([rawText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = docxFile ? `${docxFile.name.replace('.docx', '')}.txt` : 'document.txt';
    link.click();
    URL.revokeObjectURL(url);
    success('Document exported as text file.');
  };

  const handleExportHtml = () => {
    if (!htmlContent) return;
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = docxFile ? `${docxFile.name.replace('.docx', '')}.html` : 'document.html';
    link.click();
    URL.revokeObjectURL(url);
    success('Document exported as HTML file.');
  };

  // Metrics helper
  const metrics = useMemo(() => {
    if (!rawText) return { words: 0, characters: 0, readingTime: 0, paragraphs: 0 };
    const words = rawText.trim().split(/\s+/).filter(Boolean).length;
    const characters = rawText.length;
    const paragraphs = rawText.split('\n').filter(line => line.trim().length > 0).length;
    const readingTime = Math.ceil(words / 200); // 200 wpm standard
    return { words, characters, readingTime, paragraphs };
  }, [rawText]);

  // Theme styling selector
  const getThemeClass = () => {
    switch (theme) {
      case 'dark':
        return 'bg-slate-900 text-slate-100 border-slate-800';
      case 'sepia':
        return 'bg-[#f4ecd8] text-[#5b4636] border-[#e8ddc4]';
      case 'highcontrast':
        return 'bg-black text-yellow-300 border-yellow-300 font-mono';
      default:
        return 'bg-white text-slate-800 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* ── Heading Header ── */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-1.5">
          <h3 className="text-xl font-bold text-slate-900">
            {tool?.name ?? 'Open Word / Docs Online'}
          </h3>
          <p className="text-xs text-slate-500">
            {tool?.description ?? 'Open and read Microsoft Word documents (.docx) offline instantly without Microsoft Office.'}
          </p>
        </div>
      </section>

      {/* ── Workspace ── */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        
        {/* Left Side: Upload & Control Panel */}
        <div className="lg:col-span-4 space-y-5">
          
          {/* File Selector */}
          {!docxFile && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">Select Document</h4>
              <DropZone
                accept=".docx"
                onFilesSelected={handleFilesSelected}
                maxFiles={1}
                label="Upload Microsoft Word Document (.docx)"
                sublabel="View formatting, copy, print, and read document locally"
              />
            </div>
          )}

          {/* Document Controls */}
          {docxFile && !isProcessing && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-5 animate-in fade-in duration-200">
              
              {/* Loaded File Info Card */}
              <div className="flex items-center gap-3 border border-slate-100 p-3 rounded-xl bg-slate-50/50">
                <FileText className="h-8 w-8 text-indigo-500 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-700">{docxFile.name}</p>
                  <p className="text-[10px] text-slate-400 font-mono">{formatBytes(docxFile.size)}</p>
                </div>
              </div>

              {/* Theme Settings */}
              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Reading Theme</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['light', 'dark', 'sepia', 'highcontrast'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTheme(t)}
                      className={`py-1.5 text-[10px] font-bold rounded-lg border capitalize transition cursor-pointer ${
                        theme === t
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-xs'
                          : 'border-slate-200 bg-white text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      {t === 'highcontrast' ? 'C' : t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Zoom Settings */}
              <div>
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Zoom Size ({zoom}%)</label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setZoom(prev => Math.max(50, prev - 10))}
                    className="p-2 border border-slate-200 hover:bg-slate-50 rounded-xl transition text-slate-500 cursor-pointer"
                    title="Zoom Out"
                  >
                    <ZoomOut className="h-4 w-4" />
                  </button>
                  <input
                    type="range"
                    min="50"
                    max="200"
                    step="10"
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="flex-1 h-2 rounded-lg bg-slate-100 accent-indigo-600 cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() => setZoom(prev => Math.min(200, prev + 10))}
                    className="p-2 border border-slate-200 hover:bg-slate-50 rounded-xl transition text-slate-500 cursor-pointer"
                    title="Zoom In"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Quick Document Stats Panel */}
              <div className="bg-slate-50 border border-slate-200/50 p-4 rounded-xl space-y-2 text-xs">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Document Statistics</span>
                <div className="grid grid-cols-2 gap-2 text-slate-600 font-medium">
                  <div>Words: <strong className="text-slate-800 font-mono">{metrics.words}</strong></div>
                  <div>Characters: <strong className="text-slate-800 font-mono">{metrics.characters}</strong></div>
                  <div>Paragraphs: <strong className="text-slate-800 font-mono">{metrics.paragraphs}</strong></div>
                  <div>Read Time: <strong className="text-slate-800 font-mono">{metrics.readingTime} min</strong></div>
                </div>
              </div>

              {/* Utility Exports Buttons */}
              <div className="space-y-2 border-t border-slate-100 pt-4">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleExportText}
                    className="flex-1 py-2 px-3 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition cursor-pointer"
                    title="Save as .txt"
                  >
                    <FileText className="h-3.5 w-3.5" /> Text
                  </button>
                  <button
                    type="button"
                    onClick={handleExportHtml}
                    className="flex-1 py-2 px-3 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition cursor-pointer"
                    title="Save as HTML"
                  >
                    <FileCode className="h-3.5 w-3.5" /> HTML
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Document
                </button>

                <button
                  type="button"
                  onClick={handleClear}
                  className="w-full py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Close Document
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Viewer Display Area */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          
          {/* Header Bar */}
          <div className="bg-slate-100 p-2.5 rounded-2xl flex items-center justify-between text-xs font-bold text-slate-600">
            <div className="flex items-center gap-1.5 ml-2">
              <Eye className="h-3.5 w-3.5 text-slate-500" />
              <span>Online Document Viewer</span>
            </div>
            
            {docxFile && !isProcessing && rawText && (
              <div className="flex items-center gap-2">
                <CopyBtn value={rawText} />
              </div>
            )}
          </div>

          {/* Paper / Reading Canvas */}
          <div className="flex-1 flex items-center justify-center rounded-2xl border border-slate-200 bg-slate-200/50 min-h-[450px] max-h-[700px] overflow-hidden relative">
            
            {/* Empty Screen */}
            {!docxFile && !isProcessing && (
              <div className="text-center text-slate-400 max-w-xs p-8 animate-in fade-in duration-200">
                <FileText className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                <h4 className="text-sm font-bold text-slate-800">No Document Opened</h4>
                <p className="text-xs text-slate-400 leading-relaxed mt-1">
                  Upload a Word (.docx) document on the left panel to load, preview, search, and view its content locally.
                </p>
              </div>
            )}

            {/* Loading Screen */}
            {isProcessing && (
              <div className="text-center text-slate-400 p-8">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 text-indigo-600" />
                <p className="text-xs font-semibold">Parsing Word document local buffers...</p>
              </div>
            )}

            {/* Document Reading A4 paper Container */}
            {docxFile && !isProcessing && (
              <div className="w-full h-full overflow-auto p-6 flex justify-center bg-slate-300/40">
                <div
                  ref={viewerContainerRef}
                  className={`w-full max-w-4xl shadow-xl rounded-xl p-8 md:p-12 transition-all border shrink-0 text-slate-800 prose prose-indigo max-w-none ${getThemeClass()}`}
                  style={{
                    transform: `scale(${zoom / 100})`,
                    transformOrigin: 'top center',
                    marginBottom: `${(zoom - 100) > 0 ? (zoom - 100) * 4 : 0}px`
                  }}
                >
                  {htmlContent ? (
                    <div dangerouslySetInnerHTML={{ __html: htmlContent }} />
                  ) : (
                    <pre className="whitespace-pre-wrap font-sans text-xs">{rawText}</pre>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
