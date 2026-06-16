import type { ReactNode } from 'react';

export type JsonTab = {
  id: string;
  label: string;
  panel: ReactNode;
};

export function JsonTabs({ tabs, activeId, onChange }: { tabs: JsonTab[]; activeId: string; onChange: (id: string) => void }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${activeId === tab.id ? 'border-indigo-500 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-slate-700'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div>{tabs.find((tab) => tab.id === activeId)?.panel}</div>
    </div>
  );
}
