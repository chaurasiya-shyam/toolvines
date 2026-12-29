import { CookiePreferencesWidget } from '@/components/ui/CookiePreferencesWidget';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo/metadata';
import Link from 'next/link';

export const metadata: Metadata = buildPageMetadata({
  title: 'Cookie Policy',
  description: 'Understand how ToolVines uses cookies, local browser storage, and caching mechanisms to optimize tool speeds and respect API limits.',
  canonicalPath: '/cookie-policy',
  ogAlt: 'Cookie Policy',
});

export default function CookiePolicyPage() {
  return (
    <main className="min-h-[75vh] bg-linear-to-b from-slate-50 via-white to-indigo-50/20 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 py-16">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <article className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 shadow-xs space-y-8">
          
          <header className="border-b border-slate-200 dark:border-slate-800 pb-6">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">Legal</p>
            <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">Cookie Policy</h1>
            <p className="mt-2 text-xs text-slate-500 font-medium">Last updated: December 22, 2026</p>
          </header>

          <div className="space-y-6 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            
            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">1. Introduction</h2>
              <p>
                ToolVines (&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;) uses cookies, local browser storage (`localStorage` and `sessionStorage`), and other caching mechanisms to support technical utility workflows, remember preferences, and verify performance metrics. This policy details how and why we utilize these technologies.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">2. What Are Cookies and Local Storage?</h2>
              <p>
                <strong>Cookies:</strong> Small text files placed on your device by your web browser. They help websites identify sessions, load preferences, and fetch configuration metadata.
              </p>
              <p>
                <strong>Local Browser Storage:</strong> Modern HTML5 caching features (`localStorage` and `sessionStorage`) that store data inside your browser sandboxed environment. This allows ToolVines to store heavier datasets (like currency tables, indicators, and preferences) without making repetitive network calls, improving speed and saving battery life.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">3. Types of Cookies and Storage We Use</h2>
              <div className="space-y-3 pl-4 border-l-2 border-indigo-200 dark:border-indigo-800">
                <p>
                  <strong>Essential Technical Storage (Strictly Necessary):</strong> Used to support primary tool execution. For example, when you use the Age Calculator, local settings are stored in memory to retain parameters and calculation configurations.
                </p>
                <p>
                  <strong>API Caching &amp; Rate Limit Protection:</strong> We store exchange rates, world clock time offsets, and rocket launch calendars in `localStorage` temporarily. This protects public APIs from being throttled and ensures tools load instantly.
                </p>
                <p>
                  <strong>First-Party Tool Engagement Cookie (`tv_vid`):</strong> A strictly functional, HTTP-only signed token used solely to prevent duplicate star ratings and helpfulness votes per tool.
                </p>
                <p>
                  <strong>Analytics &amp; Performance Cookies:</strong> Used to understand site usability, aggregate traffic sources, and tool completion reliability. Google Analytics and Microsoft Clarity load only if you accept them. Our own page counters do not set a cookie.
                </p>
                <p>
                  <strong>Advertising Cookies (Google AdSense):</strong> When enabled on supported public content pages after advertising opt-in (never inside tool workspaces or embedded widgets), Google and its partners may store cookies to deliver non-personalized or personalized ads and measure ad frequency. You can adjust personalization at{' '}
                  <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" className="text-indigo-600 dark:text-indigo-400 font-semibold underline">
                    Google Ad Settings
                  </a>.
                </p>
              </div>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">4. How to Control Cookies and Local Cache</h2>
              <p>
                Change your choices here at any time:
              </p>
              <CookiePreferencesWidget />
              <p>You can also block or delete cookies in your browser:</p>
              <ul className="list-disc pl-6 space-y-1.5 mt-2">
                <li><strong>Chrome:</strong> Settings &gt; Privacy and Security &gt; Cookies and other site data.</li>
                <li><strong>Safari:</strong> Preferences &gt; Privacy &gt; Manage Website Data.</li>
                <li><strong>Firefox:</strong> Settings &gt; Privacy &amp; Security &gt; Cookies and Site Data.</li>
              </ul>
              <p className="mt-2 text-amber-700 dark:text-amber-400 font-medium">
                ⚠️ Note: If you choose to completely block localStorage or essential session tokens, some productivity calculators and converter history logs may fail to function correctly.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">5. Contact</h2>
              <p>
                For questions regarding browser storage mechanisms, please contact our privacy compliance officer at{' '}
                <a href="mailto:contact@neelstack.com" className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline">
                  contact@neelstack.com
                </a>.
              </p>
            </section>

          </div>

        </article>
      </div>
    </main>
  );
}
