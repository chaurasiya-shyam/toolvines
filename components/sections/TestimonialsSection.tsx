'use client';

import { ShieldCheck, Lock, Zap, Sparkles, ArrowRight } from 'lucide-react';

interface Pillar {
  title: string;
  subtitle: string;
  icon: typeof ShieldCheck;
  gradient: string;
  borderAccent: string;
  iconBg: string;
  badge: string;
  badgeTone: string;
  content: string;
}

const PILLARS: Pillar[] = [
  {
    title: 'Private by Architecture',
    subtitle: 'Zero Cloud Storage',
    icon: ShieldCheck,
    gradient: 'from-emerald-500 to-teal-500',
    borderAccent: 'border-l-emerald-500',
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400',
    badge: '🔒 Privacy First',
    badgeTone: 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/50',
    content:
      'Your files are processed locally inside your browser memory sandbox using WebAssembly and HTML5 Canvas. They are physically never transmitted over the internet or saved to external databases.',
  },
  {
    title: 'Clean & Watermark-Free',
    subtitle: '100% Honest Tools',
    icon: Sparkles,
    gradient: 'from-indigo-500 to-violet-500',
    borderAccent: 'border-l-indigo-500',
    iconBg: 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400',
    badge: '✨ Clean Exports',
    badgeTone: 'bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900/50',
    content:
      'Every PDF export, converted photo, and formatted text file downloads 100% clean. We never inject branding watermarks, impose artificial daily quotas, or lock basic tools behind paywalls.',
  },
  {
    title: 'Instant Local Speed',
    subtitle: 'No Upload Delays',
    icon: Zap,
    gradient: 'from-amber-500 to-orange-500',
    borderAccent: 'border-l-amber-500',
    iconBg: 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400',
    badge: '⚡ High Performance',
    badgeTone: 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900/50',
    content:
      'Because operations execute on your device thread, there is zero upload latency. Large multi-megabyte PDFs and images process in seconds without network bottlenecks.',
  },
];

export function TestimonialsSection() {
  return (
    <section className="px-4 py-16 sm:py-20 sm:px-6 lg:px-8 bg-slate-50/50 dark:bg-slate-900/20 border-t border-slate-200/60 dark:border-slate-800">
      <div className="mx-auto max-w-7xl">
        <div className="mb-12 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 px-3.5 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-400 mb-3">
            🛡️ Platform Standards
          </span>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Engineered for Security, Speed &amp; Transparency
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
            ToolVines is built on strict architectural principles designed to respect user data and deliver frictionless productivity.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {PILLARS.map((p) => {
            const Icon = p.icon;
            return (
              <article
                key={p.title}
                className={`group relative flex flex-col rounded-2xl border border-l-4 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs hover:-translate-y-1 hover:shadow-xl transition-all duration-300 overflow-hidden ${p.borderAccent}`}
              >
                {/* Background gradient glow on hover */}
                <div className={`absolute inset-0 opacity-0 group-hover:opacity-5 transition-opacity duration-500 bg-gradient-to-br ${p.gradient}`} />

                {/* Header row */}
                <div className="flex items-start justify-between gap-3 mb-5 relative">
                  <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-xs transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3 ${p.iconBg}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold leading-none ${p.badgeTone}`}>
                    {p.badge}
                  </span>
                </div>

                <div className="relative flex-1">
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{p.title}</h3>
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-0.5 mb-3">{p.subtitle}</p>
                  <p className="text-xs leading-5 text-slate-600 dark:text-slate-400">{p.content}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
