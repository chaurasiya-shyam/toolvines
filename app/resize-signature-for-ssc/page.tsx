import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { getToolById } from '@/lib/catalog';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';

export const metadata: Metadata = {
  title: 'Resize Signature for SSC Online',
  description:
    'Open SSC signature resizer with 300x80 JPEG settings prefilled to prepare form-ready signature images quickly.',
  alternates: {
    canonical: '/resize-signature-for-ssc',
  },
  openGraph: {
    title: 'Resize Signature for SSC Online',
    description:
      'Open SSC signature resizer with 300x80 JPEG settings prefilled to prepare form-ready signature images quickly.',
    url: '/resize-signature-for-ssc',
    siteName: 'ToolVines',
    type: 'website',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'ToolVines Signature Resizer',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Resize Signature for SSC Online',
    description:
      'Open SSC signature resizer with 300x80 JPEG settings prefilled to prepare form-ready signature images quickly.',
    images: ['/og-image.png'],
  },
};

export default function ResizeSignatureForSscPage() {
  const tool = getToolById('image-resizer');
  if (!tool) {
    notFound();
  }

  const initialWorkflowConfig: ToolAssistantSuggestion = {
    width: 300,
    height: 80,
    format: 'jpeg',
    quality: 80,
  };

  return <ToolPageView tool={tool} initialWorkflowConfig={initialWorkflowConfig} />;
}
