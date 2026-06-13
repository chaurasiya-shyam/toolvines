import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { getToolById } from '@/lib/mock-data';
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
    type: 'website',
  },
  twitter: {
    title: 'Resize Passport Photo Online',
    description: 'Open passport photo resizer with 300x300 JPEG settings prefilled. Upload, resize, and download quickly.',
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
