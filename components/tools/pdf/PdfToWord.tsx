'use client';

import { useState, useCallback } from 'react';
import { Download, FileText, Loader2, Trash2, Eye } from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { useToast } from '@/lib/hooks/useToast';
import { triggerDownload, formatBytes } from '@/lib/tool-utils';
import { trackUpload, trackDownload, trackSuccess, trackError } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';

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

export default function PdfToWord({ tool }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();

  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [extractedText, setExtractedText] = useState<string>('');
  const [htmlContent, setHtmlContent] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [progressMsg, setProgressMsg] = useState<string>('');

  const handleFilesSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    
    // Validate file type
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'pdf') {
      toastError('Only .pdf files are supported.');
      return;
    }

    setPdfFile(file);
    trackUpload(tool.id, file.name, file.size);
    setIsProcessing(true);
    setProgressMsg('Initializing PDF parsing engine...');

    try {
      const pdfjs = await loadPdfJs();
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
      const pdfDoc = await loadingTask.promise;

      let fullText = '';
      let docHtml = '';
      const totalPages = pdfDoc.numPages;

      for (let i = 1; i <= totalPages; i++) {
        setProgressMsg(`Extracting text from page ${i} of ${totalPages}...`);
        const page = await pdfDoc.getPage(i);
        const textContent = await page.getTextContent();
        
        const items = textContent.items as any[];
        
        // Sort items by coordinate Y descending (top-to-bottom) then X ascending (left-to-right)
        items.sort((a, b) => {
          if (Math.abs(a.transform[5] - b.transform[5]) < 5) {
            return a.transform[4] - b.transform[4];
          }
          return b.transform[5] - a.transform[5];
        });

        let pageText = '';
        let lastY = -1;
        
        for (const item of items) {
          if (lastY !== -1 && Math.abs(item.transform[5] - lastY) > 5) {
            pageText += '\n';
          }
          pageText += item.str + ' ';
          lastY = item.transform[5];
        }

        fullText += `--- Page ${i} ---\n${pageText}\n\n`;
        
        // Wrap page text into HTML paragraphs
        const pLines = pageText.split('\n');
        docHtml += `<h2>Page ${i}</h2>`;
        for (const line of pLines) {
          if (line.trim()) {
            docHtml += `<p>${line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`;
          }
        }
      }

      setExtractedText(fullText);
      setHtmlContent(docHtml);
      success('PDF text extracted successfully.');
    } catch (err: any) {
      trackError(tool.id, err.message || 'PDF parse error');
      toastError(err.message || 'Could not parse the PDF document.');
      setPdfFile(null);
    } finally {
      setIsProcessing(false);
      setProgressMsg('');
    }
  };

  const handleDownloadWord = () => {
    if (!pdfFile || !htmlContent) return;
    setIsProcessing(true);
    const startMs = Date.now();

    try {
      // Package into Microsoft Word compatible HTML template
      const wordDocContent = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' 
              xmlns:w='urn:schemas-microsoft-com:office:word' 
              xmlns='http://www.w3.org/TR/REC-html40'>
        <head>
          <title>Exported Document</title>
          <!--[if gte mso 9]>
          <xml>
            <w:WordDocument>
              <w:View>Print</w:View>
              <w:Zoom>90</w:Zoom>
              <w:DoNotOptimizeForBrowser/>
            </w:WordDocument>
          </xml>
          <![endif]-->
          <style>
            body { font-family: 'Calibri', 'Arial', sans-serif; line-height: 1.5; padding: 1in; }
            p { margin-bottom: 10pt; }
            h2 { font-family: 'Georgia', serif; color: #1e3a8a; margin-top: 18pt; margin-bottom: 6pt; font-size: 16pt; border-bottom: 1px solid #e5e7eb; padding-bottom: 4pt; }
          </style>
        </head>
        <body>
          ${htmlContent}
        </body>
        </html>
      `;

      const blob = new Blob([wordDocContent], { type: 'application/msword' });
      const outputName = pdfFile.name.replace(/\.[^.]+$/, '') + '.docx';
      
      triggerDownload(blob, outputName);
      trackDownload(tool.id, outputName, blob.size, Date.now() - startMs);
      trackSuccess(tool.id, Date.now() - startMs);
      success('Word document generated successfully.');
    } catch (err: any) {
      trackError(tool.id, err.message || 'Word export error');
      toastError('Could not generate Word document.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClear = () => {
    setPdfFile(null);
    setExtractedText('');
    setHtmlContent('');
    info('Workspace cleared.');
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Upload Panel */}
        <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
              PDF to Word Converter
            </h3>
            {pdfFile && (
              <button
                type="button"
                onClick={handleClear}
                className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear File
              </button>
            )}
          </div>

          {!pdfFile ? (
            <DropZone
              accept=".pdf"
              onFilesSelected={handleFilesSelected}
              label="Upload PDF document (.pdf)"
              sublabel="Extracts text pages and packages into docx layout in your browser"
            />
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3 border border-slate-200 p-3 rounded-xl bg-slate-50">
                <FileText className="h-8 w-8 text-indigo-600 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-700">{pdfFile.name}</p>
                  <p className="text-[10px] text-slate-400 font-mono">{formatBytes(pdfFile.size)}</p>
                </div>
              </div>

              <div className="space-y-3">
                <ActionBtn
                  onClick={handleDownloadWord}
                  disabled={isProcessing || !htmlContent}
                  className="w-full py-3 text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-100"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {progressMsg || 'Processing...'}
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      Convert & Download DOCX
                    </>
                  )}
                </ActionBtn>
              </div>
            </div>
          )}
        </div>

        {/* Right Preview Panel */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="bg-slate-100 p-2.5 rounded-2xl flex items-center justify-between text-xs font-bold text-slate-600">
            <span className="px-2 flex items-center gap-1.5">
              <Eye className="h-3.5 w-3.5 text-slate-500" />
              Extracted Document Preview
            </span>
          </div>

          <div className="flex-1 flex items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/50 p-6 min-h-[350px]">
            {!pdfFile ? (
              <div className="text-center text-slate-400 max-w-xs">
                <FileText className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold">Upload a PDF document to review the extracted text.</p>
              </div>
            ) : isProcessing ? (
              <div className="text-center text-slate-400">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 text-indigo-600" />
                <p className="text-xs font-semibold">{progressMsg}</p>
              </div>
            ) : (
              <div className="w-full max-h-[500px] overflow-y-auto bg-white border border-slate-200 p-6 rounded-xl shadow-inner text-slate-800 text-sm leading-relaxed prose max-w-none">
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
