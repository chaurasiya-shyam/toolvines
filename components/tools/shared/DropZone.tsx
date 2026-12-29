'use client';

import { useState, useEffect, useRef, useCallback, type ReactNode } from 'react';
import { Upload, AlertTriangle, RotateCcw, Camera } from 'lucide-react';
import { matchesAccept, useFileDropzone } from '@/lib/hooks/useFileDropzone';
import { takeHandedFile } from '@/lib/files/hand-off';
import { formatBytes } from '@/lib/tool-utils';
import { checkImageReadable } from '@/lib/validation';

// Without a tool-specific `maxSize`, files over 25 MB get a warning with "Continue anyway",
// and only files over 100 MB are refused outright (they rarely open in a browser tab).
const DEFAULT_MAX_SIZE_MB = 25;
const DEFAULT_MAX_SIZE_BYTES = DEFAULT_MAX_SIZE_MB * 1024 * 1024;
const LARGE_FILE_CEILING_MB = 100;
const LARGE_FILE_CEILING_BYTES = LARGE_FILE_CEILING_MB * 1024 * 1024;

/** What the main button says and what we call the file in messages. */
function describeAccept(accept: string): { one: string; many: string; camera: boolean } {
  const list = accept.toLowerCase();
  const image = list.includes('image/') && !/^\s*(image\/svg\+xml|\.svg)(\s*,\s*(image\/svg\+xml|\.svg))*\s*$/.test(list);
  const pdf = list.includes('pdf');
  if (image && pdf) return { one: 'file', many: 'files', camera: true };
  if (image) return { one: 'photo', many: 'photos', camera: true };
  if (pdf) return { one: 'PDF', many: 'PDFs', camera: false };
  if (list.includes('svg')) return { one: 'SVG', many: 'SVGs', camera: false };
  if (list.includes('.doc') || list.includes('wordprocessing')) return { one: 'Word file', many: 'Word files', camera: false };
  return { one: 'file', many: 'files', camera: false };
}

interface DropZoneProps {
  accept: string | string[];
  multiple?: boolean;
  allowMultiple?: boolean;
  onFiles?: (files: File[]) => void;
  onFilesSelected?: (files: File[]) => void;
  label?: string;
  sublabel?: string;
  icon?: ReactNode;
  maxFiles?: number;
  maxSize?: number;
  minSize?: number;
  allowPaste?: boolean;
  files?: File[];
  onRemoveFile?: (index: number) => void;
  onRetry?: () => void;
  errorMessage?: string | null;
  /** After the first file: a slim row for adding or changing files, so the settings are not pushed down. */
  compactLabel?: string;
  /** Accessible name of the file input. */
  inputLabel?: string;
  /** Set only when the consuming tool validates encoded headers before its own decoder. */
  imageValidation?: 'default' | 'tool';
}

