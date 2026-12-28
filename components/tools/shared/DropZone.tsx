'use client';

import { useState, useEffect, useRef, useCallback, type ReactNode } from 'react';
import { Upload, AlertTriangle, RotateCcw, Camera, Image as ImageIcon } from 'lucide-react';
import { useFileDropzone } from '@/lib/hooks/useFileDropzone';
import { formatBytes } from '@/lib/tool-utils';
import { checkImageReadable } from '@/lib/validation';

// Without a tool-specific `maxSize`, files over 25 MB get a warning with "Continue anyway",
// and only files over 100 MB are refused outright (they rarely open in a browser tab).
const DEFAULT_MAX_SIZE_MB = 25;
const DEFAULT_MAX_SIZE_BYTES = DEFAULT_MAX_SIZE_MB * 1024 * 1024;
const LARGE_FILE_CEILING_MB = 100;
const LARGE_FILE_CEILING_BYTES = LARGE_FILE_CEILING_MB * 1024 * 1024;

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
  /** Set only when the consuming tool validates encoded headers before its own decoder. */
  imageValidation?: 'default' | 'tool';
}

export function DropZone({
  accept,
  multiple,
  allowMultiple,
  onFiles,
  onFilesSelected,
  label = 'Drag & drop or click to upload file',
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
  const isImageType = acceptedString.toLowerCase().includes('image');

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
        handleSelectedFiles(parsedFiles);
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [allowPaste, handleSelectedFiles]);

  const { dragging, inputRef, openPicker, setDragging, handleDrop, handleChange } = useFileDropzone({
    accept: acceptedString,
    multiple: resolvedMultiple,
    onFiles: handleSelectedFiles,
  });

  if (pendingLargeFiles) {
    return (
      <div className="flex min-h-44 w-full flex-col items-center justify-center gap-4 rounded-2xl border-2 border-amber-300 bg-amber-50 px-6 py-8 text-center sm:min-h-52">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm font-semibold text-amber-900">Large file: this may be slow</p>
          <p className="mt-1 text-xs text-amber-700">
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
            className="rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-800 transition hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => {
        // The camera shortcut sets `capture`; a normal click should open the file picker.
        inputRef.current?.removeAttribute('capture');
        openPicker();
      }}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`group relative box-border flex min-h-44 w-full min-w-0 max-w-full cursor-pointer flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed px-3 py-6 text-center transition-all duration-300 sm:min-h-52 sm:gap-3 sm:px-6 sm:py-8 [background-image:radial-gradient(#cbd5e1_1px,transparent_1px)] dark:[background-image:radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px] ${
        dragging
          ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 scale-[1.01] shadow-lg shadow-indigo-500/10'
          : 'border-slate-300 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/60 hover:border-indigo-400 hover:bg-indigo-50/40 dark:hover:bg-slate-900'
      }`}
      role="button"
      tabIndex={0}
      aria-describedby={error || errorMessage ? "dropzone-error" : undefined}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          inputRef.current?.removeAttribute('capture');
          openPicker();
        }
      }}
    >
      <div
        className={`flex h-12 w-12 items-center justify-center rounded-xl transition-colors ${
          dragging ? 'bg-indigo-100 text-indigo-700' : 'bg-white text-slate-600 shadow-xs group-hover:text-indigo-600'
        }`}
      >
        {icon ?? <Upload className="h-5 w-5" />}
      </div>
      <div>
        <p className="text-sm font-semibold text-slate-800">{label}</p>
        {sublabel ? <p className="mt-0.5 text-xs text-slate-600">{sublabel}</p> : null}
        <p className="mt-1 text-[10px] font-medium text-slate-500">
          {maxSize
            ? (minSize
              ? `File size limits: min ${formatBytes(minSize)}, max ${formatBytes(maxSize)}`
              : `Maximum file size: ${formatBytes(maxSize)}`)
            : `${minSize ? `Minimum ${formatBytes(minSize)}. ` : ''}Best under ${DEFAULT_MAX_SIZE_MB} MB; up to ${LARGE_FILE_CEILING_MB} MB with a warning`
          }
        </p>
      </div>
      <p className="max-w-full rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-xs">
        Click to browse or drag and drop
      </p>

      {/* Mobile-only Upload Shortcut Buttons */}
      <div className="flex md:hidden flex-col gap-2 w-full mt-2 px-2">
        {isImageType && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (inputRef.current) {
                inputRef.current.setAttribute('capture', 'environment');
                inputRef.current.click();
              }
            }}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 px-3 py-2 text-xs font-bold shadow-xs active:scale-[0.98]"
          >
            <Camera className="h-4 w-4" /> Take Photo (Camera)
          </button>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (inputRef.current) {
              inputRef.current.removeAttribute('capture');
              inputRef.current.click();
            }
          }}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-white border border-slate-200 text-slate-700 px-3 py-2 text-xs font-bold shadow-xs active:scale-[0.98]"
        >
          <ImageIcon className="h-4 w-4" /> Choose from Gallery
        </button>
      </div>
      
      {allowPaste && (
        <p className="text-[10px] text-slate-600 font-medium md:block hidden">Tip: You can also paste files directly from clipboard</p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={acceptedString}
        multiple={resolvedMultiple}
        onChange={handleChange}
        className="hidden"
      />

      {/* File list preview */}
      {files && files.length > 0 && (
        <div className="mt-4 w-full space-y-2 border-t border-slate-100 pt-4 text-left">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Queued Files</p>
          <ul className="space-y-1.5">
            {files.map((file, idx) => (
              <li
                key={idx}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-700 shadow-xs"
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
                    className="text-rose-600 hover:text-rose-800 font-semibold cursor-pointer"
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
        <div id="dropzone-error" role="alert" aria-live="assertive" className="mt-3 w-full flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-medium text-red-700 text-left">
          <span>{error || errorMessage}</span>
          {onRetry && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setError(null);
                onRetry();
              }}
              className="text-indigo-600 hover:text-indigo-800 font-bold ml-3 flex items-center gap-1 cursor-pointer"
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
