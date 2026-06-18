'use client';

import { useMemo, useState } from 'react';
import { ActionBtn } from '@/components/tools/shared/ActionBtn';
import { StatusBadge } from '@/components/tools/shared/StatusBadge';
import { useToolAnalytics } from '@/hooks/useToolAnalytics';
import { JsonDiffViewer } from '@/components/tools/json/JsonDiffViewer';
import { JsonEditor } from '@/components/tools/json/JsonEditor';
import { JsonErrorPanel } from '@/components/tools/json/JsonErrorPanel';
import { JsonSchemaView } from '@/components/tools/json/JsonSchemaView';
import { JsonSearch } from '@/components/tools/json/JsonSearch';
import { JsonStats } from '@/components/tools/json/JsonStats';
import { JsonTabs } from '@/components/tools/json/JsonTabs';
import { JsonToolbar } from '@/components/tools/json/JsonToolbar';
import { JsonTreeView } from '@/components/tools/json/JsonTreeView';
import { JsonTypeGenerator } from '@/components/tools/json/JsonTypeGenerator';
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
import { mergeDatasetObjects } from '@/lib/json/dataset';
import { diffJson, toJsonPatch } from '@/lib/json/diff';
import { validateLabelMe, yoloToLabelMe } from '@/lib/json/labelme';
import { labelmeToYolo, validateYoloLabels, yoloToCoco } from '@/lib/json/yolo';
import type { ToolRendererProps } from '@/components/tools/registry-types';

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

function convertToLanguage(input: string, language: Exclude<JsonWorkbenchMode, 'formatter' | 'validator' | 'minifier' | 'viewer' | 'compare' | 'patch' | 'search' | 'flatten' | 'unflatten' | 'escape' | 'unescape' | 'keys' | 'array' | 'schema' | 'typescript' | 'zod' | 'json-to-yaml' | 'yaml-to-json' | 'json-to-xml' | 'xml-to-json' | 'json-to-csv' | 'csv-to-json' | 'json-to-excel' | 'excel-to-json' | 'merge' | 'coco-to-yolo' | 'yolo-to-coco' | 'labelme-to-yolo' | 'yolo-to-labelme' | 'coco-validator' | 'yolo-validator' | 'dataset-merger' | 'annotation-viewer'>) {
  const parsed = parseJsonInput(input);
  if (!parsed.ok) {
    return {
      ok: false as const,
      error: parsed.error,
    };
  }

  const schema = stringifyFallback(parsed.value);

  const templates: Record<string, string> = {
    graphql: `type RootModel {\n  payload: JSON\n}`,
    prisma: `model RootModel {\n  id Int @id @default(autoincrement())\n  payload Json\n}`,
    csharp: `public class RootModel {\n  public string Payload { get; set; } = @\"${schema.replaceAll('"', '""')}\";\n}`,
    java: `public class RootModel {\n  private String payload = \"${schema.replaceAll('"', '\\"')}\";\n}`,
    python: `from dataclasses import dataclass\n\n@dataclass\nclass RootModel:\n    payload: dict = ${schema}`,
    go: `type RootModel struct {\n  Payload map[string]any \`json:\"payload\"\`\n}`,
    rust: `#[derive(Debug, serde::Serialize, serde::Deserialize)]\nstruct RootModel {\n  payload: serde_json::Value,\n}`,
  };

  return {
    ok: true as const,
    output: templates[language],
  };
}

