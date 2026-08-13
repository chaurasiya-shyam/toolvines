import Link from 'next/link';
import type { BreadcrumbItem } from '@/lib/breadcrumbs';

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav className="mb-5 text-sm text-slate-500" aria-label="Breadcrumb">
      <div className="tv-scroll-x pb-1">
        <ol className="flex min-w-max items-center gap-2 whitespace-nowrap">
          {items.map((item, index) => (
            <li key={`${item.label}-${index}`} className="inline-flex items-center gap-2">
              {item.href ? (
                <Link href={item.href} prefetch={false} className="hover:text-indigo-600">
                  {item.label}
                </Link>
              ) : (
                <span className="text-slate-700">{item.label}</span>
              )}
              {index < items.length - 1 ? <span>/</span> : null}
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}
