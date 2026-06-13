'use client';

import type { ReactNode } from 'react';
import { Upload } from 'lucide-react';
import { useFileDropzone } from '@/lib/hooks/useFileDropzone';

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
  const { dragging, inputRef, openPicker, setDragging, handleDrop, handleChange } = useFileDropzone({ accept, multiple, onFiles });

  return (
    <div
      onClick={openPicker}
      onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`group relative flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-all duration-150 ${dragging ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 bg-slate-50 hover:border-indigo-300 hover:bg-indigo-50/40'}`}
    >
      <div className={`flex h-12 w-12 items-center justify-center rounded-xl transition-colors ${dragging ? 'bg-indigo-100 text-indigo-600' : 'bg-white text-slate-400 shadow-sm group-hover:text-indigo-500'}`}>
        {icon ?? <Upload className="h-5 w-5" />}
      </div>
      <div>
        <p className="text-sm font-semibold text-slate-700">{label}</p>
        {sublabel ? <p className="mt-0.5 text-xs text-slate-500">{sublabel}</p> : null}
      </div>
      <p className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-500 shadow-sm">Click to browse or drag & drop</p>
      <input ref={inputRef} type="file" accept={accept} multiple={multiple} onChange={handleChange} className="hidden" />
    </div>
  );
}
