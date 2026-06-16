'use client';

import Image from 'next/image';
import Link from 'next/link';
import { categories, tools } from '@/lib/catalog';
import { isToolAccessible } from '@/lib/catalog/availability';

export function Footer() {
  const popularTools = [...tools.filter((tool) => isToolAccessible(tool))]
    .sort((a, b) => b.reviews - a.reviews)
    .slice(0, 5);

  const topCategories = categories.slice(0, 6);

  return (
    <footer className="border-t border-slate-200 bg-white py-14 text-slate-700">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Hero */}
        <div className="mb-10 rounded-2xl border border-indigo-100 bg-linear-to-r from-indigo-50 via-white to-cyan-50 p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600">
            ToolVines
          </p>

          <h2 className="mt-2 text-2xl font-bold text-slate-900">
            Free Browser-Based Tools
          </h2>

          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Fast, secure, privacy-friendly tools for images, PDFs, documents,
            calculators, developers, and productivity workflows — all running
            directly in your browser.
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
                <p className="text-xs text-slate-500">
                  Browser-Based Productivity Tools
                </p>
              </div>
            </div>

            <p className="max-w-md text-sm leading-6 text-slate-600">
              ToolVines provides free online tools for image processing, PDF
              utilities, calculators, developer workflows, and everyday
              productivity tasks. Built for speed, simplicity, and privacy.
            </p>
          </div>

          {/* Product */}
          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-900">
              Product
            </h3>

            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/" className="hover:text-indigo-600">
                  Home
                </Link>
              </li>

              <li>
                <Link href="/tools" className="hover:text-indigo-600">
                  All Tools
                </Link>
              </li>

              <li>
                <Link href="/categories" className="hover:text-indigo-600">
                  Categories
                </Link>
              </li>

              <li>
                <Link href="/contact" className="hover:text-indigo-600">
                  Contact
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
                    href={`/tools/${tool.id}`}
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
                    href={`/categories/${category.id}`}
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
                © 2026 ToolVines. All rights reserved.
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Fast, secure, privacy-friendly browser-based tools.
              </p>
            </div>

            <div className="flex flex-col items-start gap-3 text-sm md:items-end">
              <div className="flex flex-wrap gap-4 text-slate-600">
                <Link
                  href="/privacy"
                  className="transition-colors hover:text-indigo-600"
                >
                  Privacy Policy
                </Link>

                <Link
                  href="/terms"
                  className="transition-colors hover:text-indigo-600"
                >
                  Terms of Service
                </Link>

                <Link
                  href="/contact"
                  className="transition-colors hover:text-indigo-600"
                >
                  Contact Us
                </Link>
              </div>

              <div className="text-xs text-slate-500">
                Questions, feedback, bug reports, or feature requests?
              </div>

              <a
                href="mailto:chaurasiya.shyam97@gmail.com"
                className="font-medium text-indigo-700 transition-colors hover:text-indigo-800"
              >
                Contact Support
              </a>

              <p className="text-xs text-slate-400">
                Usually responds within 24–48 hours.
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}