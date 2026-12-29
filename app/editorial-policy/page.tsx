import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo/metadata';
import Link from 'next/link';
import { getSiteUrl } from '@/lib/site-url';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = buildPageMetadata({
  title: 'Editorial and Accuracy Policy',
  description: 'Learn how ToolVines researches, audits, and validates calculator equations, converter ratios, and digital tool configurations.',
  canonicalPath: '/editorial-policy',
  ogAlt: 'Editorial and Accuracy Policy',
});

export default function EditorialPolicyPage() {
  return (
    <main className="min-h-[75vh] bg-linear-to-b from-slate-50 via-white to-indigo-50/20 py-16">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <article className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-xs space-y-8">
          
          <header className="border-b border-slate-200 pb-6">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-650">Quality &amp; Standards</p>
            <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Editorial &amp; Accuracy Policy</h1>
            <p className="mt-2 text-xs text-slate-500 font-medium">Last updated: June 22, 2026</p>
          </header>

          <div className="space-y-6 text-xs sm:text-sm text-slate-650 leading-relaxed">
            
            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">1. Commitment to Accuracy</h2>
              <p>
                ToolVines was founded on the principle that online tools should be direct, fast, and mathematically accurate. Millions of students, engineers, and financial professionals rely on our platform to parse files, convert sizes, and compute metrics. We follow strict validation methodologies to ensure every tool operates correctly.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">2. Our Auditing &amp; Sourcing Standards</h2>
              <p>
                We do not implement formulas or calculation logic blindly. Our software architecture and editorial review guidelines require:
              </p>
              <ul className="list-disc pl-6 space-y-2 mt-2">
                <li>
                  <strong>Formula Auditing:</strong> Every calculator (e.g. GPA, compound interest, BMI) is built after reviewing official scientific papers, financial definitions (like SEC rules), or administrative directives (like governmental school guidelines).
                </li>
                <li>
                  <strong>Real-Time API Sourcing:</strong> Conversions involving volatile data (like currency exchange rates or global holiday calendars) are populated via standard, authorized JSON feeds (such as the RestCountries and OpenExchange libraries).
                </li>
                <li>
                  <strong>Unit Testing:</strong> All mathematical algorithms are vetted using automated unit tests covering standard values, boundary parameters (like leap years, extreme temperatures), and malformed user inputs.
                </li>
              </ul>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">3. Verification &amp; Code Openness</h2>
              <p>
                To provide ultimate transparency, ToolVines supports open inspectability. Because 100% of our core calculators and format converters run client-side, any developer or auditor can inspect the underlying JavaScript execution stack directly in their browser console. No calculation logic is hidden behind proprietary, obfuscated server scripts.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900">4. Reporting Calculations and Feedback</h2>
              <p>
                In the rare event that a conversion fails or a calculation results in an unexpected discrepancy (e.g. timezone shifts or currency lag), we encourage users to flag it. Click the feedback bubble widget on the bottom right or send an email directly to{' '}
                <a href="mailto:contact@neelstack.com" className="text-indigo-600 font-bold hover:underline">
                  contact@neelstack.com
                </a>.
              </p>
              <p className="mt-1">
                We review calculation bug reports within 24 to 48 hours and roll out patches directly to production.
              </p>
            </section>

          </div>

        </article>
      </div>
    </main>
  );
}
