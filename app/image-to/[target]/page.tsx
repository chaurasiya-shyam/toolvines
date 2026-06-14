import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { getToolById } from '@/lib/catalog';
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
    return {
      title: 'Image Compressor',
    };
  }

  const targetLabel = `${value}KB`;
  const title = `Compress Image to ${targetLabel} Online`;
  const description = `Open image compressor with ${targetLabel} target prefilled. Upload, adjust, and download quickly in your browser.`;
  const canonical = `/image-to/${value}kb`;

  return {
    title,
    description,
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
          alt: `${title} | ToolVines`,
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

  return <ToolPageView tool={tool} initialWorkflowConfig={initialWorkflowConfig} />;
}

export function generateStaticParams() {
  return popularImageTargetKbs.map((value) => ({ target: `${value}kb` }));
}
