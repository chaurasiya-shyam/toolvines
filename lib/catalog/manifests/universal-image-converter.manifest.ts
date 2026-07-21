import type { ToolManifest } from '@/lib/catalog/types';

export const universalImageConverterManifest: ToolManifest = {
  toolId: 'universal-image-converter',
  assistant: {
    title: 'Describe Conversion Requirement',
    badgeText: 'Universal Conversion Setup',
    description:
      'Describe input and target formats, quality, and batch constraints to prefill Universal Image Converter settings.',
    placeholder: 'Example: convert mixed jpg png webp files to avif quality 80',
    hints: [
      'convert jpg to png batch lossless',
      'convert png to webp quality 85 for faster web loading',
      'convert mixed files to avif quality 78 for smallest file size',
    ],
    ctaLabel: 'Apply Setup',
  },
  presets: [
    {
      id: 'all-to-png',
      label: 'All to PNG',
      description: 'Convert mixed uploaded formats to lossless PNG outputs.',
      suggestion: { format: 'png' },
    },
    {
      id: 'all-to-jpg-high',
      label: 'All to JPG (High)',
      description: 'Convert to high-quality JPG outputs.',
      suggestion: { format: 'jpeg', quality: 92 },
    },
    {
      id: 'all-to-webp-balanced',
      label: 'All to WEBP (Balanced)',
      description: 'Convert to WEBP with balanced quality and size.',
      suggestion: { format: 'webp', quality: 84 },
    },
    {
      id: 'all-to-avif-compact',
      label: 'All to AVIF (Compact)',
      description: 'Convert to next-gen AVIF format for maximum compression.',
      suggestion: { universalFormat: 'avif', quality: 78 },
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
