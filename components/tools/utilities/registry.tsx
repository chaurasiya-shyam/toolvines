import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const JsonFormatter = dynamic(() => import('@/components/tools/utilities/JsonFormatter'));
const TemperatureConverter = dynamic(() => import('@/components/tools/utilities/TemperatureConverter'));
const UrlEncoder = dynamic(() => import('@/components/tools/utilities/UrlEncoder'));

export const utilityToolRenderers: ToolRendererMap = {
  'temperature-converter': () => <TemperatureConverter />,
  'json-formatter': () => <JsonFormatter />,
  'url-encoder': () => <UrlEncoder />,
};
