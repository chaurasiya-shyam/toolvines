import type { ToolManifest } from '@/lib/catalog/types';

export const pdfUnlockerManifest: ToolManifest = {
  toolId: 'pdf-unlocker',
  assistant: {
    title: 'Describe Unlock Requirement',
    badgeText: 'Smart Unlock Setup',
    description:
      'Tell us the type of protection on your PDF (open password, copy restrictions, print lock) to get the most relevant unlock guidance.',
    placeholder: 'Example: unlock a PDF that is protected against printing and copying',
    hints: [
      'unlock pdf to allow printing and copying',
      'remove open password from a pdf I own',
      'unlock pdf copy restriction to extract text',
    ],
    ctaLabel: 'Apply Unlock Setup',
  },
  presets: [
    {
      id: 'unlock-open-password',
      label: 'Remove Open Password',
      description: 'Unlock a PDF that requires a password to open.',
      suggestion: { notes: 'remove the open access password from the pdf' },
    },
    {
      id: 'unlock-permissions',
      label: 'Unlock Permissions',
      description: 'Remove print, copy, and edit restrictions from a PDF.',
      suggestion: { notes: 'remove print copy and edit restrictions permissions' },
    },
    {
      id: 'unlock-for-editing',
      label: 'Unlock for Editing',
      description: 'Remove owner-password restrictions to allow content editing.',
      suggestion: { notes: 'unlock pdf owner restrictions to allow editing' },
    },
    {
      id: 'unlock-for-printing',
      label: 'Unlock for Printing',
      description: 'Remove the print restriction so the PDF can be printed freely.',
      suggestion: { notes: 'remove print restriction to allow printing the pdf' },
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
