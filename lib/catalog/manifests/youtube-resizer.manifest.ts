import type { ToolManifest } from '@/lib/catalog/types';

export const youtubeResizerManifest: ToolManifest = {
  toolId: 'youtube-resizer',
  assistant: {
    title: 'Paste YouTube Photo Requirement',
    badgeText: 'YouTube Smart Parser',
    description: 'Paste your YouTube thumbnail or banner requirements and let AI auto-configure the correct dimensions and format.',
    placeholder: 'Example: YouTube thumbnail 1280x720 under 2MB JPG',
    hints: [
      'YouTube thumbnail 1280x720 under 2MB JPG',
      'Channel banner 2048x1152 JPG below 1MB',
      'Profile icon 800x800 webp quality 90',
    ],
    ctaLabel: 'Apply Requirements',
  },
  presets: [],
  schema: {
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};
