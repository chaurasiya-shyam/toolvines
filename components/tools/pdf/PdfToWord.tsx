'use client';

import { useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { DropZone } from '@/components/tools/shared/DropZone';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import WordViewer from '@/components/tools/shared/WordViewer';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { trackDownload, trackError, trackSuccess, trackUpload } from '@/lib/analytics/tool-events';
import { loadPdfJs } from '@/lib/pdf/loader';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import { sanitizeDownloadFilename } from '@/lib/validation';
import { OCR_LANGUAGES } from './pdfOcr';

type Stage = 'working' | 'password' | 'done' | 'failed';

export default function PdfToWord({ tool }: ToolRendererProps) {
  const id = tool?.id ?? 'pdf-to-word';
  const [file, setFile] = useState<File | null>(null);
  const [stage, setStage] = useState<Stage>('working');
  const [message, setMessage] = useState('');
  const [password, setPassword] = useState('');
  const [result, setResult] = useState<Blob | null>(null);
  const [scanned, setScanned] = useState(0);
  const [language, setLanguage] = useState('eng');
  const run = useRef(0);

  const convert = async (source: File, secret: string, ocr?: string) => {
    const mine = ++run.current;
    const current = () => run.current === mine;
    const started = Date.now();
    setStage('working');
    setMessage('Opening your PDF');
    setResult(null);
    let pdf: any, worker: any;
    try {
      const [pdfjs, { pdfToWord }] = await Promise.all([loadPdfJs(), import('@/lib/document/pdf-to-docx')]);
      pdf = await pdfjs.getDocument({ isEvalSupported: false, data: new Uint8Array(await source.arrayBuffer()), password: secret || undefined, fontExtraProperties: true }).promise;
      const read = async (n: number) => {
        const { createOcrWorker, renderPage } = await import('./pdfOcr');
        if (!worker) { setMessage('Getting the text reader ready. This happens once.'); worker = await createOcrWorker(ocr!); }
        if (current()) setMessage(`Reading the scan: page ${n} of ${pdf.numPages}`);
        const canvas = await renderPage(await pdf.getPage(n));
        const text = (await worker.recognize(canvas)).data.text as string;
        canvas.width = canvas.height = 0;
        return text;
      };
      const out = await pdfToWord(pdf, pdfjs.OPS, source.name.replace(/\.pdf$/i, ''), (m) => { if (current()) setMessage(m); }, ocr ? read : undefined);
      if (!current()) return;
      setResult(out.blob);
      setScanned(ocr ? 0 : out.scannedPages);
      setStage('done');
      trackSuccess(id, Date.now() - started);
    } catch (e) {
      if (!current()) return;
      if ((e as Error)?.name === 'PasswordException') {
        setMessage(secret ? 'That password did not work. Try again.' : '');
        setStage('password');
        return;
      }
      trackError(id, e instanceof Error ? e.message : 'failed');
      setMessage('This PDF could not be converted. The file may be damaged.');
      setStage('failed');
    } finally {
      void worker?.terminate?.();
      void pdf?.loadingTask?.destroy?.().catch(() => {});
    }
  };

  const open = (next: File | null) => {
    run.current++;
    setFile(next); setResult(null); setScanned(0); setPassword(''); setMessage('');
    if (next) { trackUpload(id, next.name, next.size); void convert(next, ''); }
  };

  const save = () => {
    if (!file || !result) return;
    const filename = sanitizeDownloadFilename(`${file.name.replace(/\.pdf$/i, '')}.docx`, 'document.docx');
    triggerDownload(result, filename);
    trackDownload(id, filename, result.size, 0);
  };

  if (!file) return <DropZone accept=".pdf" onFilesSelected={(files) => files[0] && open(files[0])} />;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800 dark:text-slate-100" title={file.name}>{file.name} <span className="font-normal text-slate-500 dark:text-slate-400">{formatBytes(file.size)}</span></p>
        <button type="button" onClick={() => open(null)} className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"><X className="h-4 w-4" /> Another file</button>
        {stage !== 'password' && stage !== 'failed' && (
          <ActionBtn onClick={save} disabled={stage !== 'done'} loading={stage === 'working'} className="w-full sm:w-auto">
            {stage === 'done' && <Download className="h-4 w-4" />} {stage === 'done' ? 'Download Word file' : 'Converting…'}
          </ActionBtn>
        )}
      </div>

      {stage === 'working' && <p role="status" className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">{message}…</p>}
      {stage === 'failed' && <StatusBadge type="error">{message}</StatusBadge>}
      {stage === 'password' && (
        <form className="max-w-md space-y-2 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900" onSubmit={(e) => { e.preventDefault(); if (password) void convert(file, password); }}>
          <label htmlFor="pdf-password" className="block text-sm font-semibold text-slate-800 dark:text-slate-100">This PDF has a password</label>
          <PasswordInput id="pdf-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Type the password" className="tv-input" />
          {message && <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">{message}</p>}
          <ActionBtn type="submit" disabled={!password}>Open and convert</ActionBtn>
        </form>
      )}
      {stage === 'done' && scanned > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <p className="min-w-0 flex-1 basis-60">{scanned === 1 ? 'One page is' : `${scanned} pages are`} a scan, so the words are only a picture. Do you want text you can edit?</p>
          <select aria-label="Language of the scan" value={language} onChange={(e) => setLanguage(e.target.value)} className="tv-input h-11 w-auto">
            {OCR_LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
          <ActionBtn onClick={() => void convert(file, password, language)}>Read the text</ActionBtn>
        </div>
      )}
      {stage === 'done' && result && <WordViewer file={result} />}
    </div>
  );
}
