import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { getToolById, tools } from '@/lib/mock-data';

interface TopLevelToolPageProps {
  params: Promise<{ toolId: string }>;
}

export default async function TopLevelToolPage({ params }: TopLevelToolPageProps) {
  const { toolId } = await params;
  const tool = getToolById(toolId);

  if (!tool) {
    notFound();
  }

  return <ToolPageView tool={tool} />;
}

export function generateStaticParams() {
  return tools.map((tool) => ({ toolId: tool.id }));
}
