import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { getToolById } from '@/lib/catalog';
import { buildIntentRouteMetadata, buildNotFoundMetadata } from '@/lib/seo/metadata';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';
import { compressImageTargetKbs } from '@/lib/seo-routes';

interface CompressPngToTargetPageProps {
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

export async function generateMetadata({ params }: CompressPngToTargetPageProps): Promise<Metadata> {
  const { target } = await params;
  const value = parseTarget(target);

  if (!value) {
    return buildNotFoundMetadata(
      'PNG Compressor',
      'The requested PNG compression page is unavailable on ToolVines.'
    );
  }

  const targetLabel = `${value}KB`;
  const title = `Compress PNG to ${targetLabel} Online Free | ToolVines`;
  const description = `Compress PNG images to under ${targetLabel} online. Safe and private in-browser PNG optimizer to shrink transparent and standard graphics.`;

  return buildIntentRouteMetadata({
    title,
    description,
    routePath: `/compress-png-to/${value}kb`,
    canonicalPath: `/compress-png-to/${value}kb`,
    keywords: [
      `compress png to ${value}kb`,
      `reduce png to ${value}kb`,
      `png compressor ${value}kb`,
      `shrink png to ${value}kb`,
      `transparent png to ${value}kb`,
      `photo to ${value}kb`,
    ],
  });
}

export default async function CompressPngToTargetPage({ params }: CompressPngToTargetPageProps) {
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
    format: 'png',
  };

  const targetLabel = `${value}KB`;
  const title = `Compress PNG to ${targetLabel} Online Free`;
  const routePath = `/compress-png-to/${value}kb`;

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
        { label: `Compress PNG to ${targetLabel}` },
      ]}
    />
  );
}

export function generateStaticParams() {
  return compressImageTargetKbs.map((value) => ({ target: `${value}kb` }));
}
