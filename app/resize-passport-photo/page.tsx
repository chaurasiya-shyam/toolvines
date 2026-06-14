import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { getToolById } from '@/lib/catalog';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';

export const metadata: Metadata = {
  title: 'Resize Passport Photo Online',
  description: 'Open passport photo resizer with 300x300 JPEG settings prefilled. Upload, resize, and download quickly.',
  alternates: {
    canonical: '/resize-passport-photo',
  },
  openGraph: {
    title: 'Resize Passport Photo Online',
    description: 'Open passport photo resizer with 300x300 JPEG settings prefilled. Upload, resize, and download quickly.',
    url: '/resize-passport-photo',
    siteName: 'ToolVines',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Resize passport photo online',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Resize Passport Photo Online',
    description: 'Open passport photo resizer with 300x300 JPEG settings prefilled. Upload, resize, and download quickly.',
    images: ['/og-image.png'],
  },
};

export default function ResizePassportPhotoPage() {
  const tool = getToolById('image-resizer');
  if (!tool) {
    notFound();
  }

  const initialWorkflowConfig: ToolAssistantSuggestion = {
    width: 300,
    height: 300,
    format: 'jpeg',
    quality: 80,
  };

  return <ToolPageView tool={tool} initialWorkflowConfig={initialWorkflowConfig} />;
}
