import type { ToolManifest } from '@/lib/catalog/types';

export const pdfSignerManifest: ToolManifest = {
  toolId: 'pdf-signer',
  assistant: {
    title: 'Describe Your Signature',
    badgeText: 'Smart Signing Setup',
    description:
      'Tell us how you want to sign the PDF — draw your signature, type your name, or choose a placement (bottom-right, signature block) — to prefill the settings.',
    placeholder: 'Example: add my drawn signature to the bottom right of the last page',
    hints: [
      'draw my signature and place it on the last page bottom right',
      'add a typed signature with my name and date',
      'place signature in the signature block on page 1',
    ],
    ctaLabel: 'Apply Signing Setup',
  },
  presets: [
    {
      id: 'sign-bottom-right',
      label: 'Sign — Bottom Right',
      description: 'Place a drawn signature at the bottom-right corner of the last page.',
      suggestion: { notes: 'draw signature place bottom right corner last page' },
    },
    {
      id: 'sign-all-pages',
      label: 'Sign — All Pages',
      description: 'Add a visible signature watermark across every page.',
      suggestion: { notes: 'add drawn signature to all pages bottom right' },
    },
    {
      id: 'sign-page1-block',
      label: 'Signature Block — Page 1',
      description: 'Place signature in the signature block area on the first page.',
      suggestion: { notes: 'sign the signature block on page 1' },
    },
    {
      id: 'sign-typed',
      label: 'Typed Name Signature',
      description: 'Add a typed name as the signature with a date stamp.',
      suggestion: { notes: 'add typed name signature with date stamp' },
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
