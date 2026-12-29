'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, X } from 'lucide-react';
import { FILE_SAVED_EVENT, handFileOver, nextStepsFor } from '@/lib/files/hand-off';

/** After a download: offer the usual next jobs and carry the same file into them. */
export function NextStepBar({ toolId }: { toolId: string }) {
  const [saved, setSaved] = useState<File | null>(null);

  useEffect(() => {
    const onSaved = (event: Event) => {
      const file = (event as CustomEvent<File>).detail;
      setSaved(file);
      if (nextStepsFor(file, toolId).length > 0) event.preventDefault();
    };
    window.addEventListener(FILE_SAVED_EVENT, onSaved);
    return () => window.removeEventListener(FILE_SAVED_EVENT, onSaved);
  }, [toolId]);

  const steps = saved ? nextStepsFor(saved, toolId) : [];
  if (!saved || steps.length === 0) return null;

  return (
    <section
      aria-label="What next with this file"
      role="status"
      className="no-print sticky bottom-24 z-20 mt-4 rounded-xl border border-slate-200 bg-white p-3 shadow-lg dark:border-slate-700 dark:bg-slate-900 md:bottom-4"
    >
      <div className="flex items-center gap-2">
        <Check aria-hidden className="h-4 w-4 shrink-0 text-indigo-700 dark:text-indigo-400" />
        <p className="min-w-0 flex-1 truncate text-sm text-slate-700 dark:text-slate-300">
          <span className="font-semibold text-slate-900 dark:text-white">Saved.</span> Do more with {saved.name}
        </p>
        <button
          type="button"
          aria-label="Close"
          onClick={() => setSaved(null)}
          className="-my-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-400"
        >
          <X aria-hidden className="h-4 w-4" />
        </button>
      </div>
      <div className="tv-scroll-x mt-2 flex gap-2">
        {steps.map((step) => (
          <Link
            key={step.toolId}
            href={`/tools/${step.toolId}`}
            prefetch={false}
            onClick={(event) => {
              // A new tab has its own memory, so only a normal click can carry the file.
              if (!event.ctrlKey && !event.metaKey && !event.shiftKey) handFileOver(saved);
            }}
            className="inline-flex min-h-10 shrink-0 items-center rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-800 hover:border-indigo-500 hover:text-indigo-800 dark:border-slate-700 dark:text-slate-200 dark:hover:text-indigo-300"
          >
            {step.label}
          </Link>
        ))}
      </div>
    </section>
  );
}
