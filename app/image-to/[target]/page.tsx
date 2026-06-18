import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { getToolById } from '@/lib/catalog';
import { buildIntentRouteMetadata, buildNotFoundMetadata } from '@/lib/seo/metadata';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';
import { popularImageTargetKbs } from '@/lib/seo-routes';

interface ImageToTargetPageProps {
  params: Promise<{ target: string }>;
}

function parseTarget(target: string) {
  const match = target.toLowerCase().match(/^(\d{1,4})kb$/);
  if (!match) {
    return null;
  }

  const value = Number(match[1]);
  if (value < 5 || value > 5000) {
    return null;
  }

  return value;
}

export async function generateMetadata({ params }: ImageToTargetPageProps): Promise<Metadata> {
  const { target } = await params;
  const value = parseTarget(target);

  if (!value) {
    return buildNotFoundMetadata('Image Compressor', 'The requested image target page is unavailable on ToolVines.');
  }

  const targetLabel = `${value}KB`;
  const title = `Compress Image to ${targetLabel} Online`;
  const description = `Open image compressor with ${targetLabel} target prefilled. Upload, adjust, and download quickly in your browser.`;

  return buildIntentRouteMetadata({
    title,
    description,
    routePath: `/image-to/${value}kb`,
    canonicalPath: `/image-to/${value}kb`,
  });
}

export default async function ImageToTargetPage({ params }: ImageToTargetPageProps) {
  const { target } = await params;
  const value = parseTarget(target);

  if (!value) {
    notFound();
  }

  const tool = getToolById('image-compressor');
  if (!tool) {
    notFound();
  }

  const initialWorkflowConfig: ToolAssistantSuggestion = {
    maxKb: value,
    format: 'jpeg',
  };

  const targetLabel = `${value}KB`;
  const title = `Compress Image to ${targetLabel} Online`;
  const routePath = `/image-to/${value}kb`;

  return (
    <ToolPageView
      tool={tool}
      initialWorkflowConfig={initialWorkflowConfig}
      titleOverride={title}
      routePathOverride={routePath}
      breadcrumbsOverride={[
        { label: 'Home', href: '/' },
        { label: 'Categories', href: '/categories' },
        { label: 'Image Tools', href: '/categories/image-tools' },
        { label: `Compress Image to ${targetLabel}` },
      ]}
    />
  );
}

export function generateStaticParams() {
  return popularImageTargetKbs.map((value) => ({ target: `${value}kb` }));
}
