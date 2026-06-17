import { describe } from 'vitest';
import { runToolRenderTests } from './tool-render-test';
import { runToolValidationTests } from './tool-validation-test';
import { runToolSeoTests } from './tool-seo-test';
import { runToolAccessibilityTests } from './tool-accessibility-test';
import { runToolPerformanceTests } from './tool-performance-test';
import { runToolInteractionTests } from './tool-interaction-test';
import React from 'react';

export const JSON_WORKBENCH_MODES: Record<string, string> = {
  'json-formatter': 'formatter',
  'json-validator': 'validator',
  'json-minifier': 'minifier',
  'json-viewer': 'viewer',
  'json-compare': 'compare',
  'json-merge': 'merge',
  'json-patch-generator': 'patch',
  'json-search': 'search',
  'json-flatten': 'flatten',
  'json-unflatten': 'unflatten',
  'json-escape': 'escape',
  'json-unescape': 'unescape',
  'json-key-extractor': 'keys',
  'json-array-tool': 'array',
  'json-schema-generator': 'schema',
  'json-to-typescript': 'typescript',
  'json-to-zod': 'zod',
  'json-to-graphql': 'graphql',
  'json-to-prisma': 'prisma',
  'json-to-csharp': 'csharp',
  'json-to-java': 'java',
  'json-to-python': 'python',
  'json-to-go': 'go',
  'json-to-rust': 'rust',
  'json-to-yaml': 'json-to-yaml',
  'yaml-to-json': 'yaml-to-json',
  'json-to-xml': 'json-to-xml',
  'xml-to-json': 'xml-to-json',
  'json-to-csv': 'json-to-csv',
  'csv-to-json': 'csv-to-json',
  'json-to-excel': 'json-to-excel',
  'excel-to-json': 'excel-to-json',
  'coco-to-yolo': 'coco-to-yolo',
  'yolo-to-coco': 'yolo-to-coco',
  'labelme-to-yolo': 'labelme-to-yolo',
  'yolo-to-labelme': 'yolo-to-labelme',
  'coco-validator': 'coco-validator',
  'yolo-validator': 'yolo-validator',
  'dataset-merger': 'dataset-merger',
  'annotation-viewer': 'annotation-viewer',
};

export function getComponentProps(toolId: string, tool: any, extra?: any) {
  const mode = JSON_WORKBENCH_MODES[toolId];
  return {
    tool,
    ...(mode ? { mode } : {}),
    ...extra,
  };
}

export interface ToolTestConfig {
  Component: React.ComponentType<any>;
  toolId: string;
  customTests?: () => void;
}

export function defineToolTests(config: ToolTestConfig) {
  describe(`Tool Contract: ${config.toolId}`, () => {
    runToolValidationTests(config.toolId);
    runToolSeoTests(config.toolId);
    runToolRenderTests(config);
    runToolAccessibilityTests(config);
    runToolPerformanceTests(config);
    runToolInteractionTests(config);

    if (config.customTests) {
      describe('Custom Specifications', () => {
        config.customTests!();
      });
    }
  });
}
