import type { Tool } from '@/lib/catalog/types';

export const documentTools: Tool[] = [
  {
    id: 'doc-text-cleaner',
    name: 'Document Text Cleaner',
    description: 'Clean pasted document text, whitespace, and line breaks instantly.',
    fullDescription:
      'Paste raw text from docs or PDFs and clean spacing, duplicate lines, and formatting artifacts with one click.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '🧽',
    rating: 4.8,
    reviews: 389,
    featured: true,
    keywords: ['clean document text', 'remove extra spaces', 'text formatter'],
  },
  {
    id: 'word-counter-pro',
    name: 'Word Counter',
    description: 'Count words, characters, and reading time for any content.',
    fullDescription:
      'Get real-time text stats including words, characters, sentences, and estimated reading time for essays, blogs, and reports.',
    categoryId: 'document-tools',
    category: 'Document Tools',
    family: 'document',
    icon: '📏',
    rating: 4.7,
    reviews: 277,
    keywords: ['word counter', 'character counter', 'reading time checker'],
  },
];
