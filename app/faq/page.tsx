import type { Metadata } from 'next';
import Link from 'next/link';
import { HelpCircle } from 'lucide-react';
import { getSiteUrl } from '@/lib/site-url';
import { AINetworkBg } from '@/components/ui/ai-network-bg';
import { Card3DTilt } from '@/components/effects/Card3DTilt';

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
    <main className="relative min-h-screen overflow-hidden bg-linear-to-b from-slate-50 via-white to-indigo-50/20 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 py-16 text-slate-900 dark:text-white">
      {/* 3D Cosmic Background */}
      <AINetworkBg />

      {/* Radial ambient glow */}
      <div className="pointer-events-none absolute -left-20 top-20 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 top-1/2 h-80 w-80 rounded-full bg-cyan-500/15 blur-3xl" />

      <div className="relative z-10 mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* Header */}
        <header className="text-center max-w-2xl mx-auto space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">Help &amp; Support</p>
          <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight sm:text-5xl">Frequently Asked Questions</h1>
          <p className="text-base text-slate-500 dark:text-slate-350 leading-relaxed font-medium">
            Find answers to common questions about platform security, browser caching, timezone math, and our privacy guarantee.
          </p>
        </header>

        {/* FAQ Grid */}
        <section className="space-y-4">
          {faqs.map((faq, index) => (
            <Card3DTilt key={index} intensity={4}>
              <div className="card-spotlight rounded-2xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/90 dark:bg-slate-900/80 p-6 pb-6.5 shadow-xs space-y-2.5">
                <h3 className="text-base font-black text-slate-900 dark:text-white flex items-start gap-2.5">
                  <span className="text-indigo-600 dark:text-indigo-400 font-extrabold" aria-hidden="true">Q.</span>
                  <span>{faq.q}</span>
                </h3>
                <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-350 pl-6 leading-relaxed border-l-2 border-indigo-100 dark:border-indigo-900/60 font-medium">
                  {faq.a}
                </div>
              </div>
            </Card3DTilt>
          ))}
        </section>

        {/* Need more help? */}
        <Card3DTilt intensity={5}>
          <section className="card-spotlight rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-slate-900 text-white p-6 sm:p-8 pb-8 sm:pb-9 text-center space-y-4 shadow-xl">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-400 mx-auto">
              <HelpCircle className="h-6 w-6" />
            </div>
            <h2 className="text-2xl font-black tracking-tight">Have a different question?</h2>
            <p className="max-w-md mx-auto text-xs sm:text-sm text-slate-400 leading-relaxed font-medium">
              Our software engineering and operational teams are happy to help resolve formatting questions, tool anomalies, or API sponsorships.
            </p>
            <div className="pt-2">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white px-6 py-3 text-xs font-extrabold shadow-lg hover:shadow-indigo-500/25 transition-all hover:scale-105"
              >
                Contact Support &rarr;
              </Link>
            </div>
          </section>
        </Card3DTilt>

      </div>
    </main>
  );
}
