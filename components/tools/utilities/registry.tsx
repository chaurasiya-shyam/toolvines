import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const TemperatureConverter = dynamic(() => import('@/components/tools/utilities/TemperatureConverter'));

export const utilityToolRenderers: ToolRendererMap = {
  'temperature-converter': () => <TemperatureConverter />,
};
