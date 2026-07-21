import type { ToolManifest } from '@/lib/catalog/types';

export const imageBackgroundRemoverManifest: ToolManifest = {
  toolId: 'image-background-remover',
  assistant: {
    title: 'Describe Background Removal Target',
    badgeText: 'Smart BG Removal Setup',
    description:
      'Describe the background color or type you want to remove and the tool will configure the chroma-key tolerance settings for you.',
    placeholder: 'Example: remove white background from product photo and export PNG',
    hints: [
      'remove white background from product image',
      'remove green screen background from portrait',
      'remove solid blue background export transparent PNG',
    ],
    ctaLabel: 'Apply BG Removal Settings',
  },
  presets: [
    {
      id: 'white-background',
      label: 'Remove White Background',
      description: 'Remove white or near-white background, ideal for product photos.',
      suggestion: { notes: 'bg:white tolerance:30 remove white background product photo' },
    },
    {
      id: 'green-screen',
      label: 'Green Screen Key',
      description: 'Chroma-key remove a green screen background.',
      suggestion: { notes: 'bg:green-screen tolerance:40 chroma key removal' },
    },
    {
      id: 'solid-color',
      label: 'Solid Color Background',
      description: 'Remove any solid single-color background with custom color picker.',
      suggestion: { notes: 'bg:solid-color tolerance:25 custom color background removal' },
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
