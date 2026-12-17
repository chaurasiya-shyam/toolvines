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
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"b": 2, "a": 1}' }],
        actionButtonText: 'Format',
        expectedOutput: '"b": 2',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Format',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-validator': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Validate',
        expectedOutput: 'valid',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Validate',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-minifier': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{\n  "a": 1\n}' }],
        actionButtonText: 'Minify',
        expectedOutput: '{"a":1}',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Minify',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-viewer': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"a": 1}' }],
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
          { selector: '[data-testid="mock-ace-editor"]', value: '{"a": 1, "b": 2}' },
          { selector: 'input[placeholder="Search query"]', value: 'a' },
        ],
        actionButtonText: 'Search',
        expectedOutput: 'a',
      },
    ],
    invalidPresets: [
      {
        inputs: [
          { selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' },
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
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"a": {"b": 1}}' }],
        actionButtonText: 'Convert',
        expectedOutput: '"a.b": 1',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-unflatten': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"a.b": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: '"b": 1',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-escape': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: '\\"a\\"',
      },
    ],
    invalidPresets: [],
  },
  'json-unescape': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '"{\\"a\\":1}"' }],
        actionButtonText: 'Convert',
        expectedOutput: 'a',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: 'invalid' }],
        actionButtonText: 'Convert',
        expectedOutput: 'valid',
      },
    ],
  },
  'json-key-extractor': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"a": 1, "b": {"c": 2}}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'totalKeys',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-array-tool': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '[1, 2, 2, 3]' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Array deduplicated',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"not": "array"}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'array',
      },
    ],
  },
  'json-schema-generator': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Generate',
        expectedOutput: 'Schema',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Generate',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-to-typescript': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'interface',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-to-zod': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'z.object',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-to-graphql': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'type',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-to-prisma': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'model',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-to-csharp': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'class',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-to-java': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'class',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-to-python': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'dataclass',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-to-go': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'struct',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-to-rust': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'struct',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'json-to-yaml': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"a": 1}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'a: 1',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'yaml-to-json': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: 'a: 1\nb: 2' }],
        actionButtonText: 'Convert',
        expectedOutput: '"a": 1',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: 'invalid: - : :' }],
        actionButtonText: 'Convert',
        expectedOutput: 'YAML',
      },
    ],
  },
  'json-to-xml': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"root": {"a": 1}}' }],
        actionButtonText: 'Convert',
        expectedOutput: '<root>',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'xml-to-json': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '<root><a>1</a></root>' }],
        actionButtonText: 'Convert',
        expectedOutput: '"a": "1"',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '<root><a>1' }],
        actionButtonText: 'Convert',
        expectedOutput: 'XML',
      },
    ],
  },
  'json-to-csv': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '[{"name": "John", "age": 30}]' }],
        actionButtonText: 'Convert',
        expectedOutput: 'name,age\nJohn,30',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'csv-to-json': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: 'name,age\nJohn,30' }],
        actionButtonText: 'Convert',
        expectedOutput: '"name": "John"',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: 'only_header' }],
        actionButtonText: 'Convert',
        expectedOutput: 'headers',
      },
    ],
  },
  'json-to-excel': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '[{"name": "John", "age": 30}]' }],
        actionButtonText: 'Convert',
        expectedOutput: 'name,age\nJohn,30',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'excel-to-json': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: 'name,age\nJohn,30' }],
        actionButtonText: 'Convert',
        expectedOutput: '"name": "John"',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: 'only_header' }],
        actionButtonText: 'Convert',
        expectedOutput: 'headers',
      },
    ],
  },
  'coco-to-yolo': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"images": [], "annotations": [], "categories": []}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'converted',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'yolo-to-coco': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '0 0.5 0.5 0.2 0.2' }],
        actionButtonText: 'Convert',
        expectedOutput: 'annotations',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: 'invalid yolo row' }],
        actionButtonText: 'Convert',
        expectedOutput: 'YOLO validation failed.',
      },
    ],
  },
  'labelme-to-yolo': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"shapes": [], "imagePath": "test.jpg", "imageWidth": 100, "imageHeight": 100}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'converted',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Convert',
        expectedOutput: 'Expected',
      },
    ],
  },
  'yolo-to-labelme': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '0 0.5 0.5 0.2 0.2' }],
        actionButtonText: 'Convert',
        expectedOutput: 'shapes',
      },
    ],
    invalidPresets: [],
  },
  'coco-validator': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{"images": [], "annotations": [], "categories": []}' }],
        actionButtonText: 'Validate',
        expectedOutput: 'valid',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '{invalid}' }],
        actionButtonText: 'Validate',
        expectedOutput: 'Expected',
      },
    ],
  },
  'yolo-validator': {
    validPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: '0 0.5 0.5 0.2 0.2' }],
        actionButtonText: 'Validate',
        expectedOutput: 'valid',
      },
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '[data-testid="mock-ace-editor"]', value: 'invalid_row' }],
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
        inputs: [],
        expectedOutput: 'Annotation Studio',
      },
    ],
    invalidPresets: [],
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
          { selector: '#project-title-input', value: 'Q3 Financial Report' },
          { selector: '#project-details-input', value: 'This is a very long text to summarize. It contains multiple sentences to make it substantial. We want a clean summary with key points extracted.' },
        ],
        actionButtonText: 'Generate',
        expectedOutput: 'Summary',
      },
    ],
    invalidPresets: [],
  },
  'ai-paragraph-rewriter': {
    validPresets: [
      {
        inputs: [
          { selector: '#project-title-input', value: 'Product description rewrite' },
          { selector: '#project-details-input', value: 'This is a draft paragraph that needs polishing and better clarity.' },
        ],
        actionButtonText: 'Generate',
        expectedOutput: 'Rewritten',
      },
    ],
    invalidPresets: [],
  },

  // Calculators
  'age-calculator': {
    validPresets: [
      {
        inputs: [
          { label: 'Date of Birth', value: '1995-06-15' },
          { label: 'Calculate Age on Date', value: '2026-06-21' },
        ],
        actionButtonText: 'Calculate',
        expectedOutput: '31',
      },
    ],
    invalidPresets: [
      {
        inputs: [
          { label: 'Date of Birth', value: '' },
        ],
        expectedOutput: 'Please enter your Date of Birth',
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
  'social-media-resizer': {
    validPresets: [],
    invalidPresets: [],
  },
  'instagram-resizer': {
    validPresets: [],
    invalidPresets: [],
  },
  'facebook-resizer': {
    validPresets: [],
    invalidPresets: [],
  },
  'youtube-resizer': {
    validPresets: [],
    invalidPresets: [],
  },
  'linkedin-resizer': {
    validPresets: [],
    invalidPresets: [],
  },
  'twitter-resizer': {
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
          { selector: 'textarea[placeholder*="text"]', value: 'Hello   World!   This is   dirty  text.' },
        ],
        expectedOutput: 'Hello World! This is dirty text.',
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

  'length-converter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'weight-converter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'volume-converter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'speed-converter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'pressure-converter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'energy-converter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'power-converter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'torque-converter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'density-converter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'fuel-economy-converter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'data-storage-converter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'frequency-converter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'angle-converter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'area-converter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'currency-converter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'case-converter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'remove-duplicate-lines': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'text-sorter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'text-reverser': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'slug-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'character-counter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'line-counter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'reading-time-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'keyword-density-checker': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'text-diff-checker': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'find-replace-tool': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'regex-tester': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'regex-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'markdown-editor': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'markdown-to-html': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'html-to-markdown': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'remove-extra-spaces': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'remove-empty-lines': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'random-text-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'lorem-ipsum-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'base64-encoder-decoder': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'hash-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'sha256-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'md5-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'uuid-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'password-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'password-strength-checker': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'jwt-decoder': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'jwt-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'url-parser': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'html-formatter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'css-formatter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'js-formatter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'sql-formatter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'xml-formatter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'xml-validator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'yaml-validator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'csv-viewer': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'csv-formatter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'curl-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'api-request-builder': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'http-header-parser': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'user-agent-parser': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'color-picker': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'color-contrast-checker': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'css-box-shadow-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'css-gradient-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'glassmorphism-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'neumorphism-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'flexbox-playground': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'css-grid-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'svg-blob-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'svg-wave-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'css-animation-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'css-button-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'image-cropper': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'image-rotator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'image-watermark-tool': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'image-background-remover': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'image-metadata-viewer': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'exif-viewer': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'color-palette-extractor': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'qr-code-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'qr-code-scanner': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'barcode-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'pdf-compressor': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'pdf-splitter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'pdf-rotator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'pdf-page-remover': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'pdf-unlocker': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'pdf-protector': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'pdf-watermark-tool': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'pdf-page-numbering': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'pdf-metadata-viewer': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'pdf-ocr-tool': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'commit-message-generator': {
    validPresets: [
      {
        inputs: [
          { selector: '#project-title-input', value: 'auth' },
          { selector: '#project-details-input', value: 'Refactor inputs verification logic, clean up error boundaries inside auth callbacks.' },
        ],
        actionButtonText: 'Generate',
        expectedOutput: 'feat(auth)',
      }
    ],
    invalidPresets: [],
  },
  'readme-generator': {
    validPresets: [
      {
        inputs: [
          { selector: '#project-title-input', value: 'ToolVines CLI' },
          { selector: '#project-details-input', value: 'Fast browser and CLI utilities for PDF and developer workflows.' },
        ],
        actionButtonText: 'Generate AI Draft',
        expectedOutput: 'ToolVines CLI',
      }
    ],
    invalidPresets: [
      {
        inputs: [{ selector: '#project-title-input', value: '' }],
        actionButtonText: 'Generate AI Draft',
        expectedOutput: 'required',
      }
    ],
  },
  'user-story-generator': {
    validPresets: [
      {
        inputs: [
          { selector: '#project-title-input', value: 'SSO Login' },
          { selector: '#project-details-input', value: 'Allow workspace admins to enforce SAML SSO.' },
        ],
        actionButtonText: 'Generate AI Draft',
        expectedOutput: 'Acceptance Criteria',
      }
    ],
    invalidPresets: [],
  },
  'sql-query-generator': {
    validPresets: [
      {
        inputs: [
          { selector: '#project-title-input', value: 'Active Orders Report' },
          { selector: '#project-details-input', value: 'Fetch top 50 orders from users table ordered by created_at.' },
        ],
        actionButtonText: 'Generate AI Draft',
        expectedOutput: 'SELECT',
      }
    ],
    invalidPresets: [],
  },
  'bash-command-generator': {
    validPresets: [
      {
        inputs: [
          { selector: '#project-title-input', value: 'Cleanup Logs' },
          { selector: '#project-details-input', value: 'Delete log files older than 14 days safely.' },
        ],
        actionButtonText: 'Generate AI Draft',
        expectedOutput: 'Cleanup Logs',
      }
    ],
    invalidPresets: [],
  },
  'excel-formula-generator': {
    validPresets: [
      {
        inputs: [
          { selector: '#project-title-input', value: 'Sales Total' },
          { selector: '#project-details-input', value: 'Sum revenue column for completed invoices.' },
        ],
        actionButtonText: 'Generate AI Draft',
        expectedOutput: 'SUMIFS',
      }
    ],
    invalidPresets: [],
  },
  'meta-description-generator': {
    validPresets: [
      {
        inputs: [
          { selector: '#project-title-input', value: 'Image Compressor' },
          { selector: '#project-details-input', value: 'Compress JPG and PNG images under 50KB in your browser.' },
        ],
        actionButtonText: 'Generate AI Draft',
        expectedOutput: 'Image Compressor',
      }
    ],
    invalidPresets: [],
  },
  'blog-title-generator': {
    validPresets: [
      {
        inputs: [
          { selector: '#project-title-input', value: 'Next.js SEO Guide' },
          { selector: '#project-details-input', value: 'Canonical tags, sitemaps, and Core Web Vitals.' },
        ],
        actionButtonText: 'Generate AI Draft',
        expectedOutput: 'Next.js SEO Guide',
      }
    ],
    invalidPresets: [],
  },
  'meeting-notes-summarizer': {
    validPresets: [
      {
        inputs: [
          { selector: '#project-title-input', value: 'Q4 Launch Sync' },
          { selector: '#project-details-input', value: 'Ship CloudFront CDN migration before Friday.' },
        ],
        actionButtonText: 'Generate AI Draft',
        expectedOutput: 'Q4 Launch Sync',
      }
    ],
    invalidPresets: [],
  },
  'prompt-generator': {
    validPresets: [
      {
        inputs: [
          { selector: '#project-title-input', value: 'Code Reviewer' },
          { selector: '#project-details-input', value: 'Review React and TypeScript pull requests for bugs and performance.' },
        ],
        actionButtonText: 'Generate AI Draft',
        expectedOutput: 'Generated Production Prompt',
      }
    ],
    invalidPresets: [],
  },
  'prompt-refiner': {
    validPresets: [
      {
        inputs: [
          { selector: '#project-title-input', value: 'API Design Prompt' },
          { selector: '#project-details-input', value: 'Write a fast REST endpoint with validation.' },
        ],
        actionButtonText: 'Generate AI Draft',
        expectedOutput: 'Refined',
      }
    ],
    invalidPresets: [],
  },
  'ai-email-writer': {
    validPresets: [
      {
        inputs: [
          { selector: '#project-title-input', value: 'AWS Cutover Update' },
          { selector: '#project-details-input', value: 'Share the CloudFront deployment timeline with stakeholders.' },
        ],
        actionButtonText: 'Generate AI Draft',
        expectedOutput: 'Subject:',
      }
    ],
    invalidPresets: [],
  },
  'ai-cover-letter-generator': {
    validPresets: [
      {
        inputs: [
          { selector: '#project-title-input', value: 'Staff Frontend Engineer' },
          { selector: '#project-details-input', value: '8 years building Next.js web applications and design systems.' },
        ],
        actionButtonText: 'Generate AI Draft',
        expectedOutput: 'Hiring Manager',
      }
    ],
    invalidPresets: [],
  },
  'ai-action-item-extractor': {
    validPresets: [
      {
        inputs: [
          { selector: '#project-title-input', value: 'Weekly Engineering Standup' },
          { selector: '#project-details-input', value: 'Shyam will deploy CloudFront stack by Friday. QA will verify smoke routes.' },
        ],
        actionButtonText: 'Generate AI Draft',
        expectedOutput: 'Action Items',
      }
    ],
    invalidPresets: [],
  },
  'ai-job-description-generator': {
    validPresets: [
      {
        inputs: [
          { selector: '#jd-title-input', value: 'Cloud Architect' },
          { selector: '#jd-details-input', value: 'Design scalable AWS Bedrock and CloudFront edge infrastructure.' },
        ],
        actionButtonText: 'Generate AI Draft',
        expectedOutput: 'Cloud Architect',
      }
    ],
    invalidPresets: [],
  },
  'ai-sop-generator': {
    validPresets: [
      {
        inputs: [
          { selector: '#project-title-input', value: 'Production Release Checklist' },
          { selector: '#project-details-input', value: 'Run CI checks, deploy CloudFront, verify IndexNow submission.' },
        ],
        actionButtonText: 'Generate AI Draft',
        expectedOutput: 'Production Release Checklist',
      }
    ],
    invalidPresets: [],
  },
  'ai-documentation-generator': {
    validPresets: [
      {
        inputs: [
          { selector: '#project-title-input', value: 'calculateEmi' },
          { selector: '#project-details-input', value: 'function calculateEmi(principal, rate, months) { return principal * rate; }' },
        ],
        actionButtonText: 'Generate AI Draft',
        expectedOutput: 'calculateEmi',
      }
    ],
    invalidPresets: [],
  },
  'home-loan-emi-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'property-tax-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },

  'down-payment-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'mortgage-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'rental-yield-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'property-appreciation-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'construction-cost-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'home-renovation-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'interior-cost-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'concrete-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'cement-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'sand-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'brick-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'tile-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'paint-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'steel-weight-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'excavation-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'plaster-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'aggregate-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'solar-panel-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'battery-backup-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'ups-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'inverter-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'power-consumption-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'kw-to-hp-converter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'energy-cost-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'ev-charging-cost-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'mileage-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'trip-cost-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'car-loan-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'bike-loan-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'vehicle-depreciation-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },

  'road-trip-planner-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'fuel-efficiency-converter': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'car-affordability-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'amazon-fee-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'flipkart-fee-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'shopify-profit-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'product-margin-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'break-even-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'roi-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'selling-price-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'commission-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'shipping-cost-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'marketplace-fee-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'youtube-thumbnail-downloader': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'youtube-tag-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'youtube-title-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'instagram-engagement-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'tiktok-engagement-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'hashtag-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'thumbnail-aspect-ratio-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'influencer-rate-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'cpm-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'burn-rate-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'profit-forecast-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'invoice-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'quote-generator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'marks-percentage-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'study-hours-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'exam-score-predictor': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'rank-predictor': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'protein-intake-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'pregnancy-week-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input, textarea, select', value: '10' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'satellite-tracker': {
    validPresets: [],
    invalidPresets: [],
  },
  'birthday-universe-explorer': {
    validPresets: [
      {
        inputs: [
          { selector: 'input[type="date"]', value: '1995-06-15' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'sky-at-your-birth': {
    validPresets: [
      {
        inputs: [
          { selector: 'input[type="date"]', value: '1995-06-15' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'solar-system-explorer': {
    validPresets: [
      {
        inputs: [],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'rocket-launch-simulator': {
    validPresets: [
      {
        inputs: [],
        actionButtonText: 'LAUNCH',
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'earth-day-night-simulator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input[type="date"]', value: '2026-06-19' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'antipode-finder': {
    validPresets: [
      {
        inputs: [],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'internet-route-simulator': {
    validPresets: [
      {
        inputs: [
          { selector: 'input[type="text"]', value: 'google.com' }
        ],
        actionButtonText: 'Start Trace',
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'flood-simulator': {
    validPresets: [
      {
        inputs: [
          { selector: 'select', value: 'mumbai' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'world-population-simulator': {
    validPresets: [
      {
        inputs: [
          { selector: 'select', value: 'India' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'what-if-earth-stopped-spinning': {
    validPresets: [
      {
        inputs: [
          { selector: 'input[type="range"]', value: '50' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'what-if-moon-disappeared': {
    validPresets: [
      {
        inputs: [
          { selector: 'input[type="range"]', value: '50' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'what-if-gravity-doubled': {
    validPresets: [
      {
        inputs: [
          { selector: 'input[type="range"]', value: '2' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'what-if-earth-was-twice-bigger': {
    validPresets: [
      {
        inputs: [
          { selector: 'input[type="range"]', value: '1.5' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'what-if-humans-lived-200-years': {
    validPresets: [
      {
        inputs: [
          { selector: 'input[type="range"]', value: '150' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'what-if-dinosaurs-never-went-extinct': {
    validPresets: [
      {
        inputs: [
          { selector: 'input[type="range"]', value: '5' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'compound-interest-calculator': {
    validPresets: [
      {
        inputs: [
          { label: 'principal', value: '10000' },
          { label: 'rate', value: '10' },
          { label: 'tenure', value: '5' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'life-timeline-simulator': {
    validPresets: [
      {
        inputs: [
          { selector: '#dob', value: '1995-06-15' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'rent-vs-buy-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: '#home-price', value: '300000' },
          { selector: '#down-payment', value: '20' },
          { selector: '#monthly-rent', value: '1500' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'ev-savings-calculator': {
    validPresets: [
      {
        inputs: [
          { selector: '#petrol-price-in', value: '1000000' },
          { selector: '#ev-price-in', value: '1300000' }
        ],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'random-curiosity-generator': {
    validPresets: [
      {
        inputs: [],
        actionButtonText: 'Shuffle Random Fact',
        expectedOutput: 'Fact'
      }
    ],
    invalidPresets: [],
  },
  'how-internet-works': {
    validPresets: [
      {
        inputs: [],
        actionButtonText: 'Next',
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'how-https-works': {
    validPresets: [
      {
        inputs: [],
        actionButtonText: 'Next',
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'how-gps-works': {
    validPresets: [
      {
        inputs: [],
        actionButtonText: 'Next',
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'how-upi-works': {
    validPresets: [
      {
        inputs: [],
        actionButtonText: 'Next',
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'how-cloud-computing-works': {
    validPresets: [
      {
        inputs: [],
        actionButtonText: 'Next',
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'how-banks-create-money': {
    validPresets: [
      {
        inputs: [
          { selector: '#initial-dep', value: '10000' },
          { selector: '#res-ratio', value: '10' }
        ],
        actionButtonText: 'Next',
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'human-body-explorer': {
    validPresets: [
      {
        inputs: [],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'earth-history-timeline': {
    validPresets: [
      {
        inputs: [],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
  'screenshot-mockup-suite': {
    validPresets: [
      {
        inputs: [],
        expectedOutput: ''
      }
    ],
    invalidPresets: [],
  },
};
