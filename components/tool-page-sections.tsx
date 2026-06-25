'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronDown, LockKeyhole, ShieldCheck, Sparkles, Star } from 'lucide-react';
import type { FaqItem, Tool, ToolHowToStep } from '@/lib/catalog';
import { trackToolEvent } from '@/lib/analytics/tool-events';
import { BookmarkButton } from '@/components/tool/BookmarkButton';
import { getCategoryLink, getAbsoluteUrl } from '@/lib/site-url';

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
  const [hoverRating, setHoverRating] = useState<number | null>(null);

  const handleStarClick = (clickedRating: number) => {
    const event = new CustomEvent('open-feedback', {
      detail: {
        rating: clickedRating,
        toolId,
        toolName,
      },
    });
    window.dispatchEvent(event);
  };

  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="font-semibold text-slate-700 dark:text-slate-300">Rate this tool:</span>
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => {
          const isFilled = hoverRating !== null ? star <= hoverRating : false;
          return (
            <button
              key={star}
              type="button"
              onClick={() => handleStarClick(star)}
              onMouseEnter={() => setHoverRating(star)}
              onMouseLeave={() => setHoverRating(null)}
              className="group p-0.5 transition-transform hover:scale-125 focus:outline-none"
              title={`Rate ${star} Star${star > 1 ? 's' : ''}`}
            >
              <Star
                className={`h-4.5 w-4.5 transition-colors ${
                  isFilled
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-slate-300 dark:text-slate-600'
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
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

  return (
    <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex-1 min-w-[280px]">
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <p className="inline-flex rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
              {tool.category}
            </p>
            <ToolRatingStars
              toolId={tool.id}
              rating={tool.rating}
              reviews={tool.reviews}
              toolName={displayTitle}
            />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl flex items-center gap-2">
            {displayTitle}
            {tool.beta && (
              <span className="inline-flex items-center rounded-md bg-amber-500/10 text-amber-800 dark:text-amber-400 border border-amber-500/20 px-2 py-0.5 text-xs font-bold uppercase tracking-wider">
                Beta
              </span>
            )}
          </h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-600">{displayDescription}</p>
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
  return (
    <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="text-2xl font-bold text-slate-900">FAQ</h2>
      <div className="mt-4 divide-y divide-slate-200">
        {faqs.map((faq) => (
          <details key={faq.question} className="group py-4">
            <summary className="cursor-pointer list-none text-sm font-semibold text-slate-800 group-open:text-indigo-700">
              {faq.question}
            </summary>
            <p className="mt-2 text-sm leading-6 text-slate-600">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function ToolIntroductionSection({ introduction }: { introduction: string }) {
  return (
    <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="text-2xl font-bold text-slate-900">Overview</h2>
      <p className="mt-4 text-sm leading-7 text-slate-600 sm:text-base whitespace-pre-line">{introduction}</p>
    </section>
  );
}

export function ToolFeaturesSection({ features }: { features: string[] }) {
  return (
    <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="text-2xl font-bold text-slate-900">Key Features & Capabilities</h2>
      <ul className="mt-4 space-y-4">
        {features.map((feature, index) => {
          const parts = feature.split('**');
          return (
            <li key={index} className="flex items-start gap-2 text-sm text-slate-600 sm:text-base">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-600" />
              <span>
                {parts.map((part, i) => (i % 2 === 1 ? <strong key={i} className="font-semibold text-slate-900">{part}</strong> : part))}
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
    <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="text-2xl font-bold text-slate-900">Common Use Cases</h2>
      <ul className="mt-4 space-y-4">
        {useCases.map((useCase, index) => {
          const parts = useCase.split('**');
          return (
            <li key={index} className="flex items-start gap-2 text-sm text-slate-600 sm:text-base">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600" />
              <span>
                {parts.map((part, i) => (i % 2 === 1 ? <strong key={i} className="font-semibold text-slate-900">{part}</strong> : part))}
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
    <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="text-2xl font-bold text-slate-900">How To Use {toolName}</h2>
      <ol className="mt-4 space-y-3">
        {howToSteps.map((step, index) => (
          <li key={`${step.name}-${index}`} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-900">Step {index + 1}: {step.name}</p>
            <p className="mt-1 text-sm text-slate-600">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function ToolLinkSection({ sectionId, sourceTool, title, items }: { sectionId: string; sourceTool: Tool; title: string; items: Tool[] }) {
  return (
    <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {items.length === 0 ? <p className="text-sm text-slate-600">No additional tools found yet.</p> : null}
        {items.map((linkedTool, index) => (
          <Link
            key={`${title}-${linkedTool.id}`}
            href={`/tools/${linkedTool.id}`}
            className="rounded-xl border border-slate-200 bg-slate-50 p-4 transition-colors hover:border-indigo-200 hover:bg-indigo-50"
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
            <p className="text-2xl" aria-hidden>{linkedTool.icon}</p>
            <p className="mt-2 font-semibold text-slate-900">{linkedTool.name}</p>
            <p className="mt-1 text-sm text-slate-600">{linkedTool.description}</p>
          </Link>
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
    <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="text-2xl font-bold text-slate-900">About this tool</h2>
      <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">{seoParagraph(tool, titleOverride)}</p>
      <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
        Looking for alternatives? Explore more in{' '}
        <Link href={getCategoryLink(tool.categoryId)} className="font-semibold text-indigo-600 hover:text-indigo-700">
          {tool.category}
        </Link>{' '}
        or browse the complete{' '}
        <Link href={getAbsoluteUrl('/tools')} className="font-semibold text-indigo-600 hover:text-indigo-700">
          tools directory
        </Link>
        .
      </p>
    </section>
  );
}
