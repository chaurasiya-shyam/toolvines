import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const AgeCalculator = dynamic(() => import('@/components/tools/calculators/AgeCalculator'));
const BmiCalculator = dynamic(() => import('@/components/tools/calculators/BmiCalculator'));

export const calculatorToolRenderers: ToolRendererMap = {
  'age-calculator': () => <AgeCalculator />,
  'bmi-calculator': () => <BmiCalculator />,
};
