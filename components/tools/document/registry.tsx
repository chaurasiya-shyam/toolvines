import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const TextCleaner = dynamic(() => import('@/components/tools/document/TextCleaner'));
const WordCounter = dynamic(() => import('@/components/tools/document/WordCounter'));
const TextUtilitiesEngine = dynamic(() => import('@/components/tools/document/TextUtilitiesEngine'));

export const documentToolRenderers: ToolRendererMap = {
  'doc-text-cleaner': () => <TextCleaner />,
  'word-counter-pro': () => <WordCounter />,
  'case-converter': (props) => <TextUtilitiesEngine {...props} />,
  'remove-duplicate-lines': (props) => <TextUtilitiesEngine {...props} />,
  'text-sorter': (props) => <TextUtilitiesEngine {...props} />,
  'text-reverser': (props) => <TextUtilitiesEngine {...props} />,
  'slug-generator': (props) => <TextUtilitiesEngine {...props} />,
  'character-counter': (props) => <TextUtilitiesEngine {...props} />,
  'line-counter': (props) => <TextUtilitiesEngine {...props} />,
  'reading-time-calculator': (props) => <TextUtilitiesEngine {...props} />,
  'keyword-density-checker': (props) => <TextUtilitiesEngine {...props} />,
  'text-diff-checker': (props) => <TextUtilitiesEngine {...props} />,
  'find-replace-tool': (props) => <TextUtilitiesEngine {...props} />,
  'regex-tester': (props) => <TextUtilitiesEngine {...props} />,
  'regex-generator': (props) => <TextUtilitiesEngine {...props} />,
  'markdown-editor': (props) => <TextUtilitiesEngine {...props} />,
  'markdown-to-html': (props) => <TextUtilitiesEngine {...props} />,
  'html-to-markdown': (props) => <TextUtilitiesEngine {...props} />,
  'remove-extra-spaces': (props) => <TextUtilitiesEngine {...props} />,
  'remove-empty-lines': (props) => <TextUtilitiesEngine {...props} />,
  'random-text-generator': (props) => <TextUtilitiesEngine {...props} />,
  'lorem-ipsum-generator': (props) => <TextUtilitiesEngine {...props} />,
};
