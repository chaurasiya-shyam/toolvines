import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';
import ImageToPdf from './ImageToPdf';
import PdfToImages from './PdfToImages';

const PdfMerger = dynamic(() => import('./PdfMerger'));
const PdfExtractor = dynamic(() => import('./PdfExtractor'));
const PdfToolsEngine = dynamic(() => import('@/components/tools/pdf/PdfToolsEngine'));
const WordToPdf = dynamic(() => import('./WordToPdf'));
const PdfToWord = dynamic(() => import('./PdfToWord'));

export const pdfToolRenderers: ToolRendererMap = {
  'pdf-merger': ({ tool }) => <PdfMerger tool={tool} />,
  'pdf-page-extractor': ({ tool }) => <PdfExtractor tool={tool} />,
  'image-to-pdf': ({ tool }) => <ImageToPdf tool={tool} />,
  'pdf-to-images': ({ tool }) => <PdfToImages tool={tool} />,
  'pdf-compressor': (props) => <PdfToolsEngine {...props} />,
  'pdf-splitter': (props) => <PdfToolsEngine {...props} />,
  'pdf-rotator': (props) => <PdfToolsEngine {...props} />,
  'pdf-page-remover': (props) => <PdfToolsEngine {...props} />,
  'pdf-unlocker': (props) => <PdfToolsEngine {...props} />,
  'pdf-password-remover': (props) => <PdfToolsEngine {...props} tool={{ ...props.tool, id: 'pdf-unlocker' }} />,
  'pdf-protector': (props) => <PdfToolsEngine {...props} />,
  'pdf-watermark-tool': (props) => <PdfToolsEngine {...props} />,
  'pdf-page-numbering': (props) => <PdfToolsEngine {...props} />,
  'pdf-metadata-viewer': (props) => <PdfToolsEngine {...props} />,
  'pdf-ocr-tool': (props) => <PdfToolsEngine {...props} />,
  'pdf-signature-verifier': (props) => <PdfToolsEngine {...props} />,
  'pdf-signer': (props) => <PdfToolsEngine {...props} />,
  'word-to-pdf': (props) => <WordToPdf {...props} />,
  'pdf-to-word': (props) => <PdfToWord {...props} />,
};
