'use client';

import { useState } from 'react';
import {
  Download, FileText, Loader2, Trash2, Eye, ArrowRight,
  RotateCcw, CheckCircle, BookOpen,
} from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { useToast } from '@/lib/hooks/useToast';
import { formatBytes, exportOutputFile } from '@/lib/tool-utils';
import { sanitizeDownloadFilename } from '@/lib/validation';
import { sanitizeHtml } from '@/lib/sanitize-client';
import { trackUpload, trackDownload, trackSuccess, trackError } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { jsPDF } from 'jspdf';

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

/** Strip all known document extensions — prevents .docx.pdf double-extension */
function getBaseName(filename: string): string {
  return filename.replace(/\.(pdf|docx?|rtf|odt|txt|doc)$/i, '');
}

type PreviewTab = 'preview' | 'viewer';

export default function WordToPdf({ tool }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();
  const toolId = tool?.id || 'word-to-pdf';

  const [docxFile, setDocxFile] = useState<File | null>(null);
  const [htmlContent, setHtmlContent] = useState<string>('');
  const [rawText, setRawText] = useState<string>('');
  const [status, setStatus] = useState<'idle' | 'loaded' | 'converting' | 'converted'>('idle');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [processedBlob, setProcessedBlob] = useState<Blob | null>(null);
  const [previewTab, setPreviewTab] = useState<PreviewTab>('preview');

  const handleFilesSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'docx') {
      toastError('Only .docx Word files are supported currently.');
      return;
    }

    setDocxFile(file);
    setStatus('loaded');
    setHtmlContent('');
    setRawText('');
    setProcessedBlob(null);
    setPreviewTab('preview');
    trackUpload(toolId, file.name, file.size);
    setIsProcessing(true);

    try {
      const mammoth = await loadMammoth();
      const arrayBuffer = await file.arrayBuffer();

      let htmlVal = '';
      let textVal = '';

      try {
        const [htmlResult, textResult] = await Promise.all([
          mammoth.convertToHtml({ arrayBuffer }),
          mammoth.extractRawText({ arrayBuffer }),
        ]);
        htmlVal = htmlResult.value;
        textVal = textResult.value;
      } catch (mammothErr: any) {
        const text = await file.text();
        const trimmed = text.trim();
        if (
          trimmed.startsWith('<html') || trimmed.includes('<body') ||
          trimmed.includes('<p>') || trimmed.includes('xmlns:w=')
        ) {
          htmlVal = text;
          textVal = text.replace(/<[^>]*>/g, '');
        } else {
          throw mammothErr;
        }
      }

      setHtmlContent(sanitizeHtml(htmlVal));
      setRawText(textVal);
      success('Word document loaded successfully.');
    } catch (err: any) {
      trackError(toolId, err.message || 'Docx load error');
      toastError(err.message || 'Could not parse the uploaded Word document.');
      setDocxFile(null);
      setStatus('idle');
    } finally {
      setIsProcessing(false);
    }
  };

  /**
   * Converts the parsed HTML from mammoth into a real, text-mode PDF.
   *
   * Uses jsPDF's text API directly — the output PDF has:
   *   ✅ Fully selectable / searchable text
   *   ✅ Proper pagination (page-break tracking)
   *   ✅ Headings with separator lines
   *   ✅ Lists, tables, blockquotes, hr
   *   ✅ ~10x smaller than the old screenshot approach
   */
  const handleConvert = async () => {
    if (!docxFile || (!htmlContent && !rawText)) return;
    setIsProcessing(true);
    setStatus('converting');
    const startMs = Date.now();

    try {
      const content = htmlContent || `<p>${rawText.replace(/\n/g, '</p><p>')}</p>`;
      const parser = new DOMParser();
      const dom = parser.parseFromString(content, 'text/html');

      // A4 page constants (mm)
      const PDF_H = 297;
      const MARGIN_X = 22;
      const MARGIN_Y = 25;
      const CONTENT_W = 210 - 2 * MARGIN_X;
      const BOTTOM = PDF_H - MARGIN_Y;

      const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
      let y = MARGIN_Y;

      const ptToMm = (pt: number) => pt * 0.352778;

      const needSpace = (mm: number) => {
        if (y + mm > BOTTOM) { pdf.addPage(); y = MARGIN_Y; }
      };

      const writeBlock = (
        text: string,
        fontSize: number,
        fontStyle: 'normal' | 'bold' | 'italic' | 'bolditalic',
        r: number, g: number, b: number,
        indent: number,
        spacingAfter: number,
      ) => {
        if (!text.trim()) return;
        pdf.setFontSize(fontSize);
        pdf.setFont('helvetica', fontStyle);
        pdf.setTextColor(r, g, b);
        const lines: string[] = pdf.splitTextToSize(text, CONTENT_W - indent);
        const lineH = ptToMm(fontSize) * 1.45;
        needSpace(lines.length * lineH + spacingAfter);
        pdf.text(lines, MARGIN_X + indent, y);
        y += lines.length * lineH + spacingAfter;
      };

      const processEl = (el: Element) => {
        const tag = el.tagName?.toLowerCase();
        const text = (el.textContent ?? '').trim();
        if (!tag || !text) return;

        switch (tag) {
          case 'h1':
            needSpace(18);
            writeBlock(text, 22, 'bold', 30, 58, 138, 0, 3);
            pdf.setDrawColor(59, 130, 246); pdf.setLineWidth(0.6);
            pdf.line(MARGIN_X, y - 1, MARGIN_X + CONTENT_W, y - 1);
            y += 5;
            break;
          case 'h2':
            needSpace(14);
            writeBlock(text, 16, 'bold', 30, 58, 138, 0, 3);
            pdf.setDrawColor(203, 213, 225); pdf.setLineWidth(0.4);
            pdf.line(MARGIN_X, y - 1, MARGIN_X + CONTENT_W, y - 1);
            y += 4;
            break;
          case 'h3': case 'h4': case 'h5': case 'h6':
            needSpace(10);
            writeBlock(text, 13, 'bold', 30, 58, 138, 0, 4);
            break;
          case 'p':
            writeBlock(text, 11, 'normal', 30, 41, 59, 0, 5);
            break;
          case 'ul': case 'ol': {
            let idx = 0;
            el.querySelectorAll('li').forEach(li => {
              const liText = (li.textContent ?? '').trim();
              if (!liText) return;
              const prefix = tag === 'ol' ? `${++idx}.  ` : '•  ';
              writeBlock(prefix + liText, 11, 'normal', 30, 41, 59, 5, 2);
            });
            y += 3;
            break;
          }
          case 'table': {
            Array.from(el.querySelectorAll('tr')).forEach((row, ri) => {
              const cells = Array.from(row.querySelectorAll('td, th'));
              const rowText = cells.map(c => (c.textContent ?? '').trim()).join('   |   ');
              const isHdr = ri === 0 || cells.some(c => c.tagName.toLowerCase() === 'th');
              writeBlock(rowText, 10, isHdr ? 'bold' : 'normal',
                isHdr ? 15 : 30, isHdr ? 23 : 41, isHdr ? 42 : 59, 0, 2);
              if (isHdr) {
                pdf.setDrawColor(100, 116, 139); pdf.setLineWidth(0.4);
                pdf.line(MARGIN_X, y - 1, MARGIN_X + CONTENT_W, y - 1);
              }
            });
            y += 4;
            break;
          }
          case 'blockquote':
            writeBlock(text, 11, 'italic', 71, 85, 105, 8, 6);
            break;
          case 'hr':
            needSpace(8);
            pdf.setDrawColor(203, 213, 225); pdf.setLineWidth(0.5);
            pdf.line(MARGIN_X, y, MARGIN_X + CONTENT_W, y);
            y += 8;
            break;
          default:
            if (el.children.length > 0) {
              Array.from(el.children).forEach(child => processEl(child as Element));
            } else if (text) {
              writeBlock(text, 11, 'normal', 30, 41, 59, 0, 4);
            }
        }
      };

      Array.from(dom.body.children).forEach(el => processEl(el as Element));

      const baseName = getBaseName(docxFile.name);
      pdf.setProperties({
        title: baseName,
        subject: 'Word to PDF Conversion',
        creator: 'ToolVines',
        keywords: 'word, pdf, conversion',
      });

      const blob = new Blob([pdf.output('arraybuffer')], { type: 'application/pdf' });
      setProcessedBlob(blob);
      setStatus('converted');
      trackSuccess(toolId, Date.now() - startMs);
      success('PDF created — fully searchable text!');
    } catch (err: any) {
      trackError(toolId, err.message ?? 'PDF compilation failed');
      toastError(err.message ?? 'PDF compilation failed.');
      setStatus('loaded');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadPdf = () => {
    if (!processedBlob || !docxFile) return;
    // Clean base name — never double-extend
    const outputName = sanitizeDownloadFilename(`${getBaseName(docxFile.name)}.pdf`, 'output.pdf');

    try {
      exportOutputFile({ blob: processedBlob, filename: outputName, mimeType: 'application/pdf' });
      trackDownload(toolId, outputName, processedBlob.size, 0);
    } catch (err: any) {
      toastError(err.message || 'Download failed');
    }
  };

  const handleClear = () => {
    setDocxFile(null);
    setHtmlContent('');
    setRawText('');
    setProcessedBlob(null);
    setStatus('idle');
    setPreviewTab('preview');
    info('Workspace cleared.');
  };

  const showContent = (htmlContent || rawText) &&
    ((status === 'loaded' && !isProcessing) || status === 'converting' || status === 'converted');

  return (
    <div className="space-y-5 pb-20 md:pb-0">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* ── Left Panel ── */}
        <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
              Word to PDF Converter
            </h3>
            {docxFile && status !== 'converting' && (
              <button type="button" onClick={handleClear}
                className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1 cursor-pointer">
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            )}
          </div>

          {status === 'idle' && (
            <DropZone
              accept=".docx"
              onFilesSelected={handleFilesSelected}
              label="Upload Word document (.docx)"
              sublabel="Converts to a real searchable PDF in your browser — also previews the document"
            />
          )}

          {(status === 'loaded' || status === 'converting') && docxFile && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 border border-slate-200 p-3 rounded-xl bg-slate-50">
                <FileText className="h-8 w-8 text-indigo-600 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-700">{docxFile.name}</p>
                  <p className="text-[10px] text-slate-400 font-mono">{formatBytes(docxFile.size)}</p>
                </div>
              </div>

              <ActionBtn
                onClick={handleConvert}
                disabled={isProcessing}
                loading={isProcessing}
                className="w-full py-3 text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-100 cursor-pointer"
              >
                <span>{isProcessing ? 'Converting...' : 'Convert to PDF'}</span>
                {!isProcessing && <ArrowRight className="h-4 w-4" />}
              </ActionBtn>
            </div>
          )}

          {status === 'converted' && docxFile && (
            <div className="space-y-4">
              <div className="flex flex-col items-center gap-2 p-4 bg-emerald-50 border border-emerald-100 rounded-2xl text-center">
                <CheckCircle className="h-8 w-8 text-emerald-500" />
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-emerald-800">Conversion Successful!</p>
                  <p className="text-[10px] text-emerald-600/80 font-medium">Ready for download</p>
                </div>
              </div>

              <div className="flex items-center gap-3 border border-slate-100 p-3 rounded-xl bg-slate-50/50">
                <FileText className="h-7 w-7 text-indigo-500 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-600">{getBaseName(docxFile.name)}.pdf</p>
                  <p className="text-[10px] text-slate-400 font-mono">Searchable PDF Document</p>
                </div>
              </div>

              <div className="space-y-2">
                <ActionBtn
                  onClick={handleDownloadPdf}
                  className="w-full py-3 text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-100 cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  Download PDF Document
                </ActionBtn>

                <button type="button" onClick={handleClear}
                  className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer">
                  <RotateCcw className="h-3.5 w-3.5" />
                  Start Over
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── Right Panel — Preview / Viewer ── */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          {/* Tab bar — only shown when a document is loaded */}
          {showContent ? (
            <div className="bg-slate-100 rounded-2xl flex items-center gap-1 p-1">
              <div className="flex-1 flex gap-1">
                <button
                  type="button"
                  onClick={() => setPreviewTab('preview')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition ${
                    previewTab === 'preview'
                      ? 'bg-white text-slate-800 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Layout Preview
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('viewer')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition ${
                    previewTab === 'viewer'
                      ? 'bg-white text-slate-800 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Document Viewer
                </button>
              </div>
              {rawText && (
                <div className="pr-1 ml-2">
                  <CopyBtn value={rawText} />
                </div>
              )}
            </div>
          ) : (
            <div className="bg-slate-100 p-2.5 rounded-2xl flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <Eye className="h-3.5 w-3.5 text-slate-500 ml-2" />
              <span>Document Layout Preview</span>
            </div>
          )}

          <div className="flex-1 flex items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/50 min-h-[350px] overflow-hidden">
            {/* Empty states */}
            {status === 'idle' && (
              <div className="text-center text-slate-400 max-w-xs p-6">
                <FileText className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold">Upload a .docx Word document to preview its layout and convert to PDF.</p>
              </div>
            )}
            {status === 'loaded' && isProcessing && (
              <div className="text-center text-slate-400 p-6">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 text-indigo-600" />
                <p className="text-xs font-semibold">Loading document preview...</p>
              </div>
            )}

            {/* Layout Preview tab */}
            {showContent && previewTab === 'preview' && (
              <div className="w-full h-full relative">
                {status === 'converting' && (
                  <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-10 rounded-2xl">
                    <div className="text-center text-slate-600">
                      <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 text-indigo-600" />
                      <p className="text-xs font-semibold">Converting to PDF...</p>
                    </div>
                  </div>
                )}
                <div className="w-full max-h-[500px] overflow-y-auto bg-white p-6 text-slate-800 text-sm leading-relaxed prose max-w-none">
                  {htmlContent
                    ? <div dangerouslySetInnerHTML={{ __html: htmlContent }} />
                    : <pre className="whitespace-pre-wrap font-sans text-xs">{rawText}</pre>}
                </div>
              </div>
            )}

            {/* Document Viewer tab — styled like a real Word document */}
            {showContent && previewTab === 'viewer' && (
              <div className="w-full h-full overflow-y-auto bg-slate-200 p-4">
                {/* Paper page simulation */}
                <div
                  className="mx-auto bg-white shadow-2xl"
                  style={{
                    maxWidth: '794px', // A4 at 96dpi
                    minHeight: '1122px',
                    padding: '96px 76px',
                    fontFamily: 'Calibri, Arial, sans-serif',
                    fontSize: '11pt',
                    lineHeight: '1.6',
                    color: '#1e293b',
                  }}
                >
                  {/* Inject Word-like styles inline */}
                  <style>{`
                    .tv-docx-viewer h1 {
                      font-size: 22pt; font-weight: bold; color: #1e3a8a;
                      border-bottom: 1.5px solid #3b82f6; padding-bottom: 6px;
                      margin-top: 1.5em; margin-bottom: 0.5em;
                      font-family: Georgia, serif;
                    }
                    .tv-docx-viewer h2 {
                      font-size: 16pt; font-weight: bold; color: #1e3a8a;
                      border-bottom: 1px solid #e2e8f0; padding-bottom: 4px;
                      margin-top: 1.3em; margin-bottom: 0.4em;
                      font-family: Georgia, serif;
                    }
                    .tv-docx-viewer h3 {
                      font-size: 13pt; font-weight: bold; color: #1e3a8a;
                      margin-top: 1.1em; margin-bottom: 0.3em;
                    }
                    .tv-docx-viewer p {
                      margin-bottom: 0.9em; text-align: justify;
                    }
                    .tv-docx-viewer table {
                      width: 100%; border-collapse: collapse;
                      margin: 15px 0; font-size: 10pt;
                    }
                    .tv-docx-viewer th, .tv-docx-viewer td {
                      border: 1px solid #cbd5e1; padding: 8px 12px;
                    }
                    .tv-docx-viewer th {
                      background: #f1f5f9; font-weight: bold; color: #0f172a;
                    }
                    .tv-docx-viewer ul, .tv-docx-viewer ol {
                      margin-left: 20px; margin-bottom: 1em;
                    }
                    .tv-docx-viewer li { margin-bottom: 0.4em; }
                    .tv-docx-viewer img {
                      max-width: 100%; height: auto; display: block; margin: 15px auto;
                    }
                    .tv-docx-viewer blockquote {
                      border-left: 3px solid #94a3b8; padding-left: 12px;
                      color: #475569; font-style: italic; margin: 1em 0;
                    }
                  `}</style>
                  {htmlContent
                    ? <div className="tv-docx-viewer" dangerouslySetInnerHTML={{ __html: htmlContent }} />
                    : <pre className="whitespace-pre-wrap text-xs font-mono text-slate-700">{rawText}</pre>}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
