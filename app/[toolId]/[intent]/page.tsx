import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getToolById } from '@/lib/catalog';
import { getProgrammaticPage, programmaticSeoPages } from '@/lib/catalog/programmatic-seo';
import { ToolPageView } from '@/components/tool-page-view';
import { buildIntentRouteMetadata, buildNotFoundMetadata } from '@/lib/seo/metadata';

interface ProgrammaticDetailPageProps {
  params: Promise<{ toolId: string; intent: string }>;
}

export const dynamicParams = false;
export const revalidate = 86400; // 24h ISR

export async function generateMetadata({ params }: ProgrammaticDetailPageProps): Promise<Metadata> {
  const { toolId, intent } = await params;
  const page = getProgrammaticPage(toolId, intent);

  if (!page) {
    return buildNotFoundMetadata('Page Not Found', 'The requested intent page is unavailable on ToolVines.');
  }

  return buildIntentRouteMetadata({
    title: page.title,
    description: page.description,
    routePath: `/${toolId}/${intent}`,
    canonicalPath: `/${toolId}/${intent}`,
  });
}

export default async function ProgrammaticDetailPage({ params }: ProgrammaticDetailPageProps) {
  const { toolId, intent } = await params;
  const page = getProgrammaticPage(toolId, intent);

  if (!page) {
    notFound();
  }

  const tool = getToolById(toolId);
  if (!tool) {
    notFound();
  }

  return (
    <ToolPageView
      tool={tool}
      initialWorkflowConfig={page.workflowConfig}
      titleOverride={page.title}
      descriptionOverride={page.description}
      routePathOverride={`/${toolId}/${intent}`}
      breadcrumbsOverride={[
        { label: 'Home', href: '/' },
        { label: 'Categories', href: '/categories' },
        { label: tool.category, href: `/categories/${tool.categoryId}` },
        { label: tool.name, href: `/tools/${tool.id}` },
        { label: page.breadcrumbLabel },
      ]}
    />
  );
}

export function generateStaticParams() {
  return programmaticSeoPages.map((page) => ({
    toolId: page.toolId,
    intent: page.intent,
  }));
}
