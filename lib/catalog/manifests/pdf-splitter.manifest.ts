import type { ToolManifest } from '@/lib/catalog/types';

export const pdfSplitterManifest: ToolManifest = {
  toolId: 'pdf-splitter',
  assistant: {
    title: 'Describe Your Split Requirement',
    badgeText: 'Smart Split Setup',
    description:
      'Specify how you want to split your PDF — by page range, every N pages, or into individual pages — and we will prefill the settings.',
    placeholder: 'Example: split into individual pages, or extract pages 1–5',
    hints: [
      'split every page into a separate PDF',
      'extract pages 1 to 5 as one file',
      'split into chapters every 10 pages',
    ],
    ctaLabel: 'Apply Split Setup',
  },
  presets: [
    {
      id: 'split-each-page',
      label: 'One Page per File',
      description: 'Split every page into its own individual PDF document.',
      suggestion: { notes: 'split every page into separate individual pdf files' },
    },
    {
      id: 'split-first-5',
      label: 'Extract Pages 1–5',
      description: 'Extract the first 5 pages as a separate PDF.',
      suggestion: { notes: 'extract pages 1-5 into a single pdf' },
    },
    {
      id: 'split-every-10',
      label: 'Split Every 10 Pages',
      description: 'Divide the PDF into chunks of 10 pages each.',
      suggestion: { notes: 'split pdf into chunks of 10 pages each' },
    },
    {
      id: 'split-odd-even',
      label: 'Odd / Even Pages',
      description: 'Create two PDFs — one with odd pages, one with even pages.',
      suggestion: { notes: 'split into two files: odd pages and even pages separately' },
    },
  ],
  schema: {
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};
