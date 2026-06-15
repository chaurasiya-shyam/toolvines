import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const ImageResizer = dynamic(() => import('@/components/tools/image/ImageResizer'));
const ImageCompressor = dynamic(() => import('@/components/tools/image/ImageCompressor'));

export const imageToolRenderers: ToolRendererMap = {
  'image-resizer': ({ tool, workflowConfig, onResultChange }) => (
    <ImageResizer tool={tool} workflowConfig={workflowConfig} onResultChange={onResultChange} />
  ),
  'image-compressor': ({ tool, workflowConfig, onResultChange }) => (
    <ImageCompressor tool={tool} workflowConfig={workflowConfig} onResultChange={onResultChange} />
  ),
};
