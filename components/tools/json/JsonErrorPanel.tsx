import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { validateJsonInput } from '@/lib/json/validator';

export function JsonErrorPanel({ input, enabled = true }: { input: string; enabled?: boolean }) {
  if (!enabled || !input.trim()) {
    return null;
  }

  const validation = validateJsonInput(input);

  if (validation.valid) {
    return <StatusBadge type="success">Valid JSON</StatusBadge>;
  }

  return (
    <div className="space-y-2">
      <StatusBadge type="error">Invalid JSON</StatusBadge>
      <article className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
        <p><span className="font-semibold">Reason:</span> {validation.reason}</p>
        {validation.line ? <p><span className="font-semibold">Line:</span> {validation.line}</p> : null}
        {validation.column ? <p><span className="font-semibold">Column:</span> {validation.column}</p> : null}
      </article>
    </div>
  );
}
