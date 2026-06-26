'use client';

import { useState, useCallback } from 'react';
import { Download, FileText, Loader2, Sparkles, Trash2, Eye } from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { useToast } from '@/lib/hooks/useToast';
import { triggerDownload, formatBytes } from '@/lib/tool-utils';
import { trackUpload, trackDownload, trackSuccess, trackError } from '@/lib/analytics/tool-events';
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

export default function WordToPdf({ tool }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();

  const [docxFile, setDocxFile] = useState<File | null>(null);
  const [htmlContent, setHtmlContent] = useState<string>('');
  const [rawText, setRawText] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [processedBlob, setProcessedBlob] = useState<Blob | null>(null);

  const handleFilesSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    
    // Validate file type
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'docx') {
      toastError('Only .docx Word files are supported currently.');
      return;
    }

    setDocxFile(file);
    trackUpload(tool.id, file.name, file.size);
    setIsProcessing(true);

    try {
      const mammoth = await loadMammoth();
      const arrayBuffer = await file.arrayBuffer();
      
      const [htmlResult, textResult] = await Promise.all([
        mammoth.convertToHtml({ arrayBuffer }),
        mammoth.extractRawText({ arrayBuffer })
      ]);

      setHtmlContent(htmlResult.value);
      setRawText(textResult.value);
      setProcessedBlob(null);
      success('Word document loaded successfully.');
    } catch (err: any) {
      trackError(tool.id, err.message || 'Docx load error');
      toastError(err.message || 'Could not parse the uploaded Word document.');
      setDocxFile(null);
    } finally {
      setIsProcessing(false);
    }
  };

  const generatePdf = useCallback(async () => {
    if (!docxFile || (!htmlContent && !rawText)) return null;
    setIsProcessing(true);
    const startMs = Date.now();

    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4',
      });

      const parser = new DOMParser();
      const docHtml = parser.parseFromString(htmlContent || `<p>${rawText}</p>`, 'text/html');
      const elements = docHtml.body.children;

      let y = 20;
      const marginX = 20;
      const pageHeight = 277; // A4 standard is 297mm, leave margin
      const pageWidth = 170; // A4 standard is 210mm, leave margin

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(11);

      if (elements.length === 0 && rawText) {
        // Fallback for plain text parsing
        const lines = doc.splitTextToSize(rawText, pageWidth);
        for (const line of lines) {
          if (y > pageHeight) {
            doc.addPage();
            y = 20;
          }
          doc.text(line, marginX, y);
          y += 6;
        }
      } else {
        for (let i = 0; i < elements.length; i++) {
          const el = elements[i];
          const tagName = el.tagName.toLowerCase();
          const textContent = el.textContent || '';
          if (!textContent.trim()) continue;

          let fontSize = 11;
          let fontStyle = 'normal';
          let spacing = 5;

          if (tagName === 'h1') {
            fontSize = 20;
            fontStyle = 'bold';
            spacing = 8;
          } else if (tagName === 'h2') {
            fontSize = 16;
            fontStyle = 'bold';
            spacing = 7;
          } else if (tagName === 'h3') {
            fontSize = 13;
            fontStyle = 'bold';
            spacing = 6;
          } else if (tagName === 'strong' || el.querySelector('strong')) {
            fontStyle = 'bold';
          }

          doc.setFont('Helvetica', fontStyle);
          doc.setFontSize(fontSize);

          const lines = doc.splitTextToSize(textContent, pageWidth);
          for (const line of lines) {
            if (y + fontSize / 3 > pageHeight) {
              doc.addPage();
              y = 20;
            }
            doc.text(line, marginX, y);
            y += (fontSize * 0.35) + 1.5; // Line height spacing
          }
          y += spacing; // Space after elements
        }
      }

      const pdfBytes = doc.output('arraybuffer');
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      setProcessedBlob(blob);
      trackSuccess(tool.id, Date.now() - startMs);
      success('PDF converted successfully.');
      return blob;
    } catch (err: any) {
      trackError(tool.id, err.message || 'PDF compilation failed');
      toastError(err.message || 'PDF compilation failed.');
      return null;
    } finally {
      setIsProcessing(false);
    }
  }, [docxFile, htmlContent, rawText, tool.id, success, toastError]);

  const handleDownloadPdf = async () => {
    let blob = processedBlob;
    if (!blob) {
      blob = await generatePdf();
    }
    if (!blob || !docxFile) return;

    const outputName = docxFile.name.replace(/\.[^.]+$/, '') + '.pdf';
    triggerDownload(blob, outputName);
    trackDownload(tool.id, outputName, blob.size, 0);
  };

  const handleClear = () => {
    setDocxFile(null);
    setHtmlContent('');
    setRawText('');
    setProcessedBlob(null);
    info('Workspace cleared.');
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Upload Panel */}
        <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
              Word to PDF Converter
            </h3>
            {docxFile && (
              <button
                type="button"
                onClick={handleClear}
                className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear File
              </button>
            )}
          </div>

          {!docxFile ? (
            <DropZone
              accept=".docx"
              onFilesSelected={handleFilesSelected}
              label="Upload Word document (.docx)"
              sublabel="Loads and parses document layout in your browser"
            />
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3 border border-slate-200 p-3 rounded-xl bg-slate-50">
                <FileText className="h-8 w-8 text-indigo-600 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-700">{docxFile.name}</p>
                  <p className="text-[10px] text-slate-400 font-mono">{formatBytes(docxFile.size)}</p>
                </div>
              </div>

              <div className="space-y-3">
                <ActionBtn
                  onClick={handleDownloadPdf}
                  disabled={isProcessing}
                  className="w-full py-3 text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-100"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Converting document...
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      {processedBlob ? 'Download PDF Output' : 'Convert & Download PDF'}
                    </>
                  )}
                </ActionBtn>

                {!processedBlob && (
                  <button
                    type="button"
                    onClick={generatePdf}
                    disabled={isProcessing}
                    className="w-full py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Compile PDF Preview
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Preview Panel */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="bg-slate-100 p-2.5 rounded-2xl flex items-center justify-between text-xs font-bold text-slate-600">
            <span className="px-2 flex items-center gap-1.5">
              <Eye className="h-3.5 w-3.5 text-slate-500" />
              Document Layout Preview
            </span>
          </div>

          <div className="flex-1 flex items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/50 p-6 min-h-[350px]">
            {!docxFile ? (
              <div className="text-center text-slate-400 max-w-xs">
                <FileText className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold">Upload a .docx Word document to review the layout formatting.</p>
              </div>
            ) : (
              <div className="w-full max-h-[500px] overflow-y-auto bg-white border border-slate-200 p-6 rounded-xl shadow-inner text-slate-800 text-sm leading-relaxed prose max-w-none">
                {htmlContent ? (
                  <div dangerouslySetInnerHTML={{ __html: htmlContent }} />
                ) : (
                  <pre className="whitespace-pre-wrap font-sans text-xs">{rawText}</pre>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
