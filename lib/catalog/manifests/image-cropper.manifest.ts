import type { ToolManifest } from '@/lib/catalog/types';

export const imageCropperManifest: ToolManifest = {
  toolId: 'image-cropper',
  assistant: {
    title: 'Describe Your Crop Requirement',
    badgeText: 'Smart Crop Setup',
    description:
      'Describe the aspect ratio, final dimensions, or use-case and the tool will auto-configure crop constraints for you.',
    placeholder: 'Example: crop to 1:1 square for Instagram profile picture',
    hints: [
      'square crop 1:1 for profile photo',
      'crop to 16:9 landscape for YouTube thumbnail',
      'passport size crop 35x45mm',
    ],
    ctaLabel: 'Apply Crop Settings',
  },
  presets: [
    {
      id: 'square-1x1',
      label: 'Square (1:1)',
      description: 'Perfect for Instagram posts and profile pictures.',
      suggestion: { notes: 'crop:1x1 aspectRatio:square social media' },
    },
    {
      id: 'landscape-16x9',
      label: 'Landscape (16:9)',
      description: 'Standard widescreen crop for YouTube and presentations.',
      suggestion: { notes: 'crop:16x9 aspectRatio:landscape youtube thumbnail' },
    },
    {
      id: 'portrait-4x5',
      label: 'Portrait (4:5)',
      description: 'Instagram portrait post format.',
      suggestion: { notes: 'crop:4x5 aspectRatio:portrait instagram post' },
    },
    {
      id: 'passport-size',
      label: 'Passport Size',
      description: 'Standard 35x45mm passport photo crop.',
      suggestion: { width: 35, height: 45, notes: 'crop:passport 35x45mm passport photo' },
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
