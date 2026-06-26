import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { getToolLink } from '@/lib/site-url';

interface ToolCardProps {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  categoryId?: string;
  category: string;
  featured?: boolean;
  available?: boolean;
  beta?: boolean;
  href?: string;
}

const categoryStyles: Record<string, string> = {
  'pdf-tools': 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/30 dark:text-cyan-400 dark:border-cyan-900/50',
  'image-tools': 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/30 dark:text-indigo-400 dark:border-indigo-900/50',
  'annotation-tools': 'bg-pink-50 text-pink-700 border-pink-200 dark:bg-pink-950/30 dark:text-pink-400 dark:border-pink-900/50',
  'document-tools': 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/30 dark:text-teal-400 dark:border-teal-900/50',
  'design-studio': 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-900/50',
  'ai-tools': 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/30 dark:text-violet-400 dark:border-violet-900/50',
  calculators: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/50',
  utilities: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

export function ToolCard({ id, name, description, icon, categoryId, category, featured = false, available = true, beta = false, href }: ToolCardProps) {
  const categoryStyle = categoryStyles[categoryId ?? ''] ?? 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-750';
  const cardClassName = `group h-full overflow-hidden rounded-2xl border bg-card transition-all duration-300
        ${featured ? 'border-indigo-200/80 dark:border-indigo-900/50 shadow-[0_10px_24px_-18px_rgba(79,70,229,0.8)] dark:shadow-none' : 'border-border'}
        ${available ? 'cursor-pointer hover:-translate-y-1 hover:shadow-[0_18px_40px_-22px_rgba(15,23,42,0.45)] dark:hover:border-slate-700' : 'cursor-not-allowed opacity-85'}`;

  const content = (
    <article className={cardClassName}>
      <div className={`border-b border-border/40 p-4 ${featured ? 'bg-linear-to-br from-indigo-50/60 via-card to-cyan-50/40 dark:from-indigo-950/20 dark:via-slate-900 dark:to-cyan-950/20' : 'bg-slate-50/70 dark:bg-slate-900/40'}`}>
        <div className="flex items-center justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-card text-2xl text-slate-700 dark:text-slate-300 shadow-sm transition-shadow group-hover:shadow-md">
            {icon}
          </div>
          <ArrowUpRight className={`h-4 w-4 transition-colors ${available ? 'text-slate-500 group-hover:text-indigo-650 dark:group-hover:text-indigo-400' : 'text-slate-400'}`} />
        </div>
      </div>

      <div className="space-y-3 p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className={`text-base font-semibold ${available ? 'text-slate-900 dark:text-white transition-colors group-hover:text-indigo-650 dark:group-hover:text-indigo-400' : 'text-slate-800 dark:text-slate-400'}`}>{name}</h3>
            <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{description}</p>
          </div>
          <div className="flex flex-col items-end gap-1">
            {featured && (
              <span className="rounded-full bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white">
                Featured
              </span>
            )}
            {beta && (
              <span className="rounded-full bg-indigo-100 dark:bg-indigo-950/50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-400">
                Beta
              </span>
            )}
            {!available && (
              <span className="rounded-full bg-amber-100 dark:bg-amber-950/50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                Coming Soon
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${categoryStyle}`}>
            {category}
          </span>

          <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
            <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-1 text-slate-700 dark:text-slate-300">Browser-based</span>
            <span className="rounded-full bg-indigo-50 dark:bg-indigo-950/40 px-2 py-1 text-indigo-700 dark:text-indigo-400">Free</span>
          </div>
        </div>
      </div>
    </article>
  );

  if (!available) {
    return content;
  }

  const targetHref = href || getToolLink(id);
  return <Link href={targetHref} className="cursor-pointer">{content}</Link>;
}
