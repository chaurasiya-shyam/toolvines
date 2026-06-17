import type { Tool } from '@/lib/catalog';
import { faqs, getToolLinkingSections, getToolManifest } from '@/lib/catalog';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { buildBreadcrumbSchema, buildToolBreadcrumbs } from '@/lib/breadcrumbs';
import { buildFaqSchema, buildHowToSchema, buildSoftwareApplicationSchema } from '@/lib/seo/schema';
import { ToolPageInteractive } from '@/components/tool-page-interactive';
import { ToolAboutSection, ToolFaqSection, ToolHeroSection, ToolHowToSection, ToolLinkSection } from '@/components/tool-page-sections';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';

export function ToolPageView({ tool, initialWorkflowConfig }: { tool: Tool; initialWorkflowConfig?: ToolAssistantSuggestion | null }) {
  const linkingSections = getToolLinkingSections(tool);
  const manifest = getToolManifest(tool.id);
  const toolPresets = manifest.presets ?? [];
  const assistantConfig = manifest.assistant ?? null;
  const schemaConfig = manifest.schema;
  const faqCount = schemaConfig?.faqCount ?? 4;
  const toolFaqs = (tool.faq && tool.faq.length > 0 ? tool.faq : faqs).slice(0, faqCount);
  const howToSteps = tool.howToSteps ?? [];
  const breadcrumbs = buildToolBreadcrumbs(tool);

  const faqSchema = buildFaqSchema(toolFaqs);
  const breadcrumbSchema = buildBreadcrumbSchema(breadcrumbs);
  const softwareApplicationSchema = buildSoftwareApplicationSchema(tool, manifest);
  const howToSchema = buildHowToSchema(tool, howToSteps);

  return (
    <main data-testid="main-content" className="min-h-screen py-8 sm:py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareApplicationSchema) }} />
      {howToSchema ? <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }} /> : null}

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={breadcrumbs} />
        <ToolPageInteractive
          tool={tool}
          initialWorkflowConfig={initialWorkflowConfig}
          assistantConfig={assistantConfig}
          toolPresets={toolPresets}
        />

        <ToolHeroSection tool={tool} />

        <ToolHowToSection toolName={tool.name} howToSteps={howToSteps} />

        <ToolFaqSection faqs={toolFaqs} />

        {[
          { id: 'related-tools', title: 'Related Tools', items: linkingSections.relatedTools },
          { id: 'similar-tools', title: 'Similar Tools', items: linkingSections.similarTools },
          { id: 'same-category-tools', title: 'Same Category Tools', items: linkingSections.sameCategoryTools },
          { id: 'users-also-use', title: 'Users Also Use', items: linkingSections.usersAlsoUse },
        ].map((section) => (
          <ToolLinkSection
            key={section.id}
            sectionId={section.id}
            sourceTool={tool}
            title={section.title}
            items={section.items}
          />
        ))}

        <ToolAboutSection tool={tool} />
      </div>
    </main>
  );
}
