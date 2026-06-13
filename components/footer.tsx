'use client';

import Link from 'next/link';
import { categories, tools } from '@/lib/mock-data';

export function Footer() {
  const popularTools = [...tools].sort((a, b) => b.reviews - a.reviews).slice(0, 5);
  const topCategories = categories;

  return (
    <footer className="mt-0 border-t border-slate-200 bg-white py-14 text-slate-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 rounded-2xl border border-indigo-100 bg-linear-to-r from-indigo-50 via-white to-cyan-50 p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600">ToolVines</p>
          <p className="mt-2 text-xl font-bold text-slate-900 sm:text-2xl">Create, Convert, Simplify</p>
          <p className="mt-2 text-sm text-slate-600">Fast, secure, browser-based tools that are ready the moment your page loads.</p>
        </div>

        <div className="mb-10 grid grid-cols-1 gap-8 md:grid-cols-5">
          <div className="md:col-span-2">
            <div className="mb-4 flex items-center gap-3 text-lg font-bold text-slate-900">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 via-indigo-500 to-cyan-500 text-xs font-bold text-white shadow-lg shadow-indigo-500/25">
                TV
              </span>
              ToolVines
            </div>
            <p className="max-w-md text-sm leading-6 text-slate-600">
              Free online tools for images, PDFs, documents, AI workflows, calculators, and utilities. Focused on speed, clarity, and practical browser-based workflows.
            </p>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-900">Explore</h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><Link href="/" className="transition-colors hover:text-indigo-600">Home</Link></li>
              <li><Link href="/tools" className="transition-colors hover:text-indigo-600">All Tools</Link></li>
              <li><Link href="/categories" className="transition-colors hover:text-indigo-600">Categories</Link></li>
              <li><Link href="/routes" className="transition-colors hover:text-indigo-600">Route Directory</Link></li>
              <li><Link href="/categories/pdf-tools" className="transition-colors hover:text-indigo-600">PDF Tools</Link></li>
              <li><Link href="/categories/image-tools" className="transition-colors hover:text-indigo-600">Image Tools</Link></li>
              <li><Link href="/image-to/100kb" className="transition-colors hover:text-indigo-600">Image to 100KB</Link></li>
              <li><Link href="/compress-jpg-to-50kb" className="transition-colors hover:text-indigo-600">Compress JPG to 50KB</Link></li>
              <li><Link href="/resize-passport-photo" className="transition-colors hover:text-indigo-600">Resize Passport Photo</Link></li>
              <li><Link href="/resize-pan-photo" className="transition-colors hover:text-indigo-600">Resize PAN Photo</Link></li>
              <li><Link href="/resize-ssc-photo" className="transition-colors hover:text-indigo-600">Resize SSC Photo</Link></li>
              <li><Link href="/compress-signature-to-20kb" className="transition-colors hover:text-indigo-600">Compress Signature to 20KB</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-900">Popular Tools</h3>
            <ul className="space-y-2 text-sm text-slate-600">
              {popularTools.map((tool) => (
                <li key={tool.id}><Link href={`/tools/${tool.id}`} className="transition-colors hover:text-indigo-600">{tool.name}</Link></li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-900">Categories</h3>
            <ul className="space-y-2 text-sm text-slate-600">
              {topCategories.map((category) => (
                <li key={category.id}><Link href={`/categories/${category.id}`} className="transition-colors hover:text-indigo-600">{category.name}</Link></li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-8">
          <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-center">
            <p className="text-sm text-slate-500">&copy; 2026 ToolVines. All rights reserved.</p>
            <p className="text-xs text-slate-500">Designed for fast, secure, browser-based processing.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
