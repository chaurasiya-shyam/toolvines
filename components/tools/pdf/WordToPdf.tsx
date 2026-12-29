'use client';

import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { DropZone } from '@/components/tools/shared/DropZone';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import WordViewer from '@/components/tools/shared/WordViewer';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { trackDownload, trackError, trackSuccess, trackUpload } from '@/lib/analytics/tool-events';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import { sanitizeDownloadFilename } from '@/lib/validation';

/** Word to PDF, and the Word viewer: both show the pages first and can save them as a PDF. */
export default function WordToPdf({ tool }: ToolRendererProps) {
  const viewer = tool?.id === 'word-document-viewer';
  const id = tool?.id ?? 'word-to-pdf';
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState('');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState('');
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const open = (next: File | null) => {
    setFile(next); setReady(false); setText(''); setNote(null); setCopied(false);
    if (next) trackUpload(id, next.name, next.size);
  };

  const save = async () => {
    if (!file || busy) return;
    const started = Date.now();
    setNote(null);
    setBusy('Making your PDF…');
    try {
      const { wordToPdf } = await import('@/lib/document/pages-to-pdf');
      const name = file.name.replace(/\.docx$/i, '');
      const result = await wordToPdf(file, name, (page, total) => setBusy(total > 3 ? `Page ${page} of ${total}…` : 'Making your PDF…'));
      const filename = sanitizeDownloadFilename(`${name}.pdf`, 'document.pdf');
      triggerDownload(result.blob, filename);
      trackDownload(id, filename, result.blob.size, Date.now() - started);
      trackSuccess(id, Date.now() - started);
      setNote({ type: 'success', message: `PDF saved: ${result.pages} page${result.pages === 1 ? '' : 's'}, ${formatBytes(result.blob.size)}.${result.textAsPictures ? ' Text in Hindi and some other scripts looks right but cannot be selected in the PDF.' : ''}` });
    } catch (e) {
      const message = e instanceof Error ? e.message : 'The PDF could not be made.';
      trackError(id, message);
      setNote({ type: 'error', message });
    } finally { setBusy(''); }
  };

  if (!file) {
    return <DropZone accept=".docx" onFilesSelected={(files) => files[0] && open(files[0])} sublabel="Word files (.docx)" />;
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800 dark:text-slate-100" title={file.name}>{file.name} <span className="font-normal text-slate-500 dark:text-slate-400">{formatBytes(file.size)}</span></p>
        <button type="button" onClick={() => open(null)} className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"><X className="h-4 w-4" /> Another file</button>
        {viewer && (
          <button type="button" disabled={!text} onClick={() => { void navigator.clipboard.writeText(text).then(() => setCopied(true)); }} className="inline-flex h-11 items-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800">{copied ? 'Copied' : 'Copy text'}</button>
        )}
        <ActionBtn onClick={() => void save()} disabled={!ready || !!busy} loading={!!busy} variant={viewer ? 'secondary' : 'primary'} className="w-full sm:w-auto">
          {!busy && <Download className="h-4 w-4" />} {busy || (viewer ? 'Save as PDF' : 'Download PDF')}
        </ActionBtn>
      </div>
      {note && <StatusBadge type={note.type}>{note.message}</StatusBadge>}
      <WordViewer file={file} onOpened={(pages) => { setText(pages.text); setReady(true); }} onError={(message) => trackError(id, message)} />
    </div>
  );
}
