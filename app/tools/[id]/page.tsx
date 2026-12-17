import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { isToolAccessible } from '@/lib/catalog/availability';
import { getToolById, tools } from '@/lib/catalog';
import { buildToolMetadata, buildNotFoundMetadata } from '@/lib/seo/metadata';

interface ToolDetailPageProps {
  params: Promise<{ id: string }>;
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

export default async function ToolDetailPage({ params }: ToolDetailPageProps) {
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

  return <ToolPageView tool={tool} />;
}

export function generateStaticParams() {
  return tools.filter((tool) => tool.available !== false && tool.hidden !== true).map((tool) => ({ id: tool.id }));
}
