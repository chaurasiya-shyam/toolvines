'use client';

import { useState } from 'react';
import {
  Download, FileText, Loader2, Trash2, Eye, ArrowRight,
  RotateCcw, CheckCircle, Sparkles, AlertCircle,
} from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { useToast } from '@/lib/hooks/useToast';
import PdfViewer from '@/components/tools/shared/PdfViewer';
import { exportOutputFile, formatBytes } from '@/lib/tool-utils';
import { trackUpload, trackDownload, trackSuccess, trackError } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { decryptPDF, isEncryptedSync } from './pdfEncryptHelper';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { sanitizeHtml } from '@/lib/sanitize-client';

const PDF_JS_SRC = 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js';
const PDF_JS_WORKER_SRC = 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js';

async function loadPdfJs() {
  if (typeof window === 'undefined') return null;
  if ((window as any).pdfjsLib) return (window as any).pdfjsLib;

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
  if (!pdfjs) throw new Error('Could not initialize PDF rendering engine.');
  pdfjs.GlobalWorkerOptions.workerSrc = PDF_JS_WORKER_SRC;
  return pdfjs;
}

/** Strip all known document extensions so we never get double extensions like .pdf.docx */
function getBaseName(filename: string): string {
  return filename.replace(/\.(pdf|docx?|rtf|odt|txt|doc)$/i, '');
}

