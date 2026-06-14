'use client';

import Link from 'next/link';
import { LockKeyhole, ShieldCheck, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Tool } from '@/lib/mock-data';
import { faqs, getRelatedTools } from '@/lib/mock-data';
import { ToolInterface } from '@/components/tool-interface';
import { AIRequirementAssistant } from '@/components/tools/shared/AIRequirementAssistant';
import { PresetBar } from '@/components/tools/shared/PresetBar';
import { ResultsSummaryCard } from '@/components/tools/shared/ResultsSummaryCard';
import type { ToolAssistantSuggestion, ToolPreset, ToolResultSummary } from '@/lib/tool-types';
import { getAssistantConfigForTool } from '@/lib/ai-assistant-policy';

const SITE_URL = 'https://toolvines.com';

function seoParagraph(tool: Tool) {
  return `${tool.name} on ToolVines is built for direct, browser-based workflows. Open the page, use the interface immediately, and export your output with minimal friction. This tool belongs to ${tool.category} and is designed with responsive controls, clear accessibility labels, and practical defaults for daily use.`;
}

function presetsByTool(tool: Tool): ToolPreset[] {
  if (tool.family !== 'image') {
    return [];
  }

  return [
    { id: 'ssc', label: 'SSC', description: '120x120 JPG under 50KB', suggestion: { width: 120, height: 120, maxKb: 50, format: 'jpeg' } },
    { id: 'rrb', label: 'RRB', description: '100x120 JPG under 35KB', suggestion: { width: 100, height: 120, maxKb: 35, format: 'jpeg' } },
    { id: 'cuet', label: 'CUET', description: '200x230 JPG under 100KB', suggestion: { width: 200, height: 230, maxKb: 100, format: 'jpeg' } },
    { id: 'up-scholarship', label: 'UP Scholarship', description: '150x175 JPG under 50KB', suggestion: { width: 150, height: 175, maxKb: 50, format: 'jpeg' } },
    { id: 'passport', label: 'Passport', description: '300x300 JPEG with balanced quality', suggestion: { width: 300, height: 300, format: 'jpeg', quality: 80 } },
    { id: 'pan', label: 'PAN', description: '213x213 JPEG under 30KB', suggestion: { width: 213, height: 213, maxKb: 30, format: 'jpeg' } },
    { id: 'gov-exam', label: 'Government Exam', description: '200x230 JPEG under 50KB', suggestion: { width: 200, height: 230, maxKb: 50, format: 'jpeg' } },
  ];
}

export function ToolPageView({ tool, initialWorkflowConfig }: { tool: Tool; initialWorkflowConfig?: ToolAssistantSuggestion | null }) {
  const relatedTools = getRelatedTools(tool, 3);
  const [workflowConfig, setWorkflowConfig] = useState<ToolAssistantSuggestion | null>(null);
  const [selectedPreset, setSelectedPreset] = useState<ToolPreset | null>(null);
  const [resultSummary, setResultSummary] = useState<ToolResultSummary | null>(null);

  const toolPresets = useMemo(() => presetsByTool(tool), [tool]);
  const activeWorkflowConfig = workflowConfig ?? initialWorkflowConfig ?? null;
  const assistantConfig = useMemo(() => getAssistantConfigForTool(tool), [tool]);
  const showAssistant = Boolean(assistantConfig);
  const showPresets = toolPresets.length > 0;

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.slice(0, 4).map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: `${SITE_URL}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Categories',
        item: `${SITE_URL}/categories`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: tool.category,
        item: `${SITE_URL}/categories/${tool.categoryId}`,
      },
      {
        '@type': 'ListItem',
        position: 4,
        name: tool.name,
        item: `${SITE_URL}/tools/${tool.id}`,
      },
    ],
  };

  const softwareApplicationSchema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: tool.name,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    url: `${SITE_URL}/tools/${tool.id}`,
    description: tool.description,
  };

  return (
    <main className="min-h-screen py-8 sm:py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareApplicationSchema) }} />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav className="mb-5 text-sm text-slate-500" aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-2 wrap-break-word">
            <li><Link href="/" className="hover:text-indigo-600">Home</Link></li>
            <li>/</li>
            <li><Link href="/categories" className="hover:text-indigo-600">Categories</Link></li>
            <li>/</li>
            <li><Link href={`/categories/${tool.categoryId}`} className="hover:text-indigo-600">{tool.category}</Link></li>
            <li>/</li>
            <li className="min-w-0 text-slate-700 wrap-break-word">{tool.name}</li>
          </ol>
        </nav>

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

        <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.65fr)] lg:items-start">
          <section>
            <h2 className="mb-3 text-2xl font-bold text-slate-900">Tool Interface</h2>
            <ToolInterface
              tool={tool}
              workflowConfig={activeWorkflowConfig}
              onResultChange={setResultSummary}
            />
          </section>

          <aside className="space-y-5 lg:sticky lg:top-24" aria-label="Tool guidance and results">
            {showAssistant && assistantConfig ? (
              <AIRequirementAssistant
                title={assistantConfig.title}
                badgeText={assistantConfig.badgeText}
                description={assistantConfig.description}
                placeholder={assistantConfig.placeholder}
                hints={assistantConfig.hints}
                ctaLabel={assistantConfig.ctaLabel}
                onApply={(suggestion) => {
                  setWorkflowConfig(suggestion);
                  setSelectedPreset(null);
                }}
              />
            ) : null}

            {showPresets ? (
              <PresetBar
                presets={toolPresets}
                activePresetId={selectedPreset?.id}
                onSelect={(preset) => {
                  setSelectedPreset(preset);
                  setWorkflowConfig(preset.suggestion);
                }}
              />
            ) : null}

            <ResultsSummaryCard result={resultSummary} />
          </aside>
        </div>

        <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-2xl font-bold text-slate-900">FAQ</h2>
          <div className="mt-4 divide-y divide-slate-200">
            {faqs.slice(0, 4).map((faq) => (
              <details key={faq.question} className="group py-4">
                <summary className="cursor-pointer list-none text-sm font-semibold text-slate-800 group-open:text-indigo-700">
                  {faq.question}
                </summary>
                <p className="mt-2 text-sm leading-6 text-slate-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-2xl font-bold text-slate-900">Related Tools</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {relatedTools.map((relatedTool) => {
              if (relatedTool.available === false) {
                return (
                  <div key={relatedTool.id} className="cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 p-4 opacity-85">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-2xl" aria-hidden>{relatedTool.icon}</p>
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">Coming Soon</span>
                    </div>
                    <p className="mt-2 font-semibold text-slate-800">{relatedTool.name}</p>
                    <p className="mt-1 text-sm text-slate-600">{relatedTool.description}</p>
                  </div>
                );
              }

              return (
                <Link
                  key={relatedTool.id}
                  href={`/tools/${relatedTool.id}`}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4 transition-colors hover:border-indigo-200 hover:bg-indigo-50"
                >
                  <p className="text-2xl" aria-hidden>{relatedTool.icon}</p>
                  <p className="mt-2 font-semibold text-slate-900">{relatedTool.name}</p>
                  <p className="mt-1 text-sm text-slate-600">{relatedTool.description}</p>
                </Link>
              );
            })}
          </div>
        </section>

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
      </div>
    </main>
  );
}
