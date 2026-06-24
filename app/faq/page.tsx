import type { Metadata } from 'next';
import Link from 'next/link';
import { getSiteUrl } from '@/lib/site-url';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  title: 'Frequently Asked Questions (FAQ)',
  description: 'Find answers about ToolVines tool safety, client-side browser processing, data privacy, and supported file formats.',
  alternates: {
    canonical: '/faq',
  },
};

const faqs = [
  {
    q: 'Are my files uploaded to your servers when I compress images or extract PDF pages?',
    a: 'No. ToolVines operates on a privacy-first design model. 100% of our core document, image, and PDF layout tools execute client-side inside your browser sandbox. Your files never leave your local machine or pass through our network pipelines.'
  },
  {
    q: 'How does the Age Calculator compute values without timezone-shift errors?',
    a: 'Standard calculator tools convert input strings to universal timestamps which often shifts birthdays back by one day depending on GMT offsets. ToolVines utilizes local-date parsing libraries (`LocalDateInput`), ensuring DOB figures are anchored strictly in your local timezone.'
  },
  {
    q: 'Why did my resized image file size grow larger than the input file?',
    a: 'When you resize images, changing formats (e.g. converting a highly compressed lossy JPEG into a lossless PNG) can expand the byte structure to preserve quality. The platform displays a Size Warning alert in the resizer panel if this occurs, suggesting you lower dimensions or use the quality controls.'
  },
  {
    q: 'Do I need to sign up or create an account to use the developer and PDF tools?',
    a: 'No. All calculators, converters, formatting tools, and compression templates are completely free and accessible without registration or logins. Your favorites and recent queries are stored directly in your browser cache.'
  },
  {
    q: 'What should I do if a calculation result seems incorrect or fails?',
    a: 'We audit formulas against official frameworks continuously. If you spot a mathematical discrepancy or an API latency bug, open our Feedback Widget on the bottom right of the page or contact us at contact@toolvines.com. We typically resolve calculations errors within 24 to 48 hours.'
  },
  {
    q: 'Does ToolVines store my feedback submissions securely?',
    a: 'Yes. Feedback submissions containing bugs or suggestions are dispatched using SSL-encrypted proxies directly to our company channels. A copy is logged locally in your workspace dashboard so you can track your request tickets.'
  }
];

export default function FaqPage() {
  return (
    <main className="min-h-screen bg-linear-to-b from-slate-50 via-white to-indigo-50/20 py-16">
      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* Header */}
        <header className="text-center max-w-2xl mx-auto space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">Help &amp; Support</p>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight sm:text-5xl">Frequently Asked Questions</h1>
          <p className="text-base text-slate-500 leading-relaxed">
            Find answers to common questions about platform security, browser caching, timezone math, and our privacy guarantee.
          </p>
        </header>

        {/* FAQ Grid */}
        <section className="space-y-4">
          {faqs.map((faq, index) => (
            <div key={index} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-2.5">
              <h3 className="text-base font-black text-slate-900 flex items-start gap-2.5">
                <span className="text-indigo-600 font-extrabold" aria-hidden="true">Q.</span>
                <span>{faq.q}</span>
              </h3>
              <div className="text-xs sm:text-sm text-slate-600 pl-6 leading-relaxed border-l-2 border-indigo-50/70">
                {faq.a}
              </div>
            </div>
          ))}
        </section>

        {/* Need more help? */}
        <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-white p-6 sm:p-8 text-center space-y-4">
          <h2 className="text-xl font-bold">Have a different question?</h2>
          <p className="max-w-md mx-auto text-xs text-slate-400 leading-relaxed">
            Our software engineering and operational teams are happy to help resolve formatting questions, tool anomalies, or API sponsorships.
          </p>
          <div className="pt-2">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-xs font-bold hover:bg-indigo-700 transition-colors"
            >
              Contact Support
            </Link>
          </div>
        </section>

      </div>
    </main>
  );
}
