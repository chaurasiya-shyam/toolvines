'use client';

import { useRevealResult } from '@/lib/hooks/useRevealResult';
import { FileText, Trash2, X, ZapIcon, Download, Eye, Key, RotateCcw, Loader2, ChevronUp, ChevronDown, GripVertical } from 'lucide-react';
import { useState, useEffect, useMemo, useRef } from 'react';
import type { Tool } from '@/lib/catalog';
import type { PdfFileItem } from '@/lib/tool-types';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { DropZone } from '@/components/tools/shared/DropZone';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { formatBytes, triggerDownload } from '@/lib/tool-utils';
import { errorStatus, successStatus, type UiStatus } from '@/lib/ui-status';
import { usePdfLib } from '@/lib/hooks/usePdfLib';
import { PDF_LIMITS, sanitizeDownloadFilename, validatePdfFile } from '@/lib/validation';
import PdfPageGrid, { type GridPageItem } from './PdfPageGrid';
import PdfViewer from '@/components/tools/shared/PdfViewer';
import { PasswordInput } from '@/components/ui/PasswordInput';

async function convertImageToPdfFile(file: File, pdfLib: any): Promise<File> {
  const document = await pdfLib.PDFDocument.create();
  const src = URL.createObjectURL(file);
  
  const imgDims = await new Promise<{ width: number; height: number }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.width, height: img.height });
    img.onerror = () => reject(new Error('Could not decode image dimensions.'));
    img.src = src;
  }).finally(() => {
    URL.revokeObjectURL(src);
  });
  
  const page = document.addPage([imgDims.width, imgDims.height]);
  const mime = file.type.toLowerCase();
  const arrayBuffer = await file.arrayBuffer();
  
  let embeddedImage;
  if (mime === 'image/png') {
    embeddedImage = await document.embedPng(arrayBuffer);
  } else if (mime === 'image/jpeg' || mime === 'image/jpg') {
    embeddedImage = await document.embedJpg(arrayBuffer);
  } else {
    const canvas = document.createElement('canvas');
    canvas.width = imgDims.width;
    canvas.height = imgDims.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context not available');
    
    const imgSrc = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Could not decode image for canvas render.'));
      i.src = imgSrc;
    }).finally(() => {
      URL.revokeObjectURL(imgSrc);
    });
    ctx.drawImage(img, 0, 0);
    
    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob: Blob | null) => {
        if (!blob) reject(new Error('Could not convert image to PNG'));
        else resolve(blob);
      }, 'image/png');
    });
    
    embeddedImage = await document.embedPng(await pngBlob.arrayBuffer());
  }
  
  page.drawImage(embeddedImage, {
    x: 0,
    y: 0,
    width: imgDims.width,
    height: imgDims.height,
  });
  
  const pdfBytes = await document.save();
  const baseName = file.name.replace(/\.[^/.]+$/, "");
  return new File([pdfBytes], `${baseName}.pdf`, { type: 'application/pdf' });
}

