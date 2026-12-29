'use client';

import { useMemo, useState } from 'react';
import { buildJsonTree, type JsonTreeNode } from '@/lib/json/tree';
import { Copy, Check, Plus, Minus, Search } from 'lucide-react';
import { copyText } from '@/lib/clipboard';

const TYPE_COLORS: Record<string, string> = {
  string: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900',
  number: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900',
  boolean: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900',
  null: 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-800',
  object: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-900',
  array: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900',
};

function TypeBadge({ type }: { type: string }) {
  const color = TYPE_COLORS[type] ?? 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-800';
  return (
    <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${color}`}>
      {type}
    </span>
  );
}

function CopyPath({ path }: { path: string }) {
  const [done, setDone] = useState(false);
  async function copy() {
    if (!(await copyText(path))) return;
    setDone(true);
    setTimeout(() => setDone(false), 1200);
  }
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); copy(); }}
      title="Copy path"
      aria-label="Copy JSON path"
      className="ml-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-300 opacity-0 transition-opacity group-hover/node:opacity-100 hover:text-indigo-500"
    >
      {done ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
    </button>
  );
}

function TreeNode({ node, depth = 0, forceOpen, filterQuery }: { node: JsonTreeNode; depth?: number; forceOpen?: boolean | null; filterQuery?: string }) {
  const hasChildren = Boolean(node.children?.length);
  const [open, setOpen] = useState(depth < 2);
  const [prevForceOpen, setPrevForceOpen] = useState(forceOpen);

  if (forceOpen !== undefined && forceOpen !== null && forceOpen !== prevForceOpen) {
    setPrevForceOpen(forceOpen);
    setOpen(forceOpen);
  }

  // Check filter match
  const matchesFilter = useMemo(() => {
    if (!filterQuery) return true;
    const q = filterQuery.toLowerCase();
    return (
      node.label.toLowerCase().includes(q) ||
      node.path.toLowerCase().includes(q) ||
      (node.valuePreview && String(node.valuePreview).toLowerCase().includes(q))
    );
  }, [node, filterQuery]);

  if (filterQuery && !matchesFilter && !hasChildren) {
    return null;
  }

  return (
    <li className="group/node">
      <div
        className={[
          'flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs transition-all',
          hasChildren ? 'cursor-pointer hover:bg-slate-100/80 dark:hover:bg-slate-800' : 'cursor-default',
          filterQuery && matchesFilter ? 'bg-amber-50/80 border border-amber-200 dark:bg-amber-950/40 dark:border-amber-900' : '',
        ].join(' ')}
        onClick={() => hasChildren && setOpen((o) => !o)}
        role={hasChildren ? 'button' : undefined}
        aria-expanded={hasChildren ? open : undefined}
        aria-label={hasChildren ? `Toggle ${node.label}` : node.label}
      >
        {/* Colorful + / - Expand Toggle Badge */}
        <span className="shrink-0 select-none">
          {hasChildren ? (
            open ? (
              <span className="flex h-4 w-4 items-center justify-center rounded-md border border-rose-300 bg-rose-50 font-mono text-[11px] font-bold text-rose-600 shadow-2xs hover:bg-rose-100 transition dark:bg-rose-950/40 dark:text-rose-400 dark:hover:bg-rose-950/60">
                −
              </span>
            ) : (
              <span className="flex h-4 w-4 items-center justify-center rounded-md border border-emerald-300 bg-emerald-50 font-mono text-[11px] font-bold text-emerald-600 shadow-2xs hover:bg-emerald-100 transition dark:bg-emerald-950/40 dark:text-emerald-400 dark:hover:bg-emerald-950/60">
                +
              </span>
            )
          ) : (
            <span className="inline-block w-4" />
          )}
        </span>

        {/* Key / label */}
        <span className="font-bold text-slate-800 dark:text-slate-200">{node.label}</span>

        {/* Value preview */}
        {node.valuePreview && !hasChildren ? (
          <span className="ml-1 truncate text-slate-500 max-w-[240px] font-mono dark:text-slate-400">
            {node.valuePreview}
          </span>
        ) : null}

        {/* Type badge & Item Count */}
        <span className="ml-auto flex shrink-0 items-center gap-1.5">
          <TypeBadge type={node.valueType} />
          {hasChildren ? (
            <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-150 px-1.5 py-0.5 rounded-md dark:text-indigo-400 dark:bg-indigo-950/40 dark:border-indigo-900">
              {node.children!.length} {node.children!.length === 1 ? 'item' : 'items'}
            </span>
          ) : null}
          <CopyPath path={node.path} />
        </span>
      </div>

      {/* Children */}
      {hasChildren && (open || (filterQuery && matchesFilter)) ? (
        <ul className="ml-5 mt-1 space-y-0.5 border-l-2 border-slate-200/60 pl-2 dark:border-slate-800">
          {node.children!.map((child) => (
            <TreeNode key={child.path} node={child} depth={depth + 1} forceOpen={forceOpen} filterQuery={filterQuery} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function JsonTreeView({ input }: { input: string }) {
  const result = useMemo(() => buildJsonTree(input), [input]);
  const [forceOpen, setForceOpen] = useState<boolean | null>(null);
  const [filterQuery, setFilterQuery] = useState('');

  if (!input.trim()) {
    return (
      <div className="flex h-24 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-sm text-slate-400 dark:border-slate-800 dark:bg-slate-950/40">
        Provide JSON input to view the interactive tree.
      </div>
    );
  }

  if (!result.ok) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-600 font-semibold dark:border-red-900 dark:bg-red-950/40 dark:text-red-400">
        ⚠️ {result.error}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 space-y-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      {/* Tree Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
        <div className="flex items-center gap-1.5 flex-1 max-w-xs">
          <div className="relative w-full">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input aria-label="Search the tree"
              type="text"
              placeholder="Search tree nodes & values..."
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-slate-800"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setForceOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 transition cursor-pointer shadow-2xs dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/60"
          >
            <Plus className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> Expand All
          </button>
          <button
            type="button"
            onClick={() => setForceOpen(false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer shadow-2xs dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/60"
          >
            <Minus className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" /> Collapse All
          </button>
        </div>
      </div>

      <div className="max-h-[60vh] overflow-auto pr-1">
        <ul className="space-y-0.5">
          <TreeNode node={result.tree} forceOpen={forceOpen} filterQuery={filterQuery} />
        </ul>
      </div>
    </div>
  );
}
