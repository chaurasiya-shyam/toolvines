import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { isToolAccessible } from '@/lib/catalog/availability';
import { getToolById, tools } from '@/lib/catalog';
import { buildNotFoundMetadata, buildToolMetadata, buildIntentRouteMetadata } from '@/lib/seo/metadata';
import { getWorkflowConfigFromSearchParams } from '@/lib/workflow-query';
import { getToolIntentAlias } from '@/lib/catalog/tool-intent-aliases';

interface ToolDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export const dynamicParams = false;
export const revalidate = 86400; // 24h ISR — new tools regenerated on first visit, then cached

export async function generateMetadata({ params, searchParams }: ToolDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const tool = getToolById(id);

  if (!isToolAccessible(tool)) {
    return buildNotFoundMetadata('Tool Not Found', 'The requested tool page is unavailable on ToolVines.');
  }

  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const intent = resolvedSearchParams?.intent;
  if (typeof intent === 'string') {
    const toolAlias = getToolIntentAlias(intent);
    if (toolAlias && toolAlias.canonicalToolId === id) {
      return buildIntentRouteMetadata({
        title: toolAlias.title,
        description: toolAlias.description,
        routePath: `/tools/${id}?intent=${intent}`,
        canonicalPath: `/${toolAlias.slug}`,
      });
    }
  }

  return buildToolMetadata(tool);
}

export default async function ToolDetailPage({ params, searchParams }: ToolDetailPageProps) {
  const { id } = await params;

  if (id === 'jpg-png-converter') {
    permanentRedirect('/tools/universal-image-converter?from=jpg&to=png');
  }
  if (id === 'jpg-webp-converter') {
    permanentRedirect('/tools/universal-image-converter?from=jpg&to=webp');
  }

  const tool = getToolById(id);

  if (!isToolAccessible(tool)) {
    notFound();
  }

  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const initialWorkflowConfig = getWorkflowConfigFromSearchParams(tool, resolvedSearchParams);

  return <ToolPageView tool={tool} initialWorkflowConfig={initialWorkflowConfig} />;
}

export function generateStaticParams() {
  return tools.filter((tool) => tool.available !== false && tool.hidden !== true).map((tool) => ({ id: tool.id }));
}
