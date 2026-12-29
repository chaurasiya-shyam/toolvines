import Link from 'next/link';
import { LockKeyhole, ShieldCheck } from 'lucide-react';
import type { FaqItem, Tool, ToolHowToStep } from '@/lib/catalog';
import { RecommendationTracker } from '@/components/tool/RecommendationTracker';
import { getDataHandling, type DataHandlingKind } from '@/lib/catalog/data-handling';
import { toLightTool, type LightTool } from '@/lib/catalog/light-tool';
import { BookmarkButton } from '@/components/tool/BookmarkButton';
import { getCategoryLink, getAbsoluteUrl } from '@/lib/site-url';
import { ToolCard } from '@/components/tool-card';

function getCategoryTokenKey(catId: string): string {
  const map: Record<string, string> = {
    'pdf-tools': 'pdf',
    'image-tools': 'image',
    'ai-tools': 'ai',
    calculators: 'calc',
    'developer-tools': 'dev',
    'document-tools': 'doc',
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

/** Must match lib/catalog/data-handling.ts: only local tools may promise that nothing leaves the device. */
const TRUST_LINE: Record<DataHandlingKind, string> = {
  local: 'Your files stay on your device',
  network: 'Uses online data',
  'optional-ai': 'Private unless you use AI',
  ai: 'Your text is sent to our AI server',
};

function trustLine(tool: Tool, kind: DataHandlingKind): string {
  const takesFiles = (tool.categoryId === 'image-tools' || tool.categoryId === 'pdf-tools') && !/generator|picker/.test(tool.id);
  if (kind !== 'local' || takesFiles) return TRUST_LINE[kind];
  return tool.categoryId === 'explainers' ? 'Nothing to upload' : 'What you enter stays on your device';
}

/** Kept short on purpose: the tool itself has to be visible without scrolling, on a phone too. */
export function ToolHeroSection({
  tool,
  titleOverride,
  descriptionOverride,
}: {
  tool: Tool;
  titleOverride?: string;
  descriptionOverride?: string;
}) {
  const { kind, short } = getDataHandling(tool);
  const TrustIcon = kind === 'local' || short ? LockKeyhole : ShieldCheck;

  return (
    <header data-tool-chrome data-category-token={getCategoryTokenKey(tool.categoryId)}>
      <div className="flex items-start justify-between gap-3">
        <h1 className="min-w-0 text-[22px] font-bold leading-7 tracking-[-0.02em] text-slate-900 dark:text-white sm:text-[28px] sm:leading-9">
          {titleOverride ?? tool.name}
          {tool.beta && (
            <span className="ml-2 inline-flex items-center rounded-md border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 align-middle text-xs font-semibold tracking-normal text-amber-800 dark:text-amber-400">
              Beta
            </span>
          )}
        </h1>
        <BookmarkButton toolId={tool.id} />
      </div>
      <p className="mt-1 line-clamp-2 max-w-4xl text-sm leading-5 text-slate-600 dark:text-slate-400 sm:text-[15px] sm:leading-6">
        {descriptionOverride ?? tool.description}
      </p>
      <p className="mt-1.5 flex items-center gap-1.5 text-[13px] font-medium text-slate-600 dark:text-slate-400">
        <TrustIcon aria-hidden className="h-3.5 w-3.5 shrink-0 text-indigo-700 dark:text-indigo-400" />
        <span className="min-w-0">{short ?? trustLine(tool, kind)} · Free, no sign-up</span>
      </p>
    </header>
  );
}

export function ToolFaqSection({ faqs }: { faqs: FaqItem[] }) {
  if (!faqs || faqs.length === 0) return null;

  return (
    <section className="relative overflow-hidden mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
      <h2 className="relative z-10 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Frequently Asked Questions</h2>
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
    <section className="relative overflow-hidden mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
      <h2 className="relative z-10 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Overview</h2>
      <p className="relative z-10 mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300 sm:text-base whitespace-pre-line font-medium">{introduction}</p>
    </section>
  );
}

export function ToolUseCasesSection({ useCases }: { useCases: string[] }) {
  return (
    <section className="relative overflow-hidden mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
      <h2 className="relative z-10 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Common Use Cases</h2>
      <ul className="relative z-10 mt-4 space-y-4">
        {useCases.map((useCase, index) => {
          const parts = useCase.split('**');
          return (
            <li key={index} className="flex items-start gap-3 text-sm text-slate-600 dark:text-slate-300 sm:text-base font-medium">
              <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-emerald-500 dark:bg-emerald-400 shadow-xs" />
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
    <section className="relative overflow-hidden mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
      <h2 className="relative z-10 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">How To Use {toolName}</h2>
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

export function ToolLinkSection({ sectionId, sourceTool, title, items }: { sectionId: string; sourceTool: Tool; title: string; items: LightTool[] }) {
  if (items.length === 0) return null;

  return (
    <section className="mt-10 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4">{title}</h2>
      <div className="grid gap-4 grid-cols-1 min-[480px]:grid-cols-2 md:grid-cols-3">
        {items.map((linkedTool, index) => (
          <RecommendationTracker
            key={linkedTool.id}
            details={{
              toolId: sourceTool.id,
              categoryId: sourceTool.categoryId,
              family: sourceTool.family,
              source: 'tool-page-recommendations',
              recommendationSection: sectionId,
              recommendedToolId: linkedTool.id,
              recommendationRank: index + 1,
            }}
          >
            <ToolCard {...toLightTool(linkedTool)} />
          </RecommendationTracker>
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
      <h2 className="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">Tools related to {displayTitle}</h2>

      <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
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
