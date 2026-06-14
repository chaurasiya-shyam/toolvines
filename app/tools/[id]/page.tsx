import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { getToolById, tools } from '@/lib/mock-data';
import { getWorkflowConfigFromSearchParams } from '@/lib/workflow-query';

interface ToolDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: ToolDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const tool = getToolById(id);

  if (!tool || tool.available === false) {
    return {
      title: 'Tool Not Found',
      description: 'The requested tool page is unavailable on ToolVines.',
    };
  }

  const title = tool.name;
  const description = tool.description;
  const canonical = `/tools/${tool.id}`;

  return {
    title,
    description,
    keywords: tool.keywords,
    alternates: {
      canonical,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: 'ToolVines',
      type: 'website',
      images: [
        {
          url: '/og-image.png',
          width: 1200,
          height: 630,
          alt: `${tool.name} on ToolVines`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/og-image.png'],
    },
  };
}

export default async function ToolDetailPage({ params, searchParams }: ToolDetailPageProps) {
  const { id } = await params;
  const tool = getToolById(id);

  if (!tool || tool.available === false) {
    notFound();
  }

  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const initialWorkflowConfig = getWorkflowConfigFromSearchParams(tool, resolvedSearchParams);

  return <ToolPageView tool={tool} initialWorkflowConfig={initialWorkflowConfig} />;
}

export function generateStaticParams() {
  return tools.filter((tool) => tool.available !== false).map((tool) => ({ id: tool.id }));
}
