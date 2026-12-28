'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import { singularize, toCamelCase, toPascalCase } from '@/lib/json/naming';
import { generatePrisma } from '@/lib/json/prisma';
import type { AceMode } from '@/components/tools/json/ace-modes';
import { useMemo, useState, useRef, useEffect } from 'react';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { useToolAnalytics } from '@/hooks/useToolAnalytics';
import { JsonDiffViewer } from '@/components/tools/json/JsonDiffViewer';
import { JsonEditor } from '@/components/tools/json/JsonEditor';
import { JsonErrorPanel } from '@/components/tools/json/JsonErrorPanel';
import { JsonSchemaView } from '@/components/tools/json/JsonSchemaView';
import { JsonSearchModal } from '@/components/tools/json/JsonSearch';
import { JsonStats } from '@/components/tools/json/JsonStats';
import { JsonTreeView } from '@/components/tools/json/JsonTreeView';
import { JsonTypeGenerator } from '@/components/tools/json/JsonTypeGenerator';
import { GitBranch, Search, FileCode2, Type, X, FileJson, Sun, Moon, ArrowLeftRight } from 'lucide-react';
import { formatJson } from '@/lib/json/formatter';
import { flattenJson, unflattenJson } from '@/lib/json/flatten';
import { minifyJson } from '@/lib/json/minifier';
import { parseJsonInput } from '@/lib/json/parser';
import { generateJsonSchema } from '@/lib/json/schema';
import { searchJson } from '@/lib/json/search';
import { validateJsonInput } from '@/lib/json/validator';
import { csvToJson, jsonToCsv } from '@/lib/json/csv';
import { jsonToXml, xmlToJson } from '@/lib/json/xml';
import { jsonToYaml, yamlToJson } from '@/lib/json/yaml';
import { cocoToYolo, validateCocoDataset } from '@/lib/json/coco';
import { mergeDatasetObjects, type MergeStrategy } from '@/lib/json/dataset';
import {
  buildTabularExportRows,
  jsonToXlsxWorkbook,
  parseXlsxWorkbook,
  spreadsheetTextToJson,
  type ParsedExcelSheet,
} from '@/lib/json/excel';
import { diffJson, toJsonPatch } from '@/lib/json/diff';
import { validateLabelMe, yoloToLabelMe } from '@/lib/json/labelme';
import { labelmeToYolo, validateYoloLabels, yoloToCoco } from '@/lib/json/yolo';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { StickyActionBar } from '@/components/tools/shared/StickyActionBar';

import { jsonFormatWorkerCode } from '@/src/workers/jsonFormat.worker';
import { jsonValidateWorkerCode } from '@/src/workers/jsonValidate.worker';
import { cocoValidateWorkerCode } from '@/src/workers/cocoValidate.worker';
import { copyText } from '@/lib/clipboard';

function createWorker(code: string): Worker {
  const blob = new Blob([code], { type: 'application/javascript' });
  return new Worker(URL.createObjectURL(blob));
}


type JsonWorkbenchMode =
  | 'formatter'
  | 'validator'
  | 'minifier'
  | 'viewer'
  | 'compare'
  | 'patch'
  | 'search'
  | 'flatten'
  | 'unflatten'
  | 'escape'
  | 'unescape'
  | 'keys'
  | 'array'
  | 'schema'
  | 'typescript'
  | 'zod'
  | 'graphql'
  | 'prisma'
  | 'csharp'
  | 'java'
  | 'python'
  | 'go'
  | 'rust'
  | 'json-to-yaml'
  | 'yaml-to-json'
  | 'json-to-xml'
  | 'xml-to-json'
  | 'json-to-csv'
  | 'csv-to-json'
  | 'json-to-excel'
  | 'excel-to-json'
  | 'merge'
  | 'coco-to-yolo'
  | 'yolo-to-coco'
  | 'labelme-to-yolo'
  | 'yolo-to-labelme'
  | 'coco-validator'
  | 'yolo-validator'
  | 'dataset-merger'
  | 'annotation-viewer';

const SAMPLE_JSON = `{
  "user": {
    "id": 101,
    "name": "ToolVines",
    "roles": ["admin", "editor"],
    "active": true
  }
}`;

function downloadText(text: string, filename: string) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function stringifyFallback(value: unknown) {
  return JSON.stringify(value, null, 2);
}

function toSnakeCase(str: string): string {
  return str
    .replace(/([A-Z])/g, '_$1')
    .toLowerCase()
    .replace(/^_/, '')
    .replace(/[^a-z0-9_]/g, '_');
}

function generateGraphQL(data: any, rootName = 'RootModel'): string {
  const types: string[] = [];
  const generatedNames = new Set<string>();

  function processValue(val: any, keyName: string): string {
    if (val === null || val === undefined) return 'String';
    if (typeof val === 'boolean') return 'Boolean';
    if (typeof val === 'number') return Number.isInteger(val) ? 'Int' : 'Float';
    if (typeof val === 'string') return 'String';
    if (Array.isArray(val)) {
      if (val.length === 0) return '[String]';
      const elemType = processValue(val[0], singularize(keyName));
      return `[${elemType}]`;
    }
    if (typeof val === 'object') {
      const typeName = toPascalCase(keyName);
      buildType(val, typeName);
      return typeName;
    }
    return 'String';
  }

  function buildType(obj: any, typeName: string) {
    if (generatedNames.has(typeName) || typeof obj !== 'object' || !obj) return;
    generatedNames.add(typeName);

    const fields: string[] = [];
    for (const [k, v] of Object.entries(obj)) {
      const fieldType = processValue(v, k);
      fields.push(`  ${k}: ${fieldType}`);
    }
    types.push(`type ${typeName} {\n${fields.join('\n')}\n}`);
  }

  const rootObj = Array.isArray(data) ? (data[0] || {}) : data;
  buildType(typeof rootObj === 'object' && rootObj !== null ? rootObj : { value: data }, rootName);

  return types.reverse().join('\n\n');
}

function generateCSharp(data: any, rootName = 'RootModel'): string {
  const classes: string[] = [];
  const generatedNames = new Set<string>();

  function processValue(val: any, keyName: string): string {
    if (val === null || val === undefined) return 'string?';
    if (typeof val === 'boolean') return 'bool';
    if (typeof val === 'number') return Number.isInteger(val) ? 'int' : 'double';
    if (typeof val === 'string') return 'string';
    if (Array.isArray(val)) {
      if (val.length === 0) return 'List<string>';
      const elemType = processValue(val[0], singularize(keyName));
      return `List<${elemType}>`;
    }
    if (typeof val === 'object') {
      const className = toPascalCase(keyName);
      buildClass(val, className);
      return className;
    }
    return 'object';
  }

  function buildClass(obj: any, className: string) {
    if (generatedNames.has(className) || typeof obj !== 'object' || !obj) return;
    generatedNames.add(className);

    const props: string[] = [];
    for (const [k, v] of Object.entries(obj)) {
      const propType = processValue(v, k);
      const propName = toPascalCase(k);
      props.push(`    [JsonPropertyName("${k}")]\n    public ${propType} ${propName} { get; set; }`);
    }

    classes.push(`public class ${className}\n{\n${props.join('\n\n')}\n}`);
  }

  const rootObj = Array.isArray(data) ? (data[0] || {}) : data;
  buildClass(typeof rootObj === 'object' && rootObj !== null ? rootObj : { value: data }, rootName);

  return `using System.Text.Json.Serialization;\nusing System.Collections.Generic;\n\n${classes.reverse().join('\n\n')}`;
}

