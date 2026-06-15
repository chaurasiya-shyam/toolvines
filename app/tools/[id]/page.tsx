import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { isToolAccessible } from '@/lib/catalog/availability';
import { getToolById, tools } from '@/lib/catalog';
import { buildNotFoundMetadata, buildToolMetadata } from '@/lib/seo/metadata';
import { getWorkflowConfigFromSearchParams } from '@/lib/workflow-query';

interface ToolDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export const dynamicParams = false;

export async function generateMetadata({ params }: ToolDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const tool = getToolById(id);

  if (!isToolAccessible(tool)) {
    return buildNotFoundMetadata('Tool Not Found', 'The requested tool page is unavailable on ToolVines.');
  }

  return buildToolMetadata(tool);
}

export default async function ToolDetailPage({ params, searchParams }: ToolDetailPageProps) {
  const { id } = await params;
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
