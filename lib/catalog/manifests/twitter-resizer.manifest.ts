import type { ToolManifest } from '@/lib/catalog/types';

export const twitterResizerManifest: ToolManifest = {
  toolId: 'twitter-resizer',
  assistant: {
    title: 'Paste X (Twitter) Photo Requirement',
    badgeText: 'X / Twitter Smart Parser',
    description: 'Paste your X / Twitter header or profile requirements and let AI auto-configure the correct dimensions and format.',
    placeholder: 'Example: X header photo 1500x500 under 200KB JPG',
    hints: [
      'X header photo 1500x500 under 200KB JPG',
      'Profile photo 400x400 JPG below 80KB',
      'Shared post image 1200x675 webp quality 80',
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
