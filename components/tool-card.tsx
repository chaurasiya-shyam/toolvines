import Link from 'next/link';
import { ArrowUpRight, Star } from 'lucide-react';

interface ToolCardProps {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  categoryId?: string;
  category: string;
  rating: number;
  reviews: number;
  featured?: boolean;
}

const categoryStyles: Record<string, string> = {
  'pdf-tools': 'bg-cyan-50 text-cyan-700 border-cyan-200',
  'image-tools': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'document-tools': 'bg-teal-50 text-teal-700 border-teal-200',
  'ai-tools': 'bg-violet-50 text-violet-700 border-violet-200',
  calculators: 'bg-amber-50 text-amber-700 border-amber-200',
  utilities: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function ToolCard({ id, name, description, icon, categoryId, category, rating, reviews, featured = false }: ToolCardProps) {
  const roundedRating = Math.round(rating);
  const categoryStyle = categoryStyles[categoryId ?? ''] ?? 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <Link href={`/tools/${id}`}>
      <article
        className={`group h-full cursor-pointer overflow-hidden rounded-2xl border bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-22px_rgba(15,23,42,0.45)]
        ${featured ? 'border-indigo-200/80 shadow-[0_10px_24px_-18px_rgba(79,70,229,0.8)]' : 'border-slate-200'}
      `}
      >
        <div className={`border-b border-slate-100 p-4 ${featured ? 'bg-linear-to-br from-indigo-50 via-white to-cyan-50' : 'bg-slate-50/70'}`}>
          <div className="flex items-center justify-between">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-2xl shadow-sm transition-shadow group-hover:shadow-md">
              {icon}
            </div>
            <ArrowUpRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-indigo-600" />
          </div>
        </div>

        <div className="space-y-3 p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 transition-colors group-hover:text-indigo-700">{name}</h3>
              <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{description}</p>
            </div>
            {featured && (
              <span className="rounded-full bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white">
                Featured
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${categoryStyle}`}>
              {category}
            </span>

            <div className="flex items-center gap-1">
              <div className="flex gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`h-3 w-3 ${
                      i < roundedRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                    }`}
                  />
                ))}
              </div>
              <span className="ml-1 text-xs text-slate-500">
                {rating.toFixed(1)} ({reviews})
              </span>
            </div>
          </div>
        </div>
      </article>
    </Link>
  );
}
