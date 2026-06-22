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

import type { BreadcrumbItem } from '@/lib/breadcrumbs';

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

        <div className="mt-6 sm:mt-8">
          <ErrorBoundary toolId={tool.id}>
            <ToolPageInteractive
              tool={tool}
              initialWorkflowConfig={initialWorkflowConfig}
              assistantConfig={assistantConfig}
              toolPresets={toolPresets}
            />
          </ErrorBoundary>
        </div>

        <ToolIntroductionSection introduction={generatedContent.introduction} />

        <ToolFeaturesSection features={generatedContent.features} />

        <ToolUseCasesSection useCases={generatedContent.useCases} />

        <ToolHowToSection toolName={tool.name} howToSteps={generatedContent.howToUse} />

        <ToolFaqSection faqs={generatedContent.faqs} />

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
    </main>
  );
}
