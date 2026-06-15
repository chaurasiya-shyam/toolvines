import type { Tool } from '@/lib/catalog/types';

export const pdfTools: Tool[] = [
  {
    id: 'pdf-merger',
    name: 'PDF Merger',
    description: 'Combine multiple PDF files into one organized output.',
    fullDescription:
      'Upload your files, reorder pages, and merge into a single PDF workflow. Designed for reports, forms, and client-ready bundles.',
    categoryId: 'pdf-tools',
    category: 'PDF Tools',
    family: 'pdf',
    icon: '📎',
    rating: 4.7,
    reviews: 551,
    featured: true,
    keywords: ['merge pdf', 'combine pdf files', 'pdf organizer'],
  },
  {
    id: 'pdf-page-extractor',
    name: 'PDF Page Extractor',
    description: 'Select specific page ranges and create a clean PDF export.',
    fullDescription:
      'Extract the exact pages you need by entering page ranges, then export a focused document for sharing or review.',
    categoryId: 'pdf-tools',
    category: 'PDF Tools',
    family: 'pdf',
    icon: '✂️',
    rating: 4.6,
    reviews: 301,
    keywords: ['extract pdf pages', 'split pdf', 'pdf page range'],
  },
];
