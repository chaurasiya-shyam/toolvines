import Link from 'next/link';
import { ChevronRight, Home } from 'lucide-react';
import type { BreadcrumbItem } from '@/lib/breadcrumbs';

export function Breadcrumbs({ items, className = 'mb-5' }: { items: BreadcrumbItem[]; className?: string }) {
  return (
    <nav className={`${className} text-sm text-slate-500 dark:text-slate-400`} aria-label="Breadcrumb">
      <div className="tv-scroll-x pb-1">
        <ol className="flex min-w-max items-center gap-1.5 whitespace-nowrap">
          {items.map((item, index) => {
            const isLast = index === items.length - 1;
            return (
              <li key={`${item.label}-${index}`} className="inline-flex items-center gap-1.5">
                {item.href && !isLast ? (
                  <Link
                    href={item.href}
                    prefetch={false}
                    className="hover:text-indigo-600 dark:hover:text-indigo-400 font-medium transition-colors inline-flex items-center gap-1"
                  >
                    {index === 0 && <Home className="h-3.5 w-3.5" />}
                    <span>{item.label}</span>
                  </Link>
                ) : (
                  <span className="font-bold text-slate-900 dark:text-slate-200">
                    {item.label}
                  </span>
                )}
                {!isLast && <ChevronRight className="h-3.5 w-3.5 text-slate-400 dark:text-slate-600 shrink-0" />}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
