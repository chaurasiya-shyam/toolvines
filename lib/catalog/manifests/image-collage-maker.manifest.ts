import type { ToolManifest } from '@/lib/catalog/types';

export const imageCollageMakerManifest: ToolManifest = {
  toolId: 'image-collage-maker',
  assistant: {
    title: 'Describe Collage Requirement',
    badgeText: 'Smart Collage Setup',
    description: 'Describe grid size, spacing, and format preferences to quickly prefill collage settings.',
    placeholder: 'Example: 3x3 collage white background png with 12px spacing',
    hints: [
      '2x2 collage jpg with small gap',
      '4x4 photo grid with white background',
      '3x2 collage png for social post',
    ],
    ctaLabel: 'Apply Setup',
  },
  presets: [
    {
      id: 'grid-2x2',
      label: '2x2 Grid',
      description: 'Balanced collage for 4 images.',
      suggestion: { notes: 'grid:2x2 spacing:10 format:png' },
    },
    {
      id: 'grid-3x3',
      label: '3x3 Grid',
      description: 'Square collage for 9 images.',
      suggestion: { notes: 'grid:3x3 spacing:8 format:jpg' },
    },
  ],
  schema: {
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};