export default function PdfMerger({ tool: _tool }: { tool: Tool }) {
  void _tool;
  const [files, setFiles] = useState<PdfFileItem[]>([]);
  const [pages, setPages] = useState<GridPageItem[]>([]);
  // Deleted pages are tracked by page id, so they stay deleted when pages are
  // reordered or another file is removed (array positions shift in both cases).
  const [deletedPageIds, setDeletedPageIds] = useState<Set<string>>(new Set());
  const [outputName, setOutputName] = useState('merged-document.pdf');
  const [status, setStatus] = useState<UiStatus>(null);
  const [mergedBlob, setMergedBlob] = useState<Blob | null>(null);
  const resultRef = useRevealResult(mergedBlob);
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  
  const [filePasswords, setFilePasswords] = useState<Record<string, string>>({});
  const [tempPasswords, setTempPasswords] = useState<Record<string, string>>({});
  const [encryptedFiles, setEncryptedFiles] = useState<Set<string>>(new Set());
  const [unlockedFiles, setUnlockedFiles] = useState<Set<string>>(new Set());
  const [passwordErrors, setPasswordErrors] = useState<Set<string>>(new Set());
  const [mergeProgress, setMergeProgress] = useState<number | null>(null);
  const { loadPdfLib, loading, error } = usePdfLib();

  const LARGE_FILE_WARN_BYTES = 80 * 1024 * 1024; // 80 MB

  // Handle escape key to close preview modal
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setPreviewFile(null);
      }
    }
    if (previewFile) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [previewFile]);

  // Load pages dynamically when files list changes or passwords are added
  useEffect(() => {
    let active = true;
    async function syncPages() {
      if (files.length === 0) {
        setPages([]);
        setDeletedPageIds(new Set());
        setEncryptedFiles(new Set());
        setUnlockedFiles(new Set());
        setPasswordErrors(new Set());
        return;
      }

      try {
        const pdfLib = await loadPdfLib();
        const nextPages: GridPageItem[] = [];
        
        // Match existing pages to avoid reloading them and losing custom order.
        // Keyed by the File itself: two uploads can share a name.
        const filePageMap = new Map<File, GridPageItem[]>();
        pages.forEach((p) => {
          const arr = filePageMap.get(p.file) || [];
          arr.push(p);
          filePageMap.set(p.file, arr);
        });

        for (let i = 0; i < files.length; i++) {
          const item = files[i];
          const cached = filePageMap.get(item.file);
          
          if (cached && (!encryptedFiles.has(item.id) || unlockedFiles.has(item.id))) {
            // Re-use already loaded pages to preserve reordering/selections
            nextPages.push(...cached);
          } else {
            const buffer = await item.file.arrayBuffer();
            const password = filePasswords[item.id] || '';
            try {
              const doc = await pdfLib.PDFDocument.load(buffer, password ? { password } : undefined);
              const count = doc.getPageCount();
              for (let pageIdx = 0; pageIdx < count; pageIdx++) {
                nextPages.push({
                  id: `${item.id}-${pageIdx}`,
                  file: item.file,
                  pageIndex: pageIdx,
                  label: `Page ${pageIdx + 1}`,
                });
              }
              if (encryptedFiles.has(item.id) || password) {
                setUnlockedFiles((prev) => {
                  const next = new Set(prev);
                  next.add(item.id);
                  return next;
                });
                setPasswordErrors((prev) => {
                  const next = new Set(prev);
                  next.delete(item.id);
                  return next;
                });
              }
            } catch (err: any) {
              if (
                err.name === 'PasswordRequiredError' ||
                err.message?.toLowerCase().includes('password') ||
                err.message?.toLowerCase().includes('encrypt') ||
                err.message?.toLowerCase().includes('decrypt')
              ) {
                setEncryptedFiles((prev) => {
                  const next = new Set(prev);
                  next.add(item.id);
                  return next;
                });
                if (password) {
                  setPasswordErrors((prev) => {
                    const next = new Set(prev);
                    next.add(item.id);
                    return next;
                  });
                }
                continue;
              }
              throw err;
            }
          }
        }

        if (active) {
          setPages(nextPages);
          // Forget deletions only for pages that no longer exist.
          const liveIds = new Set(nextPages.map((p) => p.id));
          setDeletedPageIds((prev) => new Set([...prev].filter((id) => liveIds.has(id))));
        }
      } catch (err: any) {
        console.error('Error syncing merger pages:', err);
      }
    }
    syncPages();
    return () => {
      active = false;
    };
  }, [files, filePasswords]);

  async function onFiles(newFiles: File[]) {
    if (newFiles.length === 0) {
      return;
    }

    setMergedBlob(null);

    const validFiles: File[] = [];
    for (const candidate of newFiles) {
      if (candidate.type.startsWith('image/')) {
        try {
          setStatus(successStatus(`Converting image ${candidate.name} to PDF...`));
          const pdfLib = await loadPdfLib();
          const converted = await convertImageToPdfFile(candidate, pdfLib);
          validFiles.push(converted);
        } catch (err: any) {
          setStatus(errorStatus(`Failed to convert image ${candidate.name}: ${err.message}`));
          continue;
        }
      } else {
        const validationError = await validatePdfFile(candidate);
        if (validationError) {
          setStatus(errorStatus(`${candidate.name}: ${validationError}`));
          continue;
        }
        validFiles.push(candidate);
      }
    }

    if (validFiles.length === 0) {
      return;
    }

    setFiles((previous) => {
      const merged = [...previous, ...validFiles.map((file) => ({ id: `${file.name}-${Date.now()}-${Math.random()}`, file }))];
      if (merged.length > PDF_LIMITS.maxFilesInMerge) {
        setStatus(errorStatus(`You can merge up to ${PDF_LIMITS.maxFilesInMerge} files at once.`));
        return merged.slice(0, PDF_LIMITS.maxFilesInMerge);
      }
      setStatus(null);
      return merged;
    });
  }

  function clearAll() {
    setFiles([]);
    setPages([]);
    setDeletedPageIds(new Set());
    setStatus(null);
    setMergedBlob(null);
  }

  function handleUnlockFile(entryId: string) {
    const pw = tempPasswords[entryId] || '';
    setFilePasswords((prev) => ({ ...prev, [entryId]: pw }));
  }

  function remove(id: string, removedFile: File) {
    if (status?.type === 'error') {
      setStatus(null);
    }
    setMergedBlob(null);
    setFiles((previous) => previous.filter((entry) => entry.id !== id));
    setPages((previous) => previous.filter((p) => p.file !== removedFile));
    setDeletedPageIds((prev) => new Set([...prev].filter((pageId) => !pageId.startsWith(`${id}-`))));
    setFilePasswords((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setTempPasswords((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setEncryptedFiles((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    setUnlockedFiles((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    setPasswordErrors((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }

  function moveUp(index: number) {
    if (index === 0) return;
    setFiles((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[index - 1];
      next[index - 1] = temp;
      return next;
    });
  }

  function moveDown(index: number) {
    if (index === files.length - 1) return;
    setFiles((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[index + 1];
      next[index + 1] = temp;
      return next;
    });
  }

  const fileDragItem = useRef<number | null>(null);
  const fileDragOverItem = useRef<number | null>(null);

  function fileDragStart(index: number) {
    fileDragItem.current = index;
  }

  function fileDragEnter(index: number) {
    fileDragOverItem.current = index;
  }

  function fileDragEnd() {
    if (fileDragItem.current === null || fileDragOverItem.current === null) return;
    if (fileDragItem.current !== fileDragOverItem.current) {
      setFiles((prev) => {
        const next = [...prev];
        const [moved] = next.splice(fileDragItem.current!, 1);
        next.splice(fileDragOverItem.current!, 0, moved);
        return next;
      });
    }
    fileDragItem.current = null;
    fileDragOverItem.current = null;
  }

  async function merge() {
    if (loading) {
      return;
    }

    const activePages = pages.filter((p) => !deletedPageIds.has(p.id));
    if (activePages.length < 2) {
      setStatus(errorStatus('Choose at least 2 pages to merge.'));
      return;
    }

    const totalInputBytes = files.reduce((sum, entry) => sum + entry.file.size, 0);
    if (totalInputBytes > PDF_LIMITS.maxTotalBytesInMerge) {
      setStatus(errorStatus(`Combined PDF size must be under ${Math.round(PDF_LIMITS.maxTotalBytesInMerge / (1024 * 1024))}MB.`));
      return;
    }

    const isLargeFile = totalInputBytes > LARGE_FILE_WARN_BYTES;
    if (isLargeFile) {
      setStatus(successStatus(`Large file detected (${Math.round(totalInputBytes / (1024 * 1024))}MB). Processing may take 15–60 seconds depending on your device. Please wait...`));
    }

    try {
      setMergedBlob(null);
      setMergeProgress(0);
      const pdfLib = await loadPdfLib();
      const merged = await pdfLib.PDFDocument.create();

      const docCache = new Map<File, any>();
      const total = activePages.length;

      for (let i = 0; i < activePages.length; i++) {
        const p = activePages[i];
        let doc = docCache.get(p.file);
        if (!doc) {
          const buffer = await p.file.arrayBuffer();
          const item = files.find(f => f.file === p.file);
          const password = item ? filePasswords[item.id] : '';
          doc = await pdfLib.PDFDocument.load(buffer, password ? { password } : undefined);
          docCache.set(p.file, doc);
        }

        const [copiedPage] = await merged.copyPages(doc, [p.pageIndex]);
        merged.addPage(copiedPage);

        // Update live progress every page
        setMergeProgress(Math.round(((i + 1) / total) * 90));

        // Yield to event loop every 10 pages to keep UI thread breathing
        if (i > 0 && i % 10 === 0) {
          await new Promise<void>((res) => setTimeout(res, 0));
        }
      }

      setMergeProgress(95);
      const bytes = await merged.save();
      setMergeProgress(100);

      const safeName = sanitizeDownloadFilename(outputName, 'merged-document.pdf');
      const blob = new Blob([bytes as any], { type: 'application/pdf' });
      setMergedBlob(blob);
      setStatus(successStatus(`Merged ${activePages.length} pages successfully. Preview your merged document below.`));
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : 'Merge failed.';
      setStatus(errorStatus(message));
    } finally {
      setMergeProgress(null);
    }
  }

  // Labels follow the current file order, so they stay right after files are removed or moved.
  const gridPages = useMemo(() => {
    const docNumber = new Map(files.map((entry, index) => [entry.file, index + 1]));
    return pages.map((p) => ({
      ...p,
      label: `${files.length > 1 ? `Doc ${docNumber.get(p.file) ?? '?'} - ` : ''}Page ${p.pageIndex + 1}`,
    }));
  }, [pages, files]);
  const deletedIndices = useMemo(
    () => new Set(gridPages.flatMap((p, index) => (deletedPageIds.has(p.id) ? [index] : []))),
    [gridPages, deletedPageIds],
  );
  const gridPasswords = useMemo(
    () => Object.fromEntries(files.map((f) => [f.file.name, filePasswords[f.id] || ''])),
    [files, filePasswords],
  );
  const activePageCount = pages.length - deletedIndices.size;

  const totalSize = files.reduce((sum, entry) => sum + entry.file.size, 0);
  const previewEntry = previewFile ? files.find((f) => f.file === previewFile) : null;
  const previewPassword = previewEntry ? filePasswords[previewEntry.id] : '';

  return (
    <div className="space-y-5 pb-20 md:pb-0">
      <DropZone accept="application/pdf,image/*" multiple onFiles={onFiles} compactLabel={files.length > 0 ? 'Add more files' : undefined} label="Add the PDFs or photos you want to join" icon={<FileText className="h-5 w-5" />} />
      {files.length === 0 && status ? <div className="mb-4" role="alert"><StatusBadge type={status.type}>{status.message}</StatusBadge></div> : null}
      {files.length > 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">{files.length} {files.length === 1 ? 'file' : 'files'}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Total size: {formatBytes(totalSize)}</p>
            </div>
            <button type="button" onClick={clearAll} className="tv-icon-btn hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/60" aria-label="Remove all files" title="Remove all files"><Trash2 className="h-4 w-4" /></button>
          </div>

          {/* Files List */}
          <div className="flex flex-wrap gap-3">
            {files.map((entry, index) => {
              const isEncrypted = encryptedFiles.has(entry.id);
              const isUnlocked = unlockedFiles.has(entry.id);
              const hasError = passwordErrors.has(entry.id);
              const requiresPw = isEncrypted && !isUnlocked;

              return (
                <div
                  key={entry.id}
                  draggable
                  onDragStart={() => fileDragStart(index)}
                  onDragEnter={() => fileDragEnter(index)}
                  onDragEnd={fileDragEnd}
                  className="flex flex-col gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-2.5 text-xs text-slate-700 dark:text-slate-300 font-medium hover:border-indigo-300 dark:hover:border-indigo-500 transition-colors w-full sm:w-auto min-w-[200px] cursor-grab active:cursor-grabbing hover:bg-white dark:hover:bg-slate-800 select-none"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <GripVertical className="h-3.5 w-3.5 text-slate-400 shrink-0 cursor-grab" />
                      <span className="bg-indigo-100 text-indigo-700 font-bold px-1.5 py-0.5 rounded-md text-[10px] shrink-0 dark:text-indigo-300 dark:bg-indigo-950/40">{index + 1}</span>
                      <span className="truncate max-w-[130px] text-slate-800 dark:text-slate-200" title={entry.file.name}>{entry.file.name}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {files.length > 1 && (
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 select-none font-normal mr-1 hidden sm:inline">drag</span>
                      )}
                      {index > 0 && (
                        <button
                          type="button"
                          onClick={() => moveUp(index)}
                          className="text-slate-400 hover:text-indigo-600 transition focus:outline-hidden p-0.5 dark:hover:text-indigo-400"
                          title="Move File Up"
                        >
                          <ChevronUp className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {index < files.length - 1 && (
                        <button
                          type="button"
                          onClick={() => moveDown(index)}
                          className="text-slate-400 hover:text-indigo-600 transition focus:outline-hidden p-0.5 dark:hover:text-indigo-400"
                          title="Move File Down"
                        >
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {!requiresPw && (
                        <button
                          type="button"
                          onClick={() => setPreviewFile(entry.file)}
                          className="text-slate-400 hover:text-indigo-600 transition focus:outline-hidden p-0.5 dark:hover:text-indigo-400"
                          title="Preview PDF"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => remove(entry.id, entry.file)}
                        className="text-slate-400 hover:text-red-500 transition focus:outline-hidden p-0.5"
                        aria-label={`Remove ${entry.file.name}`}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {requiresPw && (
                    <div className="mt-1 space-y-1.5">
                      <div className="flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                        <Key className="h-3 w-3" /> Password Required
                      </div>
                      <div className="flex gap-1.5 items-center">
                        <PasswordInput
                          placeholder="Password"
                          value={tempPasswords[entry.id] || ''}
                          onChange={(e) => setTempPasswords((prev) => ({ ...prev, [entry.id]: e.target.value }))}
                          containerClassName="w-32"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleUnlockFile(entry.id);
                            }
                          }}
                          className={`tv-input !py-1 !px-2 text-[11px] h-7 w-full ${hasError ? 'border-red-400 focus:ring-red-200' : ''}`}
                        />
                        <button
                          type="button"
                          onClick={() => handleUnlockFile(entry.id)}
                          className="h-7 px-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-semibold transition"
                        >
                          Unlock
                        </button>
                      </div>
                      {hasError && <p className="text-[10px] text-red-500">Incorrect password.</p>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Pages Grid (Drag-and-drop sortable & deletable) */}
          {pages.length > 0 && (
            <div className="space-y-2">
              <label className="tv-label">Pages: drag to change the order, or remove the ones you do not need</label>
              <PdfPageGrid
                pages={gridPages}
                onPagesReorder={(next) => { setMergedBlob(null); setPages(next); }}
                passwords={gridPasswords}
                deletable
                deletedPages={deletedIndices}
                onDeletedChange={(indices) => {
                  setMergedBlob(null);
                  setDeletedPageIds(new Set([...indices].map((index) => gridPages[index]?.id).filter((id): id is string => Boolean(id))));
                }}
              />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="tv-label">File name</label>
              <input aria-label="Output filename" type="text" value={outputName} onChange={(event) => setOutputName(event.target.value)} className="tv-input" maxLength={120} />
            </div>
          </div>

          <div className="tv-main-action flex items-center justify-end gap-3 rounded-xl bg-white dark:bg-slate-900">
            <ActionBtn
              variant="secondary"
              onClick={clearAll}
              icon={<RotateCcw className="h-4 w-4" />}
              className="flex-1 sm:flex-initial"
            >
              Start Over
            </ActionBtn>
            <ActionBtn
              onClick={merge}
              loading={loading}
              disabled={activePageCount < 2}
              icon={<ZapIcon className="h-4 w-4" />}
              className="flex-1 sm:flex-initial"
            >
              {mergedBlob ? 'Join again' : 'Merge PDFs'}
            </ActionBtn>
          </div>

          {/* Live merge progress bar */}
          {mergeProgress !== null && (
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                <span className="flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600 dark:text-indigo-400" />
                  Merging pages...
                </span>
                <span className="text-indigo-600 font-bold dark:text-indigo-400">{mergeProgress}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 transition-all duration-300"
                  style={{ width: `${mergeProgress}%` }}
                />
              </div>
            </div>
          )}

          {status ? <div className="mt-4"><StatusBadge type={status.type}>{status.message}</StatusBadge></div> : null}
          {error ? <div className="mt-4"><StatusBadge type="error">{error}</StatusBadge></div> : null}

          {mergedBlob && (
            <div ref={resultRef} className="scroll-mt-24 mt-6 border-t border-slate-100 pt-6 space-y-4 dark:border-slate-800">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-emerald-50/50 p-4 rounded-xl border border-emerald-100 dark:bg-emerald-950/40 dark:border-emerald-900">
                <div>
                  <h4 className="text-sm font-semibold text-emerald-900 dark:text-emerald-300">Your PDF is ready</h4>
                  <p className="text-xs text-slate-600 mt-0.5 dark:text-slate-400">Check it below, then download.</p>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <ActionBtn
                    onClick={() => triggerDownload(mergedBlob, sanitizeDownloadFilename(outputName, 'merged-document.pdf'))}
                    icon={<Download className="h-4 w-4" />}
                  >
                    Download PDF
                  </ActionBtn>
                  <ActionBtn
                    variant="secondary"
                    onClick={merge}
                    loading={loading}
                    icon={<ZapIcon className="h-4 w-4" />}
                  >
                    Join again
                  </ActionBtn>
                  <ActionBtn
                    variant="secondary"
                    onClick={clearAll}
                    icon={<RotateCcw className="h-4 w-4" />}
                  >
                    Start Over
                  </ActionBtn>
                </div>
              </div>
              <div className="h-[450px] w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
                <PdfViewer file={mergedBlob} filename={outputName} />
              </div>
            </div>
          )}
        </div>
      ) : null}

      {/* Preview Modal for individual files */}
      {previewFile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview of ${previewFile.name}`}
        >
          <div className="relative flex flex-col bg-white rounded-2xl shadow-xl w-full max-w-4xl h-[85vh] overflow-hidden border border-slate-200 dark:bg-slate-900 dark:border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 p-4 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40">
              <div>
                <h3 className="text-sm font-semibold text-slate-800 truncate pr-4 dark:text-slate-200">{previewFile.name}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{formatBytes(previewFile.size)}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 hover:text-slate-700 transition focus:outline-hidden focus:ring-2 focus:ring-indigo-500 dark:text-slate-400 dark:hover:text-slate-200"
                aria-label="Close preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-grow overflow-hidden p-4 bg-slate-50 dark:bg-slate-950/40">
              <PdfViewer file={previewFile} filename={previewFile.name} password={previewPassword} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
