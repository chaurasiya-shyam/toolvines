'use client';

import { useState } from 'react';
import { Download, FileText, Loader2, Trash2, Eye, ArrowRight, RotateCcw, CheckCircle } from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { useToast } from '@/lib/hooks/useToast';
import { formatBytes, exportOutputFile } from '@/lib/tool-utils';
import { sanitizeDownloadFilename } from '@/lib/validation';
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

import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas-pro';



export default function WordToPdf({ tool }: ToolRendererProps) {
  const { success, error: toastError, info } = useToast();

  const [docxFile, setDocxFile] = useState<File | null>(null);
  const [htmlContent, setHtmlContent] = useState<string>('');
  const [rawText, setRawText] = useState<string>('');
  const [status, setStatus] = useState<'idle' | 'loaded' | 'converting' | 'converted'>('idle');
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
    setStatus('loaded');
    setHtmlContent('');
    setRawText('');
    setProcessedBlob(null);
    trackUpload(tool.id, file.name, file.size);
    setIsProcessing(true);

    try {
      const mammoth = await loadMammoth();
      const arrayBuffer = await file.arrayBuffer();
      
      let htmlVal = '';
      let textVal = '';
      
      try {
        const [htmlResult, textResult] = await Promise.all([
          mammoth.convertToHtml({ arrayBuffer }),
          mammoth.extractRawText({ arrayBuffer })
        ]);
        htmlVal = htmlResult.value;
        textVal = textResult.value;
      } catch (mammothErr: any) {
        // Fallback: Check if this file is actually a raw HTML/text file named .docx
        const text = await file.text();
        const trimmed = text.trim();
        if (trimmed.startsWith('<html') || trimmed.includes('<body') || trimmed.includes('<p>') || trimmed.includes('xmlns:w=')) {
          htmlVal = text;
          textVal = text.replace(/<[^>]*>/g, '');
        } else {
          throw mammothErr;
        }
      }

      setHtmlContent(htmlVal);
      setRawText(textVal);
      success('Word document loaded successfully.');
    } catch (err: any) {
      trackError(tool.id, err.message || 'Docx load error');
      toastError(err.message || 'Could not parse the uploaded Word document.');
      setDocxFile(null);
      setStatus('idle');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConvert = async () => {
    if (!docxFile || (!htmlContent && !rawText)) return;
    setIsProcessing(true);
    setStatus('converting');
    const startMs = Date.now();

    // Build a sandboxed off-screen container with only safe (non-oklch) styles.
    // html2canvas-pro renders it natively, supporting oklch without any crashes.
    const printContainer = document.createElement('div');
    printContainer.style.cssText = [
      'position:fixed', 'top:0', 'left:0',
      'width:794px',          // ~A4 at 96 dpi
      'background:#ffffff',
      'font-family:Calibri,Arial,sans-serif',
      'font-size:11pt',
      'color:#1e293b',
      'line-height:1.6',
      'padding:96px 76px',    // ~1in margins at 96 dpi
      'box-sizing:border-box',
      'z-index:-9999',
      'visibility:hidden',
    ].join(';');

    printContainer.innerHTML = htmlContent || `<p>${rawText.replace(/\n/g, '<br>')}</p>`;

    // Safe inline stylesheet — NO oklch, all plain hex/rgb colours
    const docStyles = document.createElement('style');
    docStyles.textContent = `
      h1,h2,h3 { font-family:'Georgia',serif; color:#1e3a8a; margin-top:1.5em; margin-bottom:0.5em; }
      h1 { font-size:22pt; border-bottom:1.5px solid #3b82f6; padding-bottom:6px; }
      h2 { font-size:16pt; border-bottom:1px solid #e2e8f0; padding-bottom:4px; }
      h3 { font-size:13pt; }
      p  { margin-bottom:1em; text-align:justify; }
      img { max-width:100%; height:auto; display:block; margin:15px auto; }
      table { width:100%; border-collapse:collapse; margin:15px 0; font-size:10pt; }
      th,td { border:1px solid #cbd5e1; padding:8px 12px; }
      th { background:#f1f5f9; font-weight:bold; color:#0f172a; }
      ul,ol { margin-left:20px; margin-bottom:1em; }
      li { margin-bottom:0.5em; }
    `;
    printContainer.appendChild(docStyles);
    document.body.appendChild(printContainer);

    try {
      // html2canvas-pro natively supports oklch/oklab — no patching needed
      const canvas = await html2canvas(printContainer, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
      });

      // A4 dimensions in mm
      const PDF_W = 210;
      const PDF_H = 297;

      // Generate safe output filename before creating PDF
      const nameWithoutExt = docxFile.name.replace(/\.[^.]+$/, '');
      const safeFilename = sanitizeDownloadFilename(`${nameWithoutExt}.pdf`, 'output.pdf');

      const pdf = new jsPDF({ 
        unit: 'mm', 
        format: 'a4', 
        orientation: 'portrait'
      });

      // Set PDF metadata to ensure correct filename
      pdf.setProperties({
        title: nameWithoutExt,
        subject: 'Word to PDF Conversion',
        creator: 'ToolVines',
        keywords: 'word, pdf, conversion'
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.97);
      const canvasAspect = canvas.width / canvas.height;

      const contentW = PDF_W;
      const contentH = contentW / canvasAspect;

      if (contentH <= PDF_H) {
        pdf.addImage(imgData, 'JPEG', 0, 0, contentW, contentH);
      } else {
        let remainingH = contentH;
        let yOffset = 0;
        while (remainingH > 0) {
          pdf.addImage(imgData, 'JPEG', 0, -yOffset, contentW, contentH);
          remainingH -= PDF_H;
          yOffset += PDF_H;
          if (remainingH > 0) pdf.addPage();
        }
      }

      // Get PDF as Uint8Array and wrap in proper blob
      const pdfBytes = pdf.output('arraybuffer');
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      
      // Store both blob and filename for download
      setProcessedBlob(blob);
      setStatus('converted');
      trackSuccess(tool.id, Date.now() - startMs);
      success('PDF converted successfully.');
    } catch (err: any) {
      trackError(tool.id, err.message || 'PDF compilation failed');
      toastError(err.message || 'PDF compilation failed.');
      setStatus('loaded');
    } finally {
      if (printContainer.parentNode) document.body.removeChild(printContainer);
      setIsProcessing(false);
    }
  };

  const handleDownloadPdf = () => {
    if (!processedBlob || !docxFile) return;
    const nameWithoutExt = docxFile.name.replace(/\.[^.]+$/, '');
    const outputName = sanitizeDownloadFilename(`${nameWithoutExt}.pdf`, 'output.pdf');
    
    try {
      exportOutputFile({
        blob: processedBlob,
        filename: outputName,
        mimeType: 'application/pdf'
      });
      trackDownload(tool.id, outputName, processedBlob.size, 0);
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
    info('Workspace cleared.');
  };

  return (
    <div className="space-y-5 pb-20 md:pb-0">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Upload Panel */}
        <div className="lg:col-span-5 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700">
              Word to PDF Converter
            </h3>
            {docxFile && status !== 'converting' && (
              <button
                type="button"
                onClick={handleClear}
                className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear File
              </button>
            )}
          </div>

          {status === 'idle' && (
            <DropZone
              accept=".docx"
              onFilesSelected={handleFilesSelected}
              label="Upload Word document (.docx)"
              sublabel="Loads and parses document layout in your browser"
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

          {false && status === 'converting' && (
            <div className="space-y-4 py-6 text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-indigo-600" />
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-700">Converting Document...</p>
                <p className="text-[11px] text-slate-450 font-medium">Rendering high-fidelity PDF layout...</p>
              </div>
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
                  <p className="truncate text-xs font-bold text-slate-600">{docxFile.name.replace(/\.[^.]+$/, '') + '.pdf'}</p>
                  <p className="text-[10px] text-slate-400 font-mono">PDF Document Format</p>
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

        {/* Right Preview Panel */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="bg-slate-100 p-2.5 rounded-2xl flex items-center justify-between text-xs font-bold text-slate-600">
            <span className="px-2 flex items-center gap-1.5">
              <Eye className="h-3.5 w-3.5 text-slate-500" />
              Document Layout Preview
            </span>
          </div>

          <div className="flex-1 flex items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/50 p-6 min-h-[350px]">
            {status === 'idle' && (
              <div className="text-center text-slate-400 max-w-xs">
                <FileText className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold">Upload a .docx Word document to review the layout formatting.</p>
              </div>
            )}
            {status === 'loaded' && isProcessing && (
              <div className="text-center text-slate-400">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 text-indigo-600" />
                <p className="text-xs font-semibold">Loading document preview...</p>
              </div>
            )}
            {((status === 'loaded' && !isProcessing) || status === 'converting' || status === 'converted') && (htmlContent || rawText) && (
              <div className="w-full max-h-[500px] overflow-y-auto bg-white border border-slate-200 p-6 rounded-xl shadow-inner text-slate-800 text-sm leading-relaxed prose max-w-none relative">
                {status === 'converting' && (
                  <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center rounded-xl z-10">
                    <div className="text-center text-slate-600">
                      <Loader2 className="h-8 w-8 animate-spin mx-auto mb-2 text-indigo-600" />
                      <p className="text-xs font-semibold">Converting to PDF...</p>
                    </div>
                  </div>
                )}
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
