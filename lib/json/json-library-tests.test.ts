import { describe, test, expect } from 'vitest';
import { diffJson, toJsonPatch } from './diff';
import { flattenJson, unflattenJson } from './flatten';
import { jsonToXml, xmlToJson } from './xml';
import { jsonToYaml, yamlToJson } from './yaml';
import { generateJsonSchema } from './schema';
import { searchJson } from './search';
import { generateZodSchema } from './zod';
import { getJsonStats } from './stats';
import { buildJsonTree } from './tree';
import { mergeDatasetObjects } from './dataset';
import { generateTypescriptTypes } from './typescript';
import { validateLabelMe, yoloToLabelMe } from './labelme';
import { validateCocoDataset, cocoToYolo } from './coco';
import { jsonToCsv, csvToJson } from './csv';

describe('JSON Utilities Library tests', () => {
  describe('JSON Diff & Patch', () => {
    test('diffJson finds differences', () => {
      const a = '{"x": 1, "y": 2}';
      const b = '{"x": 1, "y": 3, "z": 4}';
      const res = diffJson(a, b);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.summary.added).toBe(1);
        expect(res.summary.modified).toBe(1);
        expect(res.summary.removed).toBe(0);

        const patches = toJsonPatch(res.entries);
        expect(patches.some((p) => p.op === 'add' && p.path === '/z')).toBe(true);
        expect(patches.some((p) => p.op === 'replace' && p.path === '/y')).toBe(true);
      }
    });

    test('diffJson returns error for invalid inputs', () => {
      const res1 = diffJson('{invalid}', '{"x": 1}');
      expect(res1.ok).toBe(false);

      const res2 = diffJson('{"x": 1}', '{invalid}');
      expect(res2.ok).toBe(false);
    });
  });

  describe('JSON Flatten & Unflatten', () => {
    test('flattenJson flattens nested objects', () => {
      const input = '{"a": {"b": [1, 2]}}';
      const res = flattenJson(input);
      expect(res.ok).toBe(true);
      if (res.ok) {
        const parsed = JSON.parse(res.output);
        expect(parsed['a.b.0']).toBe(1);
        expect(parsed['a.b.1']).toBe(2);
      }
    });

    test('flattenJson error on invalid json', () => {
      expect(flattenJson('{invalid}').ok).toBe(false);
    });

    test('unflattenJson unflattens dot-notated objects', () => {
      const input = '{"a.b.0": 1, "a.b.1": 2}';
      const res = unflattenJson(input);
      expect(res.ok).toBe(true);
      if (res.ok) {
        const parsed = JSON.parse(res.output);
        expect(parsed.a.b[0]).toBe(1);
      }
    });

    test('unflattenJson errors', () => {
      expect(unflattenJson('{invalid}').ok).toBe(false);
      expect(unflattenJson('[1, 2]').ok).toBe(false);
    });
  });

  describe('JSON / XML Converter', () => {
    test('jsonToXml converts objects', () => {
      const input = '{"user": {"name": "John", "age": 30}}';
      const res = jsonToXml(input);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.output).toContain('<user>');
        expect(res.output).toContain('<name>John</name>');
      }
    });

    test('xmlToJson converts xml strings', () => {
      const input = '<root><item>Hello</item><item>World</item></root>';
      const res = xmlToJson(input);
      expect(res.ok).toBe(true);
      if (res.ok) {
        const parsed = JSON.parse(res.output);
        expect(parsed.root.item).toEqual(['Hello', 'World']);
      }
    });

    test('errors', () => {
      expect(jsonToXml('{invalid}').ok).toBe(false);
      expect(xmlToJson('<root>invalid').ok).toBe(false);
    });
  });

  describe('JSON / YAML Converter', () => {
    test('jsonToYaml converts objects', () => {
      const input = '{"name": "John", "hobbies": ["reading", "sports"]}';
      const res = jsonToYaml(input);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.output).toContain('name: John');
        expect(res.output).toContain('- reading');
      }
    });

    test('yamlToJson converts yaml strings', () => {
      const input = 'name: John\nhobbies:\n  - reading\n  - sports';
      const res = yamlToJson(input);
      expect(res.ok).toBe(true);
      if (res.ok) {
        const parsed = JSON.parse(res.output);
        expect(parsed.name).toBe('John');
        expect(parsed.hobbies).toEqual(['reading', 'sports']);
      }
    });

    test('errors', () => {
      expect(jsonToYaml('{invalid}').ok).toBe(false);
      expect(yamlToJson('invalid: - : :').ok).toBe(false);
    });
  });

  describe('JSON Schema Generator', () => {
    test('generateJsonSchema infers schema properties', () => {
      const input = '{"name": "John", "age": 30, "active": true, "skills": ["JS", "TS"], "address": {"city": "NY"}}';
      const res = generateJsonSchema(input);
      expect(res.ok).toBe(true);
      if (res.ok) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const schema = res.schema as any;
        expect(schema.type).toBe('object');
        expect(schema.properties.name.type).toBe('string');
        expect(schema.properties.age.type).toBe('integer');
        expect(schema.properties.skills.type).toBe('array');
        expect(schema.properties.address.type).toBe('object');
      }
    });

    test('errors', () => {
      expect(generateJsonSchema('{invalid}').ok).toBe(false);
    });
  });

  describe('JSON Search', () => {
    test('searchJson matches search value or keys', () => {
      const input = '{"id": 1, "name": "Google", "nested": {"id": 2, "name": "DeepMind"}}';
      const res = searchJson(input, 'Deep', 'value');
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.hits.length).toBe(1);
        expect(res.hits[0].path).toBe('nested.name');
      }
    });

    test('errors', () => {
      expect(searchJson('{invalid}', 'q', 'value').ok).toBe(false);
    });
  });

  describe('Zod Schema Generator', () => {
    test('generateZodSchema creates zod definition', () => {
      const res = generateZodSchema('{"a": 1, "b": "str", "c": true}');
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.output).toContain('z.object');
        expect(res.output).toContain('z.number()');
        expect(res.output).toContain('z.string()');
      }
    });
  });

  describe('JSON Stats', () => {
    test('getJsonStats counts keys, size, types', () => {
      const input = '{"a": 1, "b": "str", "c": [1, 2, 3]}';
      const stats = getJsonStats(input);
      expect(stats.keyCount).toBe(3);
      expect(stats.arrayCount).toBe(1);
    });
  });

  describe('JSON Tree Builder', () => {
    test('buildJsonTree structures node list', () => {
      const input = '{"a": 1, "b": {"c": 2}}';
      const res = buildJsonTree(input);
      expect(res.ok).toBe(true);
      const tree = res.ok ? res.tree?.children : [];
      expect(tree?.length).toBe(2);
      expect(tree?.[1].children?.length).toBe(1);
    });
  });

  describe('Dataset Merger', () => {
    test('mergeDatasetObjects merges images and annotations datasets', () => {
      const a = '{"images": [{"id": 1, "file_name": "a.jpg"}], "annotations": [{"id": 10, "image_id": 1}]}';
      const b = '{"images": [{"id": 1, "file_name": "b.jpg"}], "annotations": [{"id": 20, "image_id": 1}]}';
      const res = mergeDatasetObjects([a, b]);
      expect(res.ok).toBe(true);
      if (res.ok) {
        const merged = JSON.parse(res.output);
        // IDs are re-mapped to avoid conflicts
        expect(merged.images.length).toBe(2);
        expect(merged.annotations.length).toBe(2);
      }
    });
  });

  describe('JSON Diff & Patch Extra Branches', () => {
    test('diffJson handles identical inputs', () => {
      const res = diffJson('{"x": 1}', '{"x": 1}');
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.entries.length).toBe(0);
        expect(res.rawDelta).toBeNull();
      }
    });

    test('toJsonPatch handles removed fields', () => {
      const a = '{"x": 1, "y": 2}';
      const b = '{"x": 1}';
      const res = diffJson(a, b);
      expect(res.ok).toBe(true);
      if (res.ok) {
        const patches = toJsonPatch(res.entries);
        expect(patches.some((p) => p.op === 'remove' && p.path === '/y')).toBe(true);
      }
    });
  });

  describe('JSON Tree Builder Extra Branches', () => {
    test('buildJsonTree handles arrays as root and invalid input', () => {
      const res = buildJsonTree('[1, 2]');
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.tree?.nodeType).toBe('array');
      }

      const errRes = buildJsonTree('{invalid}');
      expect(errRes.ok).toBe(false);
      expect(errRes.tree).toBeNull();
    });
  });

  describe('JSON Typescript Generator', () => {
    test('generateTypescriptTypes handles simple and nested types', () => {
      const input = '{"str": "hello", "num": 1.5, "bool": true, "nul": null, "emptyArr": [], "obj": {"nested": 1}}';
      const res = generateTypescriptTypes(input, { rootName: 'User', useTypeAlias: true, optionalFields: true });
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.output).toContain('export type User');
        expect(res.output).toContain('str?: string;');
        expect(res.output).toContain('num?: number;');
        expect(res.output).toContain('bool?: boolean;');
        expect(res.output).toContain('nul?: null;');
        expect(res.output).toContain('emptyArr?: unknown[];');
      }

      const res2 = generateTypescriptTypes(input, { rootName: 'UserInterface', useTypeAlias: false });
      expect(res2.ok).toBe(true);
      if (res2.ok) {
        expect(res2.output).toContain('export interface UserInterface');
      }

      const errRes = generateTypescriptTypes('{invalid}');
      expect(errRes.ok).toBe(false);
    });
  });

  describe('JSON Yaml Converter Extra Branches', () => {
    test('yamlToJson strips quotes and errors on invalid list syntax', () => {
      const yamlStr = `name: "John"\nquote: 'Single'\nitems:\n  - invalid:list`;
      const res = yamlToJson(yamlStr);
      expect(res.ok).toBe(false);

      const validYaml = `name: "John"\nquote: 'Single'`;
      const res2 = yamlToJson(validYaml);
      expect(res2.ok).toBe(true);
      if (res2.ok) {
        const parsed = JSON.parse(res2.output);
        expect(parsed.name).toBe('John');
        expect(parsed.quote).toBe('Single');
      }
    });
  });

  describe('JSON Zod Schema Generator Extra Branches', () => {
    test('generateZodSchema handles nulls, empty arrays, and invalid inputs', () => {
      const input = '{"nul": null, "empty": []}';
      const res = generateZodSchema(input);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.output).toContain('nul: z.null()');
        expect(res.output).toContain('empty: z.array(z.unknown())');
      }

      const errRes = generateZodSchema('{invalid}');
      expect(errRes.ok).toBe(false);
    });
  });

  describe('JSON Search Extra Branches', () => {
    test('searchJson runs key mode and regex mode and array traversal', () => {
      const input = '{"items": [{"name": "item1"}, {"name": "item2"}]}';
      const resKey = searchJson(input, 'name', 'key');
      expect(resKey.ok).toBe(true);
      if (resKey.ok) {
        expect(resKey.hits.some(h => h.path === 'items[0].name')).toBe(true);
      }

      const resRegex = searchJson(input, '^item.*', 'regex');
      expect(resRegex.ok).toBe(true);
      if (resRegex.ok) {
        expect(resRegex.hits.some(h => h.path === 'items[0].name')).toBe(true);
      }
    });
  });

  describe('LabelMe JSON Validator & Converter', () => {
    test('yoloToLabelMe converts labels', () => {
      const input = '0 0.5 0.5 0.2 0.2\n1 0.3 0.3 0.1 0.1';
      const res = yoloToLabelMe(input);
      expect(res.ok).toBe(true);
      if (res.ok) {
        const parsed = JSON.parse(res.output);
        expect(parsed.shapes.length).toBe(2);
        expect(parsed.shapes[0].label).toBe('class_0');
      }
    });

    test('validateLabelMe validates shapes', () => {
      const invalidJson = '{invalid}';
      expect(validateLabelMe(invalidJson).ok).toBe(false);

      const noShapes = '{"imagePath": "a.jpg"}';
      const noShapesRes = validateLabelMe(noShapes);
      expect(noShapesRes.ok).toBe(false);

      const valid = '{"shapes": []}';
      expect(validateLabelMe(valid).ok).toBe(true);
    });
  });

  describe('CSV Converter Extra Branches', () => {
    test('jsonToCsv escapes comma, quotes, and newlines', () => {
      const input = '[{"text": "hello, world", "quote": "he said \\"hi\\"", "newline": "line1\\nline2"}]';
      const res = jsonToCsv(input);
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.output).toContain('"hello, world"');
        expect(res.output).toContain('"he said ""hi"""');
      }

      const emptyRes = jsonToCsv('[]');
      expect(emptyRes.ok).toBe(false);
    });

    test('csvToJson converts valid CSV', () => {
      const csvStr = 'name,age\nJohn,30\nJane,25';
      const res = csvToJson(csvStr);
      expect(res.ok).toBe(true);
      if (res.ok) {
        const parsed = JSON.parse(res.output);
        expect(parsed.length).toBe(2);
        expect(parsed[0].name).toBe('John');
      }

      const errRes = csvToJson('name,age');
      expect(errRes.ok).toBe(false);
    });
  });

  describe('COCO Dataset Validator & Converter', () => {
    test('validateCocoDataset reports missing categories/images/annotations and warnings', () => {
      const emptyObj = '{}';
      const res = validateCocoDataset(emptyObj);
      expect(res.ok).toBe(false);
      expect(res.issues.some(i => i.message.includes('images'))).toBe(true);

      const invalidIds = JSON.stringify({
        images: [{ id: 1, file_name: 'a.jpg' }],
        categories: [{ id: 1, name: 'cat' }],
        annotations: [{ id: 10, image_id: 2, category_id: 2, bbox: [1, 2, 3] }]
      });
      const res2 = validateCocoDataset(invalidIds);
      expect(res2.ok).toBe(false);
      expect(res2.issues.some(i => i.message.includes('missing image_id'))).toBe(true);
      expect(res2.issues.some(i => i.message.includes('missing category_id'))).toBe(true);
      expect(res2.issues.some(i => i.message.includes('bbox should contain 4 numbers'))).toBe(true);

      const coco = JSON.stringify({
        images: [{ id: 1, file_name: 'a.jpg', width: 100, height: 100 }],
        categories: [{ id: 1, name: 'cat' }],
        annotations: [{ id: 10, image_id: 1, category_id: 1, bbox: [10, 10, 20, 20] }]
      });
      const conv = cocoToYolo(coco);
      expect(conv.ok).toBe(true);
      if (conv.ok) {
        expect(conv.output).toContain('0 0.200000 0.200000 0.200000 0.200000');
      }

      const convErr = cocoToYolo(emptyObj);
      expect(convErr.ok).toBe(false);
    });
  });

  describe('XML Converter Extra Branches', () => {
    test('xmlToJson handles multiple matching tags', () => {
      const xmlStr = '<root><item>1</item><item>2</item><item>3</item></root>';
      const res = xmlToJson(xmlStr);
      expect(res.ok).toBe(true);
      if (res.ok) {
        const parsed = JSON.parse(res.output);
        expect(parsed.root.item).toEqual(['1', '2', '3']);
      }
    });
  });
});
