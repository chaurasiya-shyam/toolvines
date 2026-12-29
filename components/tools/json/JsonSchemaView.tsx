import { useMemo } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { generateJsonSchema } from '@/lib/json/schema';

export function JsonSchemaView({ input }: { input: string }) {
  const result = useMemo(() => generateJsonSchema(input), [input]);

  if (!input.trim()) {
    return <p className="text-sm text-slate-500 dark:text-slate-400">Provide JSON input to generate schema.</p>;
  }

  if (!result.ok) {
    return <p className="text-sm text-red-600 dark:text-red-400">{result.error}</p>;
  }

  const output = JSON.stringify(result.schema, null, 2);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-2 flex items-center justify-end">
        <CopyBtn value={output} />
      </div>
      <pre className="max-h-[70vh] overflow-auto rounded-xl bg-slate-50 p-3 text-xs text-slate-700 dark:bg-slate-950/40 dark:text-slate-300">{output}</pre>
    </div>
  );
}
