import type { ToolManifest } from '@/lib/catalog/types';

export const pdfCompressorManifest: ToolManifest = {
  toolId: 'pdf-compressor',
  assistant: {
    title: 'Describe Compression Target',
    badgeText: 'Smart Compress Setup',
    description:
      'Tell us your target file size or quality level (low / medium / high) and the tool will configure the best compression settings.',
    placeholder: 'Example: compress to under 1 MB for email, medium quality',
    hints: [
      'compress pdf for email attachment under 1 MB',
      'reduce file size while keeping high print quality',
      'compress to minimum size for web upload',
    ],
    ctaLabel: 'Apply Compression Setup',
  },
  presets: [
    {
      id: 'compress-email',
      label: 'Email Ready (≤ 1 MB)',
      description: 'Compress to medium quality, ideal for email attachments.',
      suggestion: { maxKb: 1024, quality: 72, notes: 'compress for email attachment medium quality' },
    },
    {
      id: 'compress-web',
      label: 'Web Upload (Screen)',
      description: 'Optimise for on-screen viewing — smallest possible file.',
      suggestion: { maxKb: 512, quality: 60, notes: 'compress for web upload screen quality minimum size' },
    },
    {
      id: 'compress-print',
      label: 'Print Quality',
      description: 'Compress lightly while preserving high-quality print output.',
      suggestion: { quality: 90, notes: 'compress with high quality for print output' },
    },
    {
      id: 'compress-archive',
      label: 'Archive / Storage',
      description: 'Balanced compression for long-term storage — good quality at small size.',
      suggestion: { quality: 80, notes: 'balanced compression for archiving and storage' },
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
