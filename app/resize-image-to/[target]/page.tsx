import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { getToolById } from '@/lib/catalog';
import { buildIntentRouteMetadata, buildNotFoundMetadata } from '@/lib/seo/metadata';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';
import { compressImageTargetKbs } from '@/lib/seo-routes';

interface ResizeImageToTargetPageProps {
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

export async function generateMetadata({ params }: ResizeImageToTargetPageProps): Promise<Metadata> {
  const { target } = await params;
  const value = parseTarget(target);

  if (!value) {
    return buildNotFoundMetadata(
      'Image Resizer',
      'The requested image resizing page is unavailable on ToolVines.'
    );
  }

  const targetLabel = `${value}KB`;
  const title = `Resize Image to ${targetLabel} Online Free | ToolVines`;
  const description =
    value <= 30
      ? `Resize any image to under ${targetLabel} for government exam portals, visa applications, and admission forms. Free, private, and instant — no file upload, works in your browser.`
      : value <= 100
        ? `Reduce and resize image file size to under ${targetLabel} online. Upload, resize, and download in seconds. No registration, no watermark, 100% browser-based.`
        : `Resize images to under ${targetLabel} for email, web upload, or document portals. Free tool — no server uploads, fully private.`;

  return buildIntentRouteMetadata({
    title,
    description,
    routePath: `/resize-image-to/${value}kb`,
    canonicalPath: `/resize-image-to/${value}kb`,
    keywords: [
      `resize image to ${value}kb`,
      `reduce image to ${value}kb`,
      `image size reducer ${value}kb`,
      `photo to ${value}kb`,
      `${value}kb image size reducer`,
      `compress photo to ${value}kb`,
    ],
  });
}

export default async function ResizeImageToTargetPage({ params }: ResizeImageToTargetPageProps) {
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
  const title = `Resize Image to ${targetLabel} Online Free`;
  const routePath = `/resize-image-to/${value}kb`;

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
        { label: `Resize Image to ${targetLabel}` },
      ]}
    />
  );
}

export function generateStaticParams() {
  return compressImageTargetKbs.map((value) => ({ target: `${value}kb` }));
}