export default function PdfToWord({ tool }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();
  const toolId = tool?.id || 'pdf-to-word';

  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [extractedText, setExtractedText] = useState<string>('');
  const [htmlContent, setHtmlContent] = useState<string>('');
  const [status, setStatus] = useState<'idle' | 'loaded' | 'converting' | 'converted'>('idle');
  const [progressMsg, setProgressMsg] = useState<string>('');
  const [requiresPassword, setRequiresPassword] = useState<boolean>(false);
  const [pdfPassword, setPdfPassword] = useState<string>('');
  const [aiStatus, setAiStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [aiError, setAiError] = useState<string>('');

  const handleFilesSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'pdf') {
      toastError('Only .pdf files are supported.');
      return;
    }

    setPdfFile(file);
    setStatus('loaded');
    setExtractedText('');
    setHtmlContent('');
    setPdfPassword('');
    setAiStatus('idle');
    setAiError('');

    try {
      const buffer = await file.arrayBuffer();
      setRequiresPassword(isEncryptedSync(new Uint8Array(buffer)));
    } catch {
      setRequiresPassword(false);
    }

    trackUpload(toolId, file.name, file.size);
  };

  const handleConvert = async () => {
    if (!pdfFile) return;
    setStatus('converting');
    setProgressMsg('Initializing PDF parsing engine...');
    setAiStatus('idle');
    setAiError('');

    try {
      const pdfjs = await loadPdfJs();
      let arrayBuffer = await pdfFile.arrayBuffer();
      let rawBytes = new Uint8Array(arrayBuffer);

      if (isEncryptedSync(rawBytes)) {
        if (!pdfPassword) {
          setRequiresPassword(true);
          throw new Error('This PDF is password-protected. Please enter the correct password.');
        }
        setProgressMsg('Decrypting password-protected PDF...');
        rawBytes = new Uint8Array(await decryptPDF(rawBytes, pdfPassword));
        arrayBuffer = rawBytes.buffer as ArrayBuffer;
        setRequiresPassword(false);
      }

      const pdfDoc = await pdfjs.getDocument({ data: arrayBuffer }).promise;
      const totalPages = pdfDoc.numPages;

      let fullText = '';
      let docHtml = '';

      for (let i = 1; i <= totalPages; i++) {
        setProgressMsg(`Extracting text from page ${i} of ${totalPages}...`);
        const page = await pdfDoc.getPage(i);
        const textContent = await page.getTextContent();
        const items = textContent.items as any[];

        // Sort top-to-bottom, left-to-right
        items.sort((a, b) => {
          if (Math.abs(a.transform[5] - b.transform[5]) < 5) return a.transform[4] - b.transform[4];
          return b.transform[5] - a.transform[5];
        });

        // Group into lines by Y proximity
        const lines: any[][] = [];
        let current: any[] = [];
        let prevY = -1;
        for (const item of items) {
          if (prevY === -1 || Math.abs(item.transform[5] - prevY) < 6) {
            current.push(item);
            prevY = item.transform[5];
          } else {
            lines.push(current);
            current = [item];
            prevY = item.transform[5];
          }
        }
        if (current.length > 0) lines.push(current);
        for (const line of lines) line.sort((a, b) => a.transform[4] - b.transform[4]);

        if (i > 1) {
          docHtml += `<div style="page-break-before:always;margin-top:30px;border-top:1px dashed #cbd5e1;padding-top:15px;"></div>`;
        }
        docHtml += `<div class="pdf-page-marker">— Page ${i} —</div>`;

        for (const lineItems of lines) {
          let lineText = '';
          let lineHtml = '';
          let maxFont = 0;

          for (const item of lineItems) {
            const str = item.str || '';
            lineText += str + ' ';
            const sz = Math.abs(item.transform[0] || item.transform[3] || 10);
            if (sz > maxFont) maxFont = sz;
            const bold = /bold|heavy|black/i.test(item.fontName || '');
            const italic = /italic|oblique/i.test(item.fontName || '');
            let esc = str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            if (bold) esc = `<strong>${esc}</strong>`;
            if (italic) esc = `<em>${esc}</em>`;
            lineHtml += esc + ' ';
          }

          fullText += lineText.trim() + '\n';
          const ch = lineHtml.trim();
          if (ch) {
            if (maxFont > 20) docHtml += `<h1>${ch}</h1>`;
            else if (maxFont > 14) docHtml += `<h2>${ch}</h2>`;
            else if (maxFont > 11.5) docHtml += `<h3>${ch}</h3>`;
            else docHtml += `<p>${ch}</p>`;
          }
        }

        fullText += `--- Page ${i} ---\n\n`;
      }

      setExtractedText(fullText);
      setHtmlContent(sanitizeHtml(docHtml));
      setStatus('converted');
      success('PDF text extracted successfully.');
    } catch (err: any) {
      trackError(toolId, err.message || 'PDF parse error');
      toastError(err.message || 'Could not parse the PDF document.');
      setStatus('loaded');
    }
  };

  /**
   * Calls the server-side AI orchestrator to clean up and improve
   * the extracted text formatting before packaging into .docx.
   */
  const handleAiFormat = async () => {
    if (!extractedText.trim()) return;
    setAiStatus('loading');
    setAiError('');

    try {
      const res = await fetch('/api/ai/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tool: 'pdf-ocr-tool',
          prompt: extractedText.slice(0, 12000), // respect token limits
        }),
      });

      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(json.message || 'AI formatting failed.');
      }

      // Replace htmlContent with AI-cleaned version wrapped in paragraphs
      const cleaned: string = json.data || '';
      const newHtml = cleaned
        .split('\n')
        .map((line: string) => line.trim())
        .filter((line: string) => line.length > 0)
        .map((line: string) => {
          // Detect heading-like lines (ALL CAPS, short lines, ends without period)
          if (line.length < 80 && line === line.toUpperCase() && /[A-Z]/.test(line)) {
            return `<h2>${line}</h2>`;
          }
          return `<p>${line}</p>`;
        })
        .join('');

      setHtmlContent(sanitizeHtml(newHtml));
      setExtractedText(cleaned);
      setAiStatus('done');
      success('AI formatting applied — document structure improved!');
    } catch (err: any) {
      setAiStatus('error');
      setAiError(err.message || 'AI formatting unavailable.');
    }
  };

  /**
   * Generates a real Open XML .docx file via the `docx` npm package.
   * Uses dynamic import so the ~1MB library loads only on demand.
   */
  const handleDownloadDocx = async () => {
    if (!pdfFile || !htmlContent) return;
    const startMs = Date.now();

    try {
      const {
        Document, Packer, Paragraph, TextRun, HeadingLevel, PageBreak,
      } = await import('docx');

      const parser = new DOMParser();
      const dom = parser.parseFromString(htmlContent, 'text/html');
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const docChildren: any[] = [];

      const processEl = (el: Element) => {
        if (el.classList.contains('pdf-page-marker')) return;

        const tag = el.tagName.toLowerCase();
        const text = el.textContent?.trim() ?? '';

        if (tag === 'div') {
          docChildren.push(new Paragraph({ children: [new PageBreak()] }));
          return;
        }
        if (!text) return;

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const runs: any[] = [];
        const buildRuns = (node: ChildNode) => {
          if (node.nodeType === Node.TEXT_NODE) {
            const t = node.textContent ?? '';
            if (t) runs.push(new TextRun(t));
          } else if (node.nodeType === Node.ELEMENT_NODE) {
            const child = node as Element;
            const ct = child.tagName.toLowerCase();
            const childText = child.textContent ?? '';
            if (!childText) return;
            if (ct === 'strong' || ct === 'b') {
              runs.push(new TextRun({ text: childText, bold: true }));
            } else if (ct === 'em' || ct === 'i') {
              runs.push(new TextRun({ text: childText, italics: true }));
            } else {
              child.childNodes.forEach(buildRuns);
            }
          }
        };
        el.childNodes.forEach(buildRuns);

        const children = runs.length > 0 ? runs : [new TextRun(text)];

        if (tag === 'h1') {
          docChildren.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children, spacing: { before: 360, after: 120 } }));
        } else if (tag === 'h2') {
          docChildren.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children, spacing: { before: 280, after: 100 } }));
        } else if (tag === 'h3') {
          docChildren.push(new Paragraph({ heading: HeadingLevel.HEADING_3, children, spacing: { before: 200, after: 80 } }));
        } else {
          docChildren.push(new Paragraph({ children, spacing: { before: 120, after: 120 } }));
        }
      };

      Array.from(dom.body.children).forEach(el => processEl(el as Element));

      if (docChildren.length === 0 && extractedText) {
        extractedText.split('\n').forEach(line => {
          const t = line.trim();
          if (t && !t.match(/^--- Page \d+ ---$/)) {
            docChildren.push(new Paragraph({ text: t }));
          }
        });
      }
      if (docChildren.length === 0) {
        docChildren.push(new Paragraph({ text: 'No content could be extracted from this PDF.' }));
      }

      const doc = new Document({
        creator: 'ToolVines',
        title: getBaseName(pdfFile.name),
        description: 'Converted from PDF by ToolVines',
        sections: [{
          properties: {
            page: { margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } },
          },
          children: docChildren,
        }],
      });

      const blob = await Packer.toBlob(doc);
      // Clean filename — never double-extend
      const outputName = `${getBaseName(pdfFile.name)}.docx`;

      exportOutputFile({
        blob,
        filename: outputName,
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });
      trackDownload(toolId, outputName, blob.size, Date.now() - startMs);
      trackSuccess(toolId, Date.now() - startMs);
      success('Word document (.docx) downloaded successfully.');
    } catch (err: any) {
      trackError(toolId, err.message ?? 'DOCX export error');
      toastError('Could not generate Word document. Please try again.');
    }
  };

  const handleClear = () => {
    setPdfFile(null);
    setExtractedText('');
    setHtmlContent('');
    setStatus('idle');
    setProgressMsg('');
    setRequiresPassword(false);
    setPdfPassword('');
    setAiStatus('idle');
    setAiError('');
    info('Workspace cleared.');
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* ── Left Panel ── */}
        <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
              PDF to Word Converter
            </h3>
            {pdfFile && status !== 'converting' && (
              <button
                type="button"
                onClick={handleClear}
                className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            )}
          </div>

          {/* Idle — drop zone */}
          {status === 'idle' && (
            <DropZone
              accept=".pdf"
              onFilesSelected={handleFilesSelected}
              label="Upload PDF document (.pdf)"
              sublabel="Extracts text and converts to real Word .docx format"
            />
          )}

          {/* Loaded or Converting — file info + status */}
          {(status === 'loaded' || status === 'converting') && pdfFile && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 border border-slate-200 p-3 rounded-xl bg-slate-50">
                <FileText className="h-8 w-8 text-indigo-600 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-700">{pdfFile.name}</p>
                  <p className="text-[10px] text-slate-400 font-mono">{formatBytes(pdfFile.size)}</p>
                </div>
              </div>

              {status === 'loaded' && requiresPassword && (
                <div className="space-y-1.5 animate-in fade-in duration-150">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block" htmlFor="pdf-pwd-input">
                    🔒 PDF Password
                  </label>
                  <PasswordInput
                    id="pdf-pwd-input"
                    value={pdfPassword}
                    onChange={(e) => setPdfPassword(e.target.value)}
                    placeholder="Enter PDF password to decrypt"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-hidden transition shadow-2xs"
                  />
                </div>
              )}

              {status === 'converting' ? (
                <div className="py-4 text-center border-t border-slate-100 space-y-2 animate-in fade-in duration-150">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto text-indigo-600" />
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-700">Converting Document...</p>
                    <p className="text-[10px] text-slate-500 font-medium font-mono">{progressMsg}</p>
                  </div>
                </div>
              ) : (
                <ActionBtn
                  onClick={handleConvert}
                  className="w-full py-3 text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-100 cursor-pointer"
                >
                  <span>Convert to Word</span>
                  <ArrowRight className="h-4 w-4" />
                </ActionBtn>
              )}
            </div>
          )}

          {/* Converted — download + AI */}
          {status === 'converted' && pdfFile && (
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
                  <p className="truncate text-xs font-bold text-slate-600">{getBaseName(pdfFile.name)}.docx</p>
                  <p className="text-[10px] text-slate-400 font-mono">Word Document (Open XML .docx)</p>
                </div>
              </div>

              {/* AI Formatting Button */}
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-indigo-500 shrink-0" />
                  <p className="text-xs font-bold text-indigo-700">AI Format Improvement</p>
                </div>
                <p className="text-[10px] text-indigo-600/80 leading-relaxed">
                  Use AI to clean up OCR noise, fix spacing, and improve paragraph structure before downloading.
                </p>
                {aiStatus === 'error' && (
                  <div className="flex items-center gap-1.5 text-[10px] text-rose-600 font-medium">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {aiError}
                  </div>
                )}
                {aiStatus === 'done' && (
                  <p className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                    <CheckCircle className="h-3.5 w-3.5" /> AI formatting applied!
                  </p>
                )}
                <button
                  type="button"
                  onClick={handleAiFormat}
                  disabled={aiStatus === 'loading'}
                  className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  {aiStatus === 'loading'
                    ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Improving format...</>
                    : <><Sparkles className="h-3.5 w-3.5" /> Improve with AI</>}
                </button>
              </div>

              <div className="space-y-2">
                <ActionBtn
                  onClick={handleDownloadDocx}
                  className="w-full py-3 text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-100 cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  Download Word Document
                </ActionBtn>

                <button
                  type="button"
                  onClick={handleClear}
                  className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Start Over
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── Right Panel — Preview ── */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="bg-slate-100 p-2.5 rounded-2xl flex items-center gap-1.5 text-xs font-bold text-slate-600">
            <Eye className="h-3.5 w-3.5 text-slate-500 ml-2" />
            <span>Extracted Document Preview</span>
            {aiStatus === 'done' && (
              <span className="ml-2 flex items-center gap-1 text-indigo-600 text-[10px]">
                <Sparkles className="h-3 w-3" /> AI Enhanced
              </span>
            )}
            {status === 'converted' && extractedText && (
              <div className="ml-auto mr-1">
                <CopyBtn value={extractedText} />
              </div>
            )}
          </div>

          <div className="flex-1 flex items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/50 p-6 min-h-[350px]">
            {status === 'idle' && (
              <div className="text-center text-slate-400 max-w-xs">
                <FileText className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold">Upload a PDF document to review the extracted text.</p>
              </div>
            )}
            {status === 'loaded' && pdfFile && (
              <div className="w-full h-full min-h-[420px] max-h-[600px] overflow-hidden flex flex-col bg-white rounded-xl border border-slate-200 shadow-inner">
                <PdfViewer file={pdfFile} filename={pdfFile.name} password={pdfPassword} />
              </div>
            )}
            {status === 'converting' && (
              <div className="text-center text-slate-400">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 text-indigo-600" />
                <p className="text-xs font-semibold">{progressMsg}</p>
              </div>
            )}
            {status === 'converted' && (
              <div className="w-full max-h-[500px] overflow-y-auto bg-white border border-slate-200 p-6 rounded-xl shadow-inner text-slate-800 text-sm leading-relaxed prose max-w-none">
                {aiStatus === 'loading' && (
                  <div className="flex items-center justify-center gap-2 py-4 text-indigo-600">
                    <Loader2 className="h-5 w-5 animate-spin" />
                    <span className="text-xs font-semibold">AI is improving formatting…</span>
                  </div>
                )}
                {htmlContent ? (
                  <div dangerouslySetInnerHTML={{ __html: htmlContent }} />
                ) : (
                  <pre className="whitespace-pre-wrap font-sans text-xs">{extractedText}</pre>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
