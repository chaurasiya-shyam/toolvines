import { CheckCircle2, ClipboardCopy } from 'lucide-react';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { useClipboard } from '@/lib/hooks/useClipboard';

export function CopyBtn({ value, disabled }: { value: string; disabled?: boolean }) {
  const { copied, copy, error } = useClipboard();

  return (
    <>
      <ActionBtn
        variant="secondary"
        disabled={disabled}
        onClick={() => copy(value)}
        icon={copied ? <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> : <ClipboardCopy className="h-4 w-4" />}
      >
        {error ? 'Copy failed' : copied ? 'Copied!' : 'Copy'}
      </ActionBtn>
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? 'Copied to clipboard' : error ? 'Copy failed' : ''}
      </span>
    </>
  );
}
