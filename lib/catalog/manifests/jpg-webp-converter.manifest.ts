import type { ToolManifest } from '@/lib/catalog/types';

export const jpgWebpConverterManifest: ToolManifest = {
  toolId: 'jpg-webp-converter',
  assistant: {
    title: 'Describe Conversion Requirement',
    badgeText: 'Smart Conversion Setup',
    description:
      'Describe format direction and quality preferences to automatically configure JPG and WEBP conversion settings.',
    placeholder: 'Example: jpg to webp quality 85 for web optimization',
    hints: [
      'jpg to webp quality 85',
      'webp to jpg quality 90',
      'convert mixed files and download as zip',
    ],
    ctaLabel: 'Apply Setup',
  },
  presets: [
    {
      id: 'jpg-to-webp',
      label: 'JPG to WEBP',
      description: 'Convert JPG images to modern WEBP format with optimized size.',
      suggestion: { format: 'webp', quality: 85 },
    },
    {
      id: 'jpg-to-webp-high',
      label: 'JPG to WEBP (High)',
      description: 'Convert JPG images to high-quality WEBP output.',
      suggestion: { format: 'webp', quality: 95 },
    },
    {
      id: 'webp-to-jpg-high',
      label: 'WEBP to JPG (High)',
      description: 'Convert WEBP images to high-quality JPG output.',
      suggestion: { format: 'jpeg', quality: 92 },
    },
    {
      id: 'webp-to-jpg-compact',
      label: 'WEBP to JPG (Compact)',
      description: 'Convert WEBP images to smaller JPG files.',
      suggestion: { format: 'jpeg', quality: 80 },
    },
    {
      id: 'mixed-batch',
      label: 'Mixed Batch',
      description: 'Automatically convert mixed JPG and WEBP files.',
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