import NextImage from 'next/image';

export function PreviewPanel({
  title,
  src,
  alt,
  emptyLabel,
}: {
  title: string;
  src?: string;
  alt: string;
  emptyLabel: string;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
      <div className="relative h-44 w-full overflow-hidden rounded-lg bg-[conic-gradient(#e2e8f0_25%,#f8fafc_25%,#f8fafc_50%,#e2e8f0_50%,#e2e8f0_75%,#f8fafc_75%)] bg-size-[16px_16px] sm:h-52">
        {src ? (
          <NextImage src={src} alt={alt} fill unoptimized className="object-contain" />
        ) : (
          <div className="flex h-full items-center justify-center bg-white text-sm text-slate-500">{emptyLabel}</div>
        )}
      </div>
    </div>
  );
}
