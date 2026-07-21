import type { ToolManifest } from '@/lib/catalog/types';

export const pdfMergerManifest: ToolManifest = {
  toolId: 'pdf-merger',
  assistant: {
    title: 'Describe Your Merge Requirement',
    badgeText: 'Smart Merge Setup',
    description:
      'Tell us which files you want to combine, the desired page order, or any specific merge pattern to prefill the PDF merger settings.',
    placeholder: 'Example: merge 3 reports into one PDF, cover page first',
    hints: [
      'combine all uploaded PDFs into one document',
      'merge files and keep them in upload order',
      'combine PDFs with cover page first then appendices',
    ],
    ctaLabel: 'Apply Merge Setup',
  },
  presets: [
    {
      id: 'merge-all-in-order',
      label: 'Merge All in Order',
      description: 'Combine all uploaded PDFs in the order they were added.',
      suggestion: { notes: 'merge all files in upload order' },
    },
    {
      id: 'merge-with-cover',
      label: 'Cover + Body',
      description: 'Place the first uploaded file as the cover page, then append the rest.',
      suggestion: { notes: 'first file as cover page, then merge remaining files' },
    },
    {
      id: 'merge-reports',
      label: 'Merge Reports',
      description: 'Combine multiple report PDFs into a single consolidated document.',
      suggestion: { notes: 'merge multiple report files into one consolidated pdf' },
    },
    {
      id: 'merge-booklet',
      label: 'Merge Booklet Sections',
      description: 'Merge chapter or section PDFs into a complete booklet.',
      suggestion: { notes: 'merge chapter sections into one complete booklet pdf' },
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