function generateJava(data: any, rootName = 'RootModel'): string {
  const classes: string[] = [];
  const generatedNames = new Set<string>();

  function processValue(val: any, keyName: string): string {
    if (val === null || val === undefined) return 'Object';
    if (typeof val === 'boolean') return 'Boolean';
    if (typeof val === 'number') return Number.isInteger(val) ? 'Integer' : 'Double';
    if (typeof val === 'string') return 'String';
    if (Array.isArray(val)) {
      if (val.length === 0) return 'List<String>';
      const elemType = processValue(val[0], singularize(keyName));
      return `List<${elemType}>`;
    }
    if (typeof val === 'object') {
      const className = toPascalCase(keyName);
      buildClass(val, className);
      return className;
    }
    return 'Object';
  }

  function buildClass(obj: any, className: string) {
    if (generatedNames.has(className) || typeof obj !== 'object' || !obj) return;
    generatedNames.add(className);

    const fields: string[] = [];
    const methods: string[] = [];

    for (const [k, v] of Object.entries(obj)) {
      const fieldType = processValue(v, k);
      const fieldName = toCamelCase(k);
      const pascalName = toPascalCase(k);

      fields.push(`    @JsonProperty("${k}")\n    private ${fieldType} ${fieldName};`);

      methods.push(`    public ${fieldType} get${pascalName}() {\n        return ${fieldName};\n    }\n\n    public void set${pascalName}(${fieldType} ${fieldName}) {\n        this.${fieldName} = ${fieldName};\n    }`);
    }

    classes.push(`public class ${className} {\n${fields.join('\n\n')}\n\n${methods.join('\n\n')}\n}`);
  }

  const rootObj = Array.isArray(data) ? (data[0] || {}) : data;
  buildClass(typeof rootObj === 'object' && rootObj !== null ? rootObj : { value: data }, rootName);

  return `import com.fasterxml.jackson.annotation.JsonProperty;\nimport java.util.List;\n\n${classes.reverse().join('\n\n')}`;
}

function generatePython(data: any, rootName = 'RootModel'): string {
  const classes: string[] = [];
  const generatedNames = new Set<string>();

  function processValue(val: any, keyName: string): string {
    if (val === null || val === undefined) return 'Optional[Any]';
    if (typeof val === 'boolean') return 'bool';
    if (typeof val === 'number') return Number.isInteger(val) ? 'int' : 'float';
    if (typeof val === 'string') return 'str';
    if (Array.isArray(val)) {
      if (val.length === 0) return 'List[str]';
      const elemType = processValue(val[0], singularize(keyName));
      return `List[${elemType}]`;
    }
    if (typeof val === 'object') {
      const className = toPascalCase(keyName);
      buildClass(val, className);
      return className;
    }
    return 'Any';
  }

  function buildClass(obj: any, className: string) {
    if (generatedNames.has(className) || typeof obj !== 'object' || !obj) return;
    generatedNames.add(className);

    const fields: string[] = [];
    for (const [k, v] of Object.entries(obj)) {
      const fieldType = processValue(v, k);
      const fieldName = toSnakeCase(k);
      fields.push(`    ${fieldName}: ${fieldType}`);
    }

    classes.push(`@dataclass\nclass ${className}:\n${fields.length > 0 ? fields.join('\n') : '    pass'}`);
  }

  const rootObj = Array.isArray(data) ? (data[0] || {}) : data;
  buildClass(typeof rootObj === 'object' && rootObj !== null ? rootObj : { value: data }, rootName);

  return `from dataclasses import dataclass\nfrom typing import List, Optional, Any\n\n${classes.reverse().join('\n\n')}`;
}

function generateGo(data: any, rootName = 'RootModel'): string {
  const structs: string[] = [];
  const generatedNames = new Set<string>();

  function processValue(val: any, keyName: string): string {
    if (val === null || val === undefined) return 'any';
    if (typeof val === 'boolean') return 'bool';
    if (typeof val === 'number') return Number.isInteger(val) ? 'int64' : 'float64';
    if (typeof val === 'string') return 'string';
    if (Array.isArray(val)) {
      if (val.length === 0) return '[]string';
      const elemType = processValue(val[0], singularize(keyName));
      return `[]${elemType}`;
    }
    if (typeof val === 'object') {
      const structName = toPascalCase(keyName);
      buildStruct(val, structName);
      return structName;
    }
    return 'any';
  }

  function buildStruct(obj: any, structName: string) {
    if (generatedNames.has(structName) || typeof obj !== 'object' || !obj) return;
    generatedNames.add(structName);

    const fields: string[] = [];
    for (const [k, v] of Object.entries(obj)) {
      const fieldType = processValue(v, k);
      const fieldName = toPascalCase(k);
      fields.push(`\t${fieldName} ${fieldType} \`json:"${k}"\``);
    }

    structs.push(`type ${structName} struct {\n${fields.join('\n')}\n}`);
  }

  const rootObj = Array.isArray(data) ? (data[0] || {}) : data;
  buildStruct(typeof rootObj === 'object' && rootObj !== null ? rootObj : { value: data }, rootName);

  return structs.reverse().join('\n\n');
}

function generateRust(data: any, rootName = 'RootModel'): string {
  const structs: string[] = [];
  const generatedNames = new Set<string>();

  function processValue(val: any, keyName: string): string {
    if (val === null || val === undefined) return 'Option<serde_json::Value>';
    if (typeof val === 'boolean') return 'bool';
    if (typeof val === 'number') return Number.isInteger(val) ? 'i64' : 'f64';
    if (typeof val === 'string') return 'String';
    if (Array.isArray(val)) {
      if (val.length === 0) return 'Vec<String>';
      const elemType = processValue(val[0], singularize(keyName));
      return `Vec<${elemType}>`;
    }
    if (typeof val === 'object') {
      const structName = toPascalCase(keyName);
      buildStruct(val, structName);
      return structName;
    }
    return 'serde_json::Value';
  }

  function buildStruct(obj: any, structName: string) {
    if (generatedNames.has(structName) || typeof obj !== 'object' || !obj) return;
    generatedNames.add(structName);

    const fields: string[] = [];
    for (const [k, v] of Object.entries(obj)) {
      const fieldType = processValue(v, k);
      const fieldName = toSnakeCase(k);
      if (fieldName !== k) {
        fields.push(`    #[serde(rename = "${k}")]`);
      }
      fields.push(`    pub ${fieldName}: ${fieldType},`);
    }

    structs.push(`#[derive(Debug, Serialize, Deserialize)]\npub struct ${structName} {\n${fields.join('\n')}\n}`);
  }

  const rootObj = Array.isArray(data) ? (data[0] || {}) : data;
  buildStruct(typeof rootObj === 'object' && rootObj !== null ? rootObj : { value: data }, rootName);

  return `use serde::{Deserialize, Serialize};\n\n${structs.reverse().join('\n\n')}`;
}

function convertToLanguage(input: string, language: string) {
  const parsed = parseJsonInput(input);
  if (!parsed.ok) {
    return {
      ok: false as const,
      error: parsed.error,
    };
  }

  const val = parsed.value;
  let output = '';
  switch (language) {
    case 'graphql': output = generateGraphQL(val); break;
    case 'prisma': output = generatePrisma(val); break;
    case 'csharp': output = generateCSharp(val); break;
    case 'java': output = generateJava(val); break;
    case 'python': output = generatePython(val); break;
    case 'go': output = generateGo(val); break;
    case 'rust': output = generateRust(val); break;
    default: output = JSON.stringify(val, null, 2);
  }

  return {
    ok: true as const,
    output,
  };
}

function validateAgainstSchema(data: any, schema: any, path = ''): string[] {
  const errors: string[] = [];
  if (!schema || typeof schema !== 'object') return errors;

  if (schema.type) {
    const actualType = Array.isArray(data) ? 'array' : data === null ? 'null' : typeof data;
    let expectedType = schema.type;
    if (expectedType === 'integer') {
      if (actualType !== 'number' || !Number.isInteger(data)) {
        errors.push(`Value at ${path || 'root'} should be an integer`);
      }
    } else if (expectedType === 'number') {
      if (actualType !== 'number') {
        errors.push(`Value at ${path || 'root'} should be a number`);
      }
    } else if (actualType !== expectedType) {
      errors.push(`Value at ${path || 'root'} should be a ${expectedType} (got ${actualType})`);
    }
  }

  if (schema.type === 'object' && schema.properties) {
    if (typeof data !== 'object' || data === null || Array.isArray(data)) {
      return errors;
    }
    if (Array.isArray(schema.required)) {
      schema.required.forEach((prop: string) => {
        if (!(prop in data)) {
          errors.push(`Property '${prop}' is required at ${path || 'root'}`);
        }
      });
    }

    for (const [key, propSchema] of Object.entries(schema.properties)) {
      if (key in data) {
        errors.push(...validateAgainstSchema(data[key], propSchema, path ? `${path}.${key}` : key));
      }
    }
  }

  if (schema.type === 'array' && schema.items) {
    if (!Array.isArray(data)) {
      return errors;
    }
    data.forEach((item, index) => {
      errors.push(...validateAgainstSchema(item, schema.items, `${path || 'root'}[${index}]`));
    });
  }

  return errors;
}

