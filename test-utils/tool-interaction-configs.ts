export interface ToolPreset {
  inputs: { label?: string; selector?: string; value: string; index?: number }[];
  actionButtonText?: string;
  expectedOutput?: string;
}

export interface ToolInteractionConfig {
  validPresets: ToolPreset[];
  invalidPresets: ToolPreset[];
}

export const toolInteractionConfigs: Record<string, ToolInteractionConfig> = {
  // Developer Tools
  'json-formatter': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"b": 2, "a": 1}' }],
        actionButtonText: 'Format',
        expectedOutput: '"b": 2',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Format',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-validator': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Validate',
        expectedOutput: 'valid',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Validate',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-minifier': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{\n  "a": 1\n}' }],
        actionButtonText: 'Minify',
        expectedOutput: '{"a":1}',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Minify',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-viewer': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Inspect',
        expectedOutput: 'a',
      },
    ],
    invalidPresets: [],
  },
  'json-compare': {
    validPresets: [
      {
        inputs: [
          { selector: '[aria-label="Input A"]', value: '{"a": 1}' },
          { selector: '[aria-label="Input B"]', value: '{"a": 2}' },
        ],
        actionButtonText: 'Compare',
        expectedOutput: 'modified',
      },
    ],
    invalidPresets: [
      {
        inputs: [
          { selector: '[aria-label="Input A"]', value: '{invalid}' },
          { selector: '[aria-label="Input B"]', value: '{"a": 2}' },
        ],
        actionButtonText: 'Compare',
        expectedOutput: 'Input A',
      },
    ],
  },
  'json-patch-generator': {
    validPresets: [
      {
        inputs: [
          { selector: '[aria-label="Input A"]', value: '{"a": 1}' },
          { selector: '[aria-label="Input B"]', value: '{"a": 2}' },
        ],
        actionButtonText: 'Generate Patch',
        expectedOutput: 'replace',
      },
    ],
    invalidPresets: [
      {
        inputs: [
          { selector: '[aria-label="Input A"]', value: '{invalid}' },
          { selector: '[aria-label="Input B"]', value: '{"a": 2}' },
        ],
        actionButtonText: 'Generate Patch',
        expectedOutput: 'Input A',
      },
    ],
  },
  'json-search': {
    validPresets: [
      {
        inputs: [
          { selector: '[data-testid="mock-monaco-editor"]', value: '{"a": 1, "b": 2}' },
          { selector: 'input[placeholder="Search query"]', value: 'a' },
        ],
        actionButtonText: 'Search',
        expectedOutput: 'a',
      },
    ],
    invalidPresets: [
      {
        inputs: [
          { selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' },
          { selector: 'input[placeholder="Search query"]', value: 'a' },
        ],
        actionButtonText: 'Search',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-flatten': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"a": {"b": 1}}' }],
        actionButtonText: 'Convert',
        expectedOutput: '"a.b": 1',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-unflatten': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"a.b": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: '"b": 1',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-escape': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: '\\"a\\"',
      },
    ],
    invalidPresets: [],
  },
  'json-unescape': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '"{\\"a\\":1}"' }],
        actionButtonText: 'Convert',
        expectedOutput: 'a',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: 'invalid' }],
        actionButtonText: 'Convert',
        expectedOutput: 'valid',
      },
    ],
  },
  'json-key-extractor': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"a": 1, "b": {"c": 2}}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'allKeys',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-array-tool': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '[1, 2, 2, 3]' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Array deduplicated.',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"not": "array"}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'array',
      },
    ],
  },
  'json-schema-generator': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Generate',
        expectedOutput: 'Schema',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Generate',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-to-typescript': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'interface',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-to-zod': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'z.object',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-to-graphql': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'type',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-to-prisma': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'model',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-to-csharp': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'class',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-to-java': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'class',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-to-python': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'dataclass',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-to-go': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'struct',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-to-rust': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'struct',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-to-yaml': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'a: 1',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'yaml-to-json': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: 'a: 1\nb: 2' }],
        actionButtonText: 'Convert',
        expectedOutput: '"a": 1',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: 'invalid: - : :' }],
        actionButtonText: 'Convert',
        expectedOutput: 'YAML',
      },
    ],
  },
  'json-to-xml': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"root": {"a": 1}}' }],
        actionButtonText: 'Convert',
        expectedOutput: '<root>',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'xml-to-json': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '<root><a>1</a></root>' }],
        actionButtonText: 'Convert',
        expectedOutput: '"a": "1"',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '<root><a>1' }],
        actionButtonText: 'Convert',
        expectedOutput: 'XML',
      },
    ],
  },
  'json-to-csv': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '[{"name": "John", "age": 30}]' }],
        actionButtonText: 'Convert',
        expectedOutput: 'name,age\nJohn,30',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'csv-to-json': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: 'name,age\nJohn,30' }],
        actionButtonText: 'Convert',
        expectedOutput: '"name": "John"',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: 'only_header' }],
        actionButtonText: 'Convert',
        expectedOutput: 'headers',
      },
    ],
  },
  'json-to-excel': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '[{"name": "John", "age": 30}]' }],
        actionButtonText: 'Convert',
        expectedOutput: 'name,age\nJohn,30',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'excel-to-json': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: 'name,age\nJohn,30' }],
        actionButtonText: 'Convert',
        expectedOutput: '"name": "John"',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: 'only_header' }],
        actionButtonText: 'Convert',
        expectedOutput: 'headers',
      },
    ],
  },
  'coco-to-yolo': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"images": [], "annotations": [], "categories": []}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'converted',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'yolo-to-coco': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '0 0.5 0.5 0.2 0.2' }],
        actionButtonText: 'Convert',
        expectedOutput: 'annotations',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: 'invalid yolo row' }],
        actionButtonText: 'Convert',
        expectedOutput: 'YOLO validation failed.',
      },
    ],
  },
  'labelme-to-yolo': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"shapes": [], "imagePath": "test.jpg", "imageWidth": 100, "imageHeight": 100}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'converted',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'yolo-to-labelme': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '0 0.5 0.5 0.2 0.2' }],
        actionButtonText: 'Convert',
        expectedOutput: 'shapes',
      },
    ],
    invalidPresets: [],
  },
  'coco-validator': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"images": [], "annotations": [], "categories": []}' }],
        actionButtonText: 'Validate',
        expectedOutput: 'valid',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Validate',
        expectedOutput: 'Expected',
      },
    ],
  },
  'yolo-validator': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '0 0.5 0.5 0.2 0.2' }],
        actionButtonText: 'Validate',
        expectedOutput: 'valid',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: 'invalid_row' }],
        actionButtonText: 'Validate',
        expectedOutput: 'issues',
      },
    ],
  },
  'dataset-merger': {
    validPresets: [
      {
        inputs: [
          { selector: '[aria-label="Input A"]', value: '{"images": []}' },
          { selector: '[aria-label="Input B"]', value: '{"images": []}' },
        ],
        actionButtonText: 'Merge',
        expectedOutput: 'merged',
      },
    ],
    invalidPresets: [],
  },
  'annotation-viewer': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{"shapes": [], "imagePath": "test.png"}' }],
        actionButtonText: 'Inspect',
        expectedOutput: 'loaded',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-monaco-editor"]', value: '{invalid}' }],
        actionButtonText: 'Inspect',
        expectedOutput: 'Expected',
      },
    ],
  },
  'url-encoder': {
    validPresets: [
      {
        inputs: [
          { selector: 'textarea[placeholder="Enter text or URL to process..."]', value: 'hello world' },
        ],
        actionButtonText: 'Encode',
        expectedOutput: 'hello%20world',
      },
    ],
    invalidPresets: [],
  },
  'demo-minifier': {
    validPresets: [
      {
        inputs: [],
        expectedOutput: 'Minifier',
      },
    ],
    invalidPresets: [],
  },
  'demo-formatter': {
    validPresets: [
      {
        inputs: [],
        expectedOutput: 'Formatter',
      },
    ],
    invalidPresets: [],
  },

  // AI Tools
  'ai-text-summarizer': {
    validPresets: [
      {
        inputs: [
          { selector: 'textarea[placeholder*="text"]', value: 'This is a very long text to summarize. It contains multiple sentences to make it substantial. We want a clean summary.' },
        ],
        actionButtonText: 'Summarize',
        expectedOutput: 'summary',
      },
    ],
    invalidPresets: [],
  },
  'ai-paragraph-rewriter': {
    validPresets: [
      {
        inputs: [
          { selector: 'textarea[placeholder*="paragraph"]', value: 'This is a draft paragraph that needs polishing.' },
        ],
        actionButtonText: 'Rewrite',
        expectedOutput: 'Concise tone:',
      },
    ],
    invalidPresets: [],
  },

  // Calculators
  'age-calculator': {
    validPresets: [
      {
        inputs: [
          { label: 'birthDate', value: '1995-06-15' },
        ],
        actionButtonText: 'Calculate',
        expectedOutput: '31 years',
      },
    ],
    invalidPresets: [
      {
        inputs: [
          { label: 'birthDate', value: '' },
        ],
        actionButtonText: 'Calculate',
        expectedOutput: 'Enter DOB',
      },
    ],
  },
  'bmi-calculator': {
    validPresets: [
      {
        inputs: [
          { label: 'Height (cm)', value: '175' },
          { label: 'Weight (kg)', value: '70' },
        ],
        actionButtonText: 'Calculate',
        expectedOutput: '22.9',
      },
    ],
    invalidPresets: [
      {
        inputs: [
          { label: 'Height (cm)', value: '0' },
        ],
        actionButtonText: 'Calculate',
        expectedOutput: 'Enter valid metric',
      },
    ],
  },

  // Utilities
  'temperature-converter': {
    validPresets: [
      {
        inputs: [
          { label: 'Temperature input', value: '100' },
        ],
        expectedOutput: 'Converted successfully',
      },
    ],
    invalidPresets: [
      {
        inputs: [
          { label: 'Temperature input', value: 'invalid' },
        ],
        expectedOutput: 'valid number',
      },
    ],
  },

  // Image Tools
  'jpg-png-converter': {
    validPresets: [],
    invalidPresets: [],
  },
  'jpg-webp-converter': {
    validPresets: [],
    invalidPresets: [],
  },
  'image-compressor': {
    validPresets: [],
    invalidPresets: [],
  },
  'image-resizer': {
    validPresets: [],
    invalidPresets: [],
  },
  'universal-image-converter': {
    validPresets: [],
    invalidPresets: [],
  },
  'image-collage-maker': {
    validPresets: [],
    invalidPresets: [],
  },

  // PDF Tools
  'pdf-page-extractor': {
    validPresets: [],
    invalidPresets: [],
  },
  'pdf-to-images': {
    validPresets: [],
    invalidPresets: [],
  },
  'image-to-pdf': {
    validPresets: [],
    invalidPresets: [],
  },
  'pdf-merger': {
    validPresets: [],
    invalidPresets: [],
  },

  // Document Tools
  'doc-text-cleaner': {
    validPresets: [
      {
        inputs: [
          { selector: 'textarea[placeholder*="text"]', value: 'Hello   World!\tThis is   dirty  text.' },
        ],
        actionButtonText: 'Clean',
        expectedOutput: 'cleaned',
      },
    ],
    invalidPresets: [],
  },
  'word-counter-pro': {
    validPresets: [
      {
        inputs: [
          { selector: 'textarea[placeholder*="text"]', value: 'This is a simple sentence.' },
        ],
        expectedOutput: '5',
      },
    ],
    invalidPresets: [],
  },
};
