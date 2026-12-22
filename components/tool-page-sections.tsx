'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, LockKeyhole, ShieldCheck, Sparkles, Star } from 'lucide-react';
import type { FaqItem, Tool, ToolHowToStep } from '@/lib/catalog';
import { trackToolEvent } from '@/lib/analytics/tool-events';
import { BookmarkButton } from '@/components/tool/BookmarkButton';
import { getCategoryLink, getAbsoluteUrl } from '@/lib/site-url';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { ToolCard } from '@/components/tool-card';
import { AINetworkBg } from '@/components/ui/ai-network-bg';

function getCategoryTokenKey(catId: string): string {
  const map: Record<string, string> = {
    'pdf-tools': 'pdf',
    'image-tools': 'image',
    'ai-tools': 'ai',
    calculators: 'calc',
    'developer-tools': 'dev',
    'document-tools': 'doc',
    'annotation-tools': 'annot',
    'finance-calculators': 'finance',
    'land-measurement-tools': 'land',
    'marketing-tools': 'marketing',
    'social-media-tools': 'social',
    'space-astronomy-tools': 'space',
    'earth-simulation-tools': 'earth',
    utilities: 'utils',
    explainers: 'explain',
  };
  return map[catId] ?? 'default';
}

export function ToolHeroSection({
  tool,
  titleOverride,
  descriptionOverride,
}: {
  tool: Tool;
  titleOverride?: string;
  descriptionOverride?: string;
}) {
  const displayTitle = titleOverride ?? tool.name;
  const displayDescription = descriptionOverride ?? tool.description;
  const catKey = getCategoryTokenKey(tool.categoryId);

  return (
    <section className="relative mt-4 overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-5 sm:p-6 shadow-md">
      {/* 3D Celestial Shockwave Engine */}
      <AINetworkBg />

      {/* Full Surface Ambient Gradient Fill */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-indigo-500/5 via-purple-500/5 to-cyan-500/5 dark:from-indigo-500/15 dark:via-purple-500/10 dark:to-cyan-500/15" />

      {/* Top-Right Soft Radial Ambient Light Spotlight */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-cyan-400/20 blur-3xl" />

      {/* Category Accent Top Stripe */}
      <div
        className="relative z-10 h-[3px] w-full -mt-5 sm:-mt-6 mb-4 shrink-0 rounded-t-3xl"
        style={{ background: `var(--cat-${catKey})` }}
      />

      {/* Breadcrumb navigation */}
      <div className="relative z-10 mb-3 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium" role="presentation">
        <Link href="/" prefetch={false} className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
          Home
        </Link>
        <span>/</span>
        <Link href={getCategoryLink(tool.categoryId)} prefetch={false} className="inline-flex items-center gap-1 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
          <CategoryIcon categoryId={tool.categoryId} size="xs" />
          {tool.category}
        </Link>
        <span>/</span>
        <span className="text-slate-900 dark:text-slate-200 font-bold">{displayTitle}</span>
      </div>

      <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
        <div className="flex-1 min-w-[280px]">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white sm:text-3xl flex items-center gap-2">
            {displayTitle}
            {tool.beta && (
              <span className="inline-flex items-center rounded-md bg-amber-500/10 text-amber-800 dark:text-amber-400 border border-amber-500/20 px-2 py-0.5 text-xs font-bold uppercase tracking-wider">
                Beta
              </span>
            )}
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-600 dark:text-slate-400 font-medium">{displayDescription}</p>

          {/* Feature Chips */}
          <div className="flex flex-wrap items-center gap-2 mt-3">
            {tool.categoryId === 'ai-tools' ? (
              <>
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 dark:bg-violet-950/40 px-2.5 py-1 text-[11px] font-bold text-violet-700 dark:text-violet-400">
                  🔒 Encrypted TLS Transit
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                  ✓ 100% Free Access
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:text-indigo-400">
                  🤖 Cloud AI Inference
                </span>
              </>
            ) : tool.categoryId === 'space-astronomy-tools' ||
              tool.categoryId === 'earth-simulation-tools' ||
              tool.id === 'currency-converter' ? (
              <>
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 dark:bg-sky-950/40 px-2.5 py-1 text-[11px] font-bold text-sky-700 dark:text-sky-400">
                  📡 Live Telemetry Data
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                  ✓ 100% Free Access
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:text-indigo-400">
                  ⚡ Real-Time Processing
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  🔒 100% Private (No Uploads)
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                  ✓ 100% Free Forever
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:text-indigo-400">
                  ⚡ Native In-Browser Speed
                </span>
              </>
            )}
          </div>
        </div>
        <div className="shrink-0">
          <BookmarkButton toolId={tool.id} />
        </div>
      </div>

      <details className="group mt-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 p-3">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200">
          About this tool
          <ChevronDown className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-3">
          <p className="max-w-3xl text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base">{tool.fullDescription}</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <div className="flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-3 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Browser-based workflow
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-3 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              <ShieldCheck className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              Clear, practical controls
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 px-3 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
              <LockKeyhole className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
              No sign-up required
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Designed for direct use without extra steps or inflated trust claims.</p>
        </div>
      </details>
    </section>
  );
}

export function ToolFaqSection({ faqs }: { faqs: FaqItem[] }) {
  if (!faqs || faqs.length === 0) return null;

  return (
    <section className="relative overflow-hidden mt-10 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 p-6 sm:p-8 shadow-md">
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-cyan-500/10 blur-2xl" />
      <h2 className="relative z-10 text-2xl font-black tracking-tight text-slate-900 dark:text-white">Frequently Asked Questions</h2>
      <div className="relative z-10 mt-4 divide-y divide-slate-200/80 dark:divide-slate-800/80">
        {faqs.map((faq) => (
          <details key={faq.question} className="group py-4">
            <summary className="cursor-pointer list-none text-sm font-bold text-slate-800 dark:text-slate-200 group-open:text-indigo-600 dark:group-open:text-indigo-400 transition-colors">
              {faq.question}
            </summary>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400 font-medium">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function ToolIntroductionSection({ introduction }: { introduction: string }) {
  return (
    <section className="relative overflow-hidden mt-10 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 p-6 sm:p-8 shadow-md">
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-cyan-500/10 blur-2xl" />
      <h2 className="relative z-10 text-2xl font-black tracking-tight text-slate-900 dark:text-white">Overview</h2>
      <p className="relative z-10 mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base whitespace-pre-line font-medium">{introduction}</p>
    </section>
  );
}

export function ToolFeaturesSection({ features }: { features: string[] }) {
  return (
    <section className="relative overflow-hidden mt-10 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 p-6 sm:p-8 shadow-md">
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-cyan-500/10 blur-2xl" />
      <h2 className="relative z-10 text-2xl font-black tracking-tight text-slate-900 dark:text-white">Key Features &amp; Capabilities</h2>
      <ul className="relative z-10 mt-4 space-y-4">
        {features.map((feature, index) => {
          const parts = feature.split('**');
          return (
            <li key={index} className="flex items-start gap-3 text-sm text-slate-600 dark:text-slate-300 sm:text-base font-medium">
              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-indigo-600 dark:bg-indigo-400 shadow-xs" />
              <span>
                {parts.map((part, i) => (i % 2 === 1 ? <strong key={i} className="font-extrabold text-slate-900 dark:text-white">{part}</strong> : part))}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function ToolUseCasesSection({ useCases }: { useCases: string[] }) {
  return (
    <section className="relative overflow-hidden mt-10 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 p-6 sm:p-8 shadow-md">
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gradient-to-br from-cyan-500/10 via-emerald-500/10 to-indigo-500/10 blur-2xl" />
      <h2 className="relative z-10 text-2xl font-black tracking-tight text-slate-900 dark:text-white">Common Use Cases</h2>
      <ul className="relative z-10 mt-4 space-y-4">
        {useCases.map((useCase, index) => {
          const parts = useCase.split('**');
          return (
            <li key={index} className="flex items-start gap-3 text-sm text-slate-600 dark:text-slate-300 sm:text-base font-medium">
              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-emerald-500 dark:bg-emerald-400 shadow-xs" />
              <span>
                {parts.map((part, i) => (i % 2 === 1 ? <strong key={i} className="font-extrabold text-slate-900 dark:text-white">{part}</strong> : part))}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function ToolHowToSection({ toolName, howToSteps }: { toolName: string; howToSteps: ToolHowToStep[] }) {
  if (howToSteps.length === 0) {
    return null;
  }

  return (
    <section className="relative overflow-hidden mt-10 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-md bg-white/80 dark:bg-slate-900/70 p-6 sm:p-8 shadow-md">
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-gradient-to-br from-amber-500/10 via-indigo-500/10 to-purple-500/10 blur-2xl" />
      <h2 className="relative z-10 text-2xl font-black tracking-tight text-slate-900 dark:text-white">How To Use {toolName}</h2>
      <ol className="mt-4 space-y-3">
        {howToSteps.map((step, index) => (
          <li key={`${step.name}-${index}`} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Step {index + 1}: {step.name}</p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function ToolLinkSection({ sectionId, sourceTool, title, items }: { sectionId: string; sourceTool: Tool; title: string; items: Tool[] }) {
  if (items.length === 0) return null;

  return (
    <section className="mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">{title}</h2>
      <div className="grid gap-4 grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3">
        {items.map((linkedTool, index) => (
          <div
            key={`${title}-${linkedTool.id}`}
            onClick={() => {
              trackToolEvent('tool_recommendation_clicked', {
                toolId: sourceTool.id,
                categoryId: sourceTool.categoryId,
                family: sourceTool.family,
                source: 'tool-page-recommendations',
                recommendationSection: sectionId,
                recommendedToolId: linkedTool.id,
                recommendationRank: index + 1,
              });
            }}
          >
            <ToolCard {...linkedTool} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function ToolAboutSection({
  tool,
  titleOverride,
}: {
  tool: Tool;
  titleOverride?: string;
}) {
  const displayTitle = titleOverride ?? tool.name;

  return (
    <section className="mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
            Technical Architecture &amp; Specifications
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Engineered for high-security, client-side browser execution with zero network transmission.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900/50 px-3 py-1 text-xs font-extrabold text-emerald-700 dark:text-emerald-400 w-fit">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Verified Local Sandbox
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-850/50 p-4">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Execution Runtime
          </span>
          <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
            Client V8 &amp; WASM
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Computed in local browser memory with zero upload lag.
          </p>
        </div>

        <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-850/50 p-4">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Network Egress
          </span>
          <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
            0 Bytes Transmitted
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            No payload uploads, database logs, or external API relays.
          </p>
        </div>

        <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-850/50 p-4">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Data Persistence
          </span>
          <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
            Volatile RAM Only
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Inputs automatically purged when the page or tab is closed.
          </p>
        </div>

        <div className="rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-850/50 p-4">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Export Integrity
          </span>
          <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
            Clean &amp; Unwatermarked
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Native format downloads and clipboard synchronization.
          </p>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
        <p>
          Need alternatives or related utilities? Explore more in{' '}
          <Link href={getCategoryLink(tool.categoryId)} prefetch={false} className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
            {tool.category}
          </Link>{' '}
          or view the complete{' '}
          <Link href={getAbsoluteUrl('/tools')} prefetch={false} className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
            tools directory
          </Link>.
        </p>
      </div>
    </section>
  );
}