export function DropZone({
  accept,
  multiple,
  allowMultiple,
  onFiles,
  onFilesSelected,
  label,
  sublabel,
  icon,
  maxFiles,
  maxSize,
  minSize,
  allowPaste = true,
  files,
  onRemoveFile,
  onRetry,
  errorMessage,
  imageValidation = 'default',
  inputLabel,
  compactLabel,
}: DropZoneProps) {
  const [error, setError] = useState<string | null>(null);
  const [pendingLargeFiles, setPendingLargeFiles] = useState<File[] | null>(null);
  const [srStatus, setSrStatus] = useState<string>('');
  const prevFilesLength = useRef(files?.length ?? 0);

  useEffect(() => {
    const currentLength = files?.length ?? 0;
    if (currentLength > prevFilesLength.current) {
      const addedCount = currentLength - prevFilesLength.current;
      setTimeout(() => {
        setSrStatus(`Added ${addedCount} file(s). Total: ${currentLength} file(s) in queue.`);
      }, 0);
    } else if (currentLength < prevFilesLength.current) {
      setTimeout(() => {
        setSrStatus(`Removed file. Total: ${currentLength} file(s) in queue.`);
      }, 0);
    }
    prevFilesLength.current = currentLength;
  }, [files]);

  useEffect(() => {
    const activeError = error || errorMessage;
    if (activeError) {
      setTimeout(() => {
        setSrStatus(`Upload failed: ${activeError}`);
      }, 0);
    }
  }, [error, errorMessage]);

  const acceptedString = Array.isArray(accept) ? accept.join(',') : accept;
  const resolvedMultiple = allowMultiple ?? multiple ?? false;
  const resolvedOnFiles = onFilesSelected ?? onFiles;
  const kind = describeAccept(acceptedString);
  const wrongType = `That file can't be opened here. Please choose a ${kind.one}.`;

  const deliverFiles = useCallback((accepted: File[]) => {
    if (!resolvedOnFiles) return;
    // Strict raster tools own validation; pre-decoding here would bypass their pixel/header bounds.
    if (imageValidation === 'tool' || !accepted.some((file) => file.type.startsWith('image/')) || typeof createImageBitmap !== 'function') {
      resolvedOnFiles(accepted);
      return;
    }
    // Say so when an image is damaged, and carry on with the ones that open.
    void Promise.all(accepted.map((file) => checkImageReadable(file))).then((problems) => {
      const problem = problems.find((message) => message !== null);
      if (problem) setError(problem);
      const readable = accepted.filter((_, index) => problems[index] === null);
      if (readable.length > 0) resolvedOnFiles(readable);
    });
  }, [resolvedOnFiles, imageValidation]);

  const handleSelectedFiles = useCallback((selectedFiles: File[]) => {
    setError(null);
    if (!resolvedOnFiles) return;

    if (selectedFiles.length === 0) {
      return;
    }

    if (!resolvedMultiple && selectedFiles.length > 1) {
      setError('Only a single file can be uploaded.');
      return;
    }

    if (maxFiles && selectedFiles.length > maxFiles) {
      setError(`Maximum file count limit is ${maxFiles}.`);
      return;
    }

    // Skip the same file picked twice, but keep different files that share a name
    // (for example page1.jpg from two folders dropped together).
    const uniqueKeys = new Set<string>();
    const uniqueFiles: File[] = [];
    // A tool's own maxSize is a hard limit; the default only warns until the ceiling.
    const limitBytes = maxSize ?? LARGE_FILE_CEILING_BYTES;

    for (const f of selectedFiles) {
      const key = `${f.name}\u0000${f.size}\u0000${f.lastModified}`;
      if (uniqueKeys.has(key)) {
        continue;
      }
      uniqueKeys.add(key);

      if (minSize && f.size < minSize) {
        setError(`File "${f.name}" is smaller than the minimum required size of ${formatBytes(minSize)}.`);
        return;
      }

      if (limitBytes && f.size > limitBytes) {
        setError(`File "${f.name}" exceeds the maximum size of ${formatBytes(limitBytes)}.`);
        return;
      }

      uniqueFiles.push(f);
    }

    // Over 25 MB without a tool limit: warn first and let the visitor decide.
    const hasLargeFile = uniqueFiles.some((file) => file.size > DEFAULT_MAX_SIZE_BYTES);
    if (hasLargeFile && !maxSize) {
      setPendingLargeFiles(uniqueFiles);
      return;
    }

    deliverFiles(uniqueFiles);
  }, [resolvedOnFiles, resolvedMultiple, maxFiles, maxSize, minSize, deliverFiles]);

  useEffect(() => {
    if (!allowPaste) return;
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const parsedFiles: File[] = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].kind === 'file') {
          const file = items[i].getAsFile();
          if (file) parsedFiles.push(file);
        }
      }
      if (parsedFiles.length > 0) {
        const usable = parsedFiles.filter((file) => matchesAccept(file, acceptedString));
        if (usable.length === 0) setError(wrongType);
        else handleSelectedFiles(resolvedMultiple ? usable : usable.slice(0, 1));
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [allowPaste, handleSelectedFiles, acceptedString, resolvedMultiple, wrongType]);

  // The visitor finished in one tool and chose this one for the same file.
  const deliverRef = useRef(handleSelectedFiles);
  useEffect(() => {
    deliverRef.current = handleSelectedFiles;
  }, [handleSelectedFiles]);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const file = takeHandedFile((candidate) => matchesAccept(candidate, acceptedString));
      if (file) deliverRef.current([file]);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [acceptedString]);

  const { dragging, inputRef, openPicker, setDragging, handleDrop, handleChange } = useFileDropzone({
    accept: acceptedString,
    multiple: resolvedMultiple,
    onFiles: handleSelectedFiles,
    onRejected: () => setError(wrongType),
  });

  if (pendingLargeFiles) {
    return (
      <div className="flex min-h-44 w-full flex-col items-center justify-center gap-4 rounded-2xl border-2 border-amber-300 bg-amber-50 px-6 py-8 text-center sm:min-h-52 dark:bg-amber-950/40">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">Large file: this may be slow</p>
          <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
            {pendingLargeFiles
              .filter((file) => file.size > DEFAULT_MAX_SIZE_BYTES)
              .map((file) => `${file.name} (${formatBytes(file.size)})`)
              .join(', ')}{' '}
            is over {DEFAULT_MAX_SIZE_MB} MB. Everything runs in your browser, so a file this big can take a while,
            and on a phone the page may slow down or stop responding.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => {
              const accepted = pendingLargeFiles;
              setPendingLargeFiles(null);
              deliverFiles(accepted);
            }}
            className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-amber-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            Continue anyway
          </button>
          <button
            type="button"
            onClick={() => setPendingLargeFiles(null)}
            className="rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-amber-950/60"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  const pick = (fromCamera: boolean) => {
    // The camera shortcut sets `capture`; a normal press should open the file picker.
    if (fromCamera) inputRef.current?.setAttribute('capture', 'environment');
    else inputRef.current?.removeAttribute('capture');
    openPicker();
  };

  const sizeHint = maxSize
    ? `${minSize ? `${formatBytes(minSize)} to ` : 'Up to '}${formatBytes(maxSize)}`
    : `${minSize ? `${formatBytes(minSize)} to ` : 'Up to '}${LARGE_FILE_CEILING_MB} MB`;

  return (
    <div
      onClick={() => pick(false)}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`group relative box-border flex w-full min-w-0 max-w-full cursor-pointer items-center justify-center rounded-2xl border-2 border-dashed px-4 text-center transition-colors ${
        compactLabel ? 'flex-wrap gap-x-4 gap-y-1 py-2.5' : 'min-h-44 flex-col gap-3 py-6 sm:min-h-60 sm:py-9'
      } ${
        dragging
          ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40'
          : 'border-slate-300 bg-white hover:border-indigo-500 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-900'
      }`}
    >
      {compactLabel ? (
        <>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              pick(false);
            }}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-semibold text-indigo-800 dark:text-indigo-300"
          >
            <Upload aria-hidden className="h-4 w-4" /> {compactLabel}
          </button>
          <span className="hidden text-sm text-slate-600 dark:text-slate-400 md:inline">or drop here</span>
        </>
      ) : (
        <>
          {label ? <p className="max-w-full text-base font-semibold text-slate-900 dark:text-white">{label}</p> : null}

          <button
            type="button"
            aria-describedby={error || errorMessage ? 'dropzone-error' : undefined}
            onClick={(event) => {
              event.stopPropagation();
              pick(false);
            }}
            className="tv-btn-primary inline-flex min-h-13 w-full max-w-xs items-center justify-center gap-2.5 px-7 text-base text-white sm:w-auto sm:min-w-56 [&_svg]:h-5 [&_svg]:w-5"
          >
            {icon ?? <Upload aria-hidden />}
            Choose {resolvedMultiple ? kind.many : kind.one}
          </button>

          {kind.camera && (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                pick(true);
              }}
              className="inline-flex min-h-11 w-full max-w-xs items-center justify-center gap-2 rounded-[10px] border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 md:hidden"
            >
              <Camera aria-hidden className="h-4 w-4" /> Take a photo
            </button>
          )}

          <p className="hidden text-sm text-slate-600 dark:text-slate-400 md:block">
            or drop {resolvedMultiple ? 'them' : 'it'} here{allowPaste ? ', or paste with Ctrl+V' : ''}
          </p>
          <p className="max-w-xl text-[13px] leading-5 text-slate-500 dark:text-slate-400">
            {sublabel ? `${sublabel} · ` : ''}{sizeHint}
          </p>
        </>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={acceptedString}
        aria-label={inputLabel}
        multiple={resolvedMultiple}
        onChange={handleChange}
        onClick={(event) => event.stopPropagation()}
        className="hidden"
      />

      {/* File list preview */}
      {files && files.length > 0 && (
        <div className="mt-4 w-full space-y-2 border-t border-slate-100 pt-4 text-left dark:border-slate-800">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Your files</p>
          <ul className="space-y-1.5">
            {files.map((file, idx) => (
              <li
                key={idx}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-700 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              >
                <span className="truncate font-medium flex-1 mr-4">
                  {file.name} ({formatBytes(file.size)})
                </span>
                {onRemoveFile && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveFile(idx);
                    }}
                    className="text-rose-600 hover:text-rose-800 font-semibold cursor-pointer dark:text-rose-400 dark:hover:text-rose-300"
                  >
                    Remove
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Error validation block */}
      {(error || errorMessage) && (
        <div id="dropzone-error" role="alert" aria-live="assertive" className="mt-3 w-full flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-700 text-left dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          <span>{error || errorMessage}</span>
          {onRetry && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setError(null);
                onRetry();
              }}
              className="text-indigo-600 hover:text-indigo-800 font-bold ml-3 flex items-center gap-1 cursor-pointer dark:text-indigo-400 dark:hover:text-indigo-300"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Retry
            </button>
          )}
        </div>
      )}

      {/* Screen reader live updates */}
      <div className="sr-only" aria-live="polite" role="status">
        {srStatus}
      </div>
    </div>
  );
}
