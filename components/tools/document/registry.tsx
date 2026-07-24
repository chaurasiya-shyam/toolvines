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
const DuplicateLineRemover = dynamic(() => import('@/components/tools/document/DuplicateLineRemover'));
const TextSorter = dynamic(() => import('@/components/tools/document/TextSorter'));
const TextReverser = dynamic(() => import('@/components/tools/document/TextReverser'));
const SlugGenerator = dynamic(() => import('@/components/tools/document/SlugGenerator'));
const LineCounter = dynamic(() => import('@/components/tools/document/LineCounter'));
const TextDiffChecker = dynamic(() => import('@/components/tools/document/TextDiffChecker'));
const FindReplaceTool = dynamic(() => import('@/components/tools/document/FindReplaceTool'));

const MarkdownEditor = dynamic(() => import('@/components/tools/document/MarkdownEditor'));
const LoremIpsumGenerator = dynamic(() => import('@/components/tools/document/LoremIpsumGenerator'));

export const documentToolRenderers: ToolRendererMap = {
  'biodata-maker': () => <BiodataMaker />,
  'resume-builder': () => <ResumeBuilder />,
  'word-document-viewer': (props) => <WordDocumentViewer {...props} />,
  'doc-text-cleaner': () => <TextCleaner />,
  'word-counter-pro': () => <WordCounter />,
  'case-converter': () => <CaseConverter />,
  'remove-duplicate-lines': () => <DuplicateLineRemover />,
  'text-sorter': () => <TextSorter />,
  'text-reverser': () => <TextReverser />,
  'slug-generator': () => <SlugGenerator />,
  'character-counter': () => <WordCounter />,
  'line-counter': () => <LineCounter />,
  'reading-time-calculator': () => <WordCounter />,
  'keyword-density-checker': () => <WordCounter />,
  'text-diff-checker': () => <TextDiffChecker />,
  'find-replace-tool': () => <FindReplaceTool />,
  'regex-tester': () => <RegexTester />,
  'regex-generator': () => <RegexTester />,
  'markdown-editor': () => <MarkdownEditor />,
  'markdown-to-html': () => <MarkdownEditor />,
  'html-to-markdown': () => <MarkdownEditor />,
  'remove-extra-spaces': () => <TextCleaner />,
  'remove-empty-lines': () => <TextCleaner />,
  'random-text-generator': () => <LoremIpsumGenerator />,
  'lorem-ipsum-generator': () => <LoremIpsumGenerator />,
};
