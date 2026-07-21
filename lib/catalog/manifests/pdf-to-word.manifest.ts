import type { ToolManifest } from '@/lib/catalog/types';

export const pdfToWordManifest: ToolManifest = {
  toolId: 'pdf-to-word',
  assistant: {
    title: 'Describe Conversion Requirement',
    badgeText: 'Smart PDF to Word Setup',
    description:
      'Tell us what type of PDF you are converting — text-based, scanned, or form — and how you want the output formatted (editable text, tables preserved, etc.).',
    placeholder: 'Example: convert a text-based PDF report to an editable Word document',
    hints: [
      'convert a text-based PDF to an editable Word document',
      'extract all text from the PDF into a Word file',
      'convert a scanned PDF to Word using OCR',
    ],
    ctaLabel: 'Apply Conversion Setup',
  },
  presets: [
    {
      id: 'pdf-to-word-text',
      label: 'Text PDF to Word',
      description: 'Convert a standard text-based PDF into an editable .docx Word file.',
      suggestion: { notes: 'convert text-based pdf to editable word docx document' },
    },
    {
      id: 'pdf-to-word-report',
      label: 'Report / Document',
      description: 'Convert a multi-page report PDF preserving headings and paragraphs.',
      suggestion: { notes: 'convert multi-page report pdf to word preserving heading structure' },
    },
    {
      id: 'pdf-to-word-form',
      label: 'Form or Invoice',
      description: 'Extract form fields, labels, and values from a PDF form.',
      suggestion: { notes: 'convert pdf form or invoice extract fields labels and values' },
    },
    {
      id: 'pdf-to-word-scanned',
      label: 'Scanned PDF (OCR)',
      description: 'Use OCR to convert a scanned PDF image into editable Word text.',
      suggestion: { notes: 'convert scanned pdf to word using ocr text recognition' },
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
