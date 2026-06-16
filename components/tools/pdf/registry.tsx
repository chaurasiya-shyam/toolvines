import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';
import ImageToPdf from './ImageToPdf';
import PdfToImages from './PdfToImages';

const PdfMerger = dynamic(() => import('./PdfMerger'));
const PdfExtractor = dynamic(() => import('./PdfExtractor'));

export const pdfToolRenderers: ToolRendererMap = {
  'pdf-merger': ({ tool }) => <PdfMerger tool={tool} />,
  'pdf-page-extractor': ({ tool }) => <PdfExtractor tool={tool} />,
  'image-to-pdf': ({ tool }) => <ImageToPdf tool={tool} />,
  'pdf-to-images': ({ tool }) => <PdfToImages tool={tool} />,
};
