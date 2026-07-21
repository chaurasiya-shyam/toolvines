import type { ToolManifest } from '@/lib/catalog/types';

export const pdfOcrToolManifest: ToolManifest = {
  toolId: 'pdf-ocr-tool',
  assistant: {
    title: 'Describe OCR Requirement',
    badgeText: 'Smart OCR Setup',
    description:
      'Tell us the language of your scanned PDF and what you want to extract — raw text, structured layout, or specific pages — to set up OCR accurately.',
    placeholder: 'Example: extract text from a scanned English PDF, all pages',
    hints: [
      'extract all text from a scanned English PDF',
      'OCR only the first 3 pages of a scanned document',
      'recognize text from a Hindi or multilingual scanned PDF',
    ],
    ctaLabel: 'Apply OCR Setup',
  },
  presets: [
    {
      id: 'ocr-english-all',
      label: 'English — All Pages',
      description: 'Run OCR on all pages of an English-language scanned PDF.',
      suggestion: { notes: 'ocr all pages english language scanned pdf extract full text' },
    },
    {
      id: 'ocr-english-first-page',
      label: 'English — First Page Only',
      description: 'Extract text from just the first page of a scanned document.',
      suggestion: { notes: 'ocr first page only english language extract text' },
    },
    {
      id: 'ocr-invoice',
      label: 'Scanned Invoice',
      description: 'Optimised OCR for scanned invoices — extracts numbers and line items accurately.',
      suggestion: { notes: 'ocr scanned invoice document extract numbers and text fields' },
    },
    {
      id: 'ocr-multilingual',
      label: 'Multilingual Document',
      description: 'OCR a document containing multiple languages or mixed scripts.',
      suggestion: { notes: 'ocr multilingual or mixed language scanned pdf' },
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
