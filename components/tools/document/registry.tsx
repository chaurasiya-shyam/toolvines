import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const TextCleaner = dynamic(() => import('@/components/tools/document/TextCleaner'));
const WordCounter = dynamic(() => import('@/components/tools/document/WordCounter'));

export const documentToolRenderers: ToolRendererMap = {
  'doc-text-cleaner': () => <TextCleaner />,
  'word-counter-pro': () => <WordCounter />,
};
