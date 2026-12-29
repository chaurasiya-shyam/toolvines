import Link from 'next/link';
import { ShieldCheck, ExternalLink, BookOpen, ArrowRight, ChevronLeft, ChevronRight, Link2 } from 'lucide-react';
import { toolIntentAliases } from '@/lib/catalog/tool-intent-aliases';
import { blogPosts } from '@/lib/blog-posts';
import type { Tool } from '@/lib/catalog';
import { getToolLinkingSections, getToolManifest } from '@/lib/catalog';
import { getDataHandling } from '@/lib/catalog/data-handling';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { buildBreadcrumbSchema, buildToolBreadcrumbs } from '@/lib/breadcrumbs';
import { buildFaqSchema, buildSoftwareApplicationSchema, buildWebApplicationSchema } from '@/lib/seo/schema';
import { RecentToolTracker } from '@/components/tool/RecentToolTracker';
import { ToolSwitcher } from '@/components/tool/ToolSwitcher';
import { ToolPageInteractive } from '@/components/tool-page-interactive';
import { getToolFamilyMenu } from '@/lib/catalog/tool-families';
import { ErrorBoundary } from '@/components/error/ErrorBoundary';
import {
  ToolAboutSection,
  ToolFaqSection,
  ToolHeroSection,
  ToolHowToSection,
  ToolLinkSection,
  ToolIntroductionSection,
  ToolUseCasesSection,
} from '@/components/tool-page-sections';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';
import { generateToolContent, generateIntentContent } from '@/lib/seo/content-generator';
import { CategoryComparisonSection } from '@/components/category-page-sections';
import { AdSlot } from '@/components/ads/AdSlot';
import { ToolEngagementBar } from '@/components/tools/shared/ToolEngagementBar';
import { compressImageTargetKbs } from '@/lib/seo-routes';

import type { BreadcrumbItem } from '@/lib/breadcrumbs';

/** The page text is already in the HTML, so the browser does not need a second copy of it. */
function toBrowserTool(tool: Tool): Tool {
  return { ...tool, fullDescription: '', keywords: [], faq: undefined, howToSteps: undefined };
}

