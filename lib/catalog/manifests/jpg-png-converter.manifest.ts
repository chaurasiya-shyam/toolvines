import type { ToolManifest } from '@/lib/catalog/types';

export const jpgPngConverterManifest: ToolManifest = {
  toolId: 'jpg-png-converter',
  assistant: {
    title: 'Describe Conversion Requirement',
    badgeText: 'Smart Conversion Setup',
    description:
      'Describe format direction and quality constraints to auto-fill converter settings for JPG and PNG outputs.',
    placeholder: 'Example: png to jpg with white background quality 90',
    hints: [
      'jpg to png batch conversion',
      'png to jpg with white background quality 90',
      'convert mixed files and download as zip',
    ],
    ctaLabel: 'Apply Setup',
  },
  presets: [
    {
      id: 'jpg-to-png',
      label: 'JPG to PNG',
      description: 'Convert JPEG files to PNG with lossless output format.',
      suggestion: { format: 'png' },
    },
    {
      id: 'png-to-jpg-high',
      label: 'PNG to JPG (High)',
      description: 'Convert PNG to high quality JPG output.',
      suggestion: { format: 'jpeg', quality: 92 },
    },
    {
      id: 'png-to-jpg-compact',
      label: 'PNG to JPG (Compact)',
      description: 'Convert PNG to JPG with reduced output size.',
      suggestion: { format: 'jpeg', quality: 80 },
    },
    {
      id: 'mixed-batch',
      label: 'Mixed Batch',
      description: 'Auto direction for mixed JPG/PNG batch conversion.',
      suggestion: { quality: 90 },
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
