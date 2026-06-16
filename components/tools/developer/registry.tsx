import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const JsonFormatter = dynamic(() => import('@/components/tools/developer/JsonFormatter'));
const UrlEncoder = dynamic(() => import('@/components/tools/developer/UrlEncoder'));

export const developerToolRenderers: ToolRendererMap = {
  'json-formatter': () => <JsonFormatter />,
  'url-encoder': () => <UrlEncoder />,
};