export default function JsonWorkbench({ tool, mode }: ToolRendererProps & { mode: JsonWorkbenchMode }) {
  const [input, setInput] = useState('');
  const [secondaryInput, setSecondaryInput] = useState('');
  const [output, setOutput] = useState('');
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [showValidationPanel, setShowValidationPanel] = useState(false);
  const [secondaryPanel, setSecondaryPanel] = useState<string | null>(() => {
    if (mode === 'viewer') return 'tree';
    if (mode === 'schema') return 'schema';
    if (mode === 'typescript' || mode === 'zod') return 'types';
    return null;
  });
  const [excelSheets, setExcelSheets] = useState<Record<string, ParsedExcelSheet>>({});
  const [activeSheetName, setActiveSheetName] = useState<string>('');
  const [excelPreviewTable, setExcelPreviewTable] = useState<{
    headers: string[];
    rows: Record<string, unknown>[];
    blob: Blob | null;
  }>({ headers: [], rows: [], blob: null });
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [indentation, setIndentation] = useState<2 | 4 | 'tab'>(2);
  const [loading, setLoading] = useState(false);
  const [beautifyOnPaste, setBeautifyOnPaste] = useState(true);

  function toggleSecondaryPanel(id: string) {
    setSecondaryPanel((prev) => (prev === id ? null : id));
  }

  // Custom states
  const [sortKeys, setSortKeys] = useState(false);
  const [useSchemaValidation, setUseSchemaValidation] = useState(false);
  const [schemaInput, setSchemaInput] = useState('{\n  "type": "object",\n  "properties": {\n    "name": { "type": "string" }\n  },\n  "required": ["name"]\n}');
  const [errorLine, setErrorLine] = useState<number | null>(null);
  const [errorColumn, setErrorColumn] = useState<number | null>(null);

  // Advanced Tool States
  const [editorTheme, setEditorTheme] = useState<'github' | 'one_dark'>('github');
  const [yoloImageSize, setYoloImageSize] = useState({ width: 1920, height: 1080 });
  const [arrayOp, setArrayOp] = useState<'dedupe' | 'sort' | 'filter' | 'pluck' | 'flatten' | 'uniqueByKey' | 'slice'>('dedupe');
  const [arrayKey, setArrayKey] = useState('');
  const [arraySortDir, setArraySortDir] = useState<'asc' | 'desc'>('asc');
  const [arrayFilterVal, setArrayFilterVal] = useState('');
  const [arraySliceOffset, setArraySliceOffset] = useState(0);
  const [arraySliceLimit, setArraySliceLimit] = useState(10);
  const [mergeStrategy, setMergeStrategy] = useState<'deep' | 'shallow' | 'concat' | 'replace'>('deep');
  const [escapeTarget, setEscapeTarget] = useState<'json' | 'html' | 'sql' | 'js'>('json');
  const [stripQuotes, setStripQuotes] = useState(false);

  function swapInputs() {
    const temp = input;
    setInput(secondaryInput);
    setSecondaryInput(temp);
    setSuccess('Swapped Input A and Input B.');
  }

  // Auto-reformat when indentation or sortKeys changes in formatter mode
  useEffect(() => {
    if (mode === 'formatter' && input.trim()) {
      try {
        const res = formatJson(input, { indentation, sortKeys });
        if (res.ok) {
          setOutput(res.value);
        }
      } catch {}
    }
  }, [indentation, sortKeys, input, mode]);

  const inputEditorRef = useRef<any>(null);
  // The full .xlsx workbook is built after the quick CSV preview; skip that late update if the tool has unmounted.
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  const analytics = useToolAnalytics(tool!);

  // Compute the language mode for the output editor based on mode
  const outputLanguage = useMemo((): AceMode => {
    const map: Partial<Record<JsonWorkbenchMode, AceMode>> = {
      'json-to-yaml': 'yaml',
      'yaml-to-json': 'json',
      'json-to-xml': 'xml',
      'xml-to-json': 'json',
      'json-to-csv': 'text',
      'csv-to-json': 'json',
      'json-to-excel': 'text',
      'excel-to-json': 'json',
      graphql: 'graphqlschema',
      typescript: 'typescript',
      zod: 'typescript',
      python: 'python',
      go: 'golang',
      rust: 'rust',
      java: 'java',
      csharp: 'csharp',
      prisma: 'text',
      'coco-to-yolo': 'text',
      'yolo-to-coco': 'json',
      'labelme-to-yolo': 'text',
      'yolo-to-labelme': 'json',
      'coco-validator': 'json',
      'yolo-validator': 'json',
      'dataset-merger': 'json',
      'annotation-viewer': 'json',
    };
    return map[mode] ?? 'json';
  }, [mode]);

  // Compute the language mode for the input editor based on mode
  const inputLanguage = useMemo((): AceMode => {
    const map: Partial<Record<JsonWorkbenchMode, AceMode>> = {
      'yaml-to-json': 'yaml',
      'xml-to-json': 'xml',
      'csv-to-json': 'text',
      'excel-to-json': 'text',
      'yolo-to-coco': 'text',
      'yolo-to-labelme': 'text',
      'yolo-validator': 'text',
    };
    return map[mode] ?? 'json';
  }, [mode]);

  const inputAriaLabel = useMemo(() => {
    if (mode === 'csv-to-json') return 'CSV Input';
    if (mode === 'excel-to-json') return 'Excel / Spreadsheet Input';
    if (mode === 'yaml-to-json') return 'YAML Input';
    if (mode === 'xml-to-json') return 'XML Input';
    if (mode === 'yolo-to-coco' || mode === 'yolo-to-labelme' || mode === 'yolo-validator') return 'YOLO Input';
    return 'Input';
  }, [mode]);

  const inputUploadLabel = useMemo(() => {
    if (mode === 'csv-to-json') return 'Upload CSV';
    if (mode === 'excel-to-json') return 'Upload Excel (.xlsx / .csv)';
    if (mode === 'yaml-to-json') return 'Upload YAML';
    if (mode === 'xml-to-json') return 'Upload XML';
    if (mode === 'yolo-to-coco' || mode === 'yolo-to-labelme' || mode === 'yolo-validator') return 'Upload YOLO Annotations';
    return 'Upload JSON';
  }, [mode]);

  const inputPlaceholder = useMemo(() => {
    if (mode === 'csv-to-json') {
      return 'Paste CSV here — Ctrl+V or use the upload button…';
    }
    if (mode === 'excel-to-json') {
      return 'Upload an .xlsx spreadsheet above, or paste CSV / TSV tabular rows here…';
    }
    if (mode === 'yaml-to-json') {
      return 'Paste YAML here — Ctrl+V or use the upload button…';
    }
    if (mode === 'xml-to-json') {
      return 'Paste XML here — Ctrl+V or use the upload button…';
    }
    if (mode === 'yolo-to-coco' || mode === 'yolo-to-labelme' || mode === 'yolo-validator') {
      return 'Paste YOLO annotations here — Ctrl+V or use the upload button…';
    }
    return 'Paste JSON here — Ctrl+V or use the upload button…';
  }, [mode]);

  function handleInputChange(value: string) {
    setInput(value);
    setShowValidationPanel(false);
  }

  function handleSecondaryInputChange(value: string) {
    setSecondaryInput(value);
    setShowValidationPanel(false);
  }

  function handleOutputChange(value: string) {
    setOutput(value);
    setShowValidationPanel(false);
  }

  // Beautify-on-paste: auto-format when user pastes into the input editor in formatter mode
  function handleBeautifyOnPaste(pastedValue: string) {
    if (!beautifyOnPaste || mode !== 'formatter') return;
    try {
      const res = formatJson(pastedValue, { indentation, sortKeys });
      if (res.ok) {
        setOutput(res.value);
        setSuccess('Auto-formatted on paste.');
        setShowValidationPanel(true);
      }
    } catch {
      // silently ignore — user may still click Format
    }
  }

  const computedOutput = output;

  function setError(message: string) {
    analytics.trackFailed();
    setStatus({ type: 'error', text: message });
  }

  function setSuccess(message: string) {
    analytics.trackCompleted();
    setStatus({ type: 'success', text: message });
  }

  function runPrimaryAction() {
    setShowValidationPanel(true);
    analytics.trackStarted();

    if (mode === 'compare' || mode === 'patch') {
      const compared = diffJson(input, secondaryInput);
      if (!compared.ok) {
        setError(compared.error);
        return;
      }

      if (mode === 'patch') {
        const patch = toJsonPatch(compared.entries);
        setOutput(JSON.stringify(patch, null, 2));
        setSuccess(`Generated ${patch.length} patch operation(s).`);
        return;
      }

      setOutput(JSON.stringify(compared.summary, null, 2));
      setSuccess(
        `Diff ready: ${compared.summary.added} added, ${compared.summary.removed} removed, ${compared.summary.modified} modified.`,
      );
      return;
    }

    if (mode === 'viewer') {
      const formatted = formatJson(input, { indentation, sortKeys });
      if (!formatted.ok) {
        setError(formatted.error);
        return;
      }
      setOutput(formatted.value);
      setSecondaryPanel((prev) => prev ?? 'tree');
      setSuccess('JSON tree and structure inspected.');
      return;
    }

    if (mode === 'formatter') {
      setLoading(true);
      setStatus(null);
      try {
        const res = formatJson(input, { indentation, sortKeys });
        setLoading(false);
        if (res.ok) {
          setOutput(res.value);
          setSuccess('JSON formatted successfully.');
        } else {
          setError(res.error || 'Failed to format JSON.');
        }
      } catch (err: any) {
        setLoading(false);
        setError(err.message || 'Failed to format JSON.');
      }
      return;
    }

    if (mode === 'validator') {
      setLoading(true);
      setStatus(null);
      setErrorLine(null);
      setErrorColumn(null);

      const validation = validateJsonInput(input);
      if (!validation.valid) {
        setLoading(false);
        setError(`${validation.reason ?? 'Invalid JSON.'}${validation.line ? ` (line ${validation.line})` : ''}${validation.column ? ` (column ${validation.column})` : ''}`);
        if (validation.line) {
          setErrorLine(validation.line);
          setErrorColumn(validation.column || null);
        }
        return;
      }

      if (useSchemaValidation && schemaInput.trim()) {
        const schemaValidation = validateJsonInput(schemaInput);
        if (!schemaValidation.valid) {
          setLoading(false);
          setError(`Invalid Schema JSON: ${schemaValidation.reason ?? 'Syntax error'}`);
          return;
        }

        try {
          const dataObj = JSON.parse(input);
          const schemaObj = JSON.parse(schemaInput);
          const schemaErrors = validateAgainstSchema(dataObj, schemaObj);

          setLoading(false);
          if (schemaErrors.length > 0) {
            setError(`Schema validation failed:\n- ${schemaErrors.join('\n- ')}`);
          } else {
            setOutput('JSON is valid against the provided schema.');
            setSuccess('JSON is valid against the provided schema.');
          }
        } catch (err: any) {
          setLoading(false);
          setError(`Schema validation exception: ${err.message}`);
        }
        return;
      }

      setLoading(false);
      setOutput('Valid JSON');
      setSuccess('JSON is valid.');
      return;
    }

    if (mode === 'minifier') {
      const minified = minifyJson(input);
      if (!minified.ok) {
        setError(minified.error);
        return;
      }

      setOutput(minified.output);
      setSuccess(`Minified successfully. Reduced ${minified.savingsPercent}%`);
      return;
    }

    if (mode === 'flatten') {
      const flattened = flattenJson(input);
      if (!flattened.ok) {
        setError(flattened.error);
        return;
      }

      setOutput(flattened.output);
      setSuccess('Flattened JSON generated.');
      return;
    }

    if (mode === 'unflatten') {
      const unflattened = unflattenJson(input);
      if (!unflattened.ok) {
        setError(unflattened.error);
        return;
      }

      setOutput(unflattened.output);
      setSuccess('Unflattened JSON generated.');
      return;
    }

    if (mode === 'escape') {
      let result = '';
      if (escapeTarget === 'json') {
        result = JSON.stringify(input);
        if (stripQuotes && result.startsWith('"') && result.endsWith('"')) {
          result = result.slice(1, -1);
        }
      } else if (escapeTarget === 'html') {
        result = input
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      } else if (escapeTarget === 'sql') {
        result = input.replace(/'/g, "''").replace(/\\/g, '\\\\');
      } else if (escapeTarget === 'js') {
        result = input.replace(/`/g, '\\`').replace(/\${/g, '\\${');
      }
      setOutput(result);
      setSuccess(`String escaped for ${escapeTarget.toUpperCase()}.`);
      return;
    }

    if (mode === 'unescape') {
      try {
        let strToParse = input.trim();
        if (!strToParse.startsWith('"') && !strToParse.endsWith('"')) {
          strToParse = `"${strToParse}"`;
        }
        setOutput(JSON.parse(strToParse));
        setSuccess('String unescaped.');
      } catch {
        setError('Input is not a valid escaped string.');
      }
      return;
    }

    if (mode === 'keys') {
      const parsed = parseJsonInput(input);
      if (!parsed.ok) {
        setError(parsed.error);
        return;
      }

      const result = searchJson(input, '.', 'regex');
      if (!result.ok) {
        setError(result.error);
        return;
      }

      const keys = Array.from(new Set(result.hits.map((hit) => hit.key).filter(Boolean))) as string[];
      const paths = result.hits.map((hit) => hit.path);
      setOutput(JSON.stringify({ totalKeys: keys.length, keys, paths }, null, 2));
      setSuccess(`Extracted ${keys.length} unique keys.`);
      return;
    }

    if (mode === 'array') {
      const parsed = parseJsonInput(input);
      if (!parsed.ok || !Array.isArray(parsed.value)) {
        setError('Input must be a JSON array (e.g. [1, 2, 3] or [{"id": 1}]).');
        return;
      }

      let res = parsed.value;
      if (arrayOp === 'dedupe') {
        res = Array.from(new Map(res.map((item) => [JSON.stringify(item), item])).values());
        setSuccess(`Array deduplicated (${parsed.value.length} → ${res.length} items).`);
      } else if (arrayOp === 'sort') {
        res = [...res].sort((a, b) => {
          let va = arrayKey && typeof a === 'object' && a !== null ? a[arrayKey] : a;
          let vb = arrayKey && typeof b === 'object' && b !== null ? b[arrayKey] : b;
          if (typeof va === 'string' && typeof vb === 'string') {
            return arraySortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
          }
          return arraySortDir === 'asc' ? (va > vb ? 1 : -1) : (va < vb ? 1 : -1);
        });
        setSuccess(`Array sorted by ${arrayKey || 'value'} (${arraySortDir.toUpperCase()}).`);
      } else if (arrayOp === 'filter') {
        const query = arrayFilterVal.toLowerCase();
        res = res.filter((item) => {
          if (!query) return true;
          if (arrayKey && typeof item === 'object' && item !== null) {
            return String(item[arrayKey] ?? '').toLowerCase().includes(query);
          }
          return JSON.stringify(item).toLowerCase().includes(query);
        });
        setSuccess(`Array filtered (${parsed.value.length} → ${res.length} items).`);
      } else if (arrayOp === 'pluck') {
        if (!arrayKey) {
          setError('Please specify a key to pluck.');
          return;
        }
        res = res.map((item) => (typeof item === 'object' && item !== null ? item[arrayKey] : null));
        setSuccess(`Plucked key "${arrayKey}" from ${res.length} items.`);
      } else if (arrayOp === 'flatten') {
        res = res.flat(Infinity);
        setSuccess(`Array flattened (${res.length} items).`);
      } else if (arrayOp === 'uniqueByKey') {
        if (!arrayKey) {
          setError('Please specify a key to deduplicate by.');
          return;
        }
        const seen = new Set();
        res = res.filter((item) => {
          const val = typeof item === 'object' && item !== null ? item[arrayKey] : item;
          if (seen.has(val)) return false;
          seen.add(val);
          return true;
        });
        setSuccess(`Deduplicated by key "${arrayKey}" (${parsed.value.length} → ${res.length} items).`);
      } else if (arrayOp === 'slice') {
        res = res.slice(arraySliceOffset, arraySliceOffset + arraySliceLimit);
        setSuccess(`Sliced array items ${arraySliceOffset} to ${arraySliceOffset + arraySliceLimit}.`);
      }

      setOutput(JSON.stringify(res, null, 2));
      return;
    }

    if (mode === 'schema') {
      const schema = generateJsonSchema(input);
      if (!schema.ok) {
        setError(schema.error);
        return;
      }

      setOutput(JSON.stringify(schema.schema, null, 2));
      setSuccess('JSON Schema generated.');
      return;
    }

    if (mode === 'json-to-yaml') {
      const converted = jsonToYaml(input);
      if (!converted.ok) {
        setError(converted.error);
        return;
      }

      setOutput(converted.output);
      setSuccess('JSON converted to YAML.');
      return;
    }

    if (mode === 'yaml-to-json') {
      const converted = yamlToJson(input);
      if (!converted.ok) {
        setError(converted.error);
        return;
      }

      setOutput(converted.output);
      setSuccess('YAML converted to JSON.');
      return;
    }

    if (mode === 'json-to-xml') {
      const converted = jsonToXml(input);
      if (!converted.ok) {
        setError(converted.error);
        return;
      }

      setOutput(converted.output);
      setSuccess('JSON converted to XML.');
      return;
    }

    if (mode === 'xml-to-json') {
      const converted = xmlToJson(input);
      if (!converted.ok) {
        setError(converted.error);
        return;
      }

      setOutput(converted.output);
      setSuccess('XML converted to JSON.');
      return;
    }

    if (mode === 'json-to-csv') {
      const converted = jsonToCsv(input);
      if (!converted.ok) {
        setError(converted.error);
        return;
      }

      setOutput(converted.output);
      setSuccess('JSON converted to CSV.');
      return;
    }

    if (mode === 'json-to-excel') {
      const table = buildTabularExportRows(input);
      if (!table.ok) {
        setError(table.error);
        return;
      }
      setExcelPreviewTable({ headers: table.headers, rows: table.rows, blob: null });
      setOutput(table.csv);
      setSuccess(`Generated spreadsheet (${table.rows.length} rows × ${table.headers.length} columns).`);
      void jsonToXlsxWorkbook(input, 'Export').then((res) => {
        if (res.ok && mountedRef.current) {
          setExcelPreviewTable({ headers: res.headers, rows: res.rows, blob: res.blob });
        }
      });
      return;
    }

    if (mode === 'csv-to-json') {
      const converted = csvToJson(input);
      if (!converted.ok) {
        setError(converted.error);
        return;
      }

      setOutput(converted.output);
      setSuccess('CSV converted to JSON.');
      return;
    }

    if (mode === 'excel-to-json') {
      if (activeSheetName && excelSheets[activeSheetName] && !input.trim()) {
        const sheet = excelSheets[activeSheetName];
        setOutput(JSON.stringify(sheet.rows, null, 2));
        setSuccess(`Converted worksheet "${activeSheetName}" (${sheet.rows.length} rows) to JSON.`);
        return;
      }
      const converted = spreadsheetTextToJson(input);
      if (!converted.ok) {
        setError(converted.error);
        return;
      }

      setOutput(converted.output);
      setSuccess('Spreadsheet data converted to JSON.');
      return;
    }

    if (mode === 'merge') {
      const merged = mergeDatasetObjects([input, secondaryInput], mergeStrategy);
      if (!merged.ok) {
        setError(merged.error);
        return;
      }
      setOutput(merged.output);
      setSuccess(`JSON documents merged (${mergeStrategy} strategy).`);
      return;
    }

    if (mode === 'coco-to-yolo') {
      const converted = cocoToYolo(input);
      if (!converted.ok) {
        setError(converted.error);
        return;
      }

      setOutput(converted.output);
      setSuccess('COCO converted to YOLO.');
      return;
    }

    if (mode === 'yolo-to-coco') {
      const converted = yoloToCoco(input, yoloImageSize);
      if (!converted.ok) {
        setError(converted.error);
        return;
      }

      setOutput(converted.output);
      setSuccess('YOLO converted to COCO.');
      return;
    }

    if (mode === 'labelme-to-yolo') {
      const converted = labelmeToYolo(input);
      if (!converted.ok) {
        setError(converted.error);
        return;
      }

      setOutput(converted.output);
      setSuccess('LabelMe converted to YOLO.');
      return;
    }

    if (mode === 'yolo-to-labelme') {
      const converted = yoloToLabelMe(input, yoloImageSize);
      setOutput(converted.output);
      setSuccess('YOLO converted to LabelMe.');
      return;
    }

    if (mode === 'coco-validator') {
      setLoading(true);
      setStatus(null);
      if (typeof Worker === 'undefined') {
        try {
          const validated = validateCocoDataset(input);
          setLoading(false);
          setOutput(JSON.stringify({ valid: validated.ok, issues: validated.issues }, null, 2));
          setSuccess(validated.ok ? 'COCO dataset is valid.' : 'COCO dataset has validation issues.');
        } catch (err: any) {
          setLoading(false);
          setError(err.message || 'COCO validation failed.');
        }
        return;
      }
      let worker: Worker | null = null;
      try {
        worker = createWorker(cocoValidateWorkerCode);
        worker.onmessage = (e) => {
          setLoading(false);
          if (e.data.success) {
            const validated = e.data;
            setOutput(JSON.stringify({ valid: validated.ok, issues: validated.issues }, null, 2));
            setSuccess(validated.ok ? 'COCO dataset is valid.' : 'COCO dataset has validation issues.');
          } else {
            setError(e.data.error || 'COCO validation failed.');
          }
          worker?.terminate();
        };
        worker.onerror = (err) => {
          setLoading(false);
          setError(err.message || 'Worker COCO validation error.');
          worker?.terminate();
        };
        worker.postMessage({ input });
      } catch (err: any) {
        setLoading(false);
        setError(err.message || 'Failed to start COCO validation worker.');
        worker?.terminate();
      }
      return;
    }

    if (mode === 'yolo-validator') {
      const validated = validateYoloLabels(input);
      setOutput(JSON.stringify({ valid: validated.ok, issues: validated.issues }, null, 2));
      setSuccess(validated.ok ? 'YOLO labels are valid.' : 'YOLO labels have validation issues.');
      return;
    }

    if (mode === 'dataset-merger') {
      const merged = mergeDatasetObjects([input, secondaryInput], mergeStrategy);
      if (!merged.ok) {
        setError(merged.error);
        return;
      }
      setOutput(merged.output);
      setSuccess(`Datasets merged successfully (${mergeStrategy} strategy).`);
      return;
    }

    if (mode === 'annotation-viewer') {
      const parsed = parseJsonInput(input);
      if (!parsed.ok) {
        setError(parsed.error);
        return;
      }

      const labelme = validateLabelMe(input);
      if (labelme.ok) {
        setOutput(JSON.stringify(labelme.data, null, 2));
        setSuccess('Annotation payload loaded. Use tree/search tabs for inspection.');
        return;
      }

      setOutput(JSON.stringify(parsed.value, null, 2));
      setSuccess('Annotation JSON loaded.');
      return;
    }

    if (mode === 'search') {
      const query = secondaryInput.trim() || 'id';
      const result = searchJson(input, query, 'value');
      if (!result.ok) {
        setError(result.error);
        return;
      }

      setOutput(JSON.stringify(result.hits, null, 2));
      setSuccess(`Search found ${result.hits.length} matches for "${query}".`);
      return;
    }

    if (mode === 'typescript') {
      setSecondaryPanel('types');
      setSuccess('Type generator opened.');
      return;
    }

    if (mode === 'zod') {
      setSecondaryPanel('types');
      setSuccess('Zod generator opened.');
      return;
    }

    const mappedLanguage: Record<string, Exclude<JsonWorkbenchMode, 'formatter'>> = {
      graphql: 'graphql',
      prisma: 'prisma',
      csharp: 'csharp',
      java: 'java',
      python: 'python',
      go: 'go',
      rust: 'rust',
    };

    if (mappedLanguage[mode]) {
      const converted = convertToLanguage(input, mappedLanguage[mode] as never);
      if (!converted.ok) {
        setError(converted.error);
        return;
      }

      setOutput(converted.output);
      setSuccess(`${mode.toUpperCase()} model generated.`);
      return;
    }

    setStatus({ type: 'info', text: 'Use tabs to explore tree, schema, search, and generated types.' });
  }

  const isCompareMode = mode === 'compare' || mode === 'patch';
  const isMergeMode = mode === 'merge' || mode === 'dataset-merger';
  const isDualInputMode = isCompareMode || isMergeMode;
  const showIndentation = mode === 'formatter';

  const primaryActionLabel = (() => {
    switch (mode) {
      case 'formatter':
        return 'Format';
      case 'validator':
      case 'coco-validator':
      case 'yolo-validator':
        return 'Validate';
      case 'minifier':
        return 'Minify';
      case 'compare':
        return 'Compare';
      case 'patch':
        return 'Generate Patch';
      case 'search':
        return 'Search';
      case 'schema':
        return 'Generate';
      case 'merge':
      case 'dataset-merger':
        return 'Merge';
      case 'annotation-viewer':
      case 'viewer':
        return 'Inspect';
      default:
        return 'Convert';
    }
  })();

  return (
    <div className="space-y-4 pb-20 md:pb-0" data-workbench-mode={mode}>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3">
        {/* Left Side: Input Actions & Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Sample Preset Selector */}
          <select
            aria-label="Load Sample JSON"
            onChange={(e) => {
              if (!e.target.value) return;
              if (e.target.value === 'mode-sample') {
                if (mode === 'yaml-to-json') {
                  handleInputChange(`service:\n  name: toolvines\n  version: 2\nfeatures:\n  - fast\n  - private`);
                } else if (mode === 'xml-to-json') {
                  handleInputChange(`<catalog>\n  <book id="1"><title>Clean Code</title><price>39</price></book>\n  <book id="2"><title>Refactoring</title><price>44</price></book>\n</catalog>`);
                } else if (mode === 'csv-to-json' || mode === 'excel-to-json') {
                  handleInputChange(`Name,Department,"City, State",Salary\n"Doe, Alice",Engineering,"Austin, TX",185000\n"Chen, Maya",Product,"Seattle, WA",168000`);
                } else if (mode === 'coco-to-yolo' || mode === 'coco-validator') {
                  handleInputChange(`{\n  "images": [{ "id": 1, "file_name": "street.jpg", "width": 1920, "height": 1080 }],\n  "categories": [{ "id": 1, "name": "person" }, { "id": 2, "name": "car" }],\n  "annotations": [\n    { "id": 1, "image_id": 1, "category_id": 1, "bbox": [480, 270, 192, 432], "area": 82944, "iscrowd": 0 },\n    { "id": 2, "image_id": 1, "category_id": 2, "bbox": [960, 540, 480, 216], "area": 103680, "iscrowd": 0 }\n  ]\n}`);
                } else if (mode === 'labelme-to-yolo') {
                  handleInputChange(`{\n  "version": "5.0.1",\n  "imagePath": "street.jpg",\n  "imageWidth": 1920,\n  "imageHeight": 1080,\n  "shapes": [\n    { "label": "person", "shape_type": "rectangle", "points": [[480, 270], [672, 702]] },\n    { "label": "car", "shape_type": "polygon", "points": [[960, 540], [1440, 560], [1400, 756], [980, 740]] }\n  ]\n}`);
                } else if (mode === 'yolo-to-coco' || mode === 'yolo-to-labelme' || mode === 'yolo-validator') {
                  handleInputChange(`0 0.500000 0.500000 0.250000 0.300000\n1 0.250000 0.350000 0.150000 0.200000`);
                } else {
                  handleInputChange(SAMPLE_JSON);
                }
              } else if (e.target.value === 'object') {
                handleInputChange(`{\n  "user": {\n    "id": 101,\n    "name": "NeelStack ToolVines",\n    "email": "contact@neelstack.com",\n    "roles": ["admin", "developer"],\n    "active": true\n  }\n}`);
              } else if (e.target.value === 'array') {
                handleInputChange(`[\n  { "id": 1, "product": "MacBook Pro M3", "price": 1999, "category": "Laptops", "stock": 42 },\n  { "id": 2, "product": "Sony WH-1000XM5", "price": 399, "category": "Audio", "stock": 18 },\n  { "id": 3, "product": "LG UltraGear 27\\"", "price": 549, "category": "Monitors", "stock": 9 },\n  { "id": 4, "product": "Keychron K2 V2", "price": 99, "category": "Keyboards", "stock": 64 }\n]`);
              } else if (e.target.value === 'nested') {
                handleInputChange(`{\n  "status": 200,\n  "success": true,\n  "data": {\n    "organization": {\n      "name": "NeelStack Solutions",\n      "established": 2024,\n      "location": "Mumbai, India",\n      "departments": [\n        { "name": "Engineering", "teamSize": 35, "lead": "Alex Turner" },\n        { "name": "Design & UX", "teamSize": 12, "lead": "Sarah Chen" }\n      ]\n    }\n  }\n}`);
              }
              e.target.value = '';
            }}
            className="inline-flex h-9 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer select-none outline-none focus:border-indigo-500"
          >
            <option value="">💡 Load Sample...</option>
            {['yaml-to-json', 'xml-to-json', 'csv-to-json', 'excel-to-json', 'yolo-to-coco', 'yolo-to-labelme', 'yolo-validator', 'coco-to-yolo', 'coco-validator', 'labelme-to-yolo'].includes(mode) && (
              <option value="mode-sample">✨ Format-Specific Sample ({mode})</option>
            )}
            <option value="object">💡 User Object</option>
            <option value="array">📊 Products Array (4 items)</option>
            <option value="nested">🏢 Nested API Response</option>
          </select>
          
          <button
            type="button"
            onClick={() => {
              setInput('');
              setSecondaryInput('');
              setOutput('');
              setStatus(null);
              setShowValidationPanel(false);
            }}
            className="inline-flex h-9 items-center justify-center rounded-xl px-4 text-xs font-bold text-slate-600 hover:bg-slate-100 hover:text-slate-800 transition cursor-pointer select-none"
          >
            Clear
          </button>
          {(mode === 'yolo-to-coco' || mode === 'yolo-to-labelme') && (
            <div className="flex items-center gap-2 border-l border-slate-200 pl-3 text-xs font-bold text-slate-600">
              <span>Image size (px)</span>
              {(['width', 'height'] as const).map((side) => (
                <input
                  key={side}
                  type="number"
                  min={1}
                  aria-label={`Image ${side} in pixels`}
                  title={`Image ${side} in pixels`}
                  value={yoloImageSize[side]}
                  onChange={(e) =>
                    setYoloImageSize((size) => ({ ...size, [side]: Math.max(1, Math.round(Number(e.target.value)) || 1) }))
                  }
                  className="h-9 w-20 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 outline-none focus:border-indigo-500"
                />
              ))}
            </div>
          )}
          {(mode === 'formatter' || mode === 'viewer') && (
            <div className="flex items-center gap-3 border-l border-slate-200 pl-3">
              {/* Indent Dropdown */}
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 select-none">Indents:</span>
                <select
                  value={indentation}
                  onChange={(e) => {
                    const val = e.target.value;
                    const parsed = val === 'tab' ? 'tab' : Number(val) as 2 | 4;
                    setIndentation(parsed);
                  }}
                  aria-label="Indentation spacing"
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="2">2 Spaces</option>
                  <option value="4">4 Spaces</option>
                  <option value="tab">1 Tab</option>
                </select>
              </div>

              {/* Sort Keys Checkbox */}
              <label className="flex cursor-pointer items-center gap-1.5 text-xs font-bold text-slate-600 select-none">
                <input
                  type="checkbox"
                  checked={sortKeys}
                  onChange={(e) => setSortKeys(e.target.checked)}
                  className="accent-indigo-650 rounded"
                />
                Sort Keys
              </label>
            </div>
          )}

          {isMergeMode && (
            <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Strategy:</span>
              <select
                aria-label="Merge Strategy"
                value={mergeStrategy}
                onChange={(e) => setMergeStrategy(e.target.value as MergeStrategy)}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700"
              >
                <option value="deep">Deep Merge</option>
                <option value="shallow">Shallow Override</option>
                <option value="concat">Concat Arrays</option>
                <option value="replace">Replace A with B</option>
              </select>
            </div>
          )}

          {mode === 'excel-to-json' && Object.keys(excelSheets).length > 0 && (
            <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Worksheet:</span>
              <select
                aria-label="Select Excel Worksheet"
                value={activeSheetName}
                onChange={(e) => {
                  const name = e.target.value;
                  setActiveSheetName(name);
                  const sheet = excelSheets[name];
                  if (sheet) {
                    setInput(sheet.csvPreview);
                    setOutput(JSON.stringify(sheet.rows, null, 2));
                    setSuccess(`Loaded sheet "${name}" (${sheet.rows.length} rows).`);
                  }
                }}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-indigo-700"
              >
                {Object.keys(excelSheets).map((sheetName) => (
                  <option key={sheetName} value={sheetName}>
                    {sheetName} ({excelSheets[sheetName].rows.length} rows)
                  </option>
                ))}
              </select>
            </div>
          )}

          <StickyActionBar>
            <ActionBtn onClick={runPrimaryAction} loading={loading} className="w-full md:w-auto h-9 text-xs">
              {primaryActionLabel}
            </ActionBtn>
          </StickyActionBar>

          {mode === 'validator' && (
            <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-600 ml-2 select-none">
              <input
                type="checkbox"
                checked={useSchemaValidation}
                onChange={(e) => setUseSchemaValidation(e.target.checked)}
                className="accent-indigo-600"
              />
              Validate against JSON Schema
            </label>
          )}

          {/* Dual Input Swap Button */}
          {isDualInputMode && (
            <button
              type="button"
              onClick={swapInputs}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-bold text-indigo-700 hover:bg-indigo-100 transition cursor-pointer select-none"
              title="Swap Input A and Input B"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Swap A ⇄ B
            </button>
          )}

          {/* Array Tool Options Bar */}
          {mode === 'array' && (
            <div className="flex flex-wrap items-center gap-2 border-l border-slate-200 pl-3">
              <select aria-label="Array operation"
                value={arrayOp}
                onChange={(e) => setArrayOp(e.target.value as any)}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-700 outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="dedupe">✨ Deduplicate</option>
                <option value="sort">🔀 Sort Array</option>
                <option value="filter">🔍 Filter Items</option>
                <option value="pluck">🎯 Pluck Key</option>
                <option value="flatten">📦 Flatten Array</option>
                <option value="uniqueByKey">🔑 Unique by Key</option>
                <option value="slice">✂️ Slice / Paginate</option>
              </select>

              {(arrayOp === 'sort' || arrayOp === 'pluck' || arrayOp === 'uniqueByKey' || arrayOp === 'filter') && (
                <input aria-label="Array field name"
                  type="text"
                  placeholder={arrayOp === 'filter' ? 'Search query...' : 'Object Key (e.g. id)'}
                  value={arrayOp === 'filter' ? arrayFilterVal : arrayKey}
                  onChange={(e) => arrayOp === 'filter' ? setArrayFilterVal(e.target.value) : setArrayKey(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs outline-none focus:border-indigo-500 w-32"
                />
              )}

              {arrayOp === 'sort' && (
                <select aria-label="Sort direction"
                  value={arraySortDir}
                  onChange={(e) => setArraySortDir(e.target.value as any)}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700"
                >
                  <option value="asc">Ascending (A → Z)</option>
                  <option value="desc">Descending (Z → A)</option>
                </select>
              )}

              {arrayOp === 'slice' && (
                <div className="flex items-center gap-1 text-xs">
                  <span className="text-[10px] font-bold text-slate-500">Offset:</span>
                  <input aria-label="Offset"
                    type="number" placeholder="0"
                    min="0"
                    value={arraySliceOffset === 0 ? '' : arraySliceOffset}
                    onChange={(e) => setArraySliceOffset(Number(e.target.value))}
                    className="w-14 rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-xs"
                  />
                  <span className="text-[10px] font-bold text-slate-500">Limit:</span>
                  <input aria-label="Limit"
                    type="number"
                    min="1"
                    placeholder="10"
                    value={arraySliceLimit || ''}
                    onChange={(e) => setArraySliceLimit(e.target.value === '' ? 0 : Number(e.target.value))}
                    onBlur={() => {
                      if (!arraySliceLimit || arraySliceLimit < 1) setArraySliceLimit(10);
                    }}
                    className="w-14 rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-xs"
                  />
                </div>
              )}
            </div>
          )}

          {/* Escape Options */}
          {mode === 'escape' && (
            <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
              <select aria-label="Escape format"
                value={escapeTarget}
                onChange={(e) => setEscapeTarget(e.target.value as any)}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-700"
              >
                <option value="json">JSON String</option>
                <option value="html">HTML Attribute</option>
                <option value="sql">SQL Query</option>
                <option value="js">JS Template Literal</option>
              </select>
              {escapeTarget === 'json' && (
                <label className="flex items-center gap-1 text-xs font-semibold text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={stripQuotes}
                    onChange={(e) => setStripQuotes(e.target.checked)}
                    className="accent-indigo-600 rounded"
                  />
                  Strip Outer Quotes
                </label>
              )}
            </div>
          )}

          {mode === 'search' && (
            <input aria-label="Search query"
              type="text"
              value={secondaryInput}
              onChange={(e) => setSecondaryInput(e.target.value)}
              placeholder="Search query"
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 w-full md:w-48 h-9"
            />
          )}
        </div>

        {/* Right Side: View Selector Tabs (for formatter/viewer/excel modes) & Utility Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {(mode === 'formatter' || mode === 'viewer') && (
            <div className="flex items-center gap-1">
              {([
                { id: null, label: 'Output', icon: <FileJson className="h-3.5 w-3.5" /> },
                { id: 'tree', label: 'Tree', icon: <GitBranch className="h-3.5 w-3.5" /> },
                { id: 'schema', label: 'Schema', icon: <FileCode2 className="h-3.5 w-3.5" /> },
                { id: 'types', label: 'Types', icon: <Type className="h-3.5 w-3.5" /> },
              ] as const).map((tab) => (
                <button
                  key={tab.id || 'output'}
                  type="button"
                  onClick={() => setSecondaryPanel(tab.id)}
                  className={[
                    'inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all duration-150 cursor-pointer select-none',
                    secondaryPanel === tab.id
                      ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700',
                  ].join(' ')}
                  title={tab.id ? `View as ${tab.label}` : 'Show formatted output'}
                >
                  {tab.icon}
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              ))}
            </div>
          )}

          {mode === 'json-to-excel' && excelPreviewTable.headers.length > 0 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSecondaryPanel(secondaryPanel === 'excel-table' ? null : 'excel-table')}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition cursor-pointer ${
                  secondaryPanel === 'excel-table'
                    ? 'border-indigo-500 bg-indigo-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300'
                }`}
              >
                {secondaryPanel === 'excel-table' ? 'View CSV Text' : 'Spreadsheet Table'}
              </button>
            </div>
          )}

          {output && (
            <div className="flex items-center gap-1 border-l border-slate-200 pl-2">
              {mode === 'json-to-excel' && excelPreviewTable.blob && (
                <button
                  type="button"
                  onClick={() => {
                    if (!excelPreviewTable.blob) return;
                    const url = URL.createObjectURL(excelPreviewTable.blob);
                    const anchor = document.createElement('a');
                    anchor.href = url;
                    anchor.download = `${tool?.id || 'export'}.xlsx`;
                    anchor.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="inline-flex h-9 items-center justify-center rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white hover:bg-emerald-700 transition cursor-pointer select-none"
                  title="Download Excel .xlsx Workbook"
                >
                  Download .xlsx
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const extByMode: Partial<Record<JsonWorkbenchMode, string>> = {
                    'json-to-yaml': 'yaml',
                    'json-to-xml': 'xml',
                    'json-to-csv': 'csv',
                    'json-to-excel': 'csv',
                    typescript: 'ts',
                    zod: 'ts',
                    python: 'py',
                    go: 'go',
                    rust: 'rs',
                    java: 'java',
                    csharp: 'cs',
                    graphql: 'graphql',
                    prisma: 'prisma',
                  };
                  const ext = extByMode[mode] || 'json';
                  downloadText(output, `${tool?.id || 'json'}-output.${ext}`);
                }}
                className="inline-flex h-9 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer select-none"
                title="Download Output"
              >
                Download
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between">
        {status ? (
          <div className="flex items-center gap-2">
            <StatusBadge type={status.type}>{status.text}</StatusBadge>
            {status.type === 'error' && errorLine && (
              <button
                type="button"
                onClick={() => {
                  if (inputEditorRef.current) {
                    inputEditorRef.current.revealLineInCenter(errorLine);
                    inputEditorRef.current.setPosition({ lineNumber: errorLine, column: errorColumn || 1 });
                    inputEditorRef.current.focus();
                  }
                }}
                className="text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg px-2.5 py-1 border border-indigo-150 transition"
              >
                🔍 Jump to Error (Line {errorLine})
              </button>
            )}
          </div>
        ) : null}
      </div>
      <JsonErrorPanel input={input} enabled={showValidationPanel && inputLanguage === 'json'} />
      <JsonStats input={input} output={output || undefined} />

      {/* ── Editors ── */}
      {isDualInputMode ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <JsonEditor
            value={input}
            onChange={handleInputChange}
            onUpload={handleInputChange}
            uploadLabel="Upload Input A JSON"
            placeholder="Paste first JSON here (A)..."
            highlighted
            ariaLabel="Input A"
            theme={editorTheme}
          />
          <JsonEditor
            value={secondaryInput}
            onChange={handleSecondaryInputChange}
            onUpload={handleSecondaryInputChange}
            uploadLabel="Upload Input B JSON"
            placeholder="Paste second JSON here (B)..."
            highlighted
            ariaLabel="Input B"
            theme={editorTheme}
          />
          {isCompareMode ? (
            <div className="lg:col-span-2">
              <JsonDiffViewer inputA={input} inputB={secondaryInput} />
            </div>
          ) : null}
          {mode !== 'compare' && output ? (
            <div className="lg:col-span-2">
              <JsonEditor value={output} onChange={handleOutputChange} ariaLabel="Output" theme={editorTheme} />
            </div>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Input Editor */}
          <div className="flex flex-col gap-3">
            <JsonEditor
              value={input}
              onChange={handleInputChange}
              onUpload={handleInputChange}
              onUploadFile={
                mode === 'excel-to-json'
                  ? async (file) => {
                      if (/\.xlsx$/i.test(file.name)) {
                        try {
                          const wb = await parseXlsxWorkbook(await file.arrayBuffer());
                          const firstSheet = wb.sheetNames[0];
                          setExcelSheets(wb.sheets);
                          setActiveSheetName(firstSheet || '');
                          if (firstSheet && wb.sheets[firstSheet]) {
                            setInput(wb.sheets[firstSheet].csvPreview);
                            setOutput(JSON.stringify(wb.sheets[firstSheet].rows, null, 2));
                            setSuccess(
                              `Parsed ${wb.sheetNames.length} worksheet(s) from ${file.name} (active: ${firstSheet}, ${wb.sheets[firstSheet].rows.length} rows).`
                            );
                          }
                        } catch (err) {
                          setError(
                            err instanceof Error ? err.message : 'Unable to parse .xlsx workbook.'
                          );
                        }
                      } else {
                        const text = await file.text();
                        handleInputChange(text);
                      }
                    }
                  : undefined
              }
              uploadLabel={inputUploadLabel}
              placeholder={inputPlaceholder}
              language={inputLanguage}
              showValidation={inputLanguage === 'json'}
              onFormat={runPrimaryAction}
              onMinify={runPrimaryAction}
              onPaste={handleBeautifyOnPaste}
              onCopy={() => {
                if (output) {
                  void copyText(output).then((ok) => { if (ok) setSuccess('Copied output to clipboard.'); });
                }
              }}
              onSearch={() => setShowSearchModal(true)}
              onTypescript={() => setSecondaryPanel('types')}
              onSchema={() => setSecondaryPanel('schema')}
              highlighted
              ariaLabel={inputAriaLabel}
              editorInstanceRef={inputEditorRef}
              theme={editorTheme}
            />
          </div>
          
          {/* Output Section with Integrated Advanced Views */}
          <div className="flex flex-col gap-3">


            {/* Dynamic Content Area - Shows Selected View */}
            {mode === 'validator' && useSchemaValidation ? (
              <JsonEditor
                value={schemaInput}
                onChange={setSchemaInput}
                onUpload={setSchemaInput}
                uploadLabel="Upload JSON Schema"
                placeholder="Paste JSON Schema here…"
                ariaLabel="JSON Schema (Rules)"
                theme={editorTheme}
              />
            ) : (mode === 'formatter' || mode === 'viewer') && secondaryPanel === 'tree' ? (
              <div className="min-h-96 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <JsonTreeView input={computedOutput || input} />
              </div>
            ) : (mode === 'formatter' || mode === 'viewer') && secondaryPanel === 'schema' ? (
              <div className="min-h-96 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <JsonSchemaView input={computedOutput || input} />
              </div>
            ) : (mode === 'formatter' || mode === 'viewer' || mode === 'typescript' || mode === 'zod') && secondaryPanel === 'types' ? (
              <div className="min-h-96 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <JsonTypeGenerator
                  key="formatter-types"
                  input={mode === 'formatter' || mode === 'viewer' ? (computedOutput || input) : input}
                  defaultTarget={mode === 'zod' ? 'zod' : 'typescript'}
                />
              </div>
            ) : mode === 'json-to-excel' && secondaryPanel === 'excel-table' && excelPreviewTable.headers.length > 0 ? (
              <div className="min-h-96 overflow-auto rounded-2xl border border-slate-200 bg-white">
                <table className="min-w-full divide-y divide-slate-200 text-xs">
                  <thead className="bg-indigo-50">
                    <tr>
                      {excelPreviewTable.headers.map((h) => (
                        <th key={h} className="px-3 py-2 text-left font-bold text-slate-800 whitespace-nowrap">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {excelPreviewTable.rows.map((row, rIdx) => (
                      <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-slate-50/50' : ''}>
                        {excelPreviewTable.headers.map((h) => (
                          <td key={h} className="px-3 py-2 whitespace-nowrap text-slate-700">
                            {String(row[h] ?? '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <JsonEditor
                value={computedOutput}
                onChange={handleOutputChange}
                onUpload={handleOutputChange}
                uploadLabel="Upload JSON"
                placeholder="Output will appear here after running the action…"
                language={outputLanguage}
                ariaLabel="Output"
                theme={editorTheme}
              />
            )}
          </div>
        </div>
      )}
      
      {/* Search Modal */}
      <JsonSearchModal 
        input={computedOutput} 
        isOpen={showSearchModal} 
        onClose={() => setShowSearchModal(false)} 
      />
    </div>
  );
}
