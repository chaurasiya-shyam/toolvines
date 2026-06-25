'use client';

import { useMemo, useState } from 'react';
import { buildJsonTree, type JsonTreeNode } from '@/lib/json/tree';
import { ChevronRight, ChevronDown, Copy, Check } from 'lucide-react';

// ─── Type badge ───────────────────────────────────────────────────────────────

const TYPE_COLORS: Record<string, string> = {
  string: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  number: 'bg-blue-50 text-blue-700 border-blue-200',
  boolean: 'bg-amber-50 text-amber-700 border-amber-200',
  null: 'bg-slate-100 text-slate-500 border-slate-200',
  object: 'bg-violet-50 text-violet-700 border-violet-200',
  array: 'bg-rose-50 text-rose-700 border-rose-200',
};

function TypeBadge({ type }: { type: string }) {
  const color = TYPE_COLORS[type] ?? 'bg-slate-100 text-slate-500 border-slate-200';
  return (
    <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${color}`}>
      {type}
    </span>
  );
}

// ─── Copy-path button ─────────────────────────────────────────────────────────

function CopyPath({ path }: { path: string }) {
  const [done, setDone] = useState(false);
  function copy() {
    navigator.clipboard.writeText(path).catch(() => {});
    setDone(true);
    setTimeout(() => setDone(false), 1200);
  }
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); copy(); }}
      title="Copy path"
      className="ml-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-300 opacity-0 transition-opacity group-hover/node:opacity-100 hover:text-indigo-500"
    >
      {done ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
    </button>
  );
}

// ─── Recursive tree node ──────────────────────────────────────────────────────

function TreeNode({ node, depth = 0 }: { node: JsonTreeNode; depth?: number }) {
  const hasChildren = Boolean(node.children?.length);
  const [open, setOpen] = useState(depth < 2); // auto-expand first 2 levels

  return (
    <li className="group/node">
      <div
        className={[
          'flex items-start gap-1 rounded-lg px-2 py-1.5 text-xs transition-colors',
          hasChildren ? 'cursor-pointer hover:bg-slate-50' : 'cursor-default',
        ].join(' ')}
        onClick={() => hasChildren && setOpen((o) => !o)}
        role={hasChildren ? 'button' : undefined}
        aria-expanded={hasChildren ? open : undefined}
      >
        {/* Expand toggle */}
        <span className="mt-0.5 shrink-0 text-slate-300">
          {hasChildren ? (
            open ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )
          ) : (
            <span className="inline-block w-3.5" />
          )}
        </span>

        {/* Key / label */}
        <span className="font-semibold text-slate-700">{node.label}</span>

        {/* Value preview */}
        {node.valuePreview && !hasChildren ? (
          <span className="ml-1 truncate text-slate-400 max-w-[160px]">
            {node.valuePreview}
          </span>
        ) : null}

        {/* Type badge */}
        <span className="ml-auto flex shrink-0 items-center gap-1">
          <TypeBadge type={node.valueType} />
          {hasChildren ? (
            <span className="text-[10px] text-slate-400">
              {node.children!.length} item{node.children!.length !== 1 ? 's' : ''}
            </span>
          ) : null}
          <CopyPath path={node.path} />
        </span>
      </div>

      {/* Children */}
      {hasChildren && open ? (
        <ul className="ml-5 mt-0.5 space-y-0.5 border-l border-slate-100 pl-2">
          {node.children!.map((child) => (
            <TreeNode key={child.path} node={child} depth={depth + 1} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

// ─── Root component ───────────────────────────────────────────────────────────

export function JsonTreeView({ input }: { input: string }) {
  const result = useMemo(() => buildJsonTree(input), [input]);

  if (!input.trim()) {
    return (
      <div className="flex h-24 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-sm text-slate-400">
        Provide JSON input to view the tree.
      </div>
    );
  }

  if (!result.ok) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
        {result.error}
      </div>
    );
  }

  return (
    <div className="max-h-[70vh] overflow-auto rounded-2xl border border-slate-200 bg-white p-3">
      <ul className="space-y-0.5">
        <TreeNode node={result.tree} />
      </ul>
    </div>
  );
}
