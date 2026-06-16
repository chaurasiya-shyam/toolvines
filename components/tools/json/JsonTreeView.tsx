import { useMemo } from 'react';
import { buildJsonTree, type JsonTreeNode } from '@/lib/json/tree';

function TreeNode({ node }: { node: JsonTreeNode }) {
  return (
    <li className="rounded-lg border border-slate-200 bg-slate-50 p-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-slate-700">{node.label}</span>
        <span className="text-slate-500">{node.valueType}</span>
      </div>
      {node.valuePreview ? <p className="mt-1 truncate text-xs text-slate-600">{node.valuePreview}</p> : null}
      {node.children && node.children.length > 0 ? (
        <ul className="mt-2 space-y-2 pl-3">
          {node.children.map((child) => <TreeNode key={child.path} node={child} />)}
        </ul>
      ) : null}
    </li>
  );
}

export function JsonTreeView({ input }: { input: string }) {
  const result = useMemo(() => buildJsonTree(input), [input]);

  if (!input.trim()) {
    return <p className="text-sm text-slate-500">Provide JSON input to view tree.</p>;
  }

  if (!result.ok) {
    return <p className="text-sm text-red-600">{result.error}</p>;
  }

  return (
    <div className="max-h-[70vh] overflow-auto rounded-2xl border border-slate-200 bg-white p-3">
      <ul className="space-y-2">
        <TreeNode node={result.tree} />
      </ul>
    </div>
  );
}
