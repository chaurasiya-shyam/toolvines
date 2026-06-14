import type { ToolManifest } from '@/lib/catalog/types';

export const imageCompressorManifest: ToolManifest = {
  toolId: 'image-compressor',
  assistant: {
    title: 'Describe Compression Target',
    badgeText: 'Smart Compression Setup',
    description:
      'Describe your size and format constraints in plain language to auto-configure compression settings quickly.',
    placeholder: 'Example: compress to under 100KB webp quality 70',
    hints: [
      'under 50KB JPG quality 75',
      'compress to 200KB PNG',
      'webp quality 70 under 100KB',
    ],
    ctaLabel: 'Auto-Fill Settings',
  },
  presets: [
    { id: 'email-proof', label: 'Email Proof', description: 'JPG under 200KB', suggestion: { maxKb: 200, format: 'jpeg', quality: 78 } },
    { id: 'fast-upload', label: 'Fast Upload', description: 'JPG under 100KB', suggestion: { maxKb: 100, format: 'jpeg', quality: 70 } },
    { id: 'ssc-form', label: 'SSC Form', description: 'JPG under 50KB', suggestion: { maxKb: 50, format: 'jpeg', quality: 68 } },
    { id: 'signature', label: 'Signature', description: 'JPG under 20KB', suggestion: { maxKb: 20, format: 'jpeg', quality: 55 } },
  ],
  schema: {
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};
