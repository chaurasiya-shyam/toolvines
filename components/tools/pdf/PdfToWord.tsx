'use client';

import { useState } from 'react';
import { Download, FileText, Loader2, Trash2, Eye, ArrowRight, RotateCcw, CheckCircle } from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { useToast } from '@/lib/hooks/useToast';
import { exportOutputFile, formatBytes } from '@/lib/tool-utils';
import { trackUpload, trackDownload, trackSuccess, trackError } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { decryptPDF, isEncryptedSync } from './pdfEncryptHelper';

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
  const [status, setStatus] = useState<'idle' | 'loaded' | 'converting' | 'converted'>('idle');
  const [progressMsg, setProgressMsg] = useState<string>('');
  const [requiresPassword, setRequiresPassword] = useState<boolean>(false);
  const [pdfPassword, setPdfPassword] = useState<string>('');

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
    setStatus('loaded');
    setExtractedText('');
    setHtmlContent('');
    setPdfPassword('');
    
    // Pre-check for encryption
    try {
      const buffer = await file.arrayBuffer();
      const encrypted = isEncryptedSync(new Uint8Array(buffer));
      setRequiresPassword(encrypted);
    } catch (e) {
      setRequiresPassword(false);
    }

    trackUpload(tool.id, file.name, file.size);
  };

  const handleConvert = async () => {
    if (!pdfFile) return;
    setStatus('converting');
    setProgressMsg('Initializing PDF parsing engine...');

    try {
      const pdfjs = await loadPdfJs();
      let arrayBuffer = await pdfFile.arrayBuffer();
      let rawBytes = new Uint8Array(arrayBuffer);

      // Decrypt using our qpdf decrypt helper if required
      const encrypted = isEncryptedSync(rawBytes);
      if (encrypted) {
        if (!pdfPassword) {
          setRequiresPassword(true);
          throw new Error('This PDF is password-protected. Please enter the correct password.');
        }
        setProgressMsg('Decrypting password-protected PDF...');
        rawBytes = new Uint8Array(await decryptPDF(rawBytes, pdfPassword));
        arrayBuffer = rawBytes.buffer as ArrayBuffer;
        setRequiresPassword(false);
      }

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
        
        // Sort items first by coordinate Y descending (top-to-bottom) then X ascending (left-to-right)
        items.sort((a, b) => {
          if (Math.abs(a.transform[5] - b.transform[5]) < 5) {
            return a.transform[4] - b.transform[4];
          }
          return b.transform[5] - a.transform[5];
        });

        // Group items into physical line structures based on Y coordinates
        const pageLinesList: any[][] = [];
        let currentLineItemsList: any[] = [];
        let previousY = -1;

        for (const item of items) {
          if (previousY === -1) {
            currentLineItemsList.push(item);
            previousY = item.transform[5];
          } else if (Math.abs(item.transform[5] - previousY) < 6) {
            currentLineItemsList.push(item);
          } else {
            pageLinesList.push(currentLineItemsList);
            currentLineItemsList = [item];
            previousY = item.transform[5];
          }
        }
        if (currentLineItemsList.length > 0) {
          pageLinesList.push(currentLineItemsList);
        }

        // Sort elements on each line from left to right (X coordinate ascending)
        for (const line of pageLinesList) {
          line.sort((a, b) => a.transform[4] - b.transform[4]);
        }

        let pageText = '';
        if (i > 1) {
          docHtml += `<div style="page-break-before: always; margin-top: 30px; border-top: 1px dashed #cbd5e1; padding-top: 15px;"></div>`;
        }
        docHtml += `<div class="pdf-page-marker text-slate-400 text-xs font-mono mb-4 select-none">— Page ${i} —</div>`;

        for (const lineItems of pageLinesList) {
          let lineText = '';
          let lineHtmlText = '';
          let maxFontSize = 0;

          for (const item of lineItems) {
            const str = item.str || '';
            lineText += str + ' ';

            // Track maximum font size on this line to identify heading levels
            const scaleY = Math.abs(item.transform[0] || item.transform[3] || 10);
            if (scaleY > maxFontSize) {
              maxFontSize = scaleY;
            }

            // Detect bold/italic font markers
            const isBold = /bold|heavy|black/i.test(item.fontName || '');
            const isItalic = /italic|oblique/i.test(item.fontName || '');

            let escapedStr = str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            if (isBold) {
              escapedStr = `<strong>${escapedStr}</strong>`;
            }
            if (isItalic) {
              escapedStr = `<em>${escapedStr}</em>`;
            }

            lineHtmlText += escapedStr + ' ';
          }

          pageText += lineText.trim() + '\n';

          // Wrap line into semantic tags based on mapped font sizes
          const cleanHtml = lineHtmlText.trim();
          if (cleanHtml) {
            if (maxFontSize > 20) {
              docHtml += `<h1>${cleanHtml}</h1>`;
            } else if (maxFontSize > 14) {
              docHtml += `<h2>${cleanHtml}</h2>`;
            } else if (maxFontSize > 11.5) {
              docHtml += `<h3>${cleanHtml}</h3>`;
            } else {
              docHtml += `<p>${cleanHtml}</p>`;
            }
          }
        }

        fullText += `--- Page ${i} ---\n${pageText}\n\n`;
      }

      setExtractedText(fullText);
      setHtmlContent(docHtml);
      setStatus('converted');
      success('PDF text extracted successfully.');
    } catch (err: any) {
      trackError(tool.id, err.message || 'PDF parse error');
      toastError(err.message || 'Could not parse the PDF document.');
      setStatus('loaded');
    }
  };

  const handleDownloadWord = () => {
    if (!pdfFile || !htmlContent) return;
    const startMs = Date.now();

    try {
      // Convert HTML to RTF format for universal compatibility
      // RTF is more reliable than HTML-based .doc especially in Edge browser
      
      // Strip HTML tags and convert to plain RTF with formatting
      let rtfContent = '{\\rtf1\\ansi\\deff0\n';
      rtfContent += '{\\fonttbl{\\f0\\fswiss\\fcharset0 Calibri;}{\\f1\\froman\\fcharset0 Georgia;}}\n';
      rtfContent += '{\\colortbl;\\red30\\green58\\blue138;\\red0\\green0\\blue0;}\n';
      rtfContent += '\\viewkind4\\uc1\\pard\\f0\\fs22\n\n';
      
      // Parse HTML and convert to RTF
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = htmlContent;
      
      // Process each element
      const elements = tempDiv.querySelectorAll('h1, h2, h3, p, div');
      elements.forEach((el) => {
        const tagName = el.tagName.toLowerCase();
        const text = el.textContent || '';
        const cleanText = text.trim().replace(/\\/g, '\\\\').replace(/{/g, '\\{').replace(/}/g, '\\}');
        
        if (!cleanText || el.classList.contains('pdf-page-marker')) return;
        
        if (tagName === 'h1') {
          rtfContent += `\\pard\\f1\\fs44\\cf1\\b ${cleanText}\\b0\\par\\par\n`;
        } else if (tagName === 'h2') {
          rtfContent += `\\pard\\f1\\fs32\\cf1\\b ${cleanText}\\b0\\par\\par\n`;
        } else if (tagName === 'h3') {
          rtfContent += `\\pard\\f1\\fs26\\cf1\\b ${cleanText}\\b0\\par\\par\n`;
        } else {
          rtfContent += `\\pard\\f0\\fs22\\cf2 ${cleanText}\\par\n`;
        }
      });
      
      // If no structured content, use plain text
      if (elements.length === 0 && extractedText) {
        const lines = extractedText.split('\n');
        lines.forEach(line => {
          const cleanLine = line.trim().replace(/\\/g, '\\\\').replace(/{/g, '\\{').replace(/}/g, '\\}');
          if (cleanLine) {
            rtfContent += `\\pard\\f0\\fs22 ${cleanLine}\\par\n`;
          }
        });
      }
      
      rtfContent += '}';
      
      // Create blob with RTF content
      const blob = new Blob([rtfContent], { type: 'application/rtf' });
      const outputName = pdfFile.name.replace(/\.[^.]+$/, '') + '.rtf';
      
      exportOutputFile({
        blob,
        filename: outputName,
        mimeType: 'application/rtf'
      });
      trackDownload(tool.id, outputName, blob.size, Date.now() - startMs);
      trackSuccess(tool.id, Date.now() - startMs);
      success('Word document downloaded successfully.');
    } catch (err: any) {
      trackError(tool.id, err.message || 'Word export error');
      toastError('Could not generate Word document.');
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
            {pdfFile && status !== 'converting' && (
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
              accept=".pdf"
              onFilesSelected={handleFilesSelected}
              label="Upload PDF document (.pdf)"
              sublabel="Extracts text and converts to Word-compatible RTF format"
            />
          )}

          {status === 'loaded' && pdfFile && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 border border-slate-200 p-3 rounded-xl bg-slate-50">
                <FileText className="h-8 w-8 text-indigo-600 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold text-slate-700">{pdfFile.name}</p>
                  <p className="text-[10px] text-slate-400 font-mono">{formatBytes(pdfFile.size)}</p>
                </div>
              </div>

              {requiresPassword && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block" htmlFor="pdf-pwd-input">
                    🔒 PDF Password
                  </label>
                  <input
                    id="pdf-pwd-input"
                    type="password"
                    value={pdfPassword}
                    onChange={(e) => setPdfPassword(e.target.value)}
                    placeholder="Enter PDF password to decrypt"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-hidden transition shadow-2xs"
                  />
                </div>
              )}

              <ActionBtn
                onClick={handleConvert}
                className="w-full py-3 text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-100 cursor-pointer"
              >
                <span>Convert to Word</span>
                <ArrowRight className="h-4 w-4" />
              </ActionBtn>
            </div>
          )}

          {status === 'converting' && (
            <div className="space-y-4 py-6 text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-indigo-600" />
              <div className="space-y-1">
                <p className="text-xs font-bold text-slate-700">Converting Document...</p>
                <p className="text-[11px] text-slate-450 font-medium">{progressMsg}</p>
              </div>
            </div>
          )}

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
                  <p className="truncate text-xs font-bold text-slate-600">{pdfFile.name.replace(/\.[^.]+$/, '') + '.rtf'}</p>
                  <p className="text-[10px] text-slate-400 font-mono">Rich Text Format (Word Compatible)</p>
                </div>
              </div>

              <div className="space-y-2">
                <ActionBtn
                  onClick={handleDownloadWord}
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

        {/* Right Preview Panel */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="bg-slate-100 p-2.5 rounded-2xl flex items-center justify-between text-xs font-bold text-slate-600">
            <span className="px-2 flex items-center gap-1.5">
              <Eye className="h-3.5 w-3.5 text-slate-500" />
              Extracted Document Preview
            </span>
          </div>

          <div className="flex-1 flex items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/50 p-6 min-h-[350px]">
            {status === 'idle' && (
              <div className="text-center text-slate-400 max-w-xs">
                <FileText className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-semibold">Upload a PDF document to review the extracted text.</p>
              </div>
            )}
            {status === 'loaded' && (
              <div className="text-center text-slate-400 max-w-xs space-y-1">
                <FileText className="h-10 w-10 text-slate-350 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-600">PDF Document Loaded</p>
                <p className="text-[11px] text-slate-400 leading-relaxed">Click &ldquo;Convert to Word&rdquo; on the left to extract the formatting layout and view content preview.</p>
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
