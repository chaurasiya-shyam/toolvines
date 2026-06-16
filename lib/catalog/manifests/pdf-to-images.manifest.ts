import type { ToolManifest } from '@/lib/catalog/types';

export const pdfToImagesManifest: ToolManifest = {
  toolId: 'pdf-to-images',
  assistant: {
    title: 'Describe PDF to Images Requirement',
    badgeText: 'Smart Extraction Setup',
    description: 'Describe output format and page range to prefill PDF-to-images conversion settings.',
    placeholder: 'Example: convert all pages to png and download zip',
    hints: [
      'pdf to jpg all pages',
      'pdf to png page range 1-5',
      'extract pdf pages as images zip',
    ],
    ctaLabel: 'Apply Setup',
  },
  presets: [
    {
      id: 'all-pages-png',
      label: 'All Pages PNG',
      description: 'Export all pages as PNG images.',
      suggestion: { format: 'png' },
    },
    {
      id: 'all-pages-jpg',
      label: 'All Pages JPG',
      description: 'Export all pages as JPG images.',
      suggestion: { format: 'jpeg', quality: 90 },
    },
  ],
  schema: {
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};
