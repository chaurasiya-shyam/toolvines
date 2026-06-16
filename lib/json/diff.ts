import { create as createJsonDiffPatch } from 'jsondiffpatch';
import { parseJsonInput } from '@/lib/json/parser';

export type JsonDiffEntry = {
  path: string;
  type: 'added' | 'removed' | 'modified';
  before?: unknown;
  after?: unknown;
};

const diffPatch = createJsonDiffPatch({
  objectHash: (obj, index) => {
    if (obj && typeof obj === 'object' && 'id' in (obj as Record<string, unknown>)) {
      return String((obj as Record<string, unknown>).id);
    }

    return `idx-${index}`;
  },
});

function walkDiff(before: unknown, after: unknown, path: string, out: JsonDiffEntry[]) {
  if (before === after) {
    return;
  }

  if (Array.isArray(before) && Array.isArray(after)) {
    const max = Math.max(before.length, after.length);
    for (let index = 0; index < max; index += 1) {
      const nextPath = `${path}[${index}]`;
      if (index >= before.length) {
        out.push({ path: nextPath, type: 'added', after: after[index] });
        continue;
      }
      if (index >= after.length) {
        out.push({ path: nextPath, type: 'removed', before: before[index] });
        continue;
      }
      walkDiff(before[index], after[index], nextPath, out);
    }
    return;
  }

  if (before && typeof before === 'object' && after && typeof after === 'object' && !Array.isArray(before) && !Array.isArray(after)) {
    const beforeObj = before as Record<string, unknown>;
    const afterObj = after as Record<string, unknown>;
    const keys = new Set([...Object.keys(beforeObj), ...Object.keys(afterObj)]);
    keys.forEach((key) => {
      const nextPath = path ? `${path}.${key}` : key;
      if (!(key in beforeObj)) {
        out.push({ path: nextPath, type: 'added', after: afterObj[key] });
        return;
      }
      if (!(key in afterObj)) {
        out.push({ path: nextPath, type: 'removed', before: beforeObj[key] });
        return;
      }
      walkDiff(beforeObj[key], afterObj[key], nextPath, out);
    });
    return;
  }

  out.push({
    path,
    type: 'modified',
    before,
    after,
  });
}

export function diffJson(inputA: string, inputB: string) {
  const parsedA = parseJsonInput(inputA);
  if (!parsedA.ok) {
    return {
      ok: false as const,
      error: `Input A: ${parsedA.error}`,
      entries: [] as JsonDiffEntry[],
    };
  }

  const parsedB = parseJsonInput(inputB);
  if (!parsedB.ok) {
    return {
      ok: false as const,
      error: `Input B: ${parsedB.error}`,
      entries: [] as JsonDiffEntry[],
    };
  }

  const delta = diffPatch.diff(parsedA.value, parsedB.value);
  if (!delta) {
    return {
      ok: true as const,
      entries: [] as JsonDiffEntry[],
      summary: {
        added: 0,
        removed: 0,
        modified: 0,
      },
      rawDelta: null,
    };
  }

  const entries: JsonDiffEntry[] = [];
  walkDiff(parsedA.value, parsedB.value, '$', entries);

  return {
    ok: true as const,
    entries,
    rawDelta: delta,
    summary: {
      added: entries.filter((entry) => entry.type === 'added').length,
      removed: entries.filter((entry) => entry.type === 'removed').length,
      modified: entries.filter((entry) => entry.type === 'modified').length,
    },
  };
}

export function toJsonPatch(entries: JsonDiffEntry[]) {
  return entries.map((entry) => {
    const path = entry.path.replace(/^\$\.?/, '').replace(/\./g, '/').replace(/\[(\d+)\]/g, '/$1');
    if (entry.type === 'added') {
      return { op: 'add', path: `/${path}`, value: entry.after };
    }
    if (entry.type === 'removed') {
      return { op: 'remove', path: `/${path}` };
    }
    return { op: 'replace', path: `/${path}`, value: entry.after };
  });
}
