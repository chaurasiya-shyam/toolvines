import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { generateTypescriptTypes } from '@/lib/json/typescript';
import { generateZodSchema } from '@/lib/json/zod';

type Target = 'typescript' | 'zod';

export function JsonTypeGenerator({ input, defaultTarget = 'typescript' }: { input: string; defaultTarget?: Target }) {
  const [target, setTarget] = useState<Target>(defaultTarget);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTarget(defaultTarget);
  }, [defaultTarget]);

  const result = useMemo(() => {
    if (target === 'zod') {
      return generateZodSchema(input);
    }

    return generateTypescriptTypes(input, {
      rootName: 'ApiModel',
      useTypeAlias: false,
      optionalFields: true,
    });
  }, [input, target]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex flex-wrap gap-2">
        {(['typescript', 'zod'] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setTarget(item)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${target === item ? 'border-indigo-500 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'}`}
          >
            {item}
          </button>
        ))}
      </div>
      {!input.trim() ? <p className="text-sm text-slate-600 dark:text-slate-400">The generated types appear here.</p> : !result.ok ? <p className="text-sm text-red-600 dark:text-red-400">{result.error}</p> : null}
      {result.ok ? (
        <>
          <div className="mb-2 flex items-center justify-end">
            <CopyBtn value={result.output} />
          </div>
          <pre className="max-h-[70vh] overflow-auto rounded-xl bg-slate-50 p-3 text-xs text-slate-700 dark:bg-slate-950/40 dark:text-slate-300">{result.output}</pre>
        </>
      ) : null}
    </div>
  );
}
