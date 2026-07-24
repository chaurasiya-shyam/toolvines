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

function seoParagraph(tool: Tool, titleOverride?: string) {
  const displayTitle = titleOverride ?? tool.name;
  return `${displayTitle} on ToolVines is built for direct, browser-based workflows. Open the page, use the interface immediately, and export your output with minimal friction. This tool belongs to ${tool.category} and is designed with responsive controls, clear accessibility labels, and practical defaults for daily use.`;
}

export function ToolRatingStars({
  toolId,
  rating,
  reviews,
  toolName,
}: {
  toolId: string;
  rating?: number;
  reviews?: number;
  toolName: string;
}) {
  return null;
}

function getCategoryTokenKey(catId: string): string {
  const map: Record<string, string> = {
    'pdf-tools': 'pdf',
    'image-tools': 'image',
    'ai-tools': 'ai',
    'video-tools': 'video',
    calculators: 'calc',
    'developer-tools': 'dev',
    'document-tools': 'doc',
    'design-studio': 'design',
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
    <section className="mt-4 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs">
      {/* Category Accent Top Stripe */}
      <div
        className="h-[3px] w-full -mt-4 sm:-mt-5 mb-4 shrink-0"
        style={{ background: `var(--cat-${catKey})` }}
      />

      {/* Breadcrumb navigation */}
      <div className="mb-3 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium" role="presentation">
        <Link href="/" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
          Home
        </Link>
        <span>/</span>
        <Link href={getCategoryLink(tool.categoryId)} className="inline-flex items-center gap-1 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
          <CategoryIcon categoryId={tool.categoryId} size="xs" />
          {tool.category}
        </Link>
        <span>/</span>
        <span className="text-slate-900 dark:text-slate-200 font-bold">{displayTitle}</span>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex-1 min-w-[280px]">
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <ToolRatingStars
              toolId={tool.id}
              rating={tool.rating}
              reviews={tool.reviews}
              toolName={displayTitle}
            />
          </div>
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
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-300">
              🔒 100% Private (No Uploads)
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
              ✓ 100% Free Forever
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:text-indigo-400">
              ⚡ Native WASM Speed
            </span>
          </div>
        </div>
        <div className="shrink-0">
          <BookmarkButton toolId={tool.id} />
        </div>
      </div>

      <details className="group mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-slate-800">
          About this tool
          <ChevronDown className="h-4 w-4 text-slate-500 transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-3">
          <p className="max-w-3xl text-sm leading-7 text-slate-600 sm:text-base">{tool.fullDescription}</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-slate-700">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              Browser-based workflow
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-slate-700">
              <ShieldCheck className="h-4 w-4 text-teal-600" />
              Clear, practical controls
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold text-slate-700">
              <LockKeyhole className="h-4 w-4 text-cyan-600" />
              No sign-up required
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">Designed for direct use without extra steps or inflated trust claims.</p>
        </div>
      </details>
    </section>
  );
}

export function ToolFaqSection({ faqs }: { faqs: FaqItem[] }) {
  if (!faqs || faqs.length === 0) return null;

  return (
    <section className="mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">FAQ</h2>
      <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
        {faqs.map((faq) => (
          <details key={faq.question} className="group py-4">
            <summary className="cursor-pointer list-none text-sm font-semibold text-slate-800 dark:text-slate-200 group-open:text-indigo-600 dark:group-open:text-indigo-400">
              {faq.question}
            </summary>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function ToolIntroductionSection({ introduction }: { introduction: string }) {
  return (
    <section className="mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Overview</h2>
      <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-400 sm:text-base whitespace-pre-line font-medium">{introduction}</p>
    </section>
  );
}

export function ToolFeaturesSection({ features }: { features: string[] }) {
  return (
    <section className="mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Key Features & Capabilities</h2>
      <ul className="mt-4 space-y-4">
        {features.map((feature, index) => {
          const parts = feature.split('**');
          return (
            <li key={index} className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-400 sm:text-base">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600 dark:bg-indigo-400" />
              <span>
                {parts.map((part, i) => (i % 2 === 1 ? <strong key={i} className="font-semibold text-slate-900 dark:text-white">{part}</strong> : part))}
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
    <section className="mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Common Use Cases</h2>
      <ul className="mt-4 space-y-4">
        {useCases.map((useCase, index) => {
          const parts = useCase.split('**');
          return (
            <li key={index} className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-400 sm:text-base">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600 dark:bg-teal-400" />
              <span>
                {parts.map((part, i) => (i % 2 === 1 ? <strong key={i} className="font-semibold text-slate-900 dark:text-white">{part}</strong> : part))}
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
    <section className="mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">How To Use {toolName}</h2>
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
  return (
    <section className="mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">About this tool</h2>
      <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-400 sm:text-base font-medium">{seoParagraph(tool, titleOverride)}</p>
      <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-400 sm:text-base">
        Looking for alternatives? Explore more in{' '}
        <Link href={getCategoryLink(tool.categoryId)} className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
          {tool.category}
        </Link>{' '}
        or browse the complete{' '}
        <Link href={getAbsoluteUrl('/tools')} className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
          tools directory
        </Link>
        .
      </p>
    </section>
  );
}
