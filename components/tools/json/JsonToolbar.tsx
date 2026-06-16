import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

type JsonToolbarProps = {
  onFormat?: () => void;
  onValidate?: () => void;
  onMinify?: () => void;
  onClear?: () => void;
  onSample?: () => void;
  onDownload?: () => void;
  copyValue?: string;
};

export function JsonToolbar({
  onFormat,
  onValidate,
  onMinify,
  onClear,
  onSample,
  onDownload,
  copyValue,
}: JsonToolbarProps) {
  return (
    <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-3">
      {onFormat ? <ActionBtn onClick={onFormat}>Format</ActionBtn> : null}
      {onValidate ? <ActionBtn variant="secondary" onClick={onValidate}>Validate</ActionBtn> : null}
      {onMinify ? <ActionBtn variant="secondary" onClick={onMinify}>Minify</ActionBtn> : null}
      {onSample ? <ActionBtn variant="secondary" onClick={onSample}>Sample</ActionBtn> : null}
      {onDownload ? <ActionBtn variant="secondary" onClick={onDownload}>Download</ActionBtn> : null}
      {onClear ? <ActionBtn variant="ghost" onClick={onClear}>Clear</ActionBtn> : null}
      {copyValue ? <CopyBtn value={copyValue} /> : null}
    </div>
  );
}
