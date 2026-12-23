import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { isToolAccessible } from '@/lib/catalog/availability';
import { getToolById, tools, categories } from '@/lib/catalog';
import { getImageConverterAliasConfig, imageConverterAliasSlugs } from '@/lib/catalog/image-converter-aliases';
import { getToolIntentAlias, toolIntentAliasSlugs } from '@/lib/catalog/tool-intent-aliases';
import { buildIntentRouteMetadata, buildCategoryMetadata, buildNotFoundMetadata } from '@/lib/seo/metadata';
import { ToolPageView } from '@/components/tool-page-view';
import { getWorkflowConfigFromSearchParams } from '@/lib/workflow-query';

interface TopLevelToolPageProps {
  params: Promise<{ toolId: string }>;
}

// Allow unknown slugs to be resolved on-demand (aliases, intent slugs) and cached statically via ISR.
// Core tool/category/image-alias pages are pre-rendered via generateStaticParams below.
export const dynamicParams = false;
export const revalidate = 86400;

export async function generateMetadata({ params }: TopLevelToolPageProps): Promise<Metadata> {
  const { toolId } = await params;
  const tool = getToolById(toolId);

  if (isToolAccessible(tool)) {
    return buildIntentRouteMetadata({
      title: tool.name,
      description: tool.description,
      routePath: `/${tool.id}`,
      canonicalPath: `/tools/${tool.id}`,
    });
  }

  const category = categories.find((c) => c.id === toolId);
  if (category) {
    return buildCategoryMetadata(category, category.description);
  }

  const alias = getImageConverterAliasConfig(toolId);
  if (alias) {
    const sourceLabel = alias.sourceToken.toUpperCase();
    const targetLabel = alias.targetToken.toUpperCase();

    return buildIntentRouteMetadata({
      title: `Convert ${sourceLabel} to ${targetLabel} Online`,
      description: `Open Universal Image Converter with ${sourceLabel} to ${targetLabel} conversion preselected and process files in batch.`,
      routePath: `/${toolId}`,
      canonicalPath: `/${toolId}`,
    });
  }

  const toolAlias = getToolIntentAlias(toolId);
  if (toolAlias) {
    return buildIntentRouteMetadata({
      title: toolAlias.title,
      description: toolAlias.description,
      routePath: `/${toolId}`,
      canonicalPath: `/${toolId}`,
    });
  }

  return buildNotFoundMetadata('Tool Not Found', 'The requested route is unavailable on ToolVines.');
}

export default async function TopLevelToolPage({ params }: TopLevelToolPageProps) {
  const { toolId } = await params;
  const tool = getToolById(toolId);

  if (isToolAccessible(tool)) {
    permanentRedirect(`/tools/${tool.id}`);
  }

  const category = categories.find((c) => c.id === toolId);
  if (category) {
    permanentRedirect(`/categories/${category.id}`);
  }

  const alias = getImageConverterAliasConfig(toolId);
  if (alias) {
    const query = new URLSearchParams();
    query.set('format', alias.targetFormat === 'jpeg' ? 'jpeg' : alias.targetFormat);
    query.set('from', alias.sourceFormat);
    query.set('intent', `${alias.sourceToken}-to-${alias.targetToken}`);

    const aliasTool = getToolById('universal-image-converter');
    if (!aliasTool) {
      notFound();
    }

    const initialWorkflowConfig = getWorkflowConfigFromSearchParams(
      aliasTool,
      Object.fromEntries(query.entries())
    );

    const sourceLabel = alias.sourceToken.toUpperCase();
    const targetLabel = alias.targetToken.toUpperCase();

    return (
      <ToolPageView
        tool={aliasTool}
        initialWorkflowConfig={initialWorkflowConfig}
        titleOverride={`Convert ${sourceLabel} to ${targetLabel} Online`}
        descriptionOverride={`Open Universal Image Converter with ${sourceLabel} to ${targetLabel} conversion preselected and process files in batch.`}
        routePathOverride={`/${toolId}`}
        breadcrumbsOverride={[
          { label: 'Home', href: '/' },
          { label: 'Categories', href: '/categories' },
          { label: aliasTool.category, href: `/categories/${aliasTool.categoryId}` },
          { label: aliasTool.name, href: `/tools/${aliasTool.id}` },
          { label: `Convert ${sourceLabel} to ${targetLabel}` },
        ]}
      />
    );
  }

  const toolAlias = getToolIntentAlias(toolId);
  if (!toolAlias) {
    notFound();
  }

  const query = new URLSearchParams(toolAlias.query);
  query.set('intent', toolAlias.slug);

  const aliasTool = getToolById(toolAlias.canonicalToolId);
  if (!aliasTool) {
    notFound();
  }

  const initialWorkflowConfig = getWorkflowConfigFromSearchParams(
    aliasTool,
    Object.fromEntries(query.entries())
  );

  return (
    <ToolPageView
      tool={aliasTool}
      preset={new URLSearchParams(toolAlias.query).toString()}
      initialWorkflowConfig={initialWorkflowConfig}
      titleOverride={toolAlias.title}
      descriptionOverride={toolAlias.description}
      routePathOverride={`/${toolId}`}
      breadcrumbsOverride={[
        { label: 'Home', href: '/' },
        { label: 'Categories', href: '/categories' },
        { label: aliasTool.category, href: `/categories/${aliasTool.categoryId}` },
        { label: aliasTool.name, href: `/tools/${aliasTool.id}` },
        { label: toolAlias.title },
      ]}
    />
  );
}

export function generateStaticParams() {
  const seen = new Set<string>();
  const params: { toolId: string }[] = [];

  for (const toolId of [
    ...tools.filter((tool) => tool.available !== false && tool.hidden !== true).map((tool) => tool.id),
    ...categories.map((c) => c.id),
    ...imageConverterAliasSlugs,
    ...toolIntentAliasSlugs,
  ]) {
    if (!seen.has(toolId)) {
      seen.add(toolId);
      params.push({ toolId });
    }
  }

  return params;
}
