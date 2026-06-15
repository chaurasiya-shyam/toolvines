'use client';

import Link from 'next/link';
import { LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react';
import type { FaqItem, Tool, ToolHowToStep } from '@/lib/catalog';
import { trackToolEvent } from '@/lib/analytics/tool-events';

function seoParagraph(tool: Tool) {
  return `${tool.name} on ToolVines is built for direct, browser-based workflows. Open the page, use the interface immediately, and export your output with minimal friction. This tool belongs to ${tool.category} and is designed with responsive controls, clear accessibility labels, and practical defaults for daily use.`;
}

export function ToolHeroSection({ tool }: { tool: Tool }) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="mb-3 inline-flex rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
            {tool.category}
          </p>
          <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">{tool.name}</h1>
          <p className="mt-3 max-w-3xl wrap-break-word text-sm leading-7 text-slate-600 sm:text-base">{tool.fullDescription}</p>
        </div>
        <div className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:w-auto">
          <div className="space-y-2 text-sm font-semibold text-slate-700">
            <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              Browser-based workflow
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2">
              <ShieldCheck className="h-4 w-4 text-teal-600" />
              Clear, practical controls
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2">
              <LockKeyhole className="h-4 w-4 text-cyan-600" />
              No sign-up required
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">Designed for direct use without extra steps or inflated trust claims.</p>
        </div>
      </div>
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

export function ToolAboutSection({ tool }: { tool: Tool }) {
  return (
    <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
      <h2 className="text-2xl font-bold text-slate-900">About this tool</h2>
      <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">{seoParagraph(tool)}</p>
      <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
        Looking for alternatives? Explore more in{' '}
        <Link href={`/categories/${tool.categoryId}`} className="font-semibold text-indigo-600 hover:text-indigo-700">
          {tool.category}
        </Link>{' '}
        or browse the complete{' '}
        <Link href="/tools" className="font-semibold text-indigo-600 hover:text-indigo-700">
          tools directory
        </Link>
        .
      </p>
    </section>
  );
}
