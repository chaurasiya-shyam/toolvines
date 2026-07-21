import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { getToolById } from '@/lib/catalog';
import { buildIntentRouteMetadata, buildNotFoundMetadata } from '@/lib/seo/metadata';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';
import { compressImageTargetKbs } from '@/lib/seo-routes';

interface CompressWebpToTargetPageProps {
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

export async function generateMetadata({ params }: CompressWebpToTargetPageProps): Promise<Metadata> {
  const { target } = await params;
  const value = parseTarget(target);

  if (!value) {
    return buildNotFoundMetadata(
      'WebP Compressor',
      'The requested WebP compression page is unavailable on ToolVines.'
    );
  }

  const targetLabel = `${value}KB`;
  const title = `Compress WebP to ${targetLabel} Online Free | ToolVines`;
  const description = `Compress WebP images to under ${targetLabel} online. Free browser-based compression to optimize WebP layout dimensions and file weight without uploading files.`;

  return buildIntentRouteMetadata({
    title,
    description,
    routePath: `/compress-webp-to/${value}kb`,
    canonicalPath: `/compress-webp-to/${value}kb`,
    keywords: [
      `compress webp to ${value}kb`,
      `reduce webp to ${value}kb`,
      `webp compressor ${value}kb`,
      `shrink webp to ${value}kb`,
      `optimize webp to ${value}kb`,
      `photo to ${value}kb`,
    ],
  });
}

export default async function CompressWebpToTargetPage({ params }: CompressWebpToTargetPageProps) {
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
    format: 'webp',
  };

  const targetLabel = `${value}KB`;
  const title = `Compress WebP to ${targetLabel} Online Free`;
  const routePath = `/compress-webp-to/${value}kb`;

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
        { label: `Compress WebP to ${targetLabel}` },
      ]}
    />
  );
}

export function generateStaticParams() {
  return compressImageTargetKbs.map((value) => ({ target: `${value}kb` }));
}
