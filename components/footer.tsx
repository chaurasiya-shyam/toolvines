'use client';

import { FeedbackLink } from '@/components/feedback/FeedbackLink';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HindiFooter } from '@/components/local-work/HindiShell';
import { categories } from '@/lib/catalog/categories';
import shell from '@/lib/catalog/generated/shell.json';
import { getAbsoluteUrl, getToolLink } from '@/lib/site-url';
import { Linkedin, Instagram, Youtube, Twitter } from '@/components/social-icons';

export function Footer() {
  const pathname = usePathname();
  return pathname === "/hi" || pathname?.startsWith("/hi/") ? <HindiFooter /> : <EnglishFooter />;
}

function EnglishFooter() {
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const popularTools = shell.footer;
  const topCategories = categories;

  return (
    <footer className="tv-defer border-t border-border bg-card py-14 text-slate-700 dark:text-slate-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Main Footer */}
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          {/* Brand */}
          <div className="lg:col-span-2">
            <div className="mb-4 flex items-center gap-3">
              <div className="relative shrink-0">
                <Image
                  src="/icon.svg"
                  alt="ToolVines logo"
                  width={36}
                  height={36}
                  className="h-9 w-9 dark:hidden"
                />
                <Image
                  src="/icon-light.svg"
                  alt="ToolVines logo"
                  width={36}
                  height={36}
                  className="h-9 w-9 hidden dark:block"
                />
              </div>

              <div>
                <div className="font-heading text-[19px] font-bold select-none tracking-[-0.02em] text-slate-900 dark:text-white">
                  ToolVines
                </div>
                <p className="text-xs text-slate-650 dark:text-slate-400">
                  The private toolkit for everyday work
                </p>
              </div>
            </div>

            <p className="max-w-md text-sm leading-6 text-slate-600 dark:text-slate-400">
              PDF, image, money and developer tools that run in your browser.
              Each tool page says plainly where your data goes.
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

            {/* Social links */}
            <div className="mt-5 flex items-center gap-2.5">
              <a
                href="https://www.linkedin.com/company/neelstack"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-indigo-200 hover:text-indigo-700 transition-colors dark:hover:text-indigo-300"
                title="LinkedIn"
                aria-label="LinkedIn"
              >
                <Linkedin className="h-4.5 w-4.5" />
              </a>
              {/* <a
                href="https://www.facebook.com/toolvines"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-indigo-200 hover:text-indigo-700 transition-colors dark:hover:text-indigo-300"
                title="Facebook"
                aria-label="Facebook"
              >
                <Facebook className="h-4.5 w-4.5" />
              </a> */}
              <a
                href="https://www.instagram.com/_neelstack"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-indigo-200 hover:text-indigo-700 transition-colors dark:hover:text-indigo-300"
                title="Instagram"
                aria-label="Instagram"
              >
                <Instagram className="h-4.5 w-4.5" />
              </a>
              <a
                href="https://www.youtube.com/@neelstack"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-indigo-200 hover:text-indigo-700 transition-colors dark:hover:text-indigo-300"
                title="YouTube"
                aria-label="YouTube"
              >
                <Youtube className="h-4.5 w-4.5" />
              </a>
              <a
                href="https://x.com/neelstack"
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-indigo-200 hover:text-indigo-700 transition-colors dark:hover:text-indigo-300"
                title="X (Twitter)"
                aria-label="X (Twitter)"
              >
                <Twitter className="h-4.5 w-4.5" />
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
                <Link href={getAbsoluteUrl('/', undefined, isMounted)} prefetch={false} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  Home
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/tools', undefined, isMounted)} prefetch={false} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  All Tools
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/categories', undefined, isMounted)} prefetch={false} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  Categories
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/faq', undefined, isMounted)} prefetch={false} className="hover:text-indigo-650 dark:hover:text-indigo-400">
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
                    prefetch={false}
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
                <Link href={getAbsoluteUrl('/about', undefined, isMounted)} prefetch={false} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  About Us
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/team', undefined, isMounted)} prefetch={false} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  Meet the Team
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/blog', undefined, isMounted)} prefetch={false} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  Blog
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/contact', undefined, isMounted)} prefetch={false} className="hover:text-indigo-650 dark:hover:text-indigo-400">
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
                <Link href={getAbsoluteUrl('/privacy', undefined, isMounted)} prefetch={false} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/terms', undefined, isMounted)} prefetch={false} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/disclaimer', undefined, isMounted)} prefetch={false} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  Disclaimer
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/cookie-policy', undefined, isMounted)} prefetch={false} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  Cookie Policy
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/editorial-policy', undefined, isMounted)} prefetch={false} className="hover:text-indigo-650 dark:hover:text-indigo-400">
                  Editorial Policy
                </Link>
              </li>
              <li>
                <Link href={getAbsoluteUrl('/ai-usage-policy', undefined, isMounted)} prefetch={false} className="hover:text-indigo-650 dark:hover:text-indigo-400">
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
                href="mailto:contact@neelstack.com"
                className="font-semibold text-indigo-700 dark:text-indigo-400 transition-colors hover:text-indigo-800 dark:hover:text-indigo-300"
              >
                Contact Support
              </a>

              <FeedbackLink />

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