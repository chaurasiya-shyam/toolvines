import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const ImageResizer = dynamic(() => import('@/components/tools/image/ImageResizer'));
const ImageCompressor = dynamic(() => import('@/components/tools/image/ImageCompressor'));
const JpgPngConverter = dynamic(() => import('@/components/tools/image/JpgPngConverter'));
const UniversalImageConverter = dynamic(() => import('@/components/tools/image/UniversalImageConverter'));
const ImageCollageMaker = dynamic(() => import('./ImageCollageMaker'));
const ImageToolsEngine = dynamic(() => import('@/components/tools/image/ImageToolsEngine'));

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
  'image-cropper': (props) => <ImageToolsEngine {...props} />,
  'image-rotator': (props) => <ImageToolsEngine {...props} />,
  'image-watermark-tool': (props) => <ImageToolsEngine {...props} />,
  'image-background-remover': (props) => <ImageToolsEngine {...props} />,
  'image-metadata-viewer': (props) => <ImageToolsEngine {...props} />,
  'exif-viewer': (props) => <ImageToolsEngine {...props} />,
  'color-palette-extractor': (props) => <ImageToolsEngine {...props} />,
  'qr-code-generator': (props) => <ImageToolsEngine {...props} />,
  'qr-code-scanner': (props) => <ImageToolsEngine {...props} />,
  'barcode-generator': (props) => <ImageToolsEngine {...props} />,
};