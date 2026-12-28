'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, ChevronDown, Search } from 'lucide-react';
import type { ToolFamilyMenu } from '@/lib/catalog/tool-families';

const SEARCH_FROM = 12;

/** One dropdown for moving between related tools. The links are in the page HTML, so it works before scripts load. */
export function ToolSwitcher({ currentToolId, menu }: { currentToolId: string; menu: ToolFamilyMenu }) {
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const close = () => {
      if (detailsRef.current) detailsRef.current.open = false;
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!detailsRef.current?.contains(event.target as Node)) close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !detailsRef.current?.open) return;
      close();
      detailsRef.current.querySelector('summary')?.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const items = menu.groups.flatMap((group) => group.items);
  const current = items.find((item) => item.id === currentToolId);
  if (!current || items.length < 2) return null;

  const needle = query.trim().toLowerCase();
  const groups = menu.groups
    .map((group) => ({ ...group, items: group.items.filter((item) => item.name.toLowerCase().includes(needle)) }))
    .filter((group) => group.items.length > 0);

  return (
    <details
      ref={detailsRef}
      className="group relative z-30 mb-4 w-full sm:w-fit no-print"
      onToggle={(event) => {
        if (!event.currentTarget.open) setQuery('');
      }}
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm text-slate-800 shadow-xs transition hover:border-indigo-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 [&::-webkit-details-marker]:hidden">
        <span className="shrink-0 text-slate-600 dark:text-slate-400">{menu.title}</span>
        <span className="min-w-0 flex-1 truncate font-semibold">{current.name}</span>
        <ChevronDown aria-hidden className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" />
      </summary>

      <div className="absolute left-0 top-full mt-2 w-full rounded-2xl border border-slate-200 bg-white p-3 shadow-xl sm:w-[min(40rem,calc(100vw-3rem))] dark:border-slate-700 dark:bg-slate-900">
        {items.length >= SEARCH_FROM && (
          <label className="mb-2 flex items-center gap-2 rounded-lg border border-slate-300 px-3 focus-within:border-indigo-600 focus-within:ring-2 focus-within:ring-indigo-600/40 dark:border-slate-700 dark:focus-within:border-indigo-400">
            <Search aria-hidden className="h-4 w-4 text-slate-500" />
            <span className="sr-only">Find a tool in {menu.title}</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Find a tool"
              className="h-11 w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-500 dark:text-white"
            />
          </label>
        )}
        <nav aria-label={menu.title} className="max-h-[min(24rem,60vh)] overflow-y-auto overscroll-contain">
          {groups.map((group) => (
            <div key={group.label} className="py-1">
              <p className="px-3 pb-1 pt-2 text-xs font-semibold text-slate-600 dark:text-slate-400">{group.label}</p>
              <ul className="grid sm:grid-cols-2">
                {group.items.map((item) => {
                  const isCurrent = item.id === currentToolId;
                  return (
                    <li key={item.id}>
                      <Link
                        href={`/tools/${item.id}`}
                        prefetch={false}
                        aria-current={isCurrent ? 'page' : undefined}
                        onClick={() => {
                          if (detailsRef.current) detailsRef.current.open = false;
                        }}
                        className={`flex min-h-11 items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition ${
                          isCurrent
                            ? 'bg-indigo-50 font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200'
                            : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                        }`}
                      >
                        {item.name}
                        {isCurrent && <Check aria-hidden className="h-4 w-4 shrink-0" />}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {groups.length === 0 && (
            <p className="px-3 py-4 text-sm text-slate-600 dark:text-slate-400">
              Nothing here matches “{query}”.{' '}
              <Link href="/tools" className="font-semibold text-indigo-700 underline dark:text-indigo-300">See all tools</Link>
            </p>
          )}
        </nav>
      </div>
    </details>
  );
}
