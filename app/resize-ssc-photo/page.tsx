import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { getToolById } from '@/lib/catalog';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';

export const metadata: Metadata = {
  title: 'Resize SSC Photo Online',
  description: 'Open SSC photo resizer with 120x120 JPEG settings prefilled for quick form-ready output.',
  alternates: {
    canonical: '/resize-ssc-photo',
  },
  openGraph: {
    title: 'Resize SSC Photo Online',
    description: 'Open SSC photo resizer with 120x120 JPEG settings prefilled for quick form-ready output.',
    url: '/resize-ssc-photo',
    siteName: 'ToolVines',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Resize SSC photo online',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Resize SSC Photo Online',
    description: 'Open SSC photo resizer with 120x120 JPEG settings prefilled for quick form-ready output.',
    images: ['/og-image.png'],
  },
};

export default function ResizeSscPhotoPage() {
  const tool = getToolById('image-resizer');
  if (!tool) {
    notFound();
  }

  const initialWorkflowConfig: ToolAssistantSuggestion = {
    width: 120,
    height: 120,
    format: 'jpeg',
    quality: 80,
  };

  return <ToolPageView tool={tool} initialWorkflowConfig={initialWorkflowConfig} />;
}
