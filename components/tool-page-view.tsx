'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShieldCheck, Lock, ExternalLink, BookOpen, ArrowRight, ChevronLeft, ChevronRight, Link2 } from 'lucide-react';
import { toolIntentAliases } from '@/lib/catalog/tool-intent-aliases';
import { blogPosts } from '@/lib/blog-posts';
import type { Tool } from '@/lib/catalog';
import { faqs, getToolLinkingSections, getToolManifest } from '@/lib/catalog';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { buildBreadcrumbSchema, buildToolBreadcrumbs } from '@/lib/breadcrumbs';
import { buildFaqSchema, buildHowToSchema, buildSoftwareApplicationSchema, buildWebApplicationSchema } from '@/lib/seo/schema';
import { trackRecentTool } from '@/lib/user/favorites';
import { ToolPageInteractive } from '@/components/tool-page-interactive';
import { ErrorBoundary } from '@/components/error/ErrorBoundary';
import {
  ToolAboutSection,
  ToolFaqSection,
  ToolHeroSection,
  ToolHowToSection,
  ToolLinkSection,
  ToolIntroductionSection,
  ToolFeaturesSection,
  ToolUseCasesSection,
} from '@/components/tool-page-sections';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';
import { generateToolContent, generateIntentContent } from '@/lib/seo/content-generator';
import { CategoryComparisonSection } from '@/components/category-page-sections';
import { compressImageTargetKbs } from '@/lib/seo-routes';

import type { BreadcrumbItem } from '@/lib/breadcrumbs';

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

      // Family/category specific matches
      if (tool.family === 'image' && post.slug === 'optimizing-client-side-image-resizing') {
        score += 15;
      }
      if (tool.family === 'calculator' && post.slug === 'handling-timezone-shifts-in-age-calculators') {
        score += 15;
      }
      if (tool.family === 'developer' && post.slug === 'raycast-tailwind-search-overlay-ux') {
        score += 10;
      }

      // Default boost for general privacy, relevant to all client-side tools
      if (post.slug === 'privacy-first-browser-based-processing') {
        score += 5;
      }

      return { post, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.post)
    .slice(0, 2);
}

