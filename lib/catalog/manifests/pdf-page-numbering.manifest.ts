import type { ToolManifest } from '@/lib/catalog/types';

export const pdfPageNumberingManifest: ToolManifest = {
  toolId: 'pdf-page-numbering',
  assistant: {
    title: 'Describe Page Numbering Style',
    badgeText: 'Smart Numbering Setup',
    description:
      'Tell us where to place page numbers, what style you prefer (1, Page 1, i, ii…), and whether to skip any pages — and we will prefill the settings.',
    placeholder: 'Example: add page numbers at the bottom center starting from page 2',
    hints: [
      'add page numbers at the bottom center of every page',
      'start numbering from page 2, skip the cover page',
      'add roman numeral page numbers in the footer',
    ],
    ctaLabel: 'Apply Numbering Setup',
  },
  presets: [
    {
      id: 'numbering-bottom-center',
      label: 'Bottom Center Numbers',
      description: 'Add simple page numbers centered at the bottom of every page.',
      suggestion: { notes: 'add page numbers bottom center all pages starting from 1' },
    },
    {
      id: 'numbering-skip-cover',
      label: 'Skip Cover Page',
      description: 'Start numbering from page 2, leaving the cover page unnumbered.',
      suggestion: { notes: 'add page numbers starting from page 2 skip cover first page' },
    },
    {
      id: 'numbering-top-right',
      label: 'Top Right Numbers',
      description: 'Add page numbers in the top-right corner, ideal for reports.',
      suggestion: { notes: 'add page numbers top right corner all pages' },
    },
    {
      id: 'numbering-page-of-total',
      label: 'Page X of Y',
      description: 'Show "Page X of Y" at the bottom of every page.',
      suggestion: { notes: 'add page numbers as Page X of Y format bottom center' },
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
