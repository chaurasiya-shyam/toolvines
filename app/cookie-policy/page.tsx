import type { Metadata } from 'next';
import Link from 'next/link';
import { getSiteUrl } from '@/lib/site-url';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  title: 'Cookie Policy',
  description: 'Understand how ToolVines uses cookies, local browser storage, and caching mechanisms to optimize tool speeds and respect API limits.',
  alternates: {
    canonical: `${SITE_URL}/cookie-policy`,
  },
};

export default function CookiePolicyPage() {
  return (
    <main className="min-h-[75vh] bg-linear-to-b from-slate-50 via-white to-indigo-50/20 py-16">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <article className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 shadow-xs space-y-8">
          
          <header className="border-b border-slate-200 pb-6">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-650">Legal</p>
            <h1 className="mt-2 text-3xl sm:text-4xl font-black text-slate-905 tracking-tight">Cookie Policy</h1>
            <p className="mt-2 text-xs text-slate-500 font-medium">Last updated: June 22, 2026</p>
          </header>

          <div className="space-y-6 text-xs sm:text-sm text-slate-650 leading-relaxed">
            
            <section className="space-y-2">
              <h2 className="text-base font-black text-slate-900">1. Introduction</h2>
              <p>
                ToolVines (&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;) uses cookies, local browser storage (`localStorage` and `sessionStorage`), and other caching mechanisms to support technical utility workflows, remember preferences, and verify performance metrics. This policy details how and why we utilize these technologies.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-black text-slate-900">2. What Are Cookies and Local Storage?</h2>
              <p>
                <strong>Cookies:</strong> Small text files placed on your device by your web browser. They help websites identify sessions, load preferences, and fetch configuration metadata.
              </p>
              <p>
                <strong>Local Browser Storage:</strong> Modern HTML5 caching features (`localStorage` and `sessionStorage`) that store data inside your browser sandboxed environment. This allows ToolVines to store heavier datasets (like currency tables, indicators, and preferences) without making repetitive network calls, improving speed and saving battery life.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-black text-slate-900">3. Types of Cookies and Storage We Use</h2>
              <div className="space-y-3 pl-4 border-l-2 border-indigo-100">
                <p>
                  <strong>Essential Technical Storage (Strictly Necessary):</strong> Used to support primary tool execution. For example, when you use the Age Calculator, local settings are stored in memory to retain parameters and calculation configurations.
                </p>
                <p>
                  <strong>API Caching &amp; Rate Limit Protection:</strong> We store exchange rates, world clock time offsets, and rocket launch calendars in `localStorage` temporarily. This protects public APIs from being throttled and ensures tools load instantly.
                </p>
                <p>
                  <strong>Analytics &amp; Performance Cookies:</strong> Used to understand site usability via Google Analytics and Microsoft Clarity. These cookies are loaded automatically to help us optimize UI clicks and identify broken tool scripts.
                </p>
              </div>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-black text-slate-900">4. How to Control Cookies and Local Cache</h2>
              <p>
                You can block or delete cookies and clear local storage values directly through your browser configuration:
              </p>
              <ul className="list-disc pl-6 space-y-1.5 mt-2">
                <li><strong>Chrome:</strong> Settings &gt; Privacy and Security &gt; Cookies and other site data.</li>
                <li><strong>Safari:</strong> Preferences &gt; Privacy &gt; Manage Website Data.</li>
                <li><strong>Firefox:</strong> Settings &gt; Privacy &amp; Security &gt; Cookies and Site Data.</li>
              </ul>
              <p className="mt-2 text-amber-700 font-medium">
                ⚠️ Note: If you choose to completely block localStorage or essential session tokens, some productivity calculators and converter history logs may fail to function correctly.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-black text-slate-900">5. Contact</h2>
              <p>
                For questions regarding browser storage mechanisms, please contact our privacy compliance officer at{' '}
                <a href="mailto:contact@toolvines.com" className="text-indigo-600 font-bold hover:underline">
                  contact@toolvines.com
                </a>.
              </p>
            </section>

          </div>

        </article>
      </div>
    </main>
  );
}
