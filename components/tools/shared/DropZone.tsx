'use client';

import { useState, type ReactNode } from 'react';
import { Upload, AlertTriangle } from 'lucide-react';
import { useFileDropzone } from '@/lib/hooks/useFileDropzone';

const MAX_SIZE_MB = 25;
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;

export function DropZone({
  accept,
  multiple,
  onFiles,
  label,
  sublabel,
  icon,
}: {
  accept: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  label: string;
  sublabel?: string;
  icon?: ReactNode;
}) {
  const [pendingLargeFiles, setPendingLargeFiles] = useState<File[] | null>(null);

  const handleFiles = (files: File[]) => {
    const hasLargeFile = files.some((file) => file.size > MAX_SIZE_BYTES);
    if (hasLargeFile) {
      setPendingLargeFiles(files);
      return;
    }
    onFiles(files);
  };

  const { dragging, inputRef, openPicker, setDragging, handleDrop, handleChange } = useFileDropzone({
    accept,
    multiple,
    onFiles: handleFiles,
  });

  if (pendingLargeFiles) {
    return (
      <div className="flex min-h-44 w-full flex-col items-center justify-center gap-4 rounded-2xl border-2 border-amber-300 bg-amber-50 px-6 py-8 text-center sm:min-h-52">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm font-semibold text-amber-900">Large file detected</p>
          <p className="mt-1 text-xs text-amber-700">
            One or more files exceed {MAX_SIZE_MB}MB. Processing large files in-browser can be slow or may cause memory
            errors.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => {
              onFiles(pendingLargeFiles);
              setPendingLargeFiles(null);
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
      onClick={openPicker}
      onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`group relative box-border flex min-h-44 w-full min-w-0 max-w-full cursor-pointer flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed px-3 py-6 text-center transition-all duration-150 sm:min-h-52 sm:gap-3 sm:px-6 sm:py-8 ${dragging ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 bg-slate-50 hover:border-indigo-300 hover:bg-indigo-50/40'}`}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openPicker();
        }
      }}
    >
      <div className={`flex h-12 w-12 items-center justify-center rounded-xl transition-colors ${dragging ? 'bg-indigo-100 text-indigo-700' : 'bg-white text-slate-600 shadow-sm group-hover:text-indigo-600'}`}>
        {icon ?? <Upload className="h-5 w-5" />}
      </div>
      <div>
        <p className="text-sm font-semibold text-slate-800">{label}</p>
        {sublabel ? <p className="mt-0.5 text-xs text-slate-600">{sublabel}</p> : null}
      </div>
      <p className="max-w-full rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm">Click to browse or drag and drop</p>
      <input ref={inputRef} type="file" accept={accept} multiple={multiple} onChange={handleChange} className="hidden" />
    </div>
  );
}
