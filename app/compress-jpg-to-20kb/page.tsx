import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { getToolById } from '@/lib/mock-data';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';

export const metadata: Metadata = {
  title: 'Compress JPG to 20KB Online',
  description: 'Open JPG compressor with 20KB target prefilled. Compress and download directly in your browser.',
  alternates: {
    canonical: '/compress-jpg-to-20kb',
  },
  openGraph: {
    title: 'Compress JPG to 20KB Online',
    description: 'Open JPG compressor with 20KB target prefilled. Compress and download directly in your browser.',
    url: '/compress-jpg-to-20kb',
    type: 'website',
  },
  twitter: {
    title: 'Compress JPG to 20KB Online',
    description: 'Open JPG compressor with 20KB target prefilled. Compress and download directly in your browser.',
  },
};

export default function CompressJpgTo20KbPage() {
  const tool = getToolById('image-compressor');
  if (!tool) {
    notFound();
  }

  const initialWorkflowConfig: ToolAssistantSuggestion = {
    maxKb: 20,
    format: 'jpeg',
  };

  return <ToolPageView tool={tool} initialWorkflowConfig={initialWorkflowConfig} />;
}