function getRelevantTutorials(tool: Tool) {
  return blogPosts
    .map((post) => {
      let score = 0;
      const lowerTitle = post.title.toLowerCase();
      const lowerExcerpt = post.excerpt.toLowerCase();
      const lowerContent = post.content.toLowerCase();

      // Check keyword intersections
      if (tool.keywords) {
        tool.keywords.forEach((kw) => {
          const kwLower = kw.toLowerCase();
          if (lowerTitle.includes(kwLower)) score += 10;
          if (lowerExcerpt.includes(kwLower)) score += 5;
          if (lowerContent.includes(kwLower)) score += 2;
        });
      }

      // A guide that sends readers to this tool is the best match.
      if (post.content.includes(`/tools/${tool.id}"`)) score += 40;

      return { post, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.post)
    .slice(0, 2);
}

function DataHandlingCard({ tool, hasAssistant }: { tool: Tool; hasAssistant: boolean }) {
  const { title, detail } = getDataHandling(tool);

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-5 w-5 text-teal-700 dark:text-teal-400" />
        <h3 className="font-bold text-sm text-slate-900 dark:text-white">{title}</h3>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-700 dark:text-slate-300">{detail}</p>
      {hasAssistant && (
        <p className="mt-2 text-sm leading-6 text-slate-700 dark:text-slate-300">
          If you use the setup assistant on this page, the request you type there is sent to our AI service.
        </p>
      )}
      <Link
        href="/privacy"
        className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-indigo-700 underline hover:text-indigo-900 dark:text-indigo-300 dark:hover:text-indigo-300"
      >
        Privacy Policy
        <ExternalLink className="h-3 w-3" />
      </Link>
    </div>
  );
}

function RelevantTutorials({ tool }: { tool: Tool }) {
  const tutorials = getRelevantTutorials(tool);

  if (tutorials.length === 0) return null;

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
      <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
        <BookOpen className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
        <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">Helpful Tutorials</h3>
      </div>
      <div className="mt-4 space-y-4">
        {tutorials.map((post) => (
          <Link
            key={post.slug}
            href={`/blog/${post.slug}`}
            className="group block rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-100 hover:bg-indigo-50/20 dark:hover:bg-slate-800 p-3 transition"
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              {post.category}
            </span>
            <h4 className="mt-1 text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 transition">
              {post.title}
            </h4>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-700 dark:text-slate-300 line-clamp-2">
              {post.excerpt}
            </p>
            <div className="mt-2 flex items-center gap-1 text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 group-hover:translate-x-1 transition-transform">
              Read Tutorial
              <ArrowRight className="h-3 w-3" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

/**
 * "Other Sizes" internal linking strip — shown on size-targeted compression pages.
 * Links between /compress-image-to/10kb, /20kb, /30kb … /500kb.
 * Creates a natural topic cluster, distributing authority across the family.
 */
function OtherSizesNav({ currentKb }: { currentKb: number }) {
  // Show a curated subset of sizes around the current one, plus key anchors
  const prioritySizes = [10, 20, 30, 50, 100, 200, 300, 500];
  const allSizes = Array.from(compressImageTargetKbs);
  const nearby = allSizes
    .filter((s) => Math.abs(s - currentKb) <= 150 && s !== currentKb)
    .slice(0, 4);
  const display = Array.from(new Set([...nearby, ...prioritySizes]))
    .filter((s) => s !== currentKb)
    .sort((a, b) => a - b)
    .slice(0, 8);

  if (display.length === 0) return null;

  const prevSize = allSizes.filter((s) => s < currentKb).slice(-1)[0];
  const nextSize = allSizes.find((s) => s > currentKb);

  return (
    <div className="rounded-2xl border border-indigo-100 dark:border-indigo-950/60 bg-gradient-to-br from-indigo-50/40 to-white dark:from-indigo-950/20 dark:to-slate-900 p-5">
      <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400 mb-3">
        Compress to Other Sizes
      </p>
      <div className="flex flex-wrap gap-2">
        {prevSize && (
          <Link
            href={`/compress-image-to/${prevSize}kb`}
            className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-slate-700 transition"
          >
            <ChevronLeft className="h-3 w-3" />
            {prevSize}KB
          </Link>
        )}
        {display.map((size) => (
          <Link
            key={size}
            href={`/compress-image-to/${size}kb`}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:border-indigo-300 hover:text-indigo-700 dark:hover:border-indigo-700 dark:hover:text-indigo-300 transition"
          >
            {size}KB
          </Link>
        ))}
        {nextSize && (
          <Link
            href={`/compress-image-to/${nextSize}kb`}
            className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-slate-700 transition"
          >
            {nextSize}KB
            <ChevronRight className="h-3 w-3" />
          </Link>
        )}
      </div>
    </div>
  );
}

function VariationLink({ alias }: { alias: (typeof toolIntentAliases)[number] }) {
  return (
    <Link
      href={`/${alias.slug}`}
      prefetch={false}
      className="group flex flex-col rounded-xl border border-slate-100 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-900/50 hover:bg-indigo-50/20 hover:border-indigo-100 dark:hover:bg-slate-800 p-2.5 transition"
    >
      <span className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 transition">{alias.title}</span>
      <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">{alias.description}</span>
    </Link>
  );
}

function AlternateVariationsNav({ toolId }: { toolId: string }) {
  const aliases = toolIntentAliases.filter((alias) => alias.canonicalToolId === toolId);
  if (aliases.length === 0) return null;
  const more = aliases.slice(4);

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
      <h2 className="flex items-center gap-2 font-bold text-xs text-slate-900 dark:text-slate-100">
        <Link2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
        Popular ways to use this tool
      </h2>
      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {aliases.slice(0, 4).map((alias) => <VariationLink key={alias.slug} alias={alias} />)}
      </div>
      {more.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300">{more.length} more</summary>
          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {more.map((alias) => <VariationLink key={alias.slug} alias={alias} />)}
          </div>
        </details>
      )}
    </div>
  );
}

function detectIntentRoute(toolId: string, config?: ToolAssistantSuggestion | null) {
  if (toolId === 'temperature-converter') {
    return {
      title: 'Temperature Converter - Celsius, Fahrenheit, Kelvin, Rankine, Reaumur',
      routePath: '/temperature-converter',
      label: 'Temperature Converter',
    };
  }

  if (!config) return null;

  if (toolId === 'image-compressor') {
    if (config.maxKb === 20 && config.width === 300 && config.height === 80) {
      return {
        title: 'Compress Signature to 20KB Online',
        routePath: '/compress-signature-to-20kb',
        label: 'Compress Signature to 20KB',
      };
    }
    if (config.maxKb === 20) {
      return {
        title: 'Compress JPG to 20KB Online',
        routePath: '/compress-jpg-to/20kb',
        label: 'Compress JPG to 20KB',
      };
    }
    if (config.maxKb === 50) {
      return {
        title: 'Compress JPG to 50KB Online',
        routePath: '/compress-jpg-to/50kb',
        label: 'Compress JPG to 50KB',
      };
    }
    if (config.maxKb === 100) {
      return {
        title: 'Compress JPG to 100KB Online',
        routePath: '/compress-jpg-to/100kb',
        label: 'Compress JPG to 100KB',
      };
    }
    if (config.maxKb === 200) {
      return {
        title: 'Compress JPG to 200KB Online',
        routePath: '/compress-jpg-to/200kb',
        label: 'Compress JPG to 200KB',
      };
    }
  }

  if (toolId === 'image-resizer') {
    if (config.width === 213 && config.height === 213) {
      return {
        title: 'Resize PAN Photo Online',
        routePath: '/resize-pan-photo',
        label: 'Resize PAN Photo',
      };
    }
    if (config.width === 300 && config.height === 300) {
      return {
        title: 'Resize Passport Photo Online',
        routePath: '/resize-passport-photo',
        label: 'Resize Passport Photo',
      };
    }
    if (config.width === 300 && config.height === 80) {
      return {
        title: 'Resize Signature for SSC Online',
        routePath: '/resize-signature-for-ssc',
        label: 'Resize Signature for SSC',
      };
    }
    if (config.width === 120 && config.height === 120) {
      return {
        title: 'Resize SSC Photo Online',
        routePath: '/resize-ssc-photo',
        label: 'Resize SSC Photo',
      };
    }
  }

  return null;
}

export function ToolPageView({
  tool,
  preset,
  initialWorkflowConfig,
  titleOverride,
  descriptionOverride,
  routePathOverride,
  breadcrumbsOverride,
  intentKb,
}: {
  tool: Tool;
  /** Starting values for a landing page, as a query string. */
  preset?: string;
  initialWorkflowConfig?: ToolAssistantSuggestion | null;
  titleOverride?: string;
  descriptionOverride?: string;
  routePathOverride?: string;
  breadcrumbsOverride?: BreadcrumbItem[];
  /** When set, activates size-aware content generation and the OtherSizes navigation. */
  intentKb?: number;
}) {
  const familyMenu = getToolFamilyMenu(tool.id);
  const linkingSections = getToolLinkingSections(tool);
  const manifest = getToolManifest(tool.id);
  const isImageOptimizationTool = [
    'image-resizer',
    'image-cropper',
    'universal-image-converter',
    'compress-image-to-target-kb',
  ].includes(tool.id) || tool.id.startsWith('compress-image-to-');

  const toolPresets = isImageOptimizationTool ? (manifest.presets ?? []) : [];
  const assistantConfig = isImageOptimizationTool ? (manifest.assistant ?? null) : null;

  // Size-specific pages (compress-image-to/Nkb) get rich intent content;
  // all other pages fall back to the generic tool content generator.
  const intentContent = intentKb != null
    ? generateIntentContent({ targetKb: intentKb })
    : null;
  const generatedContent = generateToolContent(tool);
  const activeContent = intentContent ?? generatedContent;

  const detected = detectIntentRoute(tool.id, initialWorkflowConfig);
  const activeTitle = titleOverride ?? detected?.title ?? tool.name;
  const activeDescription = descriptionOverride ?? tool.description;
  const activeRoutePath = routePathOverride ?? detected?.routePath ?? `/tools/${tool.id}`;
  const activeBreadcrumbs = breadcrumbsOverride ?? (detected
    ? [
      { label: 'Home', href: '/' },
      { label: 'Categories', href: '/categories' },
      { label: tool.category, href: `/categories/${tool.categoryId}` },
      { label: detected.label },
    ]
    : buildToolBreadcrumbs(tool));

  const faqSchema = buildFaqSchema(activeContent.faqs);
  const breadcrumbSchema = buildBreadcrumbSchema(activeBreadcrumbs, activeRoutePath);
  const softwareApplicationSchema = buildSoftwareApplicationSchema(
    tool,
    manifest,
    activeRoutePath,
    activeTitle
  );
  const webApplicationSchema = buildWebApplicationSchema(
    tool,
    manifest,
    activeRoutePath
  );

  const tutorials = getRelevantTutorials(tool);
  const hasTutorials = tutorials.length > 0;

  return (
    <main data-testid="main-content" data-tv-tool-id={tool.id} className="min-h-screen pb-10 pt-3 sm:pt-5">
      <RecentToolTracker toolId={tool.id} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareApplicationSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webApplicationSchema) }} />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div data-tool-chrome className="mb-2 flex min-h-10 items-center justify-between gap-4 sm:mb-3">
          <div className="hidden min-w-0 md:block">
            <Breadcrumbs items={activeBreadcrumbs} className="" />
          </div>
          {familyMenu ? (
            <ToolSwitcher currentToolId={tool.id} menu={familyMenu} />
          ) : (
            <Link href={`/categories/${tool.categoryId}`} prefetch={false} className="inline-flex min-h-10 items-center gap-1 text-sm font-medium text-slate-600 hover:text-indigo-700 dark:text-slate-400 md:hidden dark:hover:text-indigo-300">
              <ChevronLeft aria-hidden className="h-4 w-4" />
              {tool.category}
            </Link>
          )}
        </div>
        <ToolHeroSection
          tool={tool}
          titleOverride={activeTitle}
          descriptionOverride={activeDescription}
        />

        <div className="mt-3 space-y-6 sm:mt-4 sm:space-y-8">
          <ErrorBoundary toolId={tool.id}>
            <ToolPageInteractive
              tool={toBrowserTool(tool)}
              preset={preset}
              initialWorkflowConfig={initialWorkflowConfig}
              assistantConfig={assistantConfig}
              toolPresets={toolPresets}
            />
          </ErrorBoundary>

          <ToolEngagementBar toolId={tool.id} toolName={activeTitle} />

          <div className="tv-defer-children space-y-6 sm:space-y-8">
          <ToolIntroductionSection introduction={activeContent.introduction} />
          <AdSlot placement="below-tool" />
          {intentKb != null && <OtherSizesNav currentKb={intentKb} />}
          {intentContent && <ToolUseCasesSection useCases={intentContent.useCases} />}
          <ToolHowToSection toolName={tool.name} howToSteps={activeContent.howToUse} />
          <ToolFaqSection faqs={activeContent.faqs} />
          <AlternateVariationsNav toolId={tool.id} />
          <CategoryComparisonSection categoryId={tool.categoryId} />
          <AdSlot placement="footer-banner" />
          {[
            { id: 'related-tools', title: 'Related Tools', items: linkingSections.relatedTools },
            { id: 'users-also-use', title: 'Popular Tools', items: linkingSections.usersAlsoUse },
          ].map((section) => (
            <ToolLinkSection
              key={section.id}
              sectionId={section.id}
              sourceTool={tool}
              title={section.title}
              items={section.items}
            />
          ))}
          <ToolAboutSection tool={tool} titleOverride={activeTitle} />
          </div>
        </div>

        <div className="mt-10 border-t border-slate-200 dark:border-slate-800 pt-8">
          {hasTutorials ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
              <DataHandlingCard tool={tool} hasAssistant={assistantConfig !== null} />
              <RelevantTutorials tool={tool} />
            </div>
          ) : (
            <div className="max-w-3xl mx-auto">
              <DataHandlingCard tool={tool} hasAssistant={assistantConfig !== null} />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
