import type { ToolManifest } from '@/lib/catalog/types';
import { ageCalculatorManifest } from '@/lib/catalog/manifests/age-calculator.manifest';
import { aiParagraphRewriterManifest } from '@/lib/catalog/manifests/ai-paragraph-rewriter.manifest';
import { aiTextSummarizerManifest } from '@/lib/catalog/manifests/ai-text-summarizer.manifest';
import { annotationViewerManifest } from '@/lib/catalog/manifests/annotation-viewer.manifest';
import { bmiCalculatorManifest } from '@/lib/catalog/manifests/bmi-calculator.manifest';
import { cocoToYoloManifest } from '@/lib/catalog/manifests/coco-to-yolo.manifest';
import { cocoValidatorManifest } from '@/lib/catalog/manifests/coco-validator.manifest';
import { csvToJsonManifest } from '@/lib/catalog/manifests/csv-to-json.manifest';
import { datasetMergerManifest } from '@/lib/catalog/manifests/dataset-merger.manifest';
import { docTextCleanerManifest } from '@/lib/catalog/manifests/doc-text-cleaner.manifest';
import { excelToJsonManifest } from '@/lib/catalog/manifests/excel-to-json.manifest';
import { imageCollageMakerManifest } from '@/lib/catalog/manifests/image-collage-maker.manifest';
import { imageCompressorManifest } from '@/lib/catalog/manifests/image-compressor.manifest';
import { imageResizerManifest } from '@/lib/catalog/manifests/image-resizer.manifest';
import { imageToPdfManifest } from '@/lib/catalog/manifests/image-to-pdf.manifest';
import { jpgPngConverterManifest } from '@/lib/catalog/manifests/jpg-png-converter.manifest';
import { jpgWebpConverterManifest } from '@/lib/catalog/manifests/jpg-webp-converter.manifest';
import { jsonArrayToolManifest } from '@/lib/catalog/manifests/json-array-tool.manifest';
import { jsonCompareManifest } from '@/lib/catalog/manifests/json-compare.manifest';
import { jsonEscapeManifest } from '@/lib/catalog/manifests/json-escape.manifest';
import { jsonFlattenManifest } from '@/lib/catalog/manifests/json-flatten.manifest';
import { jsonFormatterManifest } from '@/lib/catalog/manifests/json-formatter.manifest';
import { jsonKeyExtractorManifest } from '@/lib/catalog/manifests/json-key-extractor.manifest';
import { jsonMergeManifest } from '@/lib/catalog/manifests/json-merge.manifest';
import { jsonMinifierManifest } from '@/lib/catalog/manifests/json-minifier.manifest';
import { jsonPatchGeneratorManifest } from '@/lib/catalog/manifests/json-patch-generator.manifest';
import { jsonSchemaGeneratorManifest } from '@/lib/catalog/manifests/json-schema-generator.manifest';
import { jsonSearchManifest } from '@/lib/catalog/manifests/json-search.manifest';
import { jsonToCsharpManifest } from '@/lib/catalog/manifests/json-to-csharp.manifest';
import { jsonToCsvManifest } from '@/lib/catalog/manifests/json-to-csv.manifest';
import { jsonToExcelManifest } from '@/lib/catalog/manifests/json-to-excel.manifest';
import { jsonToGoManifest } from '@/lib/catalog/manifests/json-to-go.manifest';
import { jsonToGraphqlManifest } from '@/lib/catalog/manifests/json-to-graphql.manifest';
import { jsonToJavaManifest } from '@/lib/catalog/manifests/json-to-java.manifest';
import { jsonToPrismaManifest } from '@/lib/catalog/manifests/json-to-prisma.manifest';
import { jsonToPythonManifest } from '@/lib/catalog/manifests/json-to-python.manifest';
import { jsonToRustManifest } from '@/lib/catalog/manifests/json-to-rust.manifest';
import { jsonToTypescriptManifest } from '@/lib/catalog/manifests/json-to-typescript.manifest';
import { jsonToXmlManifest } from '@/lib/catalog/manifests/json-to-xml.manifest';
import { jsonToYamlManifest } from '@/lib/catalog/manifests/json-to-yaml.manifest';
import { jsonToZodManifest } from '@/lib/catalog/manifests/json-to-zod.manifest';
import { jsonUnescapeManifest } from '@/lib/catalog/manifests/json-unescape.manifest';
import { jsonUnflattenManifest } from '@/lib/catalog/manifests/json-unflatten.manifest';
import { jsonValidatorManifest } from '@/lib/catalog/manifests/json-validator.manifest';
import { jsonViewerManifest } from '@/lib/catalog/manifests/json-viewer.manifest';
import { labelmeToYoloManifest } from '@/lib/catalog/manifests/labelme-to-yolo.manifest';
import { pdfMergerManifest } from '@/lib/catalog/manifests/pdf-merger.manifest';
import { pdfPageExtractorManifest } from '@/lib/catalog/manifests/pdf-page-extractor.manifest';
import { pdfToImagesManifest } from '@/lib/catalog/manifests/pdf-to-images.manifest';
import { temperatureConverterManifest } from '@/lib/catalog/manifests/temperature-converter.manifest';
import { universalImageConverterManifest } from '@/lib/catalog/manifests/universal-image-converter.manifest';
import { urlEncoderManifest } from '@/lib/catalog/manifests/url-encoder.manifest';
import { wordCounterProManifest } from '@/lib/catalog/manifests/word-counter-pro.manifest';
import { xmlToJsonManifest } from '@/lib/catalog/manifests/xml-to-json.manifest';
import { yamlToJsonManifest } from '@/lib/catalog/manifests/yaml-to-json.manifest';
import { yoloToCocoManifest } from '@/lib/catalog/manifests/yolo-to-coco.manifest';
import { yoloToLabelmeManifest } from '@/lib/catalog/manifests/yolo-to-labelme.manifest';
import { yoloValidatorManifest } from '@/lib/catalog/manifests/yolo-validator.manifest';
import { demoMinifierManifest } from '@/lib/catalog/manifests/demo-minifier.manifest';
import { demoFormatterManifest } from '@/lib/catalog/manifests/demo-formatter.manifest';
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
  ageCalculatorManifest,
  aiParagraphRewriterManifest,
  aiTextSummarizerManifest,
  annotationViewerManifest,
  bmiCalculatorManifest,
  cocoToYoloManifest,
  cocoValidatorManifest,
  csvToJsonManifest,
  datasetMergerManifest,
  docTextCleanerManifest,
  excelToJsonManifest,
  imageCollageMakerManifest,
  imageCompressorManifest,
  imageResizerManifest,
  imageToPdfManifest,
  jpgPngConverterManifest,
  jpgWebpConverterManifest,
  jsonArrayToolManifest,
  jsonCompareManifest,
  jsonEscapeManifest,
  jsonFlattenManifest,
  jsonFormatterManifest,
  jsonKeyExtractorManifest,
  jsonMergeManifest,
  jsonMinifierManifest,
  jsonPatchGeneratorManifest,
  jsonSchemaGeneratorManifest,
  jsonSearchManifest,
  jsonToCsharpManifest,
  jsonToCsvManifest,
  jsonToExcelManifest,
  jsonToGoManifest,
  jsonToGraphqlManifest,
  jsonToJavaManifest,
  jsonToPrismaManifest,
  jsonToPythonManifest,
  jsonToRustManifest,
  jsonToTypescriptManifest,
  jsonToXmlManifest,
  jsonToYamlManifest,
  jsonToZodManifest,
  jsonUnescapeManifest,
  jsonUnflattenManifest,
  jsonValidatorManifest,
  jsonViewerManifest,
  labelmeToYoloManifest,
  pdfMergerManifest,
  pdfPageExtractorManifest,
  pdfToImagesManifest,
  temperatureConverterManifest,
  universalImageConverterManifest,
  urlEncoderManifest,
  wordCounterProManifest,
  xmlToJsonManifest,
  yamlToJsonManifest,
  yoloToCocoManifest,
  yoloToLabelmeManifest,
  yoloValidatorManifest,
  demoMinifierManifest,
  demoFormatterManifest,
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
