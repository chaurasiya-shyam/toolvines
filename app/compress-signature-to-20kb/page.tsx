import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { getToolById } from '@/lib/catalog';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';

export const metadata: Metadata = {
  title: 'Compress Signature to 20KB Online',
  description: 'Open signature compressor with 20KB JPEG target prefilled. Upload and optimize quickly for forms.',
  alternates: {
    canonical: '/compress-signature-to-20kb',
  },
  openGraph: {
    title: 'Compress Signature to 20KB Online',
    description: 'Open signature compressor with 20KB JPEG target prefilled. Upload and optimize quickly for forms.',
    url: '/compress-signature-to-20kb',
    siteName: 'ToolVines',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Compress signature to 20KB online',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Compress Signature to 20KB Online',
    description: 'Open signature compressor with 20KB JPEG target prefilled. Upload and optimize quickly for forms.',
    images: ['/og-image.png'],
  },
};

export default function CompressSignatureTo20KbPage() {
  const tool = getToolById('image-compressor');
  if (!tool) {
    notFound();
  }

  const initialWorkflowConfig: ToolAssistantSuggestion = {
    maxKb: 20,
    format: 'jpeg',
    width: 300,
    height: 80,
  };

  return <ToolPageView tool={tool} initialWorkflowConfig={initialWorkflowConfig} />;
}
