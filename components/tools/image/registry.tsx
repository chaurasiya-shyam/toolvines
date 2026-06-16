import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const ImageResizer = dynamic(() => import('@/components/tools/image/ImageResizer'));
const ImageCompressor = dynamic(() => import('@/components/tools/image/ImageCompressor'));
const JpgPngConverter = dynamic(() => import('@/components/tools/image/JpgPngConverter'));
const UniversalImageConverter = dynamic(() => import('@/components/tools/image/UniversalImageConverter'));
const ImageCollageMaker = dynamic(() => import('./ImageCollageMaker'));

export const imageToolRenderers: ToolRendererMap = {
  'image-resizer': ({ tool, workflowConfig, onResultChange }) => (
    <ImageResizer tool={tool} workflowConfig={workflowConfig} onResultChange={onResultChange} />
  ),

  'image-compressor': ({ tool, workflowConfig, onResultChange }) => (
    <ImageCompressor tool={tool} workflowConfig={workflowConfig} onResultChange={onResultChange} />
  ),

  'jpg-png-converter': ({ tool, workflowConfig, onResultChange }) => (
    <JpgPngConverter tool={tool} workflowConfig={workflowConfig} onResultChange={onResultChange} />
  ),

  'jpg-webp-converter': ({ tool, workflowConfig, onResultChange }) => (
    <UniversalImageConverter tool={tool} workflowConfig={workflowConfig} onResultChange={onResultChange} />
  ),

  'universal-image-converter': ({ tool, workflowConfig, onResultChange }) => (
    <UniversalImageConverter tool={tool} workflowConfig={workflowConfig} onResultChange={onResultChange} />
  ),

  'image-collage-maker': ({ tool, workflowConfig, onResultChange }) => (
    <ImageCollageMaker tool={tool} workflowConfig={workflowConfig} onResultChange={onResultChange} />
  ),
};