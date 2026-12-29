'use client';

import { useState, useCallback, useRef } from 'react';
import { FileText, Copy, Download, CheckCircle, AlertCircle, Loader2, Languages } from 'lucide-react';
import { DropZone } from '@/components/tools/shared/DropZone';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { useToast } from '@/lib/hooks/useToast';
import { trackUpload, trackDownload, trackSuccess, trackError } from '@/lib/analytics/tool-events';
import type { ToolRendererProps } from '@/components/tools/registry-types';

const SUPPORTED_LANGS = [
  { code: 'eng', label: 'English' },
  { code: 'fra', label: 'French' },
  { code: 'deu', label: 'German' },
  { code: 'spa', label: 'Spanish' },
  { code: 'por', label: 'Portuguese' },
  { code: 'ita', label: 'Italian' },
  { code: 'nld', label: 'Dutch' },
  { code: 'rus', label: 'Russian' },
  { code: 'chi_sim', label: 'Chinese (Simplified)' },
  { code: 'jpn', label: 'Japanese' },
  { code: 'kor', label: 'Korean' },
  { code: 'ara', label: 'Arabic' },
  { code: 'hin', label: 'Hindi' },
];

export default function ImageToText({ tool }: ToolRendererProps) {
  const { success, error: toastError } = useToast();
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageSrc, setImageSrc] = useState<string>('');
  const [lang, setLang] = useState('eng');
  const [extractedText, setExtractedText] = useState('');
  const [progress, setProgress] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [copied, setCopied] = useState(false);
  const workerRef = useRef<Worker | null>(null);

  const handleFiles = useCallback((files: File[]) => {
    if (!files.length) return;
    const file = files[0];
    setImageFile(file);
    setExtractedText('');
    setProgress(0);
    trackUpload(tool.id, file.name, file.size);
    const reader = new FileReader();
    reader.onload = (e) => setImageSrc(e.target?.result as string);
    reader.readAsDataURL(file);
  }, [tool.id]);

  const [enhanceScan, setEnhanceScan] = useState(true);

  const runOcr = useCallback(async () => {
    if (!imageFile || !imageSrc) return;
    setIsProcessing(true);
    setProgress(0);
    setExtractedText('');

    try {
      let ocrInput: File | Blob | string = imageFile;

      // Apply pre-processing contrast boost on canvas if enhanceScan is checked
      if (enhanceScan) {
        const img = new Image();
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('Pre-processing failed'));
          img.src = imageSrc;
        });

        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const data = imgData.data;
          // Grayscale + Adaptive High Contrast Binarization
          for (let i = 0; i < data.length; i += 4) {
            const avg = (data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114);
            const v = avg > 140 ? 255 : Math.max(0, avg - 30);
            data[i] = v;
            data[i + 1] = v;
            data[i + 2] = v;
          }
          ctx.putImageData(imgData, 0, 0);
          const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
          if (blob) ocrInput = blob;
        }
      }

      const Tesseract = await import('tesseract.js');
      const { data } = await Tesseract.recognize(ocrInput, lang, {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            setProgress(Math.round((m.progress ?? 0) * 100));
          }
        },
      });
      const text = data.text.trim();
      setExtractedText(text);
      if (!text) {
        toastError('No readable text was found in this image. Try a sharper photo, or turn the scan boost off or on.');
        return;
      }
      trackSuccess(tool.id);
      success('Text extracted successfully!');
    } catch (err) {
      console.error(err);
      const msg = err instanceof Error ? err.message : 'OCR failed';
      toastError(msg);
      trackError(tool.id, msg);
    } finally {
      setIsProcessing(false);
      setProgress(100);
    }
  }, [imageFile, imageSrc, enhanceScan, lang, tool.id, success, toastError]);

  const copyText = useCallback(() => {
    if (!extractedText) return;
    navigator.clipboard.writeText(extractedText).then(() => {
      setCopied(true);
      success('Copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    });
  }, [extractedText, success]);

  const downloadText = useCallback(() => {
    if (!extractedText) return;
    const blob = new Blob([extractedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (imageFile?.name.replace(/\.[^.]+$/, '') ?? 'extracted') + '.txt';
    a.click();
    URL.revokeObjectURL(url);
    trackDownload(tool.id, a.download, blob.size);
  }, [extractedText, imageFile, tool.id]);

  return (
    <div className="space-y-6">
      {/* Upload */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <h2 className="text-base font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
          <FileText className="h-5 w-5 text-indigo-500" />
          Upload Image
        </h2>
        <DropZone
          accept={['image/jpeg', 'image/png', 'image/webp', 'image/bmp', 'image/gif']}
          multiple={false}
          onFiles={handleFiles}
          label="Drop your image here or click to browse"
          sublabel="JPG, PNG, WebP, BMP supported · Processed locally in your browser"
          maxSize={50 * 1024 * 1024}
        />
        {imageSrc && (
          <div className="mt-4 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 max-h-56 flex items-center justify-center bg-slate-50 dark:bg-slate-800">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageSrc} alt="Preview" className="max-h-56 max-w-full object-contain" />
          </div>
        )}
      </div>

      {/* Settings */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <h2 className="text-base font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
          <Languages className="h-5 w-5 text-violet-500" />
          Language
        </h2>
        <select aria-label="Language"
          id="ocr-lang"
          value={lang}
          onChange={(e) => setLang(e.target.value)}
          className="w-full max-w-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-400"
        >
          {SUPPORTED_LANGS.map((l) => (
            <option key={l.code} value={l.code}>{l.label}</option>
          ))}
        </select>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Select the language of the text in your image for best accuracy.
        </p>

        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <label className="flex items-center gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={enhanceScan}
              onChange={(e) => setEnhanceScan(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
              Auto-Contrast &amp; Binarization Filter (Boosts accuracy on photo scans &amp; low-light images)
            </span>
          </label>
        </div>
      </div>

      {/* Process */}
      <div className="flex gap-3">
        <ActionBtn
          onClick={runOcr}
          disabled={!imageFile || isProcessing}
          loading={isProcessing}
          size="lg"
          icon={<FileText className="h-5 w-5" />}
        >
          {isProcessing ? 'Extracting Text…' : 'Extract Text'}
        </ActionBtn>
      </div>

      {/* Progress */}
      {isProcessing && (
        <div className="rounded-2xl border border-indigo-100 dark:border-indigo-900/50 bg-indigo-50/50 dark:bg-indigo-950/20 p-5">
          <div className="flex items-center gap-3 mb-3">
            <Loader2 className="h-5 w-5 text-indigo-500 animate-spin" />
            <span className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">
              Running OCR… {progress}%
            </span>
          </div>
          <div className="h-2 bg-indigo-100 dark:bg-indigo-900/50 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-indigo-600 dark:text-indigo-400">
            Your image is being processed locally in your browser. This may take 5–30 seconds.
          </p>
        </div>
      )}

      {/* Results */}
      {extractedText && !isProcessing && (
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-emerald-500" />
              <h3 className="text-base font-bold text-slate-800 dark:text-white">Extracted Text</h3>
              <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                {extractedText.length.toLocaleString('en-US')} chars
              </span>
            </div>
            <div className="flex gap-2">
              <ActionBtn
                onClick={copyText}
                variant="secondary"
                size="sm"
                icon={copied ? <CheckCircle className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
              >
                {copied ? 'Copied!' : 'Copy'}
              </ActionBtn>
              <ActionBtn
                onClick={downloadText}
                variant="secondary"
                size="sm"
                icon={<Download className="h-4 w-4" />}
              >
                Download .txt
              </ActionBtn>
            </div>
          </div>
          <textarea
            readOnly
            value={extractedText}
            rows={12}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-4 text-sm text-slate-700 dark:text-slate-200 font-mono leading-6 resize-y focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
        </div>
      )}

      {/* Empty state */}
      {!imageFile && !isProcessing && (
        <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-8 text-center">
          <AlertCircle className="h-10 w-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Upload an image to get started</p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            Works great with screenshots, scanned documents, and photos of text.
          </p>
        </div>
      )}
    </div>
  );
}
