'use client';

import { FileText, GripVertical, Plus, Trash2, X, ZapIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import type { Tool } from '@/lib/catalog';
import type { PdfFileItem } from '@/lib/tool-types';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { DropZone } from '@/components/tools/shared/DropZone';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import { errorStatus, infoStatus, successStatus, type UiStatus } from '@/lib/ui-status';
import { usePdfLib } from '@/lib/hooks/usePdfLib';
import { PDF_LIMITS, sanitizeDownloadFilename, validatePdfFile } from '@/lib/validation';

import PdfViewer from '@/components/tools/shared/PdfViewer';

export default function PdfMerger({ tool: _tool }: { tool: Tool }) {
  void _tool;
  const [files, setFiles] = useState<PdfFileItem[]>([]);
  const [outputName, setOutputName] = useState('merged-document.pdf');
  const [status, setStatus] = useState<UiStatus>(null);
  const [mergedBlob, setMergedBlob] = useState<Blob | null>(null);
  const dragItem = useRef<number | null>(null);
  const dragOverItem = useRef<number | null>(null);
  const { loadPdfLib, loading, error } = usePdfLib();

  async function onFiles(newFiles: File[]) {
    if (newFiles.length === 0) {
      return;
    }

    setMergedBlob(null);

    const validFiles: File[] = [];
    for (const candidate of newFiles) {
      const validationError = await validatePdfFile(candidate);
      if (validationError) {
        setStatus(errorStatus(`${candidate.name}: ${validationError}`));
        continue;
      }
      validFiles.push(candidate);
    }

    if (validFiles.length === 0) {
      return;
    }

    setFiles((previous) => {
      const merged = [...previous, ...validFiles.map((file) => ({ id: `${file.name}-${Date.now()}-${Math.random()}`, file }))];
      if (merged.length > PDF_LIMITS.maxFilesInMerge) {
        setStatus(errorStatus(`You can merge up to ${PDF_LIMITS.maxFilesInMerge} PDFs at once.`));
        return merged.slice(0, PDF_LIMITS.maxFilesInMerge);
      }
      setStatus(null);
      return merged;
    });
  }

  function remove(id: string) {
    if (status?.type === 'error') {
      setStatus(null);
    }
    setMergedBlob(null);
    setFiles((previous) => previous.filter((entry) => entry.id !== id));
  }

  function dragStart(index: number) { dragItem.current = index; }
  function dragEnter(index: number) { dragOverItem.current = index; }
  function dragEnd() {
    if (dragItem.current === null || dragOverItem.current === null) {
      return;
    }

    setFiles((previous) => {
      const next = [...previous];
      const [moved] = next.splice(dragItem.current!, 1);
      next.splice(dragOverItem.current!, 0, moved);
      return next;
    });

    dragItem.current = null;
    dragOverItem.current = null;
  }

  async function merge() {
    if (loading) {
      return;
    }

    if (files.length < 2) {
      setStatus(errorStatus('Add at least 2 PDFs to merge.'));
      return;
    }

    const totalInputBytes = files.reduce((sum, entry) => sum + entry.file.size, 0);
    if (totalInputBytes > PDF_LIMITS.maxTotalBytesInMerge) {
      setStatus(errorStatus(`Combined PDF size must be under ${Math.round(PDF_LIMITS.maxTotalBytesInMerge / (1024 * 1024))}MB.`));
      return;
    }

    try {
      setStatus(null);
      setMergedBlob(null);
      const pdfLib = await loadPdfLib();
      const merged = await pdfLib.PDFDocument.create();

      for (const entry of files) {
        const buffer = await entry.file.arrayBuffer();
        const document = await pdfLib.PDFDocument.load(buffer);
        const pages = await merged.copyPages(document, document.getPageIndices());
        pages.forEach((page) => merged.addPage(page));
      }

      const bytes = await merged.save();
      const safeName = sanitizeDownloadFilename(outputName, 'merged-document.pdf');
      const blob = new Blob([bytes], { type: 'application/pdf' });
      setMergedBlob(blob);
      triggerDownload(blob, safeName);
      setStatus(successStatus(`Merged ${files.length} PDFs into ${safeName}.`));
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Merge failed.';
      setStatus(errorStatus(message));
    }
  }

  const totalSize = files.reduce((sum, entry) => sum + entry.file.size, 0);

  return (
    <div className="space-y-5">
      <DropZone accept="application/pdf" multiple onFiles={onFiles} label="Add PDF files to merge" sublabel="Files are processed in your browser" icon={<FileText className="h-5 w-5" />} />
      {files.length > 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-slate-700">{files.length} files queued</p>
              <p className="text-xs text-slate-500">Total: {formatBytes(totalSize)}</p>
            </div>
            <button type="button" onClick={() => { setFiles([]); setStatus(null); setMergedBlob(null); }} className="tv-icon-btn hover:bg-red-50 hover:text-red-500"><Trash2 className="h-4 w-4" /></button>
          </div>

          <ul className="space-y-2">
            {files.map((entry, index) => (
              <li key={entry.id} draggable onDragStart={() => dragStart(index)} onDragEnter={() => dragEnter(index)} onDragEnd={dragEnd} onDragOver={(event) => event.preventDefault()} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">
                <GripVertical className="h-4 w-4 shrink-0 text-slate-400" />
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-100 text-xs font-bold text-red-600">{index + 1}</div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-700">{entry.file.name}</p>
                  <p className="text-xs text-slate-500">{formatBytes(entry.file.size)}</p>
                </div>
                <button type="button" onClick={() => remove(entry.id)} className="tv-icon-btn h-9 min-w-9 border-slate-200 bg-transparent hover:text-red-500"><X className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>

          <div className="mt-4">
            <label className="tv-label">Output filename</label>
            <input type="text" value={outputName} onChange={(event) => setOutputName(event.target.value)} className="tv-input" maxLength={120} />
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <ActionBtn onClick={merge} loading={loading} disabled={files.length < 2} icon={<ZapIcon className="h-4 w-4" />}>Merge PDFs</ActionBtn>
            <ActionBtn variant="ghost" onClick={() => setStatus(infoStatus('Use the drop zone above to add more PDF files.'))} icon={<Plus className="h-4 w-4" />}>Add more</ActionBtn>
          </div>

          {status ? <div className="mt-4"><StatusBadge type={status.type}>{status.message}</StatusBadge></div> : null}
          {error ? <div className="mt-4"><StatusBadge type="error">{error}</StatusBadge></div> : null}

          {mergedBlob && (
            <div className="mt-6 h-[380px] w-full">
              <p className="tv-label">Preview Merged Document</p>
              <PdfViewer file={mergedBlob} filename={outputName} />
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
