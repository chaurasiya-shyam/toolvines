import type { ToolManifest } from '@/lib/catalog/types';

export const imageToPdfManifest: ToolManifest = {
  toolId: 'image-to-pdf',
  assistant: {
    title: 'Describe Image to PDF Requirement',
    badgeText: 'Smart PDF Setup',
    description: 'Describe page order and export preference to prefill image-to-pdf workflow settings.',
    placeholder: 'Example: convert 8 jpg images to one pdf in original order',
    hints: [
      'jpg to pdf single file',
      'png to pdf with page per image',
      'combine multiple photos into one pdf',
    ],
    ctaLabel: 'Apply Setup',
  },
  presets: [
    {
      id: 'single-image',
      label: 'Single Image PDF',
      description: 'Convert one image to one-page PDF.',
      suggestion: { notes: 'single-image-to-pdf' },
    },
    {
      id: 'multi-image',
      label: 'Multiple Images PDF',
      description: 'Combine multiple images into one PDF.',
      suggestion: { notes: 'multi-image-to-pdf' },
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
