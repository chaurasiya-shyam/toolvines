import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { isToolAccessible } from '@/lib/catalog/availability';
import { getToolById, tools, categories } from '@/lib/catalog';
import { getImageConverterAliasConfig, imageConverterAliasSlugs } from '@/lib/catalog/image-converter-aliases';
import { getToolIntentAlias } from '@/lib/catalog/tool-intent-aliases';
import { buildIntentRouteMetadata, buildNotFoundMetadata, buildCategoryMetadata } from '@/lib/seo/metadata';
import { ToolPageView } from '@/components/tool-page-view';
import { getWorkflowConfigFromSearchParams } from '@/lib/workflow-query';

interface TopLevelToolPageProps {
  params: Promise<{ toolId: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

// Allow unknown slugs to be resolved on-demand (aliases, intent slugs)
// Only real tool/category pages are pre-rendered via generateStaticParams below
export const dynamicParams = true;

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
      canonicalPath: '/tools/universal-image-converter',
    });
  }

  const toolAlias = getToolIntentAlias(toolId);
  if (toolAlias) {
    return buildIntentRouteMetadata({
      title: toolAlias.title,
      description: toolAlias.description,
      routePath: `/${toolId}`,
      canonicalPath: `/tools/${toolAlias.canonicalToolId}`,
    });
  }

  return buildNotFoundMetadata('Tool Not Found', 'The requested route is unavailable on ToolVines.');
}

function toQueryString(searchParams?: Record<string, string | string[] | undefined>) {
  if (!searchParams) {
    return '';
  }

  const nextQuery = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (!value) {
      continue;
    }

    if (Array.isArray(value)) {
      value.forEach((entry) => nextQuery.append(key, entry));
      continue;
    }

    nextQuery.append(key, value);
  }

  const queryString = nextQuery.toString();
  return queryString ? `?${queryString}` : '';
}

export default async function TopLevelToolPage({ params, searchParams }: TopLevelToolPageProps) {
  const { toolId } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const tool = getToolById(toolId);

  if (isToolAccessible(tool)) {
    permanentRedirect(`/tools/${tool.id}${toQueryString(resolvedSearchParams)}`);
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

    if (resolvedSearchParams) {
      for (const [key, value] of Object.entries(resolvedSearchParams)) {
        if (!value) {
          continue;
        }

        if (Array.isArray(value)) {
          value.forEach((entry) => query.append(key, entry));
        } else {
          query.append(key, value);
        }
      }
    }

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

  if (resolvedSearchParams) {
    for (const [key, value] of Object.entries(resolvedSearchParams)) {
      if (!value) {
        continue;
      }

      if (Array.isArray(value)) {
        value.forEach((entry) => query.append(key, entry));
      } else {
        query.append(key, value);
      }
    }
  }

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
  // Only pre-render real tool pages + categories + image converter aliases.
  // Tool intent aliases (500+ redirect slugs) are NOT pre-rendered — they are
  // resolved on-demand via permanentRedirect() since dynamicParams = true.
  // Pre-rendering 500+ redirect pages was causing the build to hang.
  const seen = new Set<string>();
  const params: { toolId: string }[] = [];

  for (const toolId of [
    ...tools.filter((tool) => tool.available !== false && tool.hidden !== true).map((tool) => tool.id),
    ...categories.map((c) => c.id),
    ...imageConverterAliasSlugs,
  ]) {
    if (!seen.has(toolId)) {
      seen.add(toolId);
      params.push({ toolId });
    }
  }

  return params;
}
