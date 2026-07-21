import type { ToolManifest } from '@/lib/catalog/types';

export const imageToPdfManifest: ToolManifest = {
  toolId: 'image-to-pdf',
  assistant: {
    title: 'Describe Image to PDF Requirement',
    badgeText: 'Smart PDF Setup',
    description:
      'Describe page size, orientation, image order, and export preference to prefill image-to-pdf workflow settings.',
    placeholder: 'Example: convert 8 jpg images to one A4 PDF in portrait orientation',
    hints: [
      'convert jpg images to A4 portrait PDF',
      'combine multiple photos into one landscape PDF',
      'one image per page PNG to PDF with borders',
    ],
    ctaLabel: 'Apply Setup',
  },
  presets: [
    {
      id: 'single-image',
      label: 'Single Image PDF',
      description: 'Convert one image to a single-page PDF.',
      suggestion: { notes: 'single-image-to-pdf portrait A4' },
    },
    {
      id: 'multi-image',
      label: 'Multiple Images PDF',
      description: 'Combine multiple images into one multi-page PDF.',
      suggestion: { notes: 'multi-image-to-pdf one page per image' },
    },
    {
      id: 'a4-portrait',
      label: 'A4 Portrait',
      description: 'Fit each image onto A4 portrait pages.',
      suggestion: { notes: 'pageSize:A4 orientation:portrait A4 portrait pdf from images' },
    },
    {
      id: 'a4-landscape',
      label: 'A4 Landscape',
      description: 'Fit each image onto A4 landscape pages.',
      suggestion: { notes: 'pageSize:A4 orientation:landscape A4 landscape pdf from images' },
    },
    {
      id: 'photo-book',
      label: 'Photo Book (Fit All)',
      description: 'Fit all images tightly onto as few pages as possible.',
      suggestion: { notes: 'photo book compact all images fit multi-column' },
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
