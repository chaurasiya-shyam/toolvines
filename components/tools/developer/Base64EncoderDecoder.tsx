'use client';

import { useState, useRef } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { Upload, Download, FileText } from 'lucide-react';
import { triggerDownload } from '@/lib/tool-utils';
import { createWorkerBridge } from '@/lib/worker-bridge';
import { base64WorkerCode } from '@/src/workers/base64.worker';

type Base64Mode = 'encode' | 'decode';

import type { ToolRendererProps } from '@/components/tools/registry-types';

export default function Base64EncoderDecoder({ tool }: ToolRendererProps) {
  const [activeTab, setActiveTab] = useState<Base64Mode>('encode');
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  // Encode state
  const [inputType, setInputType] = useState<'text' | 'file'>('text');
  const [textInput, setTextInput] = useState('');
  const [encodedOutput, setEncodedOutput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Decode state
  const [decodeInput, setDecodeInput] = useState('');
  const [decodedFileName, setDecodedFileName] = useState('decoded-file.bin');

  // Instant text encoder helper
  const handleTextEncode = (text: string) => {
    if (!text.trim()) {
      setEncodedOutput('');
      setStatus(null);
      return;
    }
    try {
      const base64 = btoa(unescape(encodeURIComponent(text)));
      setEncodedOutput(base64);
      setStatus(null);
    } catch (err: any) {
      setStatus({ type: 'error', text: 'Error encoding text to Base64.' });
    }
  };

  // Helper to trigger file upload selection
  const handleSelectFileClick = () => {
    fileInputRef.current?.click();
  };

const MAX_FILE_SIZE_MB = 50;

  const handleFileUpload = async (file: File) => {
    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setStatus({ type: 'error', text: `File is too large (${(file.size / 1048576).toFixed(1)} MB). Maximum allowed size is ${MAX_FILE_SIZE_MB} MB.` });
      return;
    }
    setSelectedFile(file);
    setStatus(null);
    setLoading(true);
    try {
      const buffer = await file.arrayBuffer();
      const bridge = createWorkerBridge<
        { action: string; payload: any },
        { success: boolean; value?: string; error?: string }
      >({
        workerCode: base64WorkerCode,
      });

      const result = await bridge.run(
        { action: 'encode', payload: { buffer, type: file.type } },
        [buffer]
      );

      if (result.success && result.value) {
        setEncodedOutput(result.value);
        setStatus({ type: 'success', text: `Encoded "${file.name}" (${(file.size / 1024).toFixed(1)} KB) successfully.` });
      } else {
        setStatus({ type: 'error', text: result.error || `Failed to encode "${file.name}". The file may be corrupted or unreadable.` });
      }
    } catch (err: any) {
      setStatus({ type: 'error', text: err.message || `Error reading "${file.name}" — the file may be too large or in an unsupported format.` });
    } finally {
      setLoading(false);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Clear the picker so the same file can be chosen again.
    e.target.value = '';
    if (file) await handleFileUpload(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files?.[0];
    if (file) await handleFileUpload(file);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDecode = async () => {
    setStatus(null);
    if (!decodeInput.trim()) {
      setStatus({ type: 'error', text: 'Please enter a Base64 string to decode.' });
      return;
    }

    setLoading(true);
    try {
      const bridge = createWorkerBridge<
        { action: string; payload: any },
        { success: boolean; buffer?: ArrayBuffer; mimeType?: string; error?: string }
      >({
        workerCode: base64WorkerCode,
      });

      const result = await bridge.run({
        action: 'decode',
        payload: { base64String: decodeInput }
      });

      if (result.success && result.buffer) {
        const mimeType = result.mimeType || 'application/octet-stream';
        const blob = new Blob([result.buffer], { type: mimeType });

        // Auto-suggest file name based on mime type
        let suggestedName = decodedFileName;
        if (suggestedName === 'decoded-file.bin') {
          const extension = mimeType.split('/')[1] || 'bin';
          suggestedName = `decoded-file.${extension.split('+')[0]}`;
        }

        triggerDownload(blob, suggestedName);
        setStatus({ type: 'success', text: `Decoded file successfully downloaded as "${suggestedName}".` });
      } else {
        setStatus({ type: 'error', text: result.error || 'Failed to decode Base64 string.' });
      }
    } catch (err: any) {
      setStatus({ type: 'error', text: 'Invalid Base64 string. Please check the input format.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 relative">
      {/* Loading Overlay */}
      {loading && (
        <div className="absolute inset-0 z-50 bg-white/60 backdrop-blur-xs flex flex-col items-center justify-center rounded-2xl gap-3 animate-in fade-in duration-150 dark:bg-slate-900">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600 dark:border-indigo-800" />
          <p className="text-xs font-bold text-slate-600 dark:text-slate-400">Processing Base64 thread...</p>
        </div>
      )}

      {/* Mode switcher tabs */}
      <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40">
        {(['encode', 'decode'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              setActiveTab(tab);
              setStatus(null);
            }}
            disabled={loading}
            className={`flex-1 py-2.5 text-xs font-semibold text-center transition-all ${
              activeTab === tab ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            {tab === 'encode' ? 'File to Base64 (Encode)' : 'Base64 to File (Decode)'}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Input Panel */}
        <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3 dark:text-slate-200 dark:border-slate-800">
            {activeTab === 'encode' ? 'File Input' : 'Base64 Input'}
          </h3>

          {activeTab === 'encode' ? (
            <div className="space-y-4">
              <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold gap-1 mb-2 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setInputType('text');
                    setEncodedOutput('');
                    setStatus(null);
                  }}
                  className={`flex-1 py-1.5 rounded-lg text-center cursor-pointer transition-all ${
                    inputType === 'text'
                      ? 'bg-white text-indigo-700 shadow-xs font-bold dark:bg-slate-900 dark:text-indigo-300'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  Text Input
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInputType('file');
                    setEncodedOutput('');
                    setStatus(null);
                  }}
                  className={`flex-1 py-1.5 rounded-lg text-center cursor-pointer transition-all ${
                    inputType === 'file'
                      ? 'bg-white text-indigo-700 shadow-xs font-bold dark:bg-slate-900 dark:text-indigo-300'
                      : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  File Upload
                </button>
              </div>

              {inputType === 'text' ? (
                <div>
                  <label className="tv-label" htmlFor="encode-text-input">Plain Text to Encode</label>
                  <textarea
                    id="encode-text-input"
                    rows={8}
                    value={textInput}
                    onChange={(e) => {
                      setTextInput(e.target.value);
                      handleTextEncode(e.target.value);
                    }}
                    className="tv-textarea font-mono text-xs"
                    placeholder="Type or paste plain text here to encode..."
                    disabled={loading}
                  />
                </div>
              ) : (
                <div>
                  <label className="tv-label">Upload File to Encode</label>
                  <div
                    onClick={handleSelectFileClick}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    className="border-2 border-dashed border-slate-200 hover:border-indigo-400 transition-all rounded-xl p-8 text-center cursor-pointer bg-slate-50/50 relative dark:border-slate-800 dark:bg-slate-950/40"
                  >
                    <input
                      ref={fileInputRef}
                      aria-label="Upload file to encode"
                      type="file"
                      onChange={handleFileInputChange}
                      className="hidden"
                      disabled={loading}
                    />
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Upload className={`h-6 w-6 text-slate-400 ${loading ? 'animate-pulse' : ''}`} />
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                        {selectedFile
                          ? `Selected: ${selectedFile.name} (${(selectedFile.size / 1024).toFixed(1)} KB)`
                          : 'Click to select or drag and drop any file'}
                      </p>
                      <p className="text-[10px] text-slate-400">Max {MAX_FILE_SIZE_MB} MB · Processes completely local in your browser</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="tv-label" htmlFor="base64-decode-input">Base64 String</label>
                <textarea
                  id="base64-decode-input"
                  rows={8}
                  value={decodeInput}
                  onChange={(e) => setDecodeInput(e.target.value)}
                  className="tv-textarea font-mono text-xs"
                  placeholder="Paste your base64 or Data URL string here..."
                  disabled={loading}
                />
              </div>
              <div>
                <label className="tv-label" htmlFor="decoded-filename">Output Filename</label>
                <input
                  id="decoded-filename"
                  type="text"
                  value={decodedFileName}
                  onChange={(e) => setDecodedFileName(e.target.value)}
                  className="tv-input"
                  placeholder="decoded-file.bin"
                  disabled={loading}
                />
              </div>
              <ActionBtn onClick={handleDecode} icon={<Download className="h-4 w-4" />} disabled={loading}>
                Decode & Download File
              </ActionBtn>
            </div>
          )}
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-indigo-50 p-6 shadow-xs h-full flex flex-col justify-between min-h-[350px] dark:border-indigo-900 dark:from-indigo-950/40 dark:to-indigo-950/40">
            {activeTab === 'encode' ? (
              <div className="space-y-4 flex-grow flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest block font-sans">
                    Base64 Data URL Output
                  </span>
                  <textarea
                    id="base64-encode-output"
                    aria-label="Base64 encode output"
                    readOnly
                    rows={11}
                    value={encodedOutput}
                    className="tv-textarea mt-3 font-mono text-xs bg-white/70 border-indigo-150 focus:border-indigo-150 cursor-default whitespace-pre-wrap break-all dark:bg-slate-900 dark:border-indigo-900"
                    placeholder="Base64 output will appear here after uploading a file..."
                  />
                </div>
                <div className="flex justify-end gap-3 border-t border-indigo-100/50 pt-4 dark:border-indigo-900">
                  {encodedOutput && (
                    <button
                      onClick={() => {
                        const blob = new Blob([encodedOutput], { type: 'text/plain;charset=utf-8' });
                        triggerDownload(blob, `${selectedFile?.name || 'file'}-base64.txt`);
                      }}
                      className="py-2 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold shadow-xs transition dark:bg-slate-800 dark:text-slate-300 dark:border-slate-800"
                    >
                      Download text file
                    </button>
                  )}
                  <CopyBtn value={encodedOutput} />
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-8 space-y-4 flex-grow">
                <FileText className="h-12 w-12 text-indigo-400" />
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">Ready to Decode</h4>
                <p className="text-xs text-slate-500 leading-relaxed max-w-xs dark:text-slate-400">
                  Paste a base64 encoded string or Data URL, specify the output file name, and click Decode to retrieve the original binary file.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {status ? <StatusBadge type={status.type}>{status.text}</StatusBadge> : null}
    </div>
  );
}
