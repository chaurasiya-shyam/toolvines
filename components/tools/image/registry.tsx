import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const ImageResizer = dynamic(() => import('@/components/tools/image/ImageResizer'));
const SocialMediaResizer = dynamic(() => import('@/components/tools/image/SocialMediaResizer'));
const ImageCompressor = dynamic(() => import('@/components/tools/image/ImageCompressor'));
const JpgPngConverter = dynamic(() => import('@/components/tools/image/JpgPngConverter'));
const UniversalImageConverter = dynamic(() => import('@/components/tools/image/UniversalImageConverter'));
const ImageCollageMaker = dynamic(() => import('./ImageCollageMaker'));
const ImageCropper = dynamic(() => import('./ImageCropper'));
const ImageRotator = dynamic(() => import('./ImageRotator'));
const ImageWatermarkTool = dynamic(() => import('./ImageWatermarkTool'));
const ImageBackgroundRemover = dynamic(() => import('./ImageBackgroundRemover'));
const ImageMetadataViewer = dynamic(() => import('./ImageMetadataViewer'));
const ExifViewer = dynamic(() => import('./ExifViewer'));
const ColorPaletteExtractor = dynamic(() => import('./ColorPaletteExtractor'));
const QrCodeGenerator = dynamic(() => import('./QrCodeGenerator'));
const QrCodeScanner = dynamic(() => import('./QrCodeScanner'));
const BarcodeGenerator = dynamic(() => import('./BarcodeGenerator'));
const VideoEditor = dynamic(() => import('./VideoEditor'));
const ScreenshotMockupSuite = dynamic(() => import('@/components/tools/image/ScreenshotMockupSuite'));
const ImageDiffViewer = dynamic(() => import('@/components/tools/image/ImageDiffViewer'));
const HumanBodyExplorer = dynamic(() => import('./HumanBodyExplorer'));

// Phase 2 new tools
const ImageToText = dynamic(() => import('./ImageToText'));
const SvgToPng = dynamic(() => import('./SvgToPng'));
const BatchImageCompressor = dynamic(() => import('./BatchImageCompressor'));
const ImageUpscaler = dynamic(() => import('./ImageUpscaler'));

export const imageToolRenderers: ToolRendererMap = {
  'image-resizer': ({ tool, workflowConfig, onResultChange }) => (
    <ImageResizer tool={tool} workflowConfig={workflowConfig} onResultChange={onResultChange} />
  ),

  'social-media-resizer': ({ tool, workflowConfig, onResultChange }) => (
    <SocialMediaResizer tool={tool} workflowConfig={workflowConfig} onResultChange={onResultChange} />
  ),

  'instagram-resizer': ({ tool, workflowConfig, onResultChange }) => (
    <SocialMediaResizer tool={tool} workflowConfig={workflowConfig} onResultChange={onResultChange} />
  ),

  'facebook-resizer': ({ tool, workflowConfig, onResultChange }) => (
    <SocialMediaResizer tool={tool} workflowConfig={workflowConfig} onResultChange={onResultChange} />
  ),

  'youtube-resizer': ({ tool, workflowConfig, onResultChange }) => (
    <SocialMediaResizer tool={tool} workflowConfig={workflowConfig} onResultChange={onResultChange} />
  ),

  'linkedin-resizer': ({ tool, workflowConfig, onResultChange }) => (
    <SocialMediaResizer tool={tool} workflowConfig={workflowConfig} onResultChange={onResultChange} />
  ),

  'twitter-resizer': ({ tool, workflowConfig, onResultChange }) => (
    <SocialMediaResizer tool={tool} workflowConfig={workflowConfig} onResultChange={onResultChange} />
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
  'video-editor': ({ tool, workflowConfig, onResultChange }) => (
    <VideoEditor tool={tool} workflowConfig={workflowConfig} onResultChange={onResultChange} />
  ),
  'screenshot-mockup-suite': (props) => <ScreenshotMockupSuite {...props} />,
  'image-cropper': (props) => <ImageCropper {...props} />,
  'image-rotator': (props) => <ImageRotator {...props} />,
  'image-watermark-tool': (props) => <ImageWatermarkTool {...props} />,
  'image-background-remover': (props) => <ImageBackgroundRemover {...props} />,
  'image-metadata-viewer': (props) => <ImageMetadataViewer {...props} />,
  'exif-viewer': (props) => <ExifViewer {...props} />,
  'color-palette-extractor': (props) => <ColorPaletteExtractor {...props} />,
  'qr-code-generator': (props) => <QrCodeGenerator {...props} />,
  'qr-code-scanner': (props) => <QrCodeScanner {...props} />,
  'barcode-generator': (props) => <BarcodeGenerator {...props} />,
  'image-diff-viewer': (props) => <ImageDiffViewer {...props} />,
  'human-body-explorer': (props) => <HumanBodyExplorer {...props} />,

  // Phase 2
  'image-to-text': (props) => <ImageToText {...props} />,
  'svg-to-png': (props) => <SvgToPng {...props} />,
  'batch-image-compressor': (props) => <BatchImageCompressor {...props} />,
  'image-upscaler': (props) => <ImageUpscaler {...props} />,
};