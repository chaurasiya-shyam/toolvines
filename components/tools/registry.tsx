import { aiToolRenderers } from '@/components/tools/ai/registry';
import { calculatorToolRenderers } from '@/components/tools/calculators/registry';
import { developerToolRenderers } from '@/components/tools/developer/registry';
import { documentToolRenderers } from '@/components/tools/document/registry';
import { imageToolRenderers } from '@/components/tools/image/registry';
import { pdfToolRenderers } from '@/components/tools/pdf/registry';
import type { ToolRendererMap } from '@/components/tools/registry-types';
import { utilityToolRenderers } from '@/components/tools/utilities/registry';
import { landToolRenderers } from '@/components/tools/land/registry';
import { financeToolRenderers } from '@/components/tools/finance/registry';
import { educationToolRenderers } from '@/components/tools/education/registry';

export const toolRenderers: ToolRendererMap = {
  ...imageToolRenderers,
  ...pdfToolRenderers,
  ...documentToolRenderers,
  ...aiToolRenderers,
  ...calculatorToolRenderers,
  ...developerToolRenderers,
  ...utilityToolRenderers,
  ...landToolRenderers,
  ...financeToolRenderers,
  ...educationToolRenderers,
};

export const registeredToolRendererIds = Object.keys(toolRenderers);
