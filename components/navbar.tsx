'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronDown, Menu, Search, X } from 'lucide-react';
import { categories, tools } from '@/lib/mock-data';

const navigationGroups = [
  'pdf-tools',
  'image-tools',
  'document-tools',
  'ai-tools',
  'calculators',
  'utilities',
];

const primaryGroupIds = ['pdf-tools', 'image-tools', 'document-tools', 'ai-tools'];

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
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
        .map((tool) => ({ label: tool.name, href: `/tools/${tool.id}` }));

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

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 shadow-[0_6px_24px_-20px_rgba(15,23,42,0.6)] backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4 lg:h-18">
          <Link href="/" className="flex items-center gap-3 text-lg font-bold text-slate-900 sm:text-xl">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 via-indigo-500 to-cyan-500 text-sm font-bold text-white shadow-lg shadow-indigo-500/30">
              TV
            </div>
            ToolVines
          </Link>

          <div className="hidden items-center gap-3 lg:flex">
            {primaryGroups.map((group) => (
              <div key={group.label} className="group relative">
                <Link
                  href={group.href}
                  className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1 py-2 text-sm font-semibold text-slate-600 transition-colors hover:text-indigo-600"
                >
                  {group.label}
                  <ChevronDown className="h-4 w-4" />
                </Link>
                <div className="invisible absolute left-0 top-full z-20 mt-3 w-64 rounded-2xl border border-slate-200 bg-white p-3 opacity-0 shadow-2xl shadow-slate-900/10 transition-all group-hover:visible group-hover:opacity-100">
                  <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Top Tools</p>
                  {group.items.map((item) => (
                    <Link
                      key={item.label}
                      href={item.href}
                      className="block rounded-xl px-3 py-2 text-sm text-slate-600 transition-colors hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      {item.label}
                    </Link>
                  ))}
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
                    <Link
                      key={group.id}
                      href={group.href}
                      className="block rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      {group.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <Link href="/tools" className="whitespace-nowrap text-sm font-semibold text-slate-600 transition-colors hover:text-indigo-600">
              All Tools
            </Link>
            <Link href="/categories" className="whitespace-nowrap text-sm font-semibold text-slate-600 transition-colors hover:text-indigo-600">
              Categories
            </Link>
          </div>

          <div className="hidden items-center lg:flex">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search tools..."
                className="w-56 rounded-full border border-slate-200 bg-slate-50/80 py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </div>
          </div>

          <button
            onClick={() => setIsOpen(!isOpen)}
            className="rounded-xl p-2 transition-colors hover:bg-slate-100 lg:hidden"
            aria-label="Open navigation"
          >
            {isOpen ? <X className="h-6 w-6 text-slate-700" /> : <Menu className="h-6 w-6 text-slate-700" />}
          </button>
        </div>

        {isOpen && (
          <div className="space-y-4 border-t border-slate-200 pb-5 pt-4 lg:hidden">
            <Link href="/tools" className="block text-sm font-semibold text-slate-700">
              All Tools
            </Link>
            <Link href="/categories" className="block text-sm font-semibold text-slate-700">
              Categories
            </Link>
            {menuGroups.map((group) => (
              <div key={group.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="mb-2 text-sm font-semibold text-slate-800">{group.label}</p>
                <div className="grid gap-2">
                  {group.items.map((item) => (
                    <Link key={item.label} href={item.href} className="text-sm text-slate-600 hover:text-indigo-700">
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search tools..."
                className="w-full rounded-full border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-300"
              />
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
