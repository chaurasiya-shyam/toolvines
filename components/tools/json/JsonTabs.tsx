import type { ReactNode } from 'react';

export type JsonTab = {
  id: string;
  label: string;
  /** Optional badge number shown on the tab */
  badge?: number;
  panel: ReactNode;
};

export function JsonTabs({
  tabs,
  activeId,
  onChange,
}: {
  tabs: JsonTab[];
  activeId: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
      {/* Tab bar */}
      <div className="flex flex-wrap gap-1 border-b border-slate-100 bg-slate-50/60 px-3 py-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={[
              'relative inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150',
              activeId === tab.id
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200'
                : 'bg-white text-slate-600 hover:bg-slate-100 hover:text-indigo-700 border border-slate-200',
            ].join(' ')}
          >
            {tab.label}
            {tab.badge !== undefined && tab.badge > 0 ? (
              <span
                className={[
                  'rounded-full px-1.5 py-0 text-[10px] font-bold',
                  activeId === tab.id
                    ? 'bg-white/20 text-white'
                    : 'bg-indigo-100 text-indigo-700',
                ].join(' ')}
              >
                {tab.badge > 999 ? '999+' : tab.badge}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {/* Panel */}
      <div className="p-3">
        {tabs.find((tab) => tab.id === activeId)?.panel}
      </div>
    </div>
  );
}