export default function JsonWorkbench({ tool, mode }: ToolRendererProps & { mode: JsonWorkbenchMode }) {
  const [input, setInput] = useState('');
  const [secondaryInput, setSecondaryInput] = useState('');
  const [output, setOutput] = useState('');
  const [status, setStatus] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [showValidationPanel, setShowValidationPanel] = useState(false);
  const [activeTab, setActiveTab] = useState('output');
  const [indentation, setIndentation] = useState<2 | 4 | 'tab'>(2);
  const analytics = useToolAnalytics(tool);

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

  const computedOutput = useMemo(() => {
    if (mode === 'search') {
      return output;
    }

    return output;
  }, [mode, output]);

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

    if (mode === 'formatter') {
      const formatted = formatJson(input, { indentation });
      if (!formatted.ok) {
        setError(formatted.error);
        return;
      }

      setOutput(formatted.value);
      setSuccess('JSON formatted successfully.');
      return;
    }

    if (mode === 'validator') {
      const validation = validateJsonInput(input);
      if (!validation.valid) {
        setError(`${validation.reason ?? 'Invalid JSON.'}${validation.line ? ` (line ${validation.line})` : ''}${validation.column ? ` (column ${validation.column})` : ''}`);
        return;
      }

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
      setOutput(JSON.stringify(input));
      setSuccess('JSON string escaped.');
      return;
    }

    if (mode === 'unescape') {
      try {
        setOutput(JSON.parse(input));
        setSuccess('JSON string unescaped.');
      } catch {
        setError('Input is not a valid escaped JSON string.');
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
      setOutput(JSON.stringify({ allKeys: keys, allPaths: paths, uniqueKeys: keys.length }, null, 2));
      setSuccess('Key extraction complete.');
      return;
    }

    if (mode === 'array') {
      const parsed = parseJsonInput(input);
      if (!parsed.ok || !Array.isArray(parsed.value)) {
        setError('Input must be a JSON array.');
        return;
      }

      const deduped = Array.from(new Map(parsed.value.map((item) => [JSON.stringify(item), item])).values());
      setOutput(JSON.stringify(deduped, null, 2));
      setSuccess('Array deduplicated.');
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

    if (mode === 'json-to-csv' || mode === 'json-to-excel') {
      const converted = jsonToCsv(input);
      if (!converted.ok) {
        setError(converted.error);
        return;
      }

      setOutput(converted.output);
      setSuccess(mode === 'json-to-csv' ? 'JSON converted to CSV.' : 'JSON converted to spreadsheet-safe CSV.');
      return;
    }

    if (mode === 'csv-to-json' || mode === 'excel-to-json') {
      const converted = csvToJson(input);
      if (!converted.ok) {
        setError(converted.error);
        return;
      }

      setOutput(converted.output);
      setSuccess(mode === 'csv-to-json' ? 'CSV converted to JSON.' : 'Spreadsheet CSV converted to JSON.');
      return;
    }

    if (mode === 'merge') {
      const merged = mergeDatasetObjects([input, secondaryInput]);
      setOutput(merged.output);
      setSuccess('JSON documents merged.');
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
      const converted = yoloToCoco(input);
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
      const converted = yoloToLabelMe(input);
      setOutput(converted.output);
      setSuccess('YOLO converted to LabelMe.');
      return;
    }

    if (mode === 'coco-validator') {
      const validated = validateCocoDataset(input);
      setOutput(JSON.stringify({ valid: validated.ok, issues: validated.issues }, null, 2));
      setSuccess(validated.ok ? 'COCO dataset is valid.' : 'COCO dataset has validation issues.');
      return;
    }

    if (mode === 'yolo-validator') {
      const validated = validateYoloLabels(input);
      setOutput(JSON.stringify({ valid: validated.ok, issues: validated.issues }, null, 2));
      setSuccess(validated.ok ? 'YOLO labels are valid.' : 'YOLO labels have validation issues.');
      return;
    }

    if (mode === 'dataset-merger') {
      const merged = mergeDatasetObjects([input, secondaryInput]);
      setOutput(merged.output);
      setSuccess('Datasets merged successfully.');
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
      setActiveTab('types');
      setSuccess('Type generator opened.');
      return;
    }

    if (mode === 'zod') {
      setActiveTab('types');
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
    <div className="space-y-4">
      <JsonToolbar
        onSample={() => handleInputChange(SAMPLE_JSON)}
        onClear={() => {
          setInput('');
          setSecondaryInput('');
          setOutput('');
          setStatus(null);
          setShowValidationPanel(false);
        }}
        onDownload={output ? () => downloadText(output, `${tool.id}-output.txt`) : undefined}
        copyValue={output}
      />

      <div className="rounded-2xl border border-slate-200 bg-white p-3">
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-slate-600">
            {isDualInputMode
              ? 'Paste JSON A and JSON B (or upload each), then run the action.'
              : 'Paste or use the upload icon in each editor.'}
          </p>
          {mode === 'search' ? (
            <input
              value={secondaryInput}
              onChange={(event) => setSecondaryInput(event.target.value)}
              placeholder="Search query"
              className="h-10 min-w-44 rounded-lg border border-slate-300 px-3 text-sm text-slate-700 outline-none focus:border-indigo-500"
              aria-label="Search query"
            />
          ) : null}
          {showIndentation ? (
            <div className="flex flex-wrap gap-2">
              {[2, 4, 'tab'].map((value) => (
                <button
                  key={String(value)}
                  type="button"
                  onClick={() => setIndentation(value as 2 | 4 | 'tab')}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${indentation === value ? 'border-indigo-500 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-slate-700'}`}
                >
                  {value}
                </button>
              ))}
            </div>
          ) : null}
          <ActionBtn onClick={runPrimaryAction}>{primaryActionLabel}</ActionBtn>
        </div>
      </div>

      {status ? <StatusBadge type={status.type}>{status.text}</StatusBadge> : null}
      <JsonErrorPanel input={input} enabled={showValidationPanel} />
      <JsonStats input={input} />

      {isDualInputMode ? (
        <div className="grid gap-4 xl:grid-cols-2">
          <JsonEditor
            value={input}
            onChange={handleInputChange}
            onUpload={handleInputChange}
            uploadLabel="Upload Input A JSON"
            placeholder="Paste first JSON here (A)..."
            highlighted
            ariaLabel="Input A"
          />
          <JsonEditor
            value={secondaryInput}
            onChange={handleSecondaryInputChange}
            onUpload={handleSecondaryInputChange}
            uploadLabel="Upload Input B JSON"
            placeholder="Paste second JSON here (B)..."
            highlighted
            ariaLabel="Input B"
          />
          {isCompareMode ? (
            <div className="xl:col-span-2">
              <JsonDiffViewer inputA={input} inputB={secondaryInput} />
            </div>
          ) : null}
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          <JsonEditor
            value={input}
            onChange={handleInputChange}
            onUpload={handleInputChange}
            uploadLabel="Upload Input JSON"
            placeholder="Paste input JSON here..."
            onFormat={runPrimaryAction}
            onMinify={runPrimaryAction}
            onCopy={() => {
              if (output) {
                navigator.clipboard.writeText(output);
                setSuccess('Copied output JSON to clipboard');
              }
            }}
            onSearch={() => setActiveTab('search')}
            onTypescript={() => setActiveTab('types')}
            onSchema={() => setActiveTab('schema')}
            highlighted
            ariaLabel="Input JSON"
          />
          <JsonEditor
            value={computedOutput}
            onChange={handleOutputChange}
            onUpload={handleOutputChange}
            uploadLabel="Upload Output JSON"
            placeholder="Output appears here. You can also edit this box manually..."
            ariaLabel="Output"
          />
        </div>
      )}

      <JsonTabs
        tabs={[
          { id: 'output', label: 'Output', panel: <pre className="max-h-[65vh] overflow-auto rounded-2xl border border-slate-200 bg-white p-3 text-xs text-slate-700">{computedOutput || 'Output will appear here.'}</pre> },
          { id: 'tree', label: 'Tree View', panel: <JsonTreeView input={input} /> },
          { id: 'search', label: 'Search', panel: <JsonSearch input={input} /> },
          { id: 'schema', label: 'Schema', panel: <JsonSchemaView input={input} /> },
          { id: 'types', label: 'Types', panel: <JsonTypeGenerator key={mode} input={input} defaultTarget={mode === 'zod' ? 'zod' : 'typescript'} /> },
        ]}
        activeId={activeTab}
        onChange={setActiveTab}
      />
    </div>
  );
}
