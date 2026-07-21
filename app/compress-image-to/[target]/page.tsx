import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { getToolById } from '@/lib/catalog';
import { buildIntentRouteMetadata, buildNotFoundMetadata } from '@/lib/seo/metadata';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';
import { compressImageTargetKbs } from '@/lib/seo-routes';

interface CompressImageToTargetPageProps {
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

export async function generateMetadata({ params }: CompressImageToTargetPageProps): Promise<Metadata> {
  const { target } = await params;
  const value = parseTarget(target);

  if (!value) {
    return buildNotFoundMetadata(
      'Image Compressor',
      'The requested image compression page is unavailable on ToolVines.'
    );
  }

  const targetLabel = `${value}KB`;
  const title = `Compress Image to ${targetLabel} Online Free | ToolVines`;
  const description =
    value <= 30
      ? `Compress any image to under ${targetLabel} for government exam portals, visa applications, and admission forms. Free, private, and instant — no file upload, works in your browser.`
      : value <= 100
        ? `Reduce image file size to under ${targetLabel} online. Upload, compress, and download in seconds. No registration, no watermark, 100% browser-based.`
        : `Compress images to under ${targetLabel} for email, web upload, or document portals. Free tool — no server uploads, fully private.`;

  return buildIntentRouteMetadata({
    title,
    description,
    routePath: `/compress-image-to/${value}kb`,
    canonicalPath: `/compress-image-to/${value}kb`,
    keywords: [
      `compress image to ${value}kb`,
      `reduce image to ${value}kb`,
      `image compressor ${value}kb`,
      `resize image to ${value}kb`,
      `photo to ${value}kb`,
      `${value}kb image compressor`,
      `compress photo to ${value}kb`,
    ],
  });
}

export default async function CompressImageToTargetPage({ params }: CompressImageToTargetPageProps) {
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
  const title = `Compress Image to ${targetLabel} Online Free`;
  const routePath = `/compress-image-to/${value}kb`;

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
        { label: `Compress Image to ${targetLabel}` },
      ]}
    />
  );
}

export function generateStaticParams() {
  return compressImageTargetKbs.map((value) => ({ target: `${value}kb` }));
}
