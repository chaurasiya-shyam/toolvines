import type { Metadata } from 'next';
import { CookiePreferencesWidget } from '@/components/ui/CookiePreferencesWidget';

export const metadata: Metadata = {
  title: 'Disclaimer',
  description:
    'Read the ToolVines legal disclaimer regarding informational use of calculators, third-party API data, and warranties.',
  alternates: {
    canonical: '/disclaimer',
  },
  openGraph: {
    title: 'Disclaimer | ToolVines',
    description:
      'Learn about the limits of liability, informational-only calculator outputs, and third-party data policies on ToolVines.',
    url: '/disclaimer',
    siteName: 'ToolVines',
    type: 'article',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'ToolVines Legal Disclaimer',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Disclaimer | ToolVines',
    description:
      'Learn about the limits of liability, informational-only calculator outputs, and third-party data policies on ToolVines.',
    images: ['/og-image.png'],
  },
};

const updatedOn = 'June 21, 2026';

export default function DisclaimerPage() {
  return (
    <main className="min-h-[70vh] bg-linear-to-b from-slate-50 via-white to-cyan-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 py-14">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <article className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm sm:p-8">
          <header className="border-b border-slate-200 dark:border-slate-800 pb-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">Legal</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white sm:text-4xl">General Disclaimer</h1>
            <p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
              Please read this disclaimer carefully before using the tools and information provided on ToolVines.
            </p>
            <p className="mt-2 text-xs font-medium text-slate-500">Last updated: {updatedOn}</p>
          </header>

          <div className="mt-8 space-y-8 text-sm leading-7 text-slate-700 dark:text-slate-300">
            <section>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">1. Informational &amp; Educational Use Only</h2>
              <p className="mt-2">
                All calculators, conversions, simulations, and charts available on ToolVines are intended strictly for educational, informational, and personal use. The calculations are based on standard formulas, historical trends, or third-party datasets, and may contain approximations, rounding differences, or errors.
              </p>
              <p className="mt-2 text-rose-600 font-medium dark:text-rose-400">
                Warning: Under no circumstances should calculations or results from our tools (such as inflation calculations, compound interest projections, business day calculations, or currency conversions) be treated as professional financial, legal, investment, tax, or medical advice.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">2. No Warranties</h2>
              <p className="mt-2">
                ToolVines makes no representations or warranties, express or implied, regarding the accuracy, completeness, reliability, currency, or performance of any tools, data, or results on this website. The tools are provided on an &quot;as is&quot; and &quot;as available&quot; basis. Any reliance you place on such information or results is strictly at your own risk.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">3. Third-Party Data &amp; API Reliability</h2>
              <p className="mt-2">
                Several tools on ToolVines request data dynamically from public APIs operated by third parties (including but not limited to the World Bank, Open Holidays, REST Countries, Exchange Rate, and NASA Open APIs).
              </p>
              <p className="mt-2">
                We do not control these endpoints and cannot guarantee their uptime, accuracy, security, or responsiveness. If a third-party API is offline or returns inaccurate information, the respective tool&apos;s display might be disrupted or display generic fallback messages. We accept no liability for any losses or inconveniences caused by external API failures.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">4. User Uploaded Files &amp; Privacy</h2>
              <p className="mt-2">
                Our document, PDF, and image conversion tools process your files directly in your web browser utilizing client-side technologies. Your uploads are not sent to our servers or stored permanently by us.
              </p>
              <p className="mt-2">
                While client-side processing significantly enhances data privacy, you are responsible for maintaining your own backup copies of any files processed using our services. We are not responsible for any loss of documents, file corruption, or processing errors that occur during use.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">5. Limitation of Liability</h2>
              <p className="mt-2">
                In no event will ToolVines, its creators, developers, or affiliates be liable for any direct, indirect, incidental, special, consequential, or punitive damages arising out of your access to, use of, or inability to use this website and its online tools, even if we have been advised of the possibility of such damages.
              </p>
            </section>

            <section id="cookie-preferences">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">6. Cookie Settings &amp; Preferences</h2>
              <p className="mt-2 mb-4">
                You can manage your consent choices for non-essential cookies and website analytics directly below:
              </p>
              <CookiePreferencesWidget />
            </section>

            <section>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">7. Contact Information</h2>
              <p className="mt-2">For queries regarding this disclaimer, please contact us at:</p>
              <a
                href="mailto:contact@neelstack.com"
                className="mt-2 inline-flex min-h-11 items-center font-semibold text-indigo-700 dark:text-indigo-400 underline decoration-indigo-300 dark:decoration-indigo-600 decoration-2 underline-offset-4 hover:text-indigo-800 dark:hover:text-indigo-300"
              >
                contact@neelstack.com
              </a>
            </section>
          </div>
        </article>
      </div>
    </main>
  );
}
