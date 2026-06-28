import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const TextCleaner = dynamic(() => import('@/components/tools/document/TextCleaner'));
const WordCounter = dynamic(() => import('@/components/tools/document/WordCounter'));
const CaseConverter = dynamic(() => import('@/components/tools/document/CaseConverter'));
const TextUtilitiesEngine = dynamic(() => import('@/components/tools/document/TextUtilitiesEngine'));
const RegexTester = dynamic(() => import('@/components/tools/document/RegexTester'));
const BiodataMaker = dynamic(() => import('@/components/tools/document/BiodataMaker'));
const ResumeBuilder = dynamic(() => import('@/components/tools/document/ResumeBuilder'));
const WordDocumentViewer = dynamic(() => import('@/components/tools/document/WordDocumentViewer'));

export const documentToolRenderers: ToolRendererMap = {
  'biodata-maker': () => <BiodataMaker />,
  'resume-builder': () => <ResumeBuilder />,
  'word-document-viewer': (props) => <WordDocumentViewer {...props} />,
  'doc-text-cleaner': () => <TextCleaner />,
  'word-counter-pro': () => <WordCounter />,
  'case-converter': () => <CaseConverter />,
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
  'regex-tester': () => <RegexTester />,
  'regex-generator': (props) => <TextUtilitiesEngine {...props} />,
  'markdown-editor': (props) => <TextUtilitiesEngine {...props} />,
  'markdown-to-html': (props) => <TextUtilitiesEngine {...props} />,
  'html-to-markdown': (props) => <TextUtilitiesEngine {...props} />,
  'remove-extra-spaces': (props) => <TextUtilitiesEngine {...props} />,
  'remove-empty-lines': (props) => <TextUtilitiesEngine {...props} />,
  'random-text-generator': (props) => <TextUtilitiesEngine {...props} />,
  'lorem-ipsum-generator': (props) => <TextUtilitiesEngine {...props} />,
};
