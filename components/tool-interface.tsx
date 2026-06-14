import ImageResizer from '@/components/tools/image/ImageResizer';
import ImageCompressor from '@/components/tools/image/ImageCompressor';
import PdfMerger from '@/components/tools/pdf/PdfMerger';
import PdfExtractor from '@/components/tools/pdf/PdfExtractor';
import TextCleaner from '@/components/tools/document/TextCleaner';
import WordCounter from '@/components/tools/document/WordCounter';
import TextSummarizer from '@/components/tools/ai/TextSummarizer';
import ParagraphRewriter from '@/components/tools/ai/ParagraphRewriter';
import AgeCalculator from '@/components/tools/calculators/AgeCalculator';
import BmiCalculator from '@/components/tools/calculators/BmiCalculator';
import JsonFormatter from '@/components/tools/utilities/JsonFormatter';
import TemperatureConverter from '@/components/tools/utilities/TemperatureConverter';
import UrlEncoder from '@/components/tools/utilities/UrlEncoder';
import type { Tool } from '@/lib/catalog';
import type { ToolAssistantSuggestion, ToolResultSummary } from '@/lib/tool-types';

type ToolInterfaceProps = {
  tool: Tool;
  workflowConfig?: ToolAssistantSuggestion | null;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

const toolRenderers: Record<string, (props: ToolInterfaceProps) => React.ReactNode> = {
  'image-resizer': ({ tool, workflowConfig, onResultChange }) => (
    <ImageResizer tool={tool} workflowConfig={workflowConfig} onResultChange={onResultChange} />
  ),
  'image-compressor': ({ tool, workflowConfig, onResultChange }) => (
    <ImageCompressor tool={tool} workflowConfig={workflowConfig} onResultChange={onResultChange} />
  ),
  'pdf-merger': ({ tool }) => <PdfMerger tool={tool} />,
  'pdf-page-extractor': ({ tool }) => <PdfExtractor tool={tool} />,
  'doc-text-cleaner': () => <TextCleaner />,
  'word-counter-pro': () => <WordCounter />,
  'ai-text-summarizer': ({ tool }) => <TextSummarizer tool={tool} />,
  'ai-paragraph-rewriter': ({ tool }) => <ParagraphRewriter tool={tool} />,
  'age-calculator': () => <AgeCalculator />,
  'bmi-calculator': () => <BmiCalculator />,
  'temperature-converter': () => <TemperatureConverter />,
  'json-formatter': () => <JsonFormatter />,
  'url-encoder': () => <UrlEncoder />,
};

export function ToolInterface({ tool, workflowConfig, onResultChange }: ToolInterfaceProps) {
  const renderer = toolRenderers[tool.id];
  return renderer ? renderer({ tool, workflowConfig, onResultChange }) : null;
}
