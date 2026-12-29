'use client';

import { ChevronDown } from 'lucide-react';
import type { ToolPreset } from '@/lib/tool-types';

type Props = {
  presets: ToolPreset[];
  activePresetId?: string;
  onSelect: (preset: ToolPreset) => void;
};

export function PresetBar({ presets, activePresetId, onSelect }: Props) {
  if (presets.length === 0) {
    return null;
  }

  return (
    <section className="min-w-0">
      <details className="group rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
          Ready-made sizes
          <ChevronDown className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180 dark:text-slate-400" />
        </summary>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Pick one and we fill in the size and format for you.</p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {presets.map((preset) => {
            const active = preset.id === activePresetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelect(preset)}
                className={`rounded-xl border p-3 text-left transition-colors ${
                  active
                    ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/40'
                    : 'border-slate-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/60 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-indigo-950/40'
                }`}
              >
                <p className="wrap-break-word text-sm font-semibold text-slate-900 dark:text-slate-100">{preset.label}</p>
                <p className="mt-1 wrap-break-word text-xs text-slate-600 dark:text-slate-400">{preset.description}</p>
              </button>
            );
          })}
        </div>
      </details>
    </section>
  );
}
