'use client';

import { FileText, Plus, Trash2, X, ZapIcon } from 'lucide-react';
import { useState, useEffect } from 'react';
import type { Tool } from '@/lib/catalog';
import type { PdfFileItem } from '@/lib/tool-types';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { DropZone } from '@/components/tools/shared/DropZone';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import { errorStatus, infoStatus, successStatus, type UiStatus } from '@/lib/ui-status';
import { usePdfLib } from '@/lib/hooks/usePdfLib';
import { PDF_LIMITS, sanitizeDownloadFilename, validatePdfFile } from '@/lib/validation';
import PdfPageGrid, { type GridPageItem } from './PdfPageGrid';
import { StickyActionBar } from '@/components/tools/shared/StickyActionBar';
import PdfViewer from '@/components/tools/shared/PdfViewer';

export default function PdfMerger({ tool: _tool }: { tool: Tool }) {
  void _tool;
  const [files, setFiles] = useState<PdfFileItem[]>([]);
  const [pages, setPages] = useState<GridPageItem[]>([]);
  const [deletedPages, setDeletedPages] = useState<Set<number>>(new Set());
  const [outputName, setOutputName] = useState('merged-document.pdf');
  const [status, setStatus] = useState<UiStatus>(null);
  const [mergedBlob, setMergedBlob] = useState<Blob | null>(null);
  const { loadPdfLib, loading, error } = usePdfLib();

  // Load pages dynamically when files list changes
  useEffect(() => {
    let active = true;
    async function syncPages() {
      if (files.length === 0) {
        setPages([]);
        setDeletedPages(new Set());
        return;
      }

      try {
        const pdfLib = await loadPdfLib();
        const nextPages: GridPageItem[] = [];
        
        // Match existing pages to avoid reloading them and losing custom order
        const filePageMap = new Map<string, GridPageItem[]>();
        pages.forEach((p) => {
          const arr = filePageMap.get(p.file.name) || [];
          arr.push(p);
          filePageMap.set(p.file.name, arr);
        });

        for (let i = 0; i < files.length; i++) {
          const item = files[i];
          const cached = filePageMap.get(item.file.name);
          if (cached) {
            // Re-use already loaded pages to preserve reordering/selections
            nextPages.push(...cached);
          } else {
            const buffer = await item.file.arrayBuffer();
            const doc = await pdfLib.PDFDocument.load(buffer);
            const count = doc.getPageCount();
            for (let pageIdx = 0; pageIdx < count; pageIdx++) {
              nextPages.push({
                id: `${item.file.name}-${pageIdx}-${Date.now()}-${Math.random()}`,
                file: item.file,
                pageIndex: pageIdx,
                label: `${files.length > 1 ? `Doc ${i + 1} - ` : ''}Page ${pageIdx + 1}`
              });
            }
          }
        }

        if (active) {
          setPages(nextPages);
          // Keep only valid deleted indices
          const nextDeleted = new Set<number>();
          deletedPages.forEach((idx) => {
            if (idx < nextPages.length) {
              nextDeleted.add(idx);
            }
          });
          setDeletedPages(nextDeleted);
        }
      } catch (err: any) {
        console.error('Error syncing merger pages:', err);
      }
    }
    syncPages();
    return () => {
      active = false;
    };
  }, [files]);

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

  function remove(id: string, fileName: string) {
    if (status?.type === 'error') {
      setStatus(null);
    }
    setMergedBlob(null);
    setFiles((previous) => previous.filter((entry) => entry.id !== id));
    setPages((previous) => previous.filter((p) => p.file.name !== fileName));
  }

  async function merge() {
    if (loading) {
      return;
    }

    const activePages = pages.filter((_, idx) => !deletedPages.has(idx));
    if (activePages.length < 2) {
      setStatus(errorStatus('Choose at least 2 pages to merge.'));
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

      // Cache of loaded documents to avoid reading the same file multiple times
      const docCache = new Map<File, any>();

      for (const p of activePages) {
        let doc = docCache.get(p.file);
        if (!doc) {
          const buffer = await p.file.arrayBuffer();
          doc = await pdfLib.PDFDocument.load(buffer);
          docCache.set(p.file, doc);
        }

        const [copiedPage] = await merged.copyPages(doc, [p.pageIndex]);
        merged.addPage(copiedPage);
      }

      const bytes = await merged.save();
      const safeName = sanitizeDownloadFilename(outputName, 'merged-document.pdf');
      const blob = new Blob([bytes as any], { type: 'application/pdf' });
      setMergedBlob(blob);
      triggerDownload(blob, safeName);
      setStatus(successStatus(`Merged ${activePages.length} pages into ${safeName}.`));
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Merge failed.';
      setStatus(errorStatus(message));
    }
  }

  const totalSize = files.reduce((sum, entry) => sum + entry.file.size, 0);

  return (
    <div className="space-y-5 pb-20 md:pb-0">
      <DropZone accept="application/pdf" multiple onFiles={onFiles} label="Add PDF files to merge" sublabel="Files are processed in your browser" icon={<FileText className="h-5 w-5" />} />
      {files.length > 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <p className="text-sm font-semibold text-slate-700">{files.length} files loaded</p>
              <p className="text-xs text-slate-500">Total size: {formatBytes(totalSize)}</p>
            </div>
            <button type="button" onClick={() => { setFiles([]); setPages([]); setDeletedPages(new Set()); setStatus(null); setMergedBlob(null); }} className="tv-icon-btn hover:bg-red-50 hover:text-red-500"><Trash2 className="h-4 w-4" /></button>
          </div>

          {/* Files List */}
          <div className="flex flex-wrap gap-2">
            {files.map((entry, index) => (
              <div key={entry.id} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 font-medium">
                <span className="bg-indigo-100 text-indigo-700 font-bold px-1.5 py-0.5 rounded-md text-[10px]">{index + 1}</span>
                <span className="truncate max-w-44">{entry.file.name}</span>
                <button type="button" onClick={() => remove(entry.id, entry.file.name)} className="text-slate-400 hover:text-red-500 transition"><X className="h-3.5 w-3.5" /></button>
              </div>
            ))}
          </div>

          {/* Pages Grid (Drag-and-drop sortable & deletable) */}
          {pages.length > 0 && (
            <div className="space-y-2">
              <label className="tv-label">Arrange Pages (Drag & drop to sort, delete to exclude)</label>
              <PdfPageGrid
                pages={pages}
                onPagesReorder={setPages}
                deletable
                deletedPages={deletedPages}
                onDeletedChange={setDeletedPages}
              />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="tv-label">Output filename</label>
              <input type="text" value={outputName} onChange={(event) => setOutputName(event.target.value)} className="tv-input" maxLength={120} />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <StickyActionBar>
              <ActionBtn onClick={merge} loading={loading} disabled={pages.length - deletedPages.size < 2} icon={<ZapIcon className="h-4 w-4" />} className="flex-1 md:flex-initial">Merge Pages</ActionBtn>
              <ActionBtn variant="ghost" onClick={() => setStatus(infoStatus('Use the drop zone above to add more PDF files.'))} icon={<Plus className="h-4 w-4" />} className="flex-1 md:flex-initial">Add more</ActionBtn>
            </StickyActionBar>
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
