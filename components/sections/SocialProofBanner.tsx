'use client';

import { ShieldCheck, Lock, Zap, CheckCircle2 } from 'lucide-react';

export function SocialProofBanner() {
  return (
    <section className="border-y border-slate-200/80 dark:border-slate-800/80 backdrop-blur-md bg-slate-50/60 dark:bg-slate-950/40 py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 items-center">
          
          {/* Feature 1 */}
          <div className="relative overflow-hidden flex items-center gap-3.5 p-3.5 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/40 backdrop-blur-md bg-white/70 dark:bg-slate-900/60 shadow-2xs hover:shadow-emerald-500/15 hover:-translate-y-0.5 transition-all group">
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-emerald-500/5 via-teal-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="relative z-10 min-w-0">
              <p className="text-sm font-black text-slate-900 dark:text-white truncate">100% Client-Side</p>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">Zero Server Uploads</p>
            </div>
          </div>

          {/* Feature 2 */}
          <div className="relative overflow-hidden flex items-center gap-3.5 p-3.5 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/40 backdrop-blur-md bg-white/70 dark:bg-slate-900/60 shadow-2xs hover:shadow-indigo-500/15 hover:-translate-y-0.5 transition-all group">
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform">
              <Lock className="h-5 w-5" />
            </div>
            <div className="relative z-10 min-w-0">
              <p className="text-sm font-black text-slate-900 dark:text-white truncate">Zero File Logging</p>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">Total Data Privacy</p>
            </div>
          </div>

          {/* Feature 3 */}
          <div className="relative overflow-hidden flex items-center gap-3.5 p-3.5 rounded-2xl border border-amber-200/80 dark:border-amber-900/40 backdrop-blur-md bg-white/70 dark:bg-slate-900/60 shadow-2xs hover:shadow-amber-500/15 hover:-translate-y-0.5 transition-all group">
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-amber-500/5 via-orange-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 group-hover:scale-110 transition-transform">
              <Zap className="h-5 w-5" />
            </div>
            <div className="relative z-10 min-w-0">
              <p className="text-sm font-black text-slate-900 dark:text-white truncate">Zero Network Delay</p>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">Native WASM Speed</p>
            </div>
          </div>

          {/* Feature 4 */}
          <div className="relative overflow-hidden flex items-center gap-3.5 p-3.5 rounded-2xl border border-cyan-200/80 dark:border-cyan-900/40 backdrop-blur-md bg-white/70 dark:bg-slate-900/60 shadow-2xs hover:shadow-cyan-500/15 hover:-translate-y-0.5 transition-all group">
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-cyan-500/5 via-sky-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 group-hover:scale-110 transition-transform">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="relative z-10 min-w-0">
              <p className="text-sm font-black text-slate-900 dark:text-white truncate">Zero Watermarks</p>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">100% Free &amp; Clean</p>
            </div>
          </div>
        </div>

        {/* Featured Badges */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
          <a
            href="https://mediapronet.com/?utm_source=toolvines.com&utm_medium=badge"
            target="_blank"
            rel="nofollow noopener noreferrer"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://mediapronet.com/api/badge?style=classic"
              alt="Curated by MEDIAPRONET"
              height="54"
            />
          </a>
        </div>
      </div>
    </section>
  );
}
