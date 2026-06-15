'use client';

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
    <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <h2 className="text-xl font-bold text-slate-900">Popular Presets</h2>
      <p className="mt-2 text-sm text-slate-600">Choose a preset to auto-configure dimensions, size target, and format.</p>
      <div className="tv-scroll-x mt-4 pb-1 md:overflow-visible md:pb-0">
        <div className="flex gap-3 md:grid md:grid-cols-2 lg:grid-cols-4">
        {presets.map((preset) => {
          const active = preset.id === activePresetId;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelect(preset)}
              className={`min-w-56 shrink-0 rounded-xl border p-3 text-left transition-colors md:min-w-0 ${
                active
                  ? 'border-indigo-400 bg-indigo-50'
                  : 'border-slate-200 bg-slate-50 hover:border-indigo-200 hover:bg-indigo-50/60'
              }`}
            >
              <p className="text-sm font-semibold text-slate-900">{preset.label}</p>
              <p className="mt-1 text-xs text-slate-600">{preset.description}</p>
            </button>
          );
        })}
        </div>
      </div>
    </section>
  );
}
