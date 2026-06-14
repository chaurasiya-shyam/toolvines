import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { getToolById } from '@/lib/catalog';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';

export const metadata: Metadata = {
  title: 'Compress JPG to 100KB Online',
  description: 'Open JPG compressor with 100KB target prefilled. Compress and download directly in your browser.',
  alternates: {
    canonical: '/compress-jpg-to-100kb',
  },
  openGraph: {
    title: 'Compress JPG to 100KB Online',
    description: 'Open JPG compressor with 100KB target prefilled. Compress and download directly in your browser.',
    url: '/compress-jpg-to-100kb',
    siteName: 'ToolVines',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Compress JPG to 100KB online',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Compress JPG to 100KB Online',
    description: 'Open JPG compressor with 100KB target prefilled. Compress and download directly in your browser.',
    images: ['/og-image.png'],
  },
};

export default function CompressJpgTo100KbPage() {
  const tool = getToolById('image-compressor');
  if (!tool) {
    notFound();
  }

  const initialWorkflowConfig: ToolAssistantSuggestion = {
    maxKb: 100,
    format: 'jpeg',
  };

  return <ToolPageView tool={tool} initialWorkflowConfig={initialWorkflowConfig} />;
}
