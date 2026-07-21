import type { ToolManifest } from '@/lib/catalog/types';

export const pdfPageRemoverManifest: ToolManifest = {
  toolId: 'pdf-page-remover',
  assistant: {
    title: 'Describe Pages to Remove',
    badgeText: 'Smart Page Removal Setup',
    description:
      'Tell us which pages you want to delete — by number, range, or description (e.g. "last page", "blank pages") — and we will prefill the settings.',
    placeholder: 'Example: remove the last page, or delete pages 3, 5 and 7',
    hints: [
      'remove the last page from the document',
      'delete pages 3, 5 and 7',
      'remove all blank or empty pages',
    ],
    ctaLabel: 'Apply Removal Setup',
  },
  presets: [
    {
      id: 'remove-last-page',
      label: 'Remove Last Page',
      description: 'Delete only the last page from the document.',
      suggestion: { notes: 'remove the last page of the pdf' },
    },
    {
      id: 'remove-first-page',
      label: 'Remove First Page',
      description: 'Delete the first page (e.g. a cover page).',
      suggestion: { notes: 'remove the first page of the pdf' },
    },
    {
      id: 'remove-odd-pages',
      label: 'Remove Odd Pages',
      description: 'Delete all odd-numbered pages from the document.',
      suggestion: { notes: 'remove all odd-numbered pages 1 3 5 7 etc' },
    },
    {
      id: 'remove-custom-range',
      label: 'Remove Custom Range',
      description: 'Delete a specific range of pages you specify.',
      suggestion: { notes: 'remove custom page range e.g. pages 3-7' },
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
