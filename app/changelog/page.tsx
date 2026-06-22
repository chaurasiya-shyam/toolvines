import type { Metadata } from 'next';
import { GitCommit, Sparkles, ShieldCheck, Zap } from 'lucide-react';
import { getSiteUrl } from '@/lib/site-url';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  title: 'Product Changelog & Updates',
  description: 'Track the latest tool additions, software architecture optimizations, and bug fixes on ToolVines.',
  alternates: {
    canonical: `${SITE_URL}/changelog`,
  },
};

const updates = [
  {
    version: 'v1.4.0',
    date: 'June 22, 2026',
    title: 'Workspace Dashboard & Enhanced Feedback',
    type: 'Major Release',
    items: [
      { type: 'feature', desc: 'Introduced local Workspace Dashboard (/dashboard) compiling favorited tools, recently used tools, logs, and ticket submissions.' },
      { type: 'feature', desc: 'Upgraded Feedback Widget to support visual screenshot attachments encoded client-side via base64.' },
      { type: 'security', desc: 'Configured secure server-side multipart/form-data Discord webhook dispatching for attachment files.' },
      { type: 'optimization', desc: 'Replaced personal Gmail support addresses with the official domain-based email (contact@toolvines.com).' }
    ]
  },
  {
    version: 'v1.3.1',
    date: 'June 15, 2026',
    title: 'Casing Controls & Size-Growth Warnings',
    type: 'Patch Update',
    items: [
      { type: 'feature', desc: 'Upgraded Case Converter casing panel into a horizontal grid and added Unicode styled typography formatting (Bold, Italic, Underline).' },
      { type: 'feature', desc: 'Added File Size Growth Warning notice inside Image Resizer to prevent lossy-to-lossless PNG expansion anomalies.' },
      { type: 'optimization', desc: 'Optimized Image Resizer defaults to Quality mode at 80% compression, resolving empty-target compile errors.' }
    ]
  },
  {
    version: 'v1.3.0',
    date: 'June 01, 2026',
    title: 'Timezone-Safe Age Calculator & Date Boundaries',
    type: 'Minor Release',
    items: [
      { type: 'feature', desc: 'Added browser locale auto-formatting detection (supporting MM/DD/YYYY, YYYY-MM-DD, and DD/MM/YYYY dates dynamically).' },
      { type: 'security', desc: 'Implemented strict date boundary verification in LocalDateInput, restricting the DOB fields from accepting future values.' },
      { type: 'optimization', desc: 'Configured local timezone constructor overrides to prevent common GMT-shifting date errors.' }
    ]
  },
  {
    version: 'v1.2.0',
    date: 'May 18, 2026',
    title: 'Unconditional Analytics & SEO Keyword Harvesting',
    type: 'Minor Release',
    items: [
      { type: 'feature', desc: 'Converted Google Analytics (GA4), Clarity, and Vercel Analytics tracking to load instantly and unconditionally.' },
      { type: 'feature', desc: 'Simplified Cookie Consent into a non-intrusive, dismissible informative notification banner.' },
      { type: 'seo', desc: 'Expanded metadata SEO structures to dynamically aggregate search keywords from sub-tools into Parent Categories.' }
    ]
  }
];

export default function ChangelogPage() {
  return (
    <main className="min-h-screen bg-linear-to-b from-slate-50 via-white to-indigo-50/20 py-16 animate-fade-in">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 space-y-10">
        
        {/* Header */}
        <header className="text-center max-w-2xl mx-auto space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-650">Product Release Log</p>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight sm:text-5xl">Changelog &amp; Updates</h1>
          <p className="text-base text-slate-550 leading-relaxed">
            Follow the latest features, engine optimizations, security disclosures, and tool expansions compiled chronologically by our team.
          </p>
        </header>

        {/* Timeline */}
        <div className="relative border-l border-slate-200 ml-4 md:ml-8 pl-6 sm:pl-8 space-y-12">
          {updates.map((up) => (
            <div key={up.version} className="relative">
              
              {/* Chronological Indicator Dot */}
              <span className="absolute -left-[35px] sm:-left-[43px] top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-indigo-50 border-2 border-indigo-200 text-indigo-650 shadow-sm">
                <GitCommit className="h-4 w-4" />
              </span>

              {/* Update Card */}
              <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4 shadow-2xs hover:border-indigo-250 transition-colors">
                <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3.5 border-b border-slate-100">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-black text-slate-900">{up.title}</span>
                      <span className="text-[9px] font-black bg-indigo-150 text-indigo-750 border border-indigo-200 px-2 py-0.5 rounded-full uppercase tracking-wider">{up.version}</span>
                    </div>
                    <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">{up.date}</p>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-full uppercase">{up.type}</span>
                </div>

                <ul className="space-y-3.5">
                  {up.items.map((item, index) => (
                    <li key={index} className="flex items-start gap-3 text-xs sm:text-sm text-slate-650 leading-relaxed">
                      {item.type === 'feature' && (
                        <span className="mt-0.5 inline-flex items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-250 px-1.5 py-0.5 text-[9px] font-bold uppercase shrink-0">
                          Feature
                        </span>
                      )}
                      {item.type === 'optimization' && (
                        <span className="mt-0.5 inline-flex items-center justify-center rounded-lg bg-cyan-50 text-cyan-700 border border-cyan-250 px-1.5 py-0.5 text-[9px] font-bold uppercase shrink-0">
                          Speed
                        </span>
                      )}
                      {item.type === 'security' && (
                        <span className="mt-0.5 inline-flex items-center justify-center rounded-lg bg-indigo-50 text-indigo-750 border border-indigo-200 px-1.5 py-0.5 text-[9px] font-bold uppercase shrink-0">
                          Security
                        </span>
                      )}
                      {item.type === 'seo' && (
                        <span className="mt-0.5 inline-flex items-center justify-center rounded-lg bg-amber-50 text-amber-700 border border-amber-250 px-1.5 py-0.5 text-[9px] font-bold uppercase shrink-0">
                          SEO
                        </span>
                      )}
                      <span>{item.desc}</span>
                    </li>
                  ))}
                </ul>
              </div>

            </div>
          ))}
        </div>

      </div>
    </main>
  );
}
