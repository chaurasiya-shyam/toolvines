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
import UrlEncoder from '@/components/tools/utilities/UrlEncoder';
import type { Tool } from '@/lib/mock-data';
import type { ToolAssistantSuggestion, ToolResultSummary } from '@/lib/tool-types';

const toolMap: Record<string, React.ComponentType<{ tool: Tool }>> = {
  'image-resizer': ImageResizer,
  'image-compressor': ImageCompressor,
  'pdf-merger': PdfMerger,
  'pdf-page-extractor': PdfExtractor,
  'doc-text-cleaner': TextCleaner,
  'word-counter-pro': WordCounter,
  'ai-text-summarizer': TextSummarizer,
  'ai-paragraph-rewriter': ParagraphRewriter,
  'age-calculator': AgeCalculator,
  'bmi-calculator': BmiCalculator,
  'json-formatter': JsonFormatter,
  'url-encoder': UrlEncoder,
};

type ToolInterfaceProps = {
  tool: Tool;
  workflowConfig?: ToolAssistantSuggestion | null;
  onResultChange?: (result: ToolResultSummary | null) => void;
};

export function ToolInterface({ tool, workflowConfig, onResultChange }: ToolInterfaceProps) {
  if (tool.id === 'image-resizer') {
    return (
      <ImageResizer
        tool={tool}
        workflowConfig={workflowConfig}
        onResultChange={onResultChange}
      />
    );
  }

  if (tool.id === 'image-compressor') {
    return (
      <ImageCompressor
        tool={tool}
        workflowConfig={workflowConfig}
        onResultChange={onResultChange}
      />
    );
  }

  const Component = toolMap[tool.id];
  return Component ? <Component tool={tool} /> : null;
}
