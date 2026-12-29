'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { DropZone } from '@/components/tools/shared/DropZone';
import PdfViewer from '@/components/tools/shared/PdfViewer';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { trackUpload } from '@/lib/analytics/tool-events';

export default function PdfViewerTool({ tool }: ToolRendererProps) {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState<string | undefined>();
  const [typed, setTyped] = useState('');
  const [locked, setLocked] = useState(false);
  const open = (next: File | null) => {
    setFile(next); setPassword(undefined); setTyped(''); setLocked(false);
    if (next) trackUpload(tool?.id ?? 'pdf-viewer', next.name, next.size);
  };
  if (!file) return <DropZone accept=".pdf" onFilesSelected={(files) => files[0] && open(files[0])} />;
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800 dark:text-slate-100" title={file.name}>{file.name}</p>
        <button type="button" onClick={() => open(null)} className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"><X className="h-4 w-4" /> Another file</button>
      </div>
      {locked ? (
        <form className="max-w-md space-y-2 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900" onSubmit={(e) => { e.preventDefault(); if (typed) { setPassword(typed); setLocked(false); } }}>
          <label htmlFor="pdf-password" className="block text-sm font-semibold text-slate-800 dark:text-slate-100">This PDF has a password</label>
          <PasswordInput id="pdf-password" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Type the password" className="tv-input" />
          {password !== undefined && <p role="alert" className="text-sm text-rose-700 dark:text-rose-300">That password did not work. Try again.</p>}
          <ActionBtn type="submit" disabled={!typed}>Open</ActionBtn>
        </form>
      ) : (
        <PdfViewer file={file} password={password} onError={(e) => { if (e.name === 'PasswordException') setLocked(true); }} className="h-[min(86vh,1100px)] min-h-[440px]" />
      )}
    </div>
  );
}
