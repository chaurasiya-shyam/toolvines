import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ToolPageView } from '@/components/tool-page-view';
import { getToolById } from '@/lib/mock-data';
import type { ToolAssistantSuggestion } from '@/lib/tool-types';

export const metadata: Metadata = {
  title: 'Compress JPG to 200KB Online | ToolVines',
  description: 'Open JPG compressor with 200KB target prefilled. Compress and download directly in your browser.',
  alternates: {
    canonical: '/compress-jpg-to-200kb',
  },
};

export default function CompressJpgTo200KbPage() {
  const tool = getToolById('image-compressor');
  if (!tool) {
    notFound();
  }

  const initialWorkflowConfig: ToolAssistantSuggestion = {
    maxKb: 200,
    format: 'jpeg',
  };

  return <ToolPageView tool={tool} initialWorkflowConfig={initialWorkflowConfig} />;
}
