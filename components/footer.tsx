'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { categories, tools } from '@/lib/catalog';
import { isToolAccessible } from '@/lib/catalog/availability';
import { getAbsoluteUrl, getCategoryLink, getToolLink } from '@/lib/site-url';
import { Linkedin, Facebook, Instagram, Youtube, Twitter } from '@/components/social-icons';
import { FileText } from 'lucide-react';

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
        {/* Glassmorphic Footer Brand Hero Banner */}
        <div className="relative overflow-hidden mb-10 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-6 sm:p-8 shadow-md">
          {/* Top-Right Soft Radial Ambient Light Spotlight */}
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-cyan-400/20 blur-3xl" />

          <div className="relative z-10">
            <span className="inline-flex items-center rounded-full bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-900/60 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-indigo-700 dark:text-indigo-300">
              ToolVines Platform
            </span>

            <h2 className="mt-3 text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              Powerful Online Tools, <span className="font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-500">Built for Speed</span>
            </h2>

            <p className="mt-2.5 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-350 font-medium">
              High-utility tools for images, PDFs, documents, calculators, and
              developer workflows — optimized for speed, privacy, and real
              productivity.
            </p>
          </div>
        </div>

        {/* Main Footer */}
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          {/* Brand */}
          <div className="lg:col-span-2">
            <div className="mb-4 flex items-center gap-3">
              <div className="relative shrink-0">
                <Image
                  src="/icon.svg"
                  alt="ToolVines logo"
                  width={42}
                  height={42}
                  className="h-[42px] w-[42px] dark:hidden drop-shadow-xs"
                />
                <Image
                  src="/icon-light.svg"
                  alt="ToolVines logo"
                  width={42}
                  height={42}
                  className="h-[42px] w-[42px] hidden dark:block drop-shadow-xs"
                />
              </div>

              <div>
                <div className="text-[19px] select-none tracking-tight">
                  <span className="font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-600 dark:from-blue-400 dark:to-cyan-400">Tool</span>
                  <span className="font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-700 via-violet-600 to-purple-700 dark:from-indigo-400 dark:to-violet-400">Vines</span>
                </div>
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

            {/* Glassmorphic Social Media Badges with Gradient Borders & Glow */}
            <div className="mt-5 flex items-center gap-2.5">
              <a
                href="https://www.linkedin.com/company/neelstack"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-blue-200/80 dark:border-blue-900/50 backdrop-blur-md bg-blue-50/60 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 hover:scale-110 hover:-rotate-6 hover:shadow-md hover:shadow-blue-500/20 transition-all"
                title="LinkedIn"
                aria-label="LinkedIn"
              >
                <Linkedin className="h-4.5 w-4.5" />
              </a>
              <a
                href="https://www.facebook.com/toolvines"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-indigo-200/80 dark:border-indigo-900/50 backdrop-blur-md bg-indigo-50/60 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400 hover:scale-110 hover:rotate-6 hover:shadow-md hover:shadow-indigo-500/20 transition-all"
                title="Facebook"
                aria-label="Facebook"
              >
                <Facebook className="h-4.5 w-4.5" />
              </a>
              <a
                href="https://www.instagram.com/_neelstack"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-pink-200/80 dark:border-pink-900/50 backdrop-blur-md bg-pink-50/60 dark:bg-pink-950/30 text-pink-600 dark:text-pink-400 hover:scale-110 hover:-rotate-6 hover:shadow-md hover:shadow-pink-500/20 transition-all"
                title="Instagram"
                aria-label="Instagram"
              >
                <Instagram className="h-4.5 w-4.5" />
              </a>
              <a
                href="https://www.youtube.com/@neelstack"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-red-200/80 dark:border-red-900/50 backdrop-blur-md bg-red-50/60 dark:bg-red-950/30 text-red-600 dark:text-red-400 hover:scale-110 hover:rotate-6 hover:shadow-md hover:shadow-red-500/20 transition-all"
                title="YouTube"
                aria-label="YouTube"
              >
                <Youtube className="h-4.5 w-4.5" />
              </a>
              <a
                href="https://x.com/neelstack"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-cyan-200/80 dark:border-cyan-900/50 backdrop-blur-md bg-cyan-50/60 dark:bg-cyan-950/30 text-cyan-600 dark:text-cyan-400 hover:scale-110 hover:-rotate-6 hover:shadow-md hover:shadow-cyan-500/20 transition-all"
                title="X (Twitter)"
                aria-label="X (Twitter)"
              >
                <Twitter className="h-4.5 w-4.5" />
              </a>
            </div>
            
            <div className="mt-5 flex flex-wrap items-center gap-3">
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
              <a
                href="https://mediapronet.com/?utm_source=toolvines.com&utm_medium=badge"
                target="_blank"
                rel="nofollow noopener noreferrer"
                className="inline-block transition-transform hover:scale-105"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://mediapronet.com/api/badge?style=classic"
                  alt="Curated by MEDIAPRONET"
                  height={54}
                  className="h-[54px] w-auto rounded-lg"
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