import dynamic from 'next/dynamic';
import type { ToolRendererMap } from '@/components/tools/registry-types';

const JsonWorkbench = dynamic(() => import('@/components/tools/developer/JsonWorkbench'));
const UrlEncoder = dynamic(() => import('@/components/tools/developer/UrlEncoder'));
const DemoMinifier = dynamic(() => import('@/components/tools/developer/DemoMinifier'));
const DemoFormatter = dynamic(() => import('@/components/tools/developer/DemoFormatter'));

export const developerToolRenderers: ToolRendererMap = {
  'json-formatter': ({ tool }) => <JsonWorkbench tool={tool} mode="formatter" />,
  'json-validator': ({ tool }) => <JsonWorkbench tool={tool} mode="validator" />,
  'json-minifier': ({ tool }) => <JsonWorkbench tool={tool} mode="minifier" />,
  'json-viewer': ({ tool }) => <JsonWorkbench tool={tool} mode="viewer" />,
  'json-compare': ({ tool }) => <JsonWorkbench tool={tool} mode="compare" />,
  'json-merge': ({ tool }) => <JsonWorkbench tool={tool} mode="merge" />,
  'json-patch-generator': ({ tool }) => <JsonWorkbench tool={tool} mode="patch" />,
  'json-search': ({ tool }) => <JsonWorkbench tool={tool} mode="search" />,
  'json-flatten': ({ tool }) => <JsonWorkbench tool={tool} mode="flatten" />,
  'json-unflatten': ({ tool }) => <JsonWorkbench tool={tool} mode="unflatten" />,
  'json-escape': ({ tool }) => <JsonWorkbench tool={tool} mode="escape" />,
  'json-unescape': ({ tool }) => <JsonWorkbench tool={tool} mode="unescape" />,
  'json-key-extractor': ({ tool }) => <JsonWorkbench tool={tool} mode="keys" />,
  'json-array-tool': ({ tool }) => <JsonWorkbench tool={tool} mode="array" />,
  'json-schema-generator': ({ tool }) => <JsonWorkbench tool={tool} mode="schema" />,
  'json-to-typescript': ({ tool }) => <JsonWorkbench tool={tool} mode="typescript" />,
  'json-to-zod': ({ tool }) => <JsonWorkbench tool={tool} mode="zod" />,
  'json-to-graphql': ({ tool }) => <JsonWorkbench tool={tool} mode="graphql" />,
  'json-to-prisma': ({ tool }) => <JsonWorkbench tool={tool} mode="prisma" />,
  'json-to-csharp': ({ tool }) => <JsonWorkbench tool={tool} mode="csharp" />,
  'json-to-java': ({ tool }) => <JsonWorkbench tool={tool} mode="java" />,
  'json-to-python': ({ tool }) => <JsonWorkbench tool={tool} mode="python" />,
  'json-to-go': ({ tool }) => <JsonWorkbench tool={tool} mode="go" />,
  'json-to-rust': ({ tool }) => <JsonWorkbench tool={tool} mode="rust" />,
  'json-to-yaml': ({ tool }) => <JsonWorkbench tool={tool} mode="json-to-yaml" />,
  'yaml-to-json': ({ tool }) => <JsonWorkbench tool={tool} mode="yaml-to-json" />,
  'json-to-xml': ({ tool }) => <JsonWorkbench tool={tool} mode="json-to-xml" />,
  'xml-to-json': ({ tool }) => <JsonWorkbench tool={tool} mode="xml-to-json" />,
  'json-to-csv': ({ tool }) => <JsonWorkbench tool={tool} mode="json-to-csv" />,
  'csv-to-json': ({ tool }) => <JsonWorkbench tool={tool} mode="csv-to-json" />,
  'json-to-excel': ({ tool }) => <JsonWorkbench tool={tool} mode="json-to-excel" />,
  'excel-to-json': ({ tool }) => <JsonWorkbench tool={tool} mode="excel-to-json" />,
  'coco-to-yolo': ({ tool }) => <JsonWorkbench tool={tool} mode="coco-to-yolo" />,
  'yolo-to-coco': ({ tool }) => <JsonWorkbench tool={tool} mode="yolo-to-coco" />,
  'labelme-to-yolo': ({ tool }) => <JsonWorkbench tool={tool} mode="labelme-to-yolo" />,
  'yolo-to-labelme': ({ tool }) => <JsonWorkbench tool={tool} mode="yolo-to-labelme" />,
  'coco-validator': ({ tool }) => <JsonWorkbench tool={tool} mode="coco-validator" />,
  'yolo-validator': ({ tool }) => <JsonWorkbench tool={tool} mode="yolo-validator" />,
  'dataset-merger': ({ tool }) => <JsonWorkbench tool={tool} mode="dataset-merger" />,
  'annotation-viewer': ({ tool }) => <JsonWorkbench tool={tool} mode="annotation-viewer" />,
  'url-encoder': () => <UrlEncoder />,
  'demo-minifier': ({ tool }) => <DemoMinifier tool={tool} />,
  'demo-formatter': ({ tool }) => <DemoFormatter tool={tool} />,
};
