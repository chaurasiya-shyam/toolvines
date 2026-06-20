'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { categories, tools } from '@/lib/catalog';
import { isToolAccessible } from '@/lib/catalog/availability';
import { getAbsoluteUrl, getCategoryLink, getToolLink } from '@/lib/site-url';

export function Footer() {
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const popularTools = [...tools.filter((tool) => isToolAccessible(tool) && tool.categoryId !== 'ai-tools')]
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, 5);

  const topCategories = categories;

  return (
    <footer className="border-t border-slate-200 bg-white py-14 text-slate-700">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Hero */}
        <div className="mb-10 rounded-2xl border border-indigo-100 bg-linear-to-r from-indigo-50 via-white to-cyan-50 p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600">
            ToolVines
          </p>

          <h2 className="mt-2 text-2xl font-bold text-slate-900">
            Powerful Online Tools, Built for Speed
          </h2>

          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            High-utility tools for images, PDFs, documents, calculators, and
            developer workflows — optimized for speed, privacy, and real
            productivity.
          </p>
        </div>

        {/* Main Footer */}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
          {/* Brand */}
          <div className="lg:col-span-2">
            <div className="mb-4 flex items-center gap-3">
              <Image
                src="/logo.png"
                alt="ToolVines"
                width={40}
                height={40}
                className="rounded-xl shadow-lg shadow-indigo-500/20"
              />

              <div>
                <p className="text-lg font-bold text-slate-900">
                  ToolVines
                </p>
                <p className="text-xs text-slate-600">
                  Productivity Tools for Modern Workflows
                </p>
              </div>
            </div>

            <p className="max-w-md text-sm leading-6 text-slate-600">
              ToolVines delivers practical tools for image processing, PDF
              workflows, calculators, developer tasks, and everyday output.
              Built for performance, clarity, and trust.
            </p>

            <p className="mt-3 max-w-md text-xs leading-6 text-slate-600">
              Developed and maintained by the ToolVines Team.
            </p>
          </div>

          {/* Product */}
          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-900">
              Product
            </h3>

            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link href={getAbsoluteUrl('/', undefined, isMounted)} className="hover:text-indigo-600">
                  Home
                </Link>
              </li>

              <li>
                <Link href={getAbsoluteUrl('/tools', undefined, isMounted)} className="hover:text-indigo-600">
                  All Tools
                </Link>
              </li>

              <li>
                <Link href={getAbsoluteUrl('/categories', undefined, isMounted)} className="hover:text-indigo-600">
                  Categories
                </Link>
              </li>

              <li>
                <Link href={getAbsoluteUrl('/contact', undefined, isMounted)} className="hover:text-indigo-600">
                  Contact
                </Link>
              </li>

              <li>
                <Link href={getAbsoluteUrl('/about', undefined, isMounted)} className="hover:text-indigo-600">
                  About
                </Link>
              </li>
            </ul>
          </div>

          {/* Popular Tools */}
          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-900">
              Popular Tools
            </h3>

            <ul className="space-y-2 text-sm text-slate-600">
              {popularTools.map((tool) => (
                <li key={tool.id}>
                  <Link
                    href={getToolLink(tool.id, isMounted)}
                    className="hover:text-indigo-600"
                  >
                    {tool.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Categories */}
          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-900">
              Categories
            </h3>

            <ul className="space-y-2 text-sm text-slate-600">
              {topCategories.map((category) => (
                <li key={category.id}>
                  <Link
                    href={getCategoryLink(category.id, isMounted)}
                    className="hover:text-indigo-600"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-10 border-t border-slate-200 pt-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-medium text-slate-900">
                © {isMounted ? new Date().getFullYear() : 2026} ToolVines. All rights reserved.
              </p>

              <p className="mt-1 text-sm text-slate-600">
                Fast, reliable, privacy-first tools for everyday work.
              </p>
            </div>

            <div className="flex flex-col items-start gap-3 text-sm md:items-end">
              <div className="flex flex-wrap gap-4 text-slate-600 items-center">
                <Link
                  href={getAbsoluteUrl('/privacy', undefined, isMounted)}
                  className="transition-colors hover:text-indigo-600"
                >
                  Privacy Policy
                </Link>

                <Link
                  href={getAbsoluteUrl('/terms', undefined, isMounted)}
                  className="transition-colors hover:text-indigo-600"
                >
                  Terms of Service
                </Link>

                <Link
                  href={getAbsoluteUrl('/disclaimer', undefined, isMounted)}
                  className="transition-colors hover:text-indigo-600"
                >
                  Disclaimer
                </Link>

                <Link
                  href={getAbsoluteUrl('/about', undefined, isMounted)}
                  className="transition-colors hover:text-indigo-600"
                >
                  About
                </Link>

                <Link
                  href={getAbsoluteUrl('/contact', undefined, isMounted)}
                  className="transition-colors hover:text-indigo-600"
                >
                  Contact Us
                </Link>

                <Link
                  href={getAbsoluteUrl('/disclaimer#cookie-preferences', undefined, isMounted)}
                  className="text-slate-600 transition-colors hover:text-indigo-600 text-sm font-normal"
                >
                  Cookie Preferences
                </Link>
              </div>

              <div className="text-xs text-slate-600">
                Questions, feedback, bug reports, or feature requests?
              </div>

              <a
                href="mailto:toolvines.tv@gmail.com"
                className="font-medium text-indigo-700 transition-colors hover:text-indigo-800"
              >
                Contact Support
              </a>

              <p className="text-xs text-slate-600">
                Usually responds within 24–48 hours.
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}