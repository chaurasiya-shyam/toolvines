import type { ToolManifest } from '@/lib/catalog/types';

export const pdfWatermarkToolManifest: ToolManifest = {
  toolId: 'pdf-watermark-tool',
  assistant: {
    title: 'Describe Watermark Setup',
    badgeText: 'Smart Watermark Setup',
    description:
      'Tell us what text or style of watermark you need — diagonal draft stamp, confidential overlay, subtle logo text — and we will prefill the settings.',
    placeholder: 'Example: add a semi-transparent CONFIDENTIAL watermark diagonally',
    hints: [
      'add a CONFIDENTIAL watermark diagonally across all pages',
      'stamp DRAFT in large text at 50% opacity',
      'add a subtle company name watermark at the bottom',
    ],
    ctaLabel: 'Apply Watermark Setup',
  },
  presets: [
    {
      id: 'watermark-confidential',
      label: 'CONFIDENTIAL Stamp',
      description: 'Add a diagonal red CONFIDENTIAL watermark across all pages.',
      suggestion: { notes: 'add CONFIDENTIAL watermark diagonal red 45 degrees 50% opacity all pages' },
    },
    {
      id: 'watermark-draft',
      label: 'DRAFT Overlay',
      description: 'Stamp DRAFT in large gray text diagonally across every page.',
      suggestion: { notes: 'add DRAFT watermark diagonal gray large text 40% opacity all pages' },
    },
    {
      id: 'watermark-company',
      label: 'Company Name Footer',
      description: 'Add a subtle company name at the bottom center of each page.',
      suggestion: { notes: 'add company name text watermark at bottom center subtle 30% opacity' },
    },
    {
      id: 'watermark-do-not-copy',
      label: 'DO NOT COPY',
      description: 'Add a bold DO NOT COPY warning watermark to all pages.',
      suggestion: { notes: 'add DO NOT COPY bold watermark diagonal all pages 60% opacity' },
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