function PrivacySecurityBadge({ tool }: { tool: Tool }) {
  const isAiTool = tool.categoryId === 'ai-tools';
  const isTelemetryTool =
    tool.categoryId === 'space-astronomy-tools' ||
    tool.categoryId === 'earth-simulation-tools' ||
    tool.id === 'currency-converter';

  if (isAiTool) {
    return (
      <div className="rounded-2xl border border-violet-100 dark:border-violet-950 bg-gradient-to-br from-violet-50/30 to-white dark:from-violet-950/20 dark:to-slate-900 p-5 shadow-xs">
        <div className="flex items-center gap-2 text-violet-800 dark:text-violet-400">
          <ShieldCheck className="h-5 w-5 text-violet-700 dark:text-violet-500" />
          <h3 className="font-bold text-sm text-violet-950 dark:text-violet-300">Cloud AI Privacy & Transit Security</h3>
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-700 dark:text-slate-300">
          AI prompts are transmitted over encrypted TLS connections to AI inference providers. Your inputs are never stored permanently, logged for profiling, or used to train third-party models.
        </p>
        <div className="mt-4 flex items-center justify-between border-t border-violet-50 dark:border-violet-900/50 pt-3">
          <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-violet-800 dark:text-violet-400">
            <Lock className="h-3 w-3" />
            Encrypted Transit
          </div>
          <Link
            href="/privacy"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300"
          >
            Privacy Policy
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>
    );
  }

  if (isTelemetryTool) {
    return (
      <div className="rounded-2xl border border-sky-100 dark:border-sky-950 bg-gradient-to-br from-sky-50/30 to-white dark:from-sky-950/20 dark:to-slate-900 p-5 shadow-xs">
        <div className="flex items-center gap-2 text-sky-800 dark:text-sky-400">
          <ShieldCheck className="h-5 w-5 text-sky-700 dark:text-sky-500" />
          <h3 className="font-bold text-sm text-sky-950 dark:text-sky-300">Live Telemetry & Public Data</h3>
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-700 dark:text-slate-300">
          This tool queries live open telemetry or exchange rate APIs over secure HTTPS connections. No personal files or sensitive client data are ever transmitted or tracked.
        </p>
        <div className="mt-4 flex items-center justify-between border-t border-sky-50 dark:border-sky-900/50 pt-3">
          <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-sky-800 dark:text-sky-400">
            <Lock className="h-3 w-3" />
            Public Data Feed
          </div>
          <Link
            href="/privacy"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300"
          >
            Privacy Policy
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-teal-100 dark:border-teal-950 bg-gradient-to-br from-teal-50/30 to-white dark:from-teal-950/20 dark:to-slate-900 p-5 shadow-xs">
      <div className="flex items-center gap-2 text-teal-800 dark:text-teal-400">
        <ShieldCheck className="h-5 w-5 text-teal-700 dark:text-teal-500" />
        <h3 className="font-bold text-sm text-teal-950 dark:text-teal-300">100% Local Privacy & Security</h3>
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-700 dark:text-slate-300">
        This tool processes all inputs <strong>locally in your browser</strong>. Your files and data are never uploaded to our servers, keeping them 100% private.
      </p>
      <div className="mt-4 flex items-center justify-between border-t border-teal-50 dark:border-teal-900/50 pt-3">
        <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-teal-800 dark:text-teal-400">
          <Lock className="h-3 w-3" />
          Local Sandbox
        </div>
        <Link
          href="/privacy"
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300"
        >
          Privacy Policy
          <ExternalLink className="h-3 w-3" />
        </Link>
      </div>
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

function AlternateVariationsNav({ toolId, toolName }: { toolId: string; toolName: string }) {
  const [isExpanded, setIsExpanded] = useState(false);

  const aliases = toolIntentAliases.filter((alias) => alias.canonicalToolId === toolId);

  if (aliases.length === 0) return null;

  const displayLimit = isExpanded ? aliases.length : 4;
  const visibleAliases = aliases.slice(0, displayLimit);
  const hasMore = aliases.length > 4;

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
          <Link2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <h3 className="font-bold text-xs text-slate-900 dark:text-slate-100">Popular Variations &amp; Search Intents</h3>
        </div>
        {hasMore && (
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-[11px] font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
          >
            {isExpanded ? 'Show Less' : `+${aliases.length - 4} More`}
          </button>
        )}
      </div>
      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {visibleAliases.map((alias) => (
          <Link
            key={alias.slug}
            href={`/${alias.slug}`}
            className="group flex flex-col rounded-xl border border-slate-100 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-900/50 hover:bg-indigo-50/20 hover:border-indigo-100 dark:hover:bg-slate-800 p-2.5 transition"
          >
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 transition">
              {alias.title}
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
              {alias.description}
            </span>
          </Link>
        ))}
      </div>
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
        routePath: '/compress-jpg-to-20kb',
        label: 'Compress JPG to 20KB',
      };
    }
    if (config.maxKb === 50) {
      return {
        title: 'Compress JPG to 50KB Online',
        routePath: '/compress-jpg-to-50kb',
        label: 'Compress JPG to 50KB',
      };
    }
    if (config.maxKb === 100) {
      return {
        title: 'Compress JPG to 100KB Online',
        routePath: '/compress-jpg-to-100kb',
        label: 'Compress JPG to 100KB',
      };
    }
    if (config.maxKb === 200) {
      return {
        title: 'Compress JPG to 200KB Online',
        routePath: '/compress-jpg-to-200kb',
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
  initialWorkflowConfig,
  titleOverride,
  descriptionOverride,
  routePathOverride,
  breadcrumbsOverride,
  intentKb,
}: {
  tool: Tool;
  initialWorkflowConfig?: ToolAssistantSuggestion | null;
  titleOverride?: string;
  descriptionOverride?: string;
  routePathOverride?: string;
  breadcrumbsOverride?: BreadcrumbItem[];
  /** When set, activates size-aware content generation and the OtherSizes navigation. */
  intentKb?: number;
}) {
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

  useEffect(() => {
    trackRecentTool(tool.id);
  }, [tool.id]);

  // Size-specific pages (compress-image-to/Nkb) get rich intent content;
  // all other pages fall back to the generic tool content generator.
  const intentContent = intentKb != null
    ? generateIntentContent({ targetKb: intentKb })
    : null;
  const generatedContent = generateToolContent(tool);
  const activeContent = intentContent
    ? {
      introduction: intentContent.introduction,
      features: generatedContent.features,
      useCases: intentContent.useCases,
      howToUse: intentContent.howToUse,
      faqs: intentContent.faqs,
    }
    : generatedContent;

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
  const howToSchema = buildHowToSchema(tool, activeContent.howToUse);

  const tutorials = getRelevantTutorials(tool);
  const hasTutorials = tutorials.length > 0;

  return (
    <main data-testid="main-content" className="min-h-screen py-8 sm:py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareApplicationSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webApplicationSchema) }} />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={activeBreadcrumbs} />
        <ToolHeroSection
          tool={tool}
          titleOverride={activeTitle}
          descriptionOverride={activeDescription}
        />

        <div className="mt-6 sm:mt-8 space-y-6 sm:space-y-8">
          <ErrorBoundary toolId={tool.id}>
            <ToolPageInteractive
              tool={tool}
              initialWorkflowConfig={initialWorkflowConfig}
              assistantConfig={assistantConfig}
              toolPresets={toolPresets}
            />
          </ErrorBoundary>

          <ToolIntroductionSection introduction={activeContent.introduction} />
          <ToolFeaturesSection features={activeContent.features} />
          {intentKb != null && <OtherSizesNav currentKb={intentKb} />}
          <ToolUseCasesSection useCases={activeContent.useCases} />
          <ToolHowToSection toolName={tool.name} howToSteps={activeContent.howToUse} />
          <ToolFaqSection faqs={activeContent.faqs} />
          <AlternateVariationsNav toolId={tool.id} toolName={tool.name} />
          <CategoryComparisonSection categoryId={tool.categoryId} />
          {[
            { id: 'related-tools', title: 'Related Tools', items: linkingSections.relatedTools },
            { id: 'similar-tools', title: 'Similar Tools', items: linkingSections.similarTools },
            { id: 'same-category-tools', title: 'Same Category Tools', items: linkingSections.sameCategoryTools },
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

        <div className="mt-10 border-t border-slate-200 dark:border-slate-800 pt-8">
          {hasTutorials ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
              <PrivacySecurityBadge tool={tool} />
              <RelevantTutorials tool={tool} />
            </div>
          ) : (
            <div className="max-w-3xl mx-auto">
              <PrivacySecurityBadge tool={tool} />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
