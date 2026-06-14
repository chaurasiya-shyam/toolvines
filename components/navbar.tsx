'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ChevronDown, Command, Menu, Search, X } from 'lucide-react';
import { categories, tools } from '@/lib/catalog';

const navigationGroups = [
  'pdf-tools',
  'image-tools',
  'document-tools',
  'ai-tools',
  'calculators',
  'utilities',
];

const primaryGroupIds = ['pdf-tools', 'image-tools', 'document-tools', 'ai-tools'];
const RECENT_KEY = 'tv-recent-searches';

export function Navbar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState<string[]>(() => {
    if (typeof window === 'undefined') {
      return [];
    }

    const stored = localStorage.getItem(RECENT_KEY);
    if (!stored) {
      return [];
    }

    try {
      const parsed = JSON.parse(stored) as string[];
      return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
    } catch {
      return [];
    }
  });

  const menuGroups = navigationGroups
    .map((groupId) => {
      const category = categories.find((item) => item.id === groupId);
      if (!category) {
        return null;
      }

      const items = tools
        .filter((tool) => tool.categoryId === groupId)
        .sort((a, b) => b.reviews - a.reviews)
        .slice(0, 4)
        .map((tool) => ({ label: tool.name, href: `/tools/${tool.id}`, available: tool.available !== false }));

      return {
        id: category.id,
        label: category.name,
        href: `/categories/${category.id}`,
        items,
      };
    })
    .filter((group): group is NonNullable<typeof group> => Boolean(group));

  const primaryGroups = menuGroups.filter((group) => primaryGroupIds.includes(group.id));
  const secondaryGroups = menuGroups.filter((group) => !primaryGroupIds.includes(group.id));

  const popularSearches = useMemo(() => {
    return ['image resizer', 'pdf merger', 'json formatter', 'word counter', 'bmi calculator'];
  }, []);

  const filteredTools = useMemo(() => {
    if (!query.trim()) {
      return tools.slice(0, 8);
    }

    const lower = query.toLowerCase();
    return tools
      .filter((tool) => tool.name.toLowerCase().includes(lower) || tool.keywords.some((keyword) => keyword.includes(lower)))
      .slice(0, 10);
  }, [query]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const openShortcut = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
      if (openShortcut) {
        event.preventDefault();
        setPaletteOpen((previous) => !previous);
      }

      if (event.key === 'Escape') {
        setPaletteOpen(false);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  function isRouteActive(href: string) {
    if (href === '/') {
      return pathname === '/';
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function getDesktopNavLinkClass(href: string) {
    const active = isRouteActive(href);
    return `whitespace-nowrap rounded-md px-2 py-2 text-sm font-semibold transition-colors cursor-pointer ${
      active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-indigo-600'
    }`;
  }

  function getMobileNavLinkClass(href: string) {
    const active = isRouteActive(href);
    return `flex min-h-11 items-center rounded-lg border-l-2 px-2 text-sm font-semibold transition-colors ${
      active
        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
        : 'border-transparent text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700'
    }`;
  }

  function saveRecent(value: string) {
    if (!value.trim()) {
      return;
    }

    const next = [value, ...recent.filter((item) => item !== value)].slice(0, 6);
    setRecent(next);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  }

  return (
    <>
      <nav className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 shadow-[0_6px_24px_-20px_rgba(15,23,42,0.6)] backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex min-h-16 items-center justify-between gap-3 py-2 lg:h-18 lg:py-0">
            <Link href="/" className="flex items-center gap-3 text-lg font-bold text-slate-900 sm:text-xl">
              <Image src="/logo.png" alt="ToolVines logo" width={36} height={36} className="h-9 w-9 rounded-xl shadow-lg shadow-indigo-500/25" />
              ToolVines
            </Link>

            <div className="hidden items-center gap-3 lg:flex">
              {primaryGroups.map((group) => (
                <div key={group.label} className="group relative">
                  {(() => {
                    const groupActive = isRouteActive(group.href);
                    return (
                  <Link
                    href={group.href}
                    className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-md px-2 py-2 text-sm font-semibold transition-colors ${
                      groupActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:text-indigo-600'
                    }`}
                  >
                    {group.label}
                    <ChevronDown className="h-4 w-4" />
                  </Link>
                    );
                  })()}
                  <div className="invisible absolute left-0 top-full z-20 mt-3 w-64 rounded-2xl border border-slate-200 bg-white p-3 opacity-0 shadow-2xl shadow-slate-900/10 transition-all group-hover:visible group-hover:opacity-100">
                    <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Top Tools</p>
                    {group.items.map((item) => {
                      if (!item.available) {
                        return (
                          <div
                            key={item.label}
                            className="flex cursor-not-allowed items-center justify-between rounded-xl px-3 py-2 text-sm text-slate-400"
                          >
                            <span>{item.label}</span>
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">Coming Soon</span>
                          </div>
                        );
                      }

                      return (
                        (() => {
                          const active = isRouteActive(item.href);
                          return (
                        <Link
                          key={item.label}
                          href={item.href}
                          className={`block cursor-pointer rounded-xl px-3 py-2 text-sm transition-colors ${
                            active
                              ? 'bg-indigo-50 text-indigo-700'
                              : 'text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'
                          }`}
                        >
                          {item.label}
                        </Link>
                          );
                        })()
                      );
                    })}
                  </div>
                </div>
              ))}

              {secondaryGroups.length > 0 && (
                <div className="group relative">
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1 py-2 text-sm font-semibold text-slate-600 transition-colors hover:text-indigo-600"
                  >
                    More
                    <ChevronDown className="h-4 w-4" />
                  </button>
                  <div className="invisible absolute left-0 top-full z-20 mt-3 w-64 rounded-2xl border border-slate-200 bg-white p-3 opacity-0 shadow-2xl shadow-slate-900/10 transition-all group-hover:visible group-hover:opacity-100">
                    {secondaryGroups.map((group) => (
                      (() => {
                        const active = isRouteActive(group.href);
                        return (
                      <Link
                        key={group.id}
                        href={group.href}
                        className={`block cursor-pointer rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                          active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                        }`}
                      >
                        {group.label}
                      </Link>
                        );
                      })()
                    ))}
                  </div>
                </div>
              )}

              <Link href="/tools" className={getDesktopNavLinkClass('/tools')}>
                All Tools
              </Link>
              <Link href="/categories" className={getDesktopNavLinkClass('/categories')}>
                Categories
              </Link>
              <Link href="/contact" className={getDesktopNavLinkClass('/contact')}>
                Contact
              </Link>
            </div>

            <div className="hidden items-center lg:flex">
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="inline-flex min-h-11 w-64 cursor-pointer items-center justify-between rounded-full border border-slate-300 bg-slate-50/80 px-3 py-2.5 text-sm text-slate-600 hover:border-indigo-300"
              >
                <span className="inline-flex items-center gap-2">
                  <Search className="h-4 w-4 text-slate-600" />
                  Search tools...
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-semibold text-slate-600">
                  <Command className="h-3 w-3" />K
                </span>
              </button>
            </div>

            <button
              onClick={() => setIsOpen(!isOpen)}
              className="min-h-11 min-w-11 rounded-xl p-2 transition-colors hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              {isOpen ? <X className="h-6 w-6 text-slate-700" /> : <Menu className="h-6 w-6 text-slate-700" />}
            </button>
          </div>

          {isOpen && (
            <div className="space-y-4 border-t border-slate-200 pb-5 pt-4 lg:hidden">
              <Link href="/tools" onClick={() => setIsOpen(false)} className={getMobileNavLinkClass('/tools')}>
                All Tools
              </Link>
              <Link href="/categories" onClick={() => setIsOpen(false)} className={getMobileNavLinkClass('/categories')}>
                Categories
              </Link>
              <Link href="/contact" onClick={() => setIsOpen(false)} className={getMobileNavLinkClass('/contact')}>
                Contact
              </Link>
              {menuGroups.map((group) => (
                <div key={group.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <Link href={group.href} onClick={() => setIsOpen(false)} className={getMobileNavLinkClass(group.href)}>
                    {group.label}
                  </Link>
                  <div className="grid gap-2">
                    {group.items.map((item) => {
                      if (!item.available) {
                        return (
                          <div key={item.label} className="flex cursor-not-allowed items-center justify-between text-sm text-slate-400">
                            <span>{item.label}</span>
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">Coming Soon</span>
                          </div>
                        );
                      }

                      return (
                        <Link
                          key={item.label}
                          href={item.href}
                          onClick={() => setIsOpen(false)}
                          className={getMobileNavLinkClass(item.href)}
                        >
                          {item.label}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 py-2.5 text-sm font-semibold text-slate-700"
              >
                <Search className="h-4 w-4" />
                Open Search
              </button>
            </div>
          )}
        </div>
      </nav>

      {paletteOpen ? (
        <div className="fixed inset-0 z-70 bg-slate-900/40 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="mx-auto mt-8 w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl sm:mt-20">
            <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3">
              <Search className="h-4 w-4 text-slate-600" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search tools and categories"
                className="tv-input h-11 border-0 bg-transparent px-0 shadow-none focus:ring-0"
                autoFocus
              />
              <button type="button" onClick={() => setPaletteOpen(false)} className="tv-icon-btn h-9 min-w-9 border-slate-200 bg-transparent text-slate-600 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[60vh] space-y-4 overflow-y-auto p-4">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Recent Searches</p>
                <div className="flex flex-wrap gap-2">
                  {(recent.length > 0 ? recent : popularSearches).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setQuery(item)}
                      className="min-h-11 rounded-full border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700 cursor-pointer"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Popular Searches</p>
                <div className="flex flex-wrap gap-2">
                  {popularSearches.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setQuery(item)}
                      className="min-h-11 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700 cursor-pointer"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Tool Results</p>
                <div className="space-y-2">
                  {filteredTools.map((tool) => {
                    if (tool.available === false) {
                      return (
                        <div key={tool.id} className="block cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 p-3 opacity-80">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-slate-700">{tool.name}</p>
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">Coming Soon</span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">{tool.description}</p>
                        </div>
                      );
                    }

                    return (
                      <Link
                        key={tool.id}
                        href={`/tools/${tool.id}`}
                        onClick={() => {
                          saveRecent(query || tool.name.toLowerCase());
                          setPaletteOpen(false);
                        }}
                        className="block cursor-pointer rounded-xl border border-slate-200 bg-slate-50 p-3 hover:border-indigo-200 hover:bg-indigo-50"
                      >
                        <p className="text-sm font-semibold text-slate-900">{tool.name}</p>
                        <p className="mt-1 text-xs text-slate-600">{tool.description}</p>
                      </Link>
                    );
                  })}
                  {filteredTools.length === 0 ? <p className="text-sm text-slate-500">No ToolVines tools found for that search.</p> : null}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Categories</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {categories.map((category) => (
                    <Link
                      key={category.id}
                      href={`/categories/${category.id}`}
                      onClick={() => {
                        saveRecent(query || category.name.toLowerCase());
                        setPaletteOpen(false);
                      }}
                      className="rounded-xl border border-slate-200 bg-white p-3 hover:border-indigo-200 hover:bg-indigo-50"
                    >
                      <p className="text-sm font-semibold text-slate-900">{category.name}</p>
                      <p className="mt-1 text-xs text-slate-600">{category.description}</p>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
