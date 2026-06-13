import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { getToolById } from '@/lib/mock-data';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';

export const metadata: Metadata = {
  title: 'Resize PAN Photo Online',
  description: 'Open PAN photo resizer with 213x213 JPEG settings prefilled. Upload, resize, and download in seconds.',
  alternates: {
    canonical: '/resize-pan-photo',
  },
  openGraph: {
    title: 'Resize PAN Photo Online',
    description: 'Open PAN photo resizer with 213x213 JPEG settings prefilled. Upload, resize, and download in seconds.',
    url: '/resize-pan-photo',
    type: 'website',
  },
  twitter: {
    title: 'Resize PAN Photo Online',
    description: 'Open PAN photo resizer with 213x213 JPEG settings prefilled. Upload, resize, and download in seconds.',
  },
};

export default function ResizePanPhotoPage() {
  const tool = getToolById('image-resizer');
  if (!tool) {
    notFound();
  }

  const initialWorkflowConfig: ToolAssistantSuggestion = {
    width: 213,
    height: 213,
    format: 'jpeg',
    quality: 80,
  };

  return <ToolPageView tool={tool} initialWorkflowConfig={initialWorkflowConfig} />;
}
