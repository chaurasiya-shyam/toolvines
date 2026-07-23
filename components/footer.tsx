'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { categories, tools } from '@/lib/catalog';
import { isToolAccessible } from '@/lib/catalog/availability';
import { getAbsoluteUrl, getCategoryLink, getToolLink } from '@/lib/site-url';
import { Linkedin, Facebook, Instagram, Youtube, Twitter } from '@/components/social-icons';

export function Footer() {
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const popularIds = [
    'json-formatter',
    'pdf-merger',
    'image-compressor',
    'age-calculator',
    'qr-code-generator',
    'case-converter',
    'pdf-to-images',
    'image-to-pdf',
    'base64-encoder-decoder',
    'url-encoder'
  ];
  const popularTools = popularIds
    .map((id) => tools.find((t) => t.id === id))
    .filter((t): t is typeof tools[number] => !!t && isToolAccessible(t));

  const topCategories = categories;

  return (
    <footer className="border-t border-border bg-card py-14 text-slate-700 dark:text-slate-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Hero */}
        <div className="mb-10 rounded-2xl border border-indigo-100/60 dark:border-indigo-950/40 bg-linear-to-r from-indigo-50/50 via-card to-cyan-50/30 dark:from-indigo-950/20 dark:via-slate-900 dark:to-cyan-950/20 p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
            ToolVines
          </p>

          <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            Powerful Online Tools, Built for Speed
          </h2>

          <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            High-utility tools for images, PDFs, documents, calculators, and
            developer workflows — optimized for speed, privacy, and real
            productivity.
          </p>
        </div>

        {/* Main Footer */}
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          {/* Brand */}
          <div className="lg:col-span-2">
            <div className="mb-4 flex items-center gap-3">
              <Image
                src="/logo.png"
                alt="ToolVines logo"
                width={40}
                height={40}
                className="rounded-xl shadow-lg shadow-indigo-500/20 dark:shadow-none"
              />

              <div>
                <p className="text-lg font-bold text-slate-900 dark:text-white">
                  ToolVines
                </p>
                <p className="text-xs text-slate-650 dark:text-slate-400">
                  Productivity Tools for Modern Workflows
                </p>
              </div>
            </div>

            <p className="max-w-md text-sm leading-6 text-slate-600 dark:text-slate-400">
              ToolVines delivers practical tools for image processing, PDF
              workflows, calculators, developer tasks, and everyday output.
              Built for performance, clarity, and trust.
            </p>

            <p className="mt-3 max-w-md text-xs leading-6 text-slate-500 dark:text-slate-500">
              Designed, developed, and maintained by{' '}
              <a
                href="https://neelstack.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-indigo-700 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors"
              >
                NeelStack
              </a>
              .
            </p>

            <div className="mt-5 flex gap-4 text-slate-400 dark:text-slate-500">
              <a
                href="https://www.linkedin.com/company/neelstack"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
                title="LinkedIn"
                aria-label="LinkedIn"
              >
                <Linkedin className="h-5 w-5" />
              </a>
              <a
                href="https://www.facebook.com/toolvines"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
                title="Facebook"
                aria-label="Facebook"
              >
                <Facebook className="h-5 w-5" />
              </a>
              <a
                href="https://www.instagram.com/_neelstack"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
                title="Instagram"
                aria-label="Instagram"
              >
                <Instagram className="h-5 w-5" />
              </a>
              <a
                href="https://www.youtube.com/@neelstack"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
                title="YouTube"
                aria-label="YouTube"
              >
                <Youtube className="h-5 w-5" />
              </a>
              <a
                href="https://x.com/neelstack"
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
                title="X (Twitter)"
                aria-label="X (Twitter)"
              >
                <Twitter className="h-5 w-5" />
              </a>
            </div>
            
            <div className="mt-5">
              <a 
                href="https://www.producthunt.com/products/toolvines?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-toolvines" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="inline-block opacity-90 hover:opacity-100 transition-opacity"
              >
                <Image 
                  src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1202896&theme=neutral&t=1784793339329" 
                  alt="ToolVines - 340+ Free Online Tools — Privacy-First Tools- Image- PDF | Product Hunt" 
                  width={250} 
                  height={54}
                  style={{ width: 'auto', height: 'auto' }}
                  unoptimized
                  className="rounded-lg"
                />
              </a>
            </div>
          </div>

          {/* Column 2: Product */}
          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-900 dark:text-white">
              Product
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link href={getAbsoluteUrl('/', undefined, isMounted)} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  Home
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/tools', undefined, isMounted)} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  All Tools
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/categories', undefined, isMounted)} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  Categories
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/faq', undefined, isMounted)} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Popular Tools */}
          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-900 dark:text-white">
              Popular Tools
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              {popularTools.map((tool) => (
                <li key={tool.id}>
                  <Link
                    href={getToolLink(tool.id, isMounted)}
                    className="hover:text-indigo-650 dark:hover:text-indigo-400"
                  >
                    {tool.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Company */}
          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-900 dark:text-white">
              Company
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link href={getAbsoluteUrl('/about', undefined, isMounted)} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  About Us
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/team', undefined, isMounted)} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  Meet the Team
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/blog', undefined, isMounted)} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  Blog
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/contact', undefined, isMounted)} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 5: Legal & Policies */}
          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-900 dark:text-white">
              Legal & Policy
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link href={getAbsoluteUrl('/privacy', undefined, isMounted)} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/terms', undefined, isMounted)} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/disclaimer', undefined, isMounted)} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  Disclaimer
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/cookie-policy', undefined, isMounted)} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  Cookie Policy
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/editorial-policy', undefined, isMounted)} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  Editorial Policy
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/ai-usage-policy', undefined, isMounted)} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  AI Usage Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-10 border-t border-border pt-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                © {isMounted ? new Date().getFullYear() : 2026} ToolVines. A product of{' '}
                <a
                  href="https://neelstack.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-indigo-700 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors"
                >
                  NeelStack Solutions Private Limited
                </a>
                . All rights reserved.
              </p>

              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Fast, reliable, privacy-first tools for everyday work.
              </p>
            </div>

            <div className="flex flex-col items-start gap-2.5 text-sm md:items-end">
              <div className="text-xs text-slate-600 dark:text-slate-400">
                Questions, feedback, bug reports, or feature requests?
              </div>

              <a
                href="mailto:contact@toolvines.com"
                className="font-semibold text-indigo-700 dark:text-indigo-400 transition-colors hover:text-indigo-800 dark:hover:text-indigo-300"
              >
                Contact Support
              </a>

              <p className="text-xs text-slate-500 dark:text-slate-500">
                Usually responds within 24–48 hours.
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}