import type { Tool } from '@/lib/catalog/types';

function createDeveloperTool(config: {
  id: string;
  name: string;
  description: string;
  fullDescription: string;
  icon: string;
  rating?: number;
  reviews?: number;
  featured?: boolean;
  keywords: string[];
}): Tool {
  return {
    id: config.id,
    name: config.name,
    description: config.description,
    fullDescription: config.fullDescription,
    categoryId: 'developer-tools',
    category: 'Developer Tools',
    family: 'developer',
    icon: config.icon,
    rating: config.rating ?? 4.8,
    reviews: config.reviews ?? 0,
    featured: config.featured,
    keywords: config.keywords,
  };
}

export const developerTools: Tool[] = [
  createDeveloperTool({
    id: 'json-formatter',
    name: 'JSON Formatter',
    description: 'Format JSON instantly with indentation controls, validation feedback, and clean readable output.',
    fullDescription:
      'Use Monaco-powered editing to format JSON payloads with 2-space, 4-space, or tab indentation, then copy or download clean structured output for APIs and docs.',
    icon: '🧩',
    featured: true,
    reviews: 421,
    keywords: ['json formatter', 'beautify json', 'format api payload'],
  }),
  createDeveloperTool({
    id: 'json-validator',
    name: 'JSON Validator',
    description: 'Validate JSON syntax with clear error reasons, line references, and troubleshooting guidance.',
    fullDescription:
      'Paste or upload JSON and validate it immediately with actionable error feedback including line and column details, then fix payload issues before deployment.',
    icon: '✅',
    keywords: ['json validator', 'json lint', 'validate api json'],
  }),
  createDeveloperTool({
    id: 'json-minifier',
    name: 'JSON Minifier',
    description: 'Minify JSON by removing whitespace while tracking before-after size and percentage savings.',
    fullDescription:
      'Compress verbose JSON payloads into compact output for transport and storage with byte-level stats, savings percentages, and one-click copy or download actions.',
    icon: '🗜️',
    keywords: ['json minifier', 'compress json', 'remove json whitespace'],
  }),
  createDeveloperTool({
    id: 'json-viewer',
    name: 'JSON Viewer',
    description: 'Explore JSON in tree view with node paths, collapsible structures, and searchable object data.',
    fullDescription:
      'Inspect nested JSON objects and arrays in a structured tree interface, search nodes quickly, and review path-level details for debugging and data analysis.',
    icon: '🌳',
    keywords: ['json viewer', 'json tree view', 'inspect json structure'],
  }),
  createDeveloperTool({
    id: 'json-compare',
    name: 'JSON Compare',
    description: 'Compare two JSON inputs to detect added, removed, and modified paths with visual summaries.',
    fullDescription:
      'Diff two JSON documents side by side and review changes as added, removed, or modified entries, with RFC6902 patch export for workflow automation.',
    icon: '🆚',
    keywords: ['json compare', 'json diff', 'compare json files'],
  }),
  createDeveloperTool({
    id: 'json-merge',
    name: 'JSON Merge',
    description: 'Merge multiple JSON objects with deep merge behavior and conflict-safe output generation.',
    fullDescription:
      'Combine two or more JSON payloads into a unified result using deterministic overwrite behavior for fast config consolidation and integration workflows.',
    icon: '🔀',
    keywords: ['json merge', 'deep merge json', 'combine json files'],
  }),
  createDeveloperTool({
    id: 'json-patch-generator',
    name: 'JSON Patch Generator',
    description: 'Generate RFC6902 JSON Patch operations from old and new JSON versions in one workflow.',
    fullDescription:
      'Produce machine-friendly patch operations between baseline and target JSON states, then copy or export the JSON Patch output for APIs and deployment scripts.',
    icon: '🩹',
    keywords: ['json patch', 'rfc6902', 'json change operations'],
  }),
  createDeveloperTool({
    id: 'json-search',
    name: 'JSON Search',
    description: 'Search JSON keys and values with regex support, path matches, and highlighted hit lists.',
    fullDescription:
      'Run key, value, or regex searches across deeply nested JSON and inspect matched paths quickly for data verification and payload diagnostics.',
    icon: '🔎',
    keywords: ['json search', 'jsonpath search', 'find in json'],
  }),
  createDeveloperTool({
    id: 'json-flatten',
    name: 'JSON Flatten',
    description: 'Flatten nested JSON objects into dot-notation paths for mapping and transformation tasks.',
    fullDescription:
      'Convert deeply nested JSON into flat key paths such as user.profile.name for easier spreadsheet exports, ETL mappings, and key-path indexing workflows.',
    icon: '📏',
    keywords: ['flatten json', 'dot notation json', 'json path flatten'],
  }),
  createDeveloperTool({
    id: 'json-unflatten',
    name: 'JSON Unflatten',
    description: 'Rebuild nested JSON objects from flattened dot-notation key maps with one click.',
    fullDescription:
      'Transform flat key path maps back into nested JSON hierarchy to restore object structure for APIs, configs, and production data models.',
    icon: '🧱',
    keywords: ['unflatten json', 'rebuild nested json', 'dot path to json'],
  }),
  createDeveloperTool({
    id: 'json-escape',
    name: 'JSON Escape',
    description: 'Escape JSON strings safely for embedding in code, logs, templates, and transport payloads.',
    fullDescription:
      'Escape quote and control characters in JSON string content for secure embedding inside source code, shell commands, and serialized request payloads.',
    icon: '🛡️',
    keywords: ['escape json', 'json string escape', 'encode json string'],
  }),
  createDeveloperTool({
    id: 'json-unescape',
    name: 'JSON Unescape',
    description: 'Unescape encoded JSON strings back to readable plain text and structured content output.',
    fullDescription:
      'Decode escaped JSON strings and recover readable content for debugging encoded payloads, API logs, and serialized application data.',
    icon: '🔓',
    keywords: ['unescape json', 'decode json string', 'json string parser'],
  }),
  createDeveloperTool({
    id: 'json-key-extractor',
    name: 'JSON Key Extractor',
    description: 'Extract all JSON keys and paths with unique key summaries for schema and audit workflows.',
    fullDescription:
      'List all keys, full nested paths, and unique key counts from JSON payloads to speed schema review, mapping tasks, and data contract checks.',
    icon: '🗂️',
    keywords: ['json key extractor', 'extract json keys', 'json paths list'],
  }),
  createDeveloperTool({
    id: 'json-array-tool',
    name: 'JSON Array Tool',
    description: 'Process JSON arrays with deduplicate, sort-ready workflows, and selectable field handling.',
    fullDescription:
      'Manipulate JSON arrays with common operations such as deduplication and field-level shaping to prepare clean records for APIs and reporting tools.',
    icon: '🧮',
    keywords: ['json array tool', 'deduplicate json array', 'json record processing'],
  }),
  createDeveloperTool({
    id: 'json-schema-generator',
    name: 'JSON Schema Generator',
    description: 'Generate JSON Schema Draft 2020 with required keys and nested type inference automatically.',
    fullDescription:
      'Convert real JSON examples into draft 2020-12 JSON Schema definitions with inferred required fields and nested object typing for validation systems.',
    icon: '📐',
    keywords: ['json schema generator', 'draft 2020 schema', 'infer json schema'],
  }),
  createDeveloperTool({
    id: 'json-to-typescript',
    name: 'JSON to TypeScript',
    description: 'Generate TypeScript interfaces or type aliases from JSON with optional field controls.',
    fullDescription:
      'Turn JSON payloads into reusable TypeScript types for API clients and frontend models, with configurable interface or alias generation output.',
    icon: '🟦',
    keywords: ['json to typescript', 'typescript interface generator', 'json type alias'],
  }),
  createDeveloperTool({
    id: 'json-to-zod',
    name: 'JSON to Zod',
    description: 'Generate Zod object schemas from JSON data for runtime validation in TypeScript apps.',
    fullDescription:
      'Create z.object schema code from sample JSON and accelerate runtime validation setup in modern TypeScript applications using Zod.',
    icon: '🧪',
    keywords: ['json to zod', 'zod schema generator', 'runtime validation schema'],
  }),
  createDeveloperTool({
    id: 'json-to-graphql',
    name: 'JSON to GraphQL',
    description: 'Convert JSON structures into GraphQL type skeletons for API schema prototyping workflows.',
    fullDescription:
      'Generate GraphQL-ready type definitions from JSON examples to bootstrap API schema design, contract planning, and resolver implementation tasks.',
    icon: '🕸️',
    keywords: ['json to graphql', 'graphql type generator', 'graphql schema helper'],
  }),
  createDeveloperTool({
    id: 'json-to-prisma',
    name: 'JSON to Prisma',
    description: 'Generate Prisma model scaffolds from JSON examples to accelerate database schema design.',
    fullDescription:
      'Transform JSON payload shapes into Prisma model starting points, helping teams prototype relational schemas and data contracts faster.',
    icon: '🧬',
    keywords: ['json to prisma', 'prisma model generator', 'json database schema'],
  }),
  createDeveloperTool({
    id: 'json-to-csharp',
    name: 'JSON to CSharp',
    description: 'Generate C# class-ready output from JSON payload examples for backend integration use.',
    fullDescription:
      'Convert JSON examples into C# model scaffolds that can be adapted for .NET serialization, API clients, and service-side data contracts.',
    icon: '🟪',
    keywords: ['json to csharp', 'csharp class generator', 'json dotnet model'],
  }),
  createDeveloperTool({
    id: 'json-to-java',
    name: 'JSON to Java',
    description: 'Generate Java POJO-style model output from JSON for API and service development work.',
    fullDescription:
      'Create Java-friendly model templates from JSON payloads to speed POJO setup, serialization mapping, and backend contract implementation.',
    icon: '☕',
    keywords: ['json to java', 'java pojo generator', 'json java model'],
  }),
  createDeveloperTool({
    id: 'json-to-python',
    name: 'JSON to Python',
    description: 'Generate Python dataclass style output from JSON data for scripting and backend tasks.',
    fullDescription:
      'Translate JSON payloads into Python-oriented model code to accelerate dataclass scaffolding and data processing workflow setup.',
    icon: '🐍',
    keywords: ['json to python', 'python dataclass generator', 'json python model'],
  }),
  createDeveloperTool({
    id: 'json-to-go',
    name: 'JSON to Go',
    description: 'Convert JSON to Go struct style output with field mapping hints for service contracts.',
    fullDescription:
      'Generate Go struct scaffolds from JSON payload examples for service APIs, typed clients, and backend data modeling workflows.',
    icon: '🐹',
    keywords: ['json to go', 'go struct generator', 'json golang model'],
  }),
  createDeveloperTool({
    id: 'json-to-rust',
    name: 'JSON to Rust',
    description: 'Generate Rust struct output from JSON with serde-friendly model scaffolding patterns.',
    fullDescription:
      'Create Rust model templates from JSON input to speed serde-based serialization setup and API contract implementation workflows.',
    icon: '🦀',
    keywords: ['json to rust', 'rust struct generator', 'serde model generator'],
  }),
  createDeveloperTool({
    id: 'json-to-yaml',
    name: 'JSON to YAML',
    description: 'Convert JSON to YAML with validation-aware output for config and infrastructure workflows.',
    fullDescription:
      'Transform valid JSON into readable YAML for configuration files, deployment settings, and developer tooling pipelines.',
    icon: '📄',
    keywords: ['json to yaml', 'convert json yaml', 'yaml generator'],
  }),
  createDeveloperTool({
    id: 'yaml-to-json',
    name: 'YAML to JSON',
    description: 'Convert YAML content to JSON output with validation feedback for development pipelines.',
    fullDescription:
      'Convert YAML-like content into structured JSON for API usage, data pipelines, and tooling compatibility workflows in one interface.',
    icon: '📜',
    keywords: ['yaml to json', 'convert yaml json', 'yaml parser tool'],
  }),
  createDeveloperTool({
    id: 'json-to-xml',
    name: 'JSON to XML',
    description: 'Convert JSON documents to XML output with consistent structure and export-ready formatting.',
    fullDescription:
      'Generate XML payloads from JSON data for systems integration, feed generation, and legacy platform interoperability workflows.',
    icon: '🧾',
    keywords: ['json to xml', 'convert json xml', 'xml payload builder'],
  }),
  createDeveloperTool({
    id: 'xml-to-json',
    name: 'XML to JSON',
    description: 'Convert XML content into JSON output for modern API and frontend consumption flows.',
    fullDescription:
      'Transform XML documents into JSON-compatible structures to bridge legacy formats with modern JavaScript and API workflows.',
    icon: '🔁',
    keywords: ['xml to json', 'convert xml json', 'xml parser tool'],
  }),
  createDeveloperTool({
    id: 'json-to-csv',
    name: 'JSON to CSV',
    description: 'Convert object arrays from JSON into CSV tables with predictable column mapping output.',
    fullDescription:
      'Convert JSON object arrays into CSV files for spreadsheet workflows, reporting exports, and data exchange across business tools.',
    icon: '📊',
    keywords: ['json to csv', 'convert json csv', 'json table export'],
  }),
  createDeveloperTool({
    id: 'csv-to-json',
    name: 'CSV to JSON',
    description: 'Convert CSV rows to JSON arrays with header-based field mapping and clean export output.',
    fullDescription:
      'Transform CSV files into JSON arrays with column headers mapped to keys, ideal for API ingestion and application data pipelines.',
    icon: '📥',
    keywords: ['csv to json', 'convert csv json', 'csv parser online'],
  }),
  createDeveloperTool({
    id: 'json-to-excel',
    name: 'JSON to Excel',
    description: 'Convert JSON records into spreadsheet-ready tabular output for Excel style workflows.',
    fullDescription:
      'Prepare JSON data for spreadsheet workflows by generating table-style output that can be opened directly in Excel-compatible tools.',
    icon: '📗',
    keywords: ['json to excel', 'json xlsx converter', 'json spreadsheet export'],
  }),
  createDeveloperTool({
    id: 'excel-to-json',
    name: 'Excel to JSON',
    description: 'Convert spreadsheet-style CSV input to JSON arrays for modern API and app workflows.',
    fullDescription:
      'Map spreadsheet rows into JSON array output for backend ingestion, automation scripts, and frontend data workflows.',
    icon: '📘',
    keywords: ['excel to json', 'xlsx to json', 'spreadsheet json converter'],
  }),
  createDeveloperTool({
    id: 'coco-to-yolo',
    name: 'COCO to YOLO',
    description: 'Convert COCO annotation JSON into YOLO label format with normalized bounding box values.',
    fullDescription:
      'Upload or paste COCO annotations and convert them into YOLO-compatible labels with class mapping and normalized coordinate output.',
    icon: '🎯',
    keywords: ['coco to yolo', 'dataset converter', 'object detection labels'],
  }),
  createDeveloperTool({
    id: 'yolo-to-coco',
    name: 'YOLO to COCO',
    description: 'Convert YOLO labels into COCO annotation JSON for dataset interoperability workflows.',
    fullDescription:
      'Translate YOLO label rows into COCO-style JSON annotations to unify training datasets and support broader annotation toolchains.',
    icon: '📦',
    keywords: ['yolo to coco', 'annotation converter', 'dataset format transform'],
  }),
  createDeveloperTool({
    id: 'labelme-to-yolo',
    name: 'LabelMe to YOLO',
    description: 'Convert LabelMe JSON annotations to YOLO format for streamlined training dataset usage.',
    fullDescription:
      'Transform LabelMe rectangle annotations into YOLO labels with class indexing and coordinate conversion for model training workflows.',
    icon: '🏷️',
    keywords: ['labelme to yolo', 'annotation conversion', 'labelme exporter'],
  }),
  createDeveloperTool({
    id: 'yolo-to-labelme',
    name: 'YOLO to LabelMe',
    description: 'Convert YOLO label files into LabelMe JSON structures for annotation review pipelines.',
    fullDescription:
      'Create LabelMe-compatible JSON from YOLO labels so teams can inspect and iterate annotations using visual labeling workflows.',
    icon: '🧭',
    keywords: ['yolo to labelme', 'labelme json generator', 'dataset labeling workflow'],
  }),
  createDeveloperTool({
    id: 'coco-validator',
    name: 'COCO Validator',
    description: 'Validate COCO datasets for IDs, references, categories, and annotation consistency rules.',
    fullDescription:
      'Run COCO integrity checks on images, categories, and annotations to catch missing references, malformed entries, and data quality issues.',
    icon: '🧷',
    keywords: ['coco validator', 'annotation validation', 'coco dataset check'],
  }),
  createDeveloperTool({
    id: 'yolo-validator',
    name: 'YOLO Validator',
    description: 'Validate YOLO labels for syntax, class IDs, and normalized bounding box value ranges.',
    fullDescription:
      'Check YOLO annotation rows for numeric validity and normalized coordinate constraints to reduce dataset errors before model training.',
    icon: '🧰',
    keywords: ['yolo validator', 'yolo label checker', 'bounding box validation'],
  }),
  createDeveloperTool({
    id: 'dataset-merger',
    name: 'Dataset Merger',
    description: 'Merge COCO, YOLO, or LabelMe-like JSON datasets into one combined output structure.',
    fullDescription:
      'Merge multiple dataset annotation payloads into a unified JSON output for preprocessing, migration, and collaborative labeling workflows.',
    icon: '🧵',
    keywords: ['dataset merger', 'merge coco yolo', 'annotation merge tool'],
  }),
  createDeveloperTool({
    id: 'annotation-viewer',
    name: 'Annotation Viewer',
    description: 'Inspect annotation JSON with tree, search, and schema views for rapid QA workflows.',
    fullDescription:
      'Load annotation payloads and inspect object structure, key paths, and generated schema details to accelerate dataset quality review.',
    icon: '🖼️',
    keywords: ['annotation viewer', 'dataset inspector', 'label json viewer'],
  }),
  createDeveloperTool({
    id: 'url-encoder',
    name: 'URL Encoder/Decoder',
    description: 'Encode and decode URL strings safely for web usage and query parameter workflows.',
    fullDescription:
      'Convert URLs to encoded format and decode them back instantly for query strings, API testing, and safe web transport of special characters.',
    icon: '🔗',
    rating: 4.6,
    reviews: 218,
    keywords: ['url encode', 'url decode', 'query string tool'],
  }),
  createDeveloperTool({
    id: 'demo-minifier',
    name: 'Demo Minifier',
    description: 'Demo Minifier in your browser with a fast and reliable workflow.',
    fullDescription:
      'Demo Minifier helps you finish this task quickly with practical defaults, clear controls, and export-ready output directly in your browser.',
    icon: '🧩',
    rating: 4.7,
    reviews: 0,
    keywords: ['demo minifier', 'toolvines developer tool'],
  }),
  createDeveloperTool({
    id: 'demo-formatter',
    name: 'Demo Formatter',
    description: 'Demo Formatter in your browser with a fast and reliable workflow.',
    fullDescription:
      'Demo Formatter helps you finish this task quickly with practical defaults, clear controls, and export-ready output directly in your browser.',
    icon: '🧩',
    rating: 4.7,
    reviews: 0,
    keywords: ['demo formatter', 'toolvines developer tool'],
  }),
];

export const utilityTools: Tool[] = [
  {
    id: 'temperature-converter',
    name: 'Temperature Converter',
    description: 'Convert temperature instantly across Celsius, Fahrenheit, Kelvin, Rankine, and Reaumur.',
    fullDescription:
      'Convert temperatures between Celsius, Fahrenheit, Kelvin, Rankine, and Reaumur with instant updates, unit swap, and copy-ready output.',
    categoryId: 'utilities',
    category: 'Utilities',
    family: 'utility',
    icon: '🌡️',
    rating: 4.8,
    reviews: 263,
    featured: true,
    keywords: ['temperature converter', 'celsius to fahrenheit', 'kelvin converter', 'rankine converter', 'reaumur converter'],
  },
];
