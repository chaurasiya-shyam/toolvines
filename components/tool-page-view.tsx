import Link from 'next/link';
import { ShieldCheck, Lock, ExternalLink, BookOpen, ArrowRight } from 'lucide-react';
import { blogPosts } from '@/lib/blog-posts';
import type { Tool } from '@/lib/catalog';
import { faqs, getToolLinkingSections, getToolManifest } from '@/lib/catalog';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { buildBreadcrumbSchema, buildToolBreadcrumbs } from '@/lib/breadcrumbs';
import { buildFaqSchema, buildHowToSchema, buildSoftwareApplicationSchema } from '@/lib/seo/schema';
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
import { generateToolContent } from '@/lib/seo/content-generator';
import { CategoryComparisonSection } from '@/components/category-page-sections';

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

function PrivacySecurityBadge() {
  return (
    <div className="rounded-2xl border border-teal-100 dark:border-teal-950 bg-gradient-to-br from-teal-50/30 to-white dark:from-teal-950/20 dark:to-slate-900 p-5 shadow-xs">
      <div className="flex items-center gap-2 text-teal-800 dark:text-teal-400">
        <ShieldCheck className="h-5 w-5 text-teal-700 dark:text-teal-500" />
        <h3 className="font-bold text-sm text-teal-950 dark:text-teal-300">Privacy & Security</h3>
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
}: {
  tool: Tool;
  initialWorkflowConfig?: ToolAssistantSuggestion | null;
  titleOverride?: string;
  descriptionOverride?: string;
  routePathOverride?: string;
  breadcrumbsOverride?: BreadcrumbItem[];
}) {
  const linkingSections = getToolLinkingSections(tool);
  const manifest = getToolManifest(tool.id);
  const toolPresets = manifest.presets ?? [];
  const assistantConfig = manifest.assistant ?? null;
  
  const generatedContent = generateToolContent(tool);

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

  const faqSchema = buildFaqSchema(generatedContent.faqs);
  const breadcrumbSchema = buildBreadcrumbSchema(activeBreadcrumbs, activeRoutePath);
  const softwareApplicationSchema = buildSoftwareApplicationSchema(
    tool,
    manifest,
    activeRoutePath,
    activeTitle
  );
  const howToSchema = buildHowToSchema(tool, generatedContent.howToUse);

  const isDesignStudio = tool.categoryId === 'design-studio';
  const tutorials = getRelevantTutorials(tool);
  const hasTutorials = tutorials.length > 0;

  return (
    <main data-testid="main-content" className="min-h-screen py-8 sm:py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareApplicationSchema) }} />
      {howToSchema ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }} /> : null}

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={activeBreadcrumbs} />
        <ToolHeroSection
          tool={tool}
          titleOverride={activeTitle}
          descriptionOverride={activeDescription}
        />

        {isDesignStudio ? (
          <div className="mt-6 sm:mt-8 space-y-8">
            <ErrorBoundary toolId={tool.id}>
              <ToolPageInteractive
                tool={tool}
                initialWorkflowConfig={initialWorkflowConfig}
                assistantConfig={assistantConfig}
                toolPresets={toolPresets}
              />
            </ErrorBoundary>

            <div className="space-y-6 sm:space-y-8 pt-4">
              <ToolIntroductionSection introduction={generatedContent.introduction} />
              <ToolFeaturesSection features={generatedContent.features} />
              <ToolUseCasesSection useCases={generatedContent.useCases} />
              <ToolHowToSection toolName={tool.name} howToSteps={generatedContent.howToUse} />
              <ToolFaqSection faqs={generatedContent.faqs} />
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
          </div>
        ) : (
          <div className="mt-6 sm:mt-8 space-y-6 sm:space-y-8">
            <ErrorBoundary toolId={tool.id}>
              <ToolPageInteractive
                tool={tool}
                initialWorkflowConfig={initialWorkflowConfig}
                assistantConfig={assistantConfig}
                toolPresets={toolPresets}
              />
            </ErrorBoundary>

            <ToolIntroductionSection introduction={generatedContent.introduction} />
            <ToolFeaturesSection features={generatedContent.features} />
            <ToolUseCasesSection useCases={generatedContent.useCases} />
            <ToolHowToSection toolName={tool.name} howToSteps={generatedContent.howToUse} />
            <ToolFaqSection faqs={generatedContent.faqs} />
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
        )}

        <div className="mt-10 border-t border-slate-200 dark:border-slate-800 pt-8">
          {hasTutorials ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
              <PrivacySecurityBadge />
              <RelevantTutorials tool={tool} />
            </div>
          ) : (
            <div className="max-w-3xl mx-auto">
              <PrivacySecurityBadge />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
