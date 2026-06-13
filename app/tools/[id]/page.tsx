import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { getToolById, tools } from '@/lib/mock-data';

interface ToolDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ToolDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const tool = getToolById(id);

  if (!tool) {
    return {
      title: 'Tool Not Found | ToolVines',
    };
  }

  return {
    title: `${tool.name} | ToolVines`,
    description: tool.description,
    keywords: tool.keywords,
  };
}

export default async function ToolDetailPage({ params }: ToolDetailPageProps) {
  const { id } = await params;
  const tool = getToolById(id);

  if (!tool) {
    notFound();
  }

  return <ToolPageView tool={tool} />;
}

export function generateStaticParams() {
  return tools.map((tool) => ({ id: tool.id }));
}
