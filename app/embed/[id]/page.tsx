import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getToolById, tools } from '@/lib/catalog';
import { isToolAccessible } from '@/lib/catalog/availability';
import { ToolInterface } from '@/components/tool-interface';
import { ErrorBoundary } from '@/components/tools/shared/ErrorBoundary';
import { getWorkflowConfigFromSearchParams } from '@/lib/workflow-query';

interface EmbedPageProps {
  params: Promise<{ id: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

export const dynamicParams = false;
export const revalidate = 86400; // 24h ISR

export async function generateMetadata({ params }: EmbedPageProps): Promise<Metadata> {
  const { id } = await params;
  const tool = getToolById(id);

  if (!isToolAccessible(tool)) {
    return {
      title: 'Tool Not Found',
      robots: { index: false, follow: false },
      alternates: {
        canonical: null,
      },
    };
  }

  return {
    title: `${tool.name} Widget | ToolVines`,
    description: `Embeddable interactive calculator widget for ${tool.name}.`,
    alternates: {
      canonical: `/tools/${tool.id}`,
    },
    robots: {
      index: false,
      follow: true,
    },
  };
}

export default async function EmbedPage({ params, searchParams }: EmbedPageProps) {
  const { id } = await params;
  const tool = getToolById(id);

  if (!isToolAccessible(tool)) {
    notFound();
  }

  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const initialWorkflowConfig = getWorkflowConfigFromSearchParams(tool, resolvedSearchParams);

  return (
    <div className="min-h-screen bg-transparent flex flex-col justify-between p-4 sm:p-5 relative select-none">
      <div className="flex-1 min-w-0">
        <ErrorBoundary key={tool.id}>
          <ToolInterface
            tool={tool}
            workflowConfig={initialWorkflowConfig}
          />
        </ErrorBoundary>
      </div>

      {/* Attribution Footer */}
      <footer className="mt-6 border-t border-slate-100 dark:border-slate-850 pt-3 flex items-center justify-between text-[11px] text-slate-400 select-none">
        <span className="font-medium">Interactive Widget</span>
        <a
          href={`/tools/${tool.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="font-bold text-indigo-650 dark:text-indigo-400 hover:underline flex items-center gap-0.5"
        >
          Powered by ToolVines
        </a>
      </footer>
    </div>
  );
}

export function generateStaticParams() {
  return tools.filter((tool) => tool.available !== false && tool.hidden !== true).map((tool) => ({ id: tool.id }));
}
