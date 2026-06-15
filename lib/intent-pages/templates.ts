import type { IntentLandingTemplate } from '@/lib/intent-pages/framework';
import { validateIntentTemplates } from '@/lib/intent-pages/framework';

// Framework only: keep this list small and curated to avoid duplicate-content sprawl.
export const intentLandingTemplates: IntentLandingTemplate[] = [
  {
    id: 'resize-image-for-instagram',
    route: '/resize-image-for-instagram',
    canonicalToolId: 'image-resizer',
    title: 'Resize Image for Instagram Online',
    description: 'Prepare Instagram-ready image dimensions quickly in your browser using ToolVines image resizer.',
    intent: 'resize',
  },
  {
    id: 'compress-png-online',
    route: '/compress-png-online',
    canonicalToolId: 'image-compressor',
    title: 'Compress PNG Online',
    description: 'Reduce PNG image size while preserving visual quality with browser-based compression controls.',
    intent: 'compress',
  },
  {
    id: 'merge-pdf-files-online',
    route: '/merge-pdf-files-online',
    canonicalToolId: 'pdf-merger',
    title: 'Merge PDF Files Online',
    description: 'Combine PDF files into a single output document with quick ordering and export.',
    intent: 'merge',
  },
];

validateIntentTemplates(intentLandingTemplates);
