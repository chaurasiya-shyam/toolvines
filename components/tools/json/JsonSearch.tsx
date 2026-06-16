import { useMemo, useState } from 'react';
import { searchJson, type JsonSearchMode } from '@/lib/json/search';

export function JsonSearch({ input }: { input: string }) {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<JsonSearchMode>('value');

  const result = useMemo(() => {
    if (!query.trim()) {
      return null;
    }

    return searchJson(input, query, mode);
  }, [input, mode, query]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3">
      <div className="mb-3 flex flex-wrap gap-2">
        {(['key', 'value', 'regex'] as const).map((candidate) => (
          <button
            key={candidate}
            type="button"
            onClick={() => setMode(candidate)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${mode === candidate ? 'border-indigo-500 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-slate-700'}`}
          >
            {candidate}
          </button>
        ))}
      </div>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
        placeholder="Search keys, values, or regex"
        aria-label="Search JSON"
      />
      <div className="mt-3 max-h-56 overflow-auto space-y-2">
        {result?.ok === false ? <p className="text-sm text-red-600">{result.error}</p> : null}
        {result?.ok && result.hits.length === 0 ? <p className="text-sm text-slate-500">No matches found.</p> : null}
        {result?.ok
          ? result.hits.slice(0, 100).map((hit) => (
              <article key={`${hit.path}-${hit.valuePreview}`} className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                <p className="text-xs font-semibold text-slate-700">{hit.path}</p>
                <p className="text-xs text-slate-600">{hit.valuePreview}</p>
              </article>
            ))
          : null}
      </div>
    </div>
  );
}
