'use client';

import { ShieldCheck, Lock, Zap, CheckCircle2 } from 'lucide-react';

export function SocialProofBanner() {
  return (
    <section className="border-y border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/40 py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4 items-center">
          
          {/* Feature 1 */}
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-black text-slate-900 dark:text-white">100% Client-Side</p>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Zero Server Uploads</p>
            </div>
          </div>

          {/* Feature 2 */}
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-black text-slate-900 dark:text-white">Zero File Logging</p>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Data Privacy</p>
            </div>
          </div>

          {/* Feature 3 */}
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-black text-slate-900 dark:text-white">Zero Network Latency</p>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Native WASM Speed</p>
            </div>
          </div>

          {/* Feature 4 */}
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-black text-slate-900 dark:text-white">Zero Watermarks</p>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">100% Free &amp; Clean</p>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
