import type { Metadata } from 'next';
import { getSiteUrl } from '@/lib/site-url';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  title: 'Terms of Service',
  description:
    'Read the ToolVines Terms of Service for acceptable use, responsibilities, service limits, and legal terms.',
  alternates: {
    canonical: `${SITE_URL}/terms`,
  },
  openGraph: {
    title: 'Terms of Service | ToolVines',
    description:
      'Understand the terms for using ToolVines online tools and website services.',
    url: `${SITE_URL}/terms`,
    siteName: 'ToolVines',
    type: 'article',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'ToolVines Terms of Service',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Terms of Service | ToolVines',
    description:
      'Understand the terms for using ToolVines online tools and website services.',
    images: ['/og-image.png'],
  },
};

const updatedOn = 'June 14, 2026';

export default function TermsPage() {
  return (
    <main className="min-h-[70vh] bg-linear-to-b from-slate-50 via-white to-cyan-50 py-14">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <header className="border-b border-slate-200 pb-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600">Legal</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900 sm:text-4xl">Terms of Service</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              These Terms of Service govern your use of ToolVines and its online tools.
            </p>
            <p className="mt-2 text-xs font-medium text-slate-500">Last updated: {updatedOn}</p>
          </header>

          <div className="mt-8 space-y-8 text-sm leading-7 text-slate-700">
            <section>
              <h2 className="text-lg font-semibold text-slate-900">1. Acceptance of Terms</h2>
              <p className="mt-2">
                By accessing or using ToolVines, you agree to these Terms of Service. If you do not agree, do not use the services.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">2. Use of Services</h2>
              <p className="mt-2">
                ToolVines offers online utilities for lawful, personal, educational, and business use. You may use tools within
                reasonable usage limits and in compliance with applicable laws.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">3. User Responsibilities</h2>
              <ul className="mt-2 list-disc space-y-1 pl-6">
                <li>You are responsible for content and files you process using the service.</li>
                <li>You must not use ToolVines for unlawful, harmful, or abusive activity.</li>
                <li>You should keep your own backups of important files and outputs.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">4. Intellectual Property</h2>
              <p className="mt-2">
                ToolVines branding, UI design, site content, and underlying software are protected by applicable intellectual property laws.
                You retain ownership of your original input content.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">5. Service Availability</h2>
              <p className="mt-2">
                We aim for reliable availability but do not guarantee uninterrupted access. Features may be updated, modified, or removed as
                part of normal product evolution and maintenance.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">6. Disclaimer of Warranties</h2>
              <p className="mt-2">
                ToolVines is provided on an &quot;as is&quot; and &quot;as available&quot; basis without warranties of any kind, express or implied, including
                merchantability, fitness for a particular purpose, or non-infringement.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">7. Limitation of Liability</h2>
              <p className="mt-2">
                To the fullest extent permitted by law, ToolVines and its operators are not liable for indirect, incidental, special,
                consequential, or punitive damages, or loss of data, revenue, or business arising from service use.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">8. Changes to Terms</h2>
              <p className="mt-2">
                We may revise these terms when legal, product, or operational requirements change. Updated terms will be posted on this
                page with a revised &quot;Last updated&quot; date.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900">9. Contact Information</h2>
              <p className="mt-2">For questions about these terms, contact:</p>
              <a
                href="mailto:toolvines.tv@gmail.com"
                className="mt-2 inline-flex min-h-11 items-center font-semibold text-indigo-700 underline decoration-indigo-300 decoration-2 underline-offset-4 hover:text-indigo-800"
              >
                toolvines.tv@gmail.com
              </a>
            </section>
          </div>
        </article>
      </div>
    </main>
  );
}
