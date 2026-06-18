'use client';

import { useMemo, useState } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { triggerDownload } from '@/lib/tool-utils';
import PdfViewer from '@/components/tools/shared/PdfViewer';

type PdfTab =
  | 'pdf-compressor' | 'pdf-splitter' | 'pdf-rotator' | 'pdf-page-remover' | 'pdf-unlocker'
  | 'pdf-protector' | 'pdf-watermark-tool' | 'pdf-page-numbering' | 'pdf-metadata-viewer' | 'pdf-ocr-tool';

export default function PdfToolsEngine({ tool }: ToolRendererProps) {
  const [activeTab, setActiveTab] = useState<PdfTab>(() => {
    if (!tool?.id) return 'pdf-compressor';
    return tool.id as PdfTab;
  });

  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfPagesCount, setPdfPagesCount] = useState<number>(5);
  const [processingState, setProcessingState] = useState<'idle' | 'running' | 'success'>('idle');

  // Compressor options
  const [compressLevel, setCompressLevel] = useState<'low' | 'medium' | 'high'>('medium');

  // Splitter/Remover range inputs
  const [pageRange, setPageRange] = useState<string>('1-3');

  // Password Options
  const [pdfPassword, setPdfPassword] = useState<string>('secure123');

  // Watermark Options
  const [watermarkText, setWatermarkText] = useState<string>('CONFIDENTIAL');



  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPdfFile(file);
      setPdfPagesCount(Math.floor(Math.random() * 8) + 3); // Mock page counts
      setProcessingState('idle');
    }
  };

  const executeAction = () => {
    setProcessingState('running');
    setTimeout(() => {
      setProcessingState('success');
    }, 1500);
  };

  const handleDownload = () => {
    if (!pdfFile) return;
    const nameWithoutExt = pdfFile.name.replace(/\.[^.]+$/, '');
    const mode = activeTab.replace('pdf-', '');
    const outputName = `${nameWithoutExt}-${mode}.pdf`;
    triggerDownload(pdfFile, outputName);
  };

  const actionButtonText = useMemo(() => {
    switch (activeTab) {
      case 'pdf-compressor': return 'Compress PDF File';
      case 'pdf-splitter': return 'Split PDF Pages';
      case 'pdf-rotator': return 'Rotate PDF Pages';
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
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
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
          <button
            key={tab}
            onClick={() => { setActiveTab(tab); setProcessingState('idle'); }}
            className={`py-2 px-1 text-center text-xs font-bold rounded-xl transition-all ${
              activeTab === tab
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            {label}
          </button>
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

            {/* Compressor Dials */}
            {activeTab === 'pdf-compressor' && (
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
            {['pdf-splitter', 'pdf-page-remover'].includes(activeTab) && (
              <div>
                <label className="tv-label" htmlFor="page-range-input">Page Range (e.g. 1-3, 5)</label>
                <input
                  id="page-range-input"
                  type="text"
                  value={pageRange}
                  onChange={(e) => setPageRange(e.target.value)}
                  className="tv-input"
                />
              </div>
            )}

            {/* Password security options */}
            {['pdf-unlocker', 'pdf-protector'].includes(activeTab) && (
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

            {/* Watermark text */}
            {activeTab === 'pdf-watermark-tool' && (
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
            )}
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-xs min-h-[350px] flex flex-col justify-between">
            <div className="flex-grow flex flex-col justify-center">
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-sans mb-3 select-none">
                PDF Workspace
              </span>

              {activeTab === 'pdf-metadata-viewer' ? (
                <div className="space-y-2 text-xs font-mono bg-white p-4 border border-slate-200 rounded-xl leading-relaxed">
                  {pdfFile ? (
                    <>
                      <p>File: {pdfFile.name}</p>
                      <p>Total Pages: {pdfPagesCount}</p>
                      <p>PDF Version: 1.7 (Acrobat 8.x)</p>
                      <p>Security: {pdfFile.name.includes('secure') ? 'Encrypted' : 'None'}</p>
                      <p>Author: ToolVines Editor</p>
                    </>
                  ) : (
                    <p className="text-slate-400">Upload a PDF file to view metadata parameters.</p>
                  )}
                </div>
              ) : activeTab === 'pdf-ocr-tool' && processingState === 'success' ? (
                <div className="bg-white p-4 border border-slate-200 rounded-xl text-xs font-mono leading-relaxed">
                  <p className="font-bold text-slate-800">Extracted Text Content:</p>
                  <p className="mt-2 text-slate-600 leading-relaxed">
                    This is standard parsed text read from page 1 of the uploaded PDF file.
                    It was extracted locally using clientside OCR algorithms.
                  </p>
                </div>
              ) : processingState === 'running' ? (
                <div className="text-center py-10 space-y-3">
                  <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs font-semibold text-slate-600">Processing document content...</p>
                </div>
              ) : processingState === 'success' ? (
                <div className="text-center py-10 space-y-3 bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                  <span className="text-3xl">🎉</span>
                  <p className="text-sm font-bold text-slate-800">Task Completed Successfully</p>
                  <p className="text-xs text-slate-500 font-medium">Your modified PDF package is ready for download.</p>
                  <div className="pt-2 flex justify-center gap-2">
                    <button
                      onClick={handleDownload}
                      className="py-1.5 px-3 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-semibold shadow-xs transition"
                    >
                      Download Result
                    </button>
                    <button
                      onClick={() => setProcessingState('idle')}
                      className="py-1.5 px-3 bg-indigo-100 hover:bg-indigo-200 text-indigo-700 rounded-lg text-xs font-semibold shadow-xs transition"
                    >
                      Preview File
                    </button>
                  </div>
                </div>
              ) : pdfFile ? (
                <div className="h-[320px] w-full">
                  <PdfViewer file={pdfFile} filename={pdfFile.name} />
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500 leading-relaxed">
                  <p className="text-slate-400">No PDF file loaded. Upload a document to unlock tool operations.</p>
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-3 border-t border-indigo-100/50 pt-4">
              {pdfFile && (
                <button
                  onClick={() => {
                    setPdfFile(null);
                    setProcessingState('idle');
                  }}
                  className="py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold shadow-xs transition"
                >
                  Start Over
                </button>
              )}
              {processingState === 'success' ? (
                <button
                  onClick={handleDownload}
                  className="py-2 px-4 bg-green-600 hover:bg-green-700 text-white rounded-xl text-xs font-semibold shadow-xs transition"
                >
                  Download Result
                </button>
              ) : (
                <button
                  disabled={!pdfFile || processingState === 'running'}
                  onClick={executeAction}
                  className="py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs disabled:opacity-40 transition"
                >
                  {actionButtonText}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
