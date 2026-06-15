import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const PdfMerger = dynamic(() => import('@/components/tools/pdf/PdfMerger'));
const PdfExtractor = dynamic(() => import('@/components/tools/pdf/PdfExtractor'));

export const pdfToolRenderers: ToolRendererMap = {
  'pdf-merger': ({ tool }) => <PdfMerger tool={tool} />,
  'pdf-page-extractor': ({ tool }) => <PdfExtractor tool={tool} />,
};
