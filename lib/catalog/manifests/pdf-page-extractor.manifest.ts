import type { ToolManifest } from '@/lib/catalog/types';

export const pdfPageExtractorManifest: ToolManifest = {
  toolId: 'pdf-page-extractor',
  assistant: {
    title: 'Describe Pages to Extract',
    badgeText: 'Smart Page Extraction Setup',
    description:
      'Tell us which pages you want to extract — a single page, a range, or specific non-consecutive pages — to prefill the extractor settings.',
    placeholder: 'Example: extract pages 2 to 6 into a new PDF',
    hints: [
      'extract pages 2 to 6 as a new pdf',
      'extract only the first and last page',
      'extract pages 1, 3, 5 and 7 as a new document',
    ],
    ctaLabel: 'Apply Extraction Setup',
  },
  presets: [
    {
      id: 'extract-first-page',
      label: 'Extract First Page',
      description: 'Save only the first page as a standalone PDF.',
      suggestion: { notes: 'extract first page only into new pdf' },
    },
    {
      id: 'extract-last-page',
      label: 'Extract Last Page',
      description: 'Save only the last page of the document.',
      suggestion: { notes: 'extract last page only into new pdf' },
    },
    {
      id: 'extract-custom-range',
      label: 'Extract Page Range',
      description: 'Extract a contiguous range of pages (e.g. pages 3–7).',
      suggestion: { notes: 'extract custom page range 3-7 into new pdf' },
    },
    {
      id: 'extract-specific-pages',
      label: 'Extract Specific Pages',
      description: 'Extract non-consecutive specific pages (e.g. 1, 4, 7).',
      suggestion: { notes: 'extract specific non-consecutive pages 1 4 7' },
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
