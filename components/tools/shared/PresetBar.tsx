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
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <details open className="group rounded-xl border border-slate-200 bg-slate-50 p-3">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-base font-bold text-slate-900">
          Popular Presets
          <ChevronDown className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180" />
        </summary>
        <p className="mt-2 text-sm text-slate-600">Choose a preset to auto-configure dimensions, size target, and format.</p>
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
                    ? 'border-indigo-400 bg-indigo-50'
                    : 'border-slate-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/60'
                }`}
              >
                <p className="wrap-break-word text-sm font-semibold text-slate-900">{preset.label}</p>
                <p className="mt-1 wrap-break-word text-xs text-slate-600">{preset.description}</p>
              </button>
            );
          })}
        </div>
      </details>
    </section>
  );
}
