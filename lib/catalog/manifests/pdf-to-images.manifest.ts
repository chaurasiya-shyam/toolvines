import type { ToolManifest } from '@/lib/catalog/types';

export const pdfToImagesManifest: ToolManifest = {
  toolId: 'pdf-to-images',
  assistant: {
    title: 'Describe PDF to Images Requirement',
    badgeText: 'Smart Extraction Setup',
    description:
      'Describe output format, resolution, and page range to prefill PDF-to-images conversion settings.',
    placeholder: 'Example: convert all pages to high-res PNG and download as zip',
    hints: [
      'convert all pdf pages to jpg and download zip',
      'extract page 1 only as high resolution PNG',
      'convert page range 1-5 to png at 150 dpi',
    ],
    ctaLabel: 'Apply Setup',
  },
  presets: [
    {
      id: 'all-pages-png',
      label: 'All Pages PNG',
      description: 'Export all pages as lossless PNG images.',
      suggestion: { format: 'png' },
    },
    {
      id: 'all-pages-jpg',
      label: 'All Pages JPG',
      description: 'Export all pages as compressed JPG images.',
      suggestion: { format: 'jpeg', quality: 90 },
    },
    {
      id: 'all-pages-webp',
      label: 'All Pages WebP',
      description: 'Export all pages as modern WebP images for smaller file sizes.',
      suggestion: { format: 'webp', quality: 85, notes: 'convert all pages to webp modern format' },
    },
    {
      id: 'first-page-only',
      label: 'First Page Only',
      description: 'Extract only the first page as a high-resolution PNG.',
      suggestion: { format: 'png', notes: 'pageRange:1 extract first page only as png' },
    },
    {
      id: 'high-res-png',
      label: 'High Resolution PNG',
      description: 'Export all pages as high-resolution PNG at 200 DPI.',
      suggestion: { format: 'png', notes: 'dpi:200 high resolution 200dpi png extraction' },
    },
    {
      id: 'page-range-jpg',
      label: 'Custom Page Range JPG',
      description: 'Export a specific page range as JPG files.',
      suggestion: { format: 'jpeg', quality: 90, notes: 'custom page range to jpg' },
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
