import type { Tool } from '@/lib/catalog/types';
import { categories } from '@/lib/catalog/categories';
import { validateCatalogDataOrThrow } from '@/lib/catalog/schemas';
import { aiTools } from '@/lib/catalog/tools/ai-tools';
import { calculatorTools } from '@/lib/catalog/tools/calculators';
import { documentTools } from '@/lib/catalog/tools/document-tools';
import { imageTools } from '@/lib/catalog/tools/image-tools';
import { pdfTools } from '@/lib/catalog/tools/pdf-tools';
import { developerTools, utilityTools } from '@/lib/catalog/tools/utilities';
import { landTools } from '@/lib/catalog/tools/land';
import { financeTools } from '@/lib/catalog/tools/finance';
import { spaceAstronomyTools } from '@/lib/catalog/tools/space-astronomy';
import { explainersTools } from '@/lib/catalog/tools/explainers';
import { earthSimulationTools } from '@/lib/catalog/tools/earth-simulations';
import { annotationTools } from '@/lib/catalog/tools/annotation-tools';

export { categories, faqs, homeFeatures, homeSteps } from '@/lib/catalog/categories';

/** The full catalogue is about 550 KB. Browser code must use lib/catalog/light.ts instead. */
export const tools: Tool[] = [
  ...imageTools,
  ...pdfTools,
  ...documentTools,
  ...aiTools,
  ...calculatorTools,
  ...developerTools,
  ...utilityTools,
  ...landTools,
  ...financeTools,
  ...spaceAstronomyTools,
  ...explainersTools,
  ...earthSimulationTools,
  ...annotationTools,
];

validateCatalogDataOrThrow({
  categories,
  tools,
});
