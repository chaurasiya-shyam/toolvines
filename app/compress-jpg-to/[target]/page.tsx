import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { getToolById } from '@/lib/catalog';
import { buildIntentRouteMetadata, buildNotFoundMetadata } from '@/lib/seo/metadata';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';
import { compressImageTargetKbs } from '@/lib/seo-routes';

interface CompressJpgToTargetPageProps {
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

export async function generateMetadata({ params }: CompressJpgToTargetPageProps): Promise<Metadata> {
  const { target } = await params;
  const value = parseTarget(target);

  if (!value) {
    return buildNotFoundMetadata(
      'JPG Compressor',
      'The requested JPG compression page is unavailable on ToolVines.'
    );
  }

  const targetLabel = `${value}KB`;
  const title = `Compress JPG to ${targetLabel} Online Free | ToolVines`;
  const description = `Compress JPG and JPEG photos to under ${targetLabel} online. Safe and private in-browser compression to fit file size limits for online application forms.`;

  return buildIntentRouteMetadata({
    title,
    description,
    routePath: `/compress-jpg-to/${value}kb`,
    canonicalPath: `/compress-jpg-to/${value}kb`,
    keywords: [
      `compress jpg to ${value}kb`,
      `reduce jpg to ${value}kb`,
      `jpg compressor ${value}kb`,
      `jpeg compressor ${value}kb`,
      `compress jpeg to ${value}kb`,
      `photo to ${value}kb`,
    ],
  });
}

export default async function CompressJpgToTargetPage({ params }: CompressJpgToTargetPageProps) {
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
  const title = `Compress JPG to ${targetLabel} Online Free`;
  const routePath = `/compress-jpg-to/${value}kb`;

  return (
    <ToolPageView
      tool={tool}
      initialWorkflowConfig={initialWorkflowConfig}
      titleOverride={title}
      routePathOverride={routePath}
      intentKb={value}
      breadcrumbsOverride={[
        { label: 'Home', href: '/' },
        { label: 'Categories', href: '/categories' },
        { label: 'Image Tools', href: '/categories/image-tools' },
        { label: `Compress JPG to ${targetLabel}` },
      ]}
    />
  );
}

export function generateStaticParams() {
  return compressImageTargetKbs.map((value) => ({ target: `${value}kb` }));
}
