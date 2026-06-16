import type { ToolManifest } from '@/lib/catalog/types';
import { aiParagraphRewriterManifest } from '@/lib/catalog/manifests/ai-paragraph-rewriter.manifest';
import { aiTextSummarizerManifest } from '@/lib/catalog/manifests/ai-text-summarizer.manifest';
import { ageCalculatorManifest } from '@/lib/catalog/manifests/age-calculator.manifest';
import { bmiCalculatorManifest } from '@/lib/catalog/manifests/bmi-calculator.manifest';
import { docTextCleanerManifest } from '@/lib/catalog/manifests/doc-text-cleaner.manifest';
import { imageCollageMakerManifest } from '@/lib/catalog/manifests/image-collage-maker.manifest';
import { imageCompressorManifest } from '@/lib/catalog/manifests/image-compressor.manifest';
import { imageToPdfManifest } from '@/lib/catalog/manifests/image-to-pdf.manifest';
import { jpgPngConverterManifest } from '@/lib/catalog/manifests/jpg-png-converter.manifest';
import { jpgWebpConverterManifest } from '@/lib/catalog/manifests/jpg-webp-converter.manifest';
import { imageResizerManifest } from '@/lib/catalog/manifests/image-resizer.manifest';
import { jsonFormatterManifest } from '@/lib/catalog/manifests/json-formatter.manifest';
import { pdfMergerManifest } from '@/lib/catalog/manifests/pdf-merger.manifest';
import { pdfPageExtractorManifest } from '@/lib/catalog/manifests/pdf-page-extractor.manifest';
import { pdfToImagesManifest } from '@/lib/catalog/manifests/pdf-to-images.manifest';
import { temperatureConverterManifest } from '@/lib/catalog/manifests/temperature-converter.manifest';
import { universalImageConverterManifest } from '@/lib/catalog/manifests/universal-image-converter.manifest';
import { urlEncoderManifest } from '@/lib/catalog/manifests/url-encoder.manifest';
import { wordCounterProManifest } from '@/lib/catalog/manifests/word-counter-pro.manifest';
import { validateManifestRegistryOrThrow } from '@/lib/catalog/schemas';

const defaultManifest: ToolManifest = {
  toolId: '',
  assistant: null,
  presets: [],
  schema: {
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    price: '0',
    priceCurrency: 'USD',
    faqCount: 4,
  },
};

const manifests: ToolManifest[] = [
  imageResizerManifest,
  imageCompressorManifest,
  imageCollageMakerManifest,
  jpgPngConverterManifest,
  jpgWebpConverterManifest,
  universalImageConverterManifest,
  pdfMergerManifest,
  pdfPageExtractorManifest,
  imageToPdfManifest,
  pdfToImagesManifest,
  docTextCleanerManifest,
  wordCounterProManifest,
  aiTextSummarizerManifest,
  aiParagraphRewriterManifest,
  ageCalculatorManifest,
  bmiCalculatorManifest,
  jsonFormatterManifest,
  temperatureConverterManifest,
  urlEncoderManifest,
];

validateManifestRegistryOrThrow(manifests);

export const registeredToolManifestIds = manifests.map((manifest) => manifest.toolId);

const manifestByToolId = new Map(manifests.map((manifest) => [manifest.toolId, manifest]));

export function getToolManifest(toolId: string): ToolManifest {
  const manifest = manifestByToolId.get(toolId);
  if (!manifest) {
    return {
      ...defaultManifest,
      toolId,
    };
  }

  return {
    ...defaultManifest,
    ...manifest,
    schema: {
      ...defaultManifest.schema,
      ...manifest.schema,
    },
    presets: manifest.presets ?? [],
    assistant: manifest.assistant ?? null,
  };
}

