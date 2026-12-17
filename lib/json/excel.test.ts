import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { csvToJson, jsonToCsv } from './csv';
import { mergeDatasetObjects } from './dataset';
import { jsonToXlsxWorkbook, parseXlsxWorkbook, spreadsheetTextToJson } from './excel';
import { xmlToJson } from './xml';
import { yamlToJson } from './yaml';

async function blobToArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') {
    return blob.arrayBuffer();
  }
  return new Response(blob).arrayBuffer();
}

describe('Excel XLSX binary roundtrip & multi-sheet parser', () => {
  it('generates a real .xlsx OOXML workbook and parses it back cleanly', async () => {
    const input = JSON.stringify([
      { Name: 'Alice, A', Age: 31, Active: true },
      { Name: 'Bob & Co', Age: 27, Active: false },
    ]);

    const res = await jsonToXlsxWorkbook(input, 'UsersSheet');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.csv).toContain('"Alice, A"');
    const buf = await blobToArrayBuffer(res.blob);
    const parsed = await parseXlsxWorkbook(buf);

    expect(parsed.sheetNames).toEqual(['UsersSheet']);
    expect(parsed.sheets.UsersSheet.rows).toEqual([
      { Name: 'Alice, A', Age: 31, Active: true },
      { Name: 'Bob & Co', Age: 27, Active: false },
    ]);
  });

  it('resolves xl/sharedStrings.xml and sparse cell columns inside .xlsx workbooks', async () => {
    const zip = new JSZip();
    zip.file(
      'xl/sharedStrings.xml',
      `<?xml version="1.0"?><sst><si><t>Product</t></si><si><t>Qty</t></si><si><t>Widget &amp; Co</t></si></sst>`
    );
    zip.file(
      'xl/workbook.xml',
      `<?xml version="1.0"?><workbook><sheets><sheet name="Inventory" sheetId="1" r:id="rId1"/></sheets></workbook>`
    );
    zip.file(
      'xl/_rels/workbook.xml.rels',
      `<?xml version="1.0"?><Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>`
    );
    zip.file(
      'xl/worksheets/sheet1.xml',
      `<?xml version="1.0"?><worksheet><sheetData>
        <row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row>
        <row r="2"><c r="A2" t="s"><v>2</v></c><c r="C2"><v>42</v></c></row>
      </sheetData></worksheet>`
    );

    const buf = await zip.generateAsync({ type: 'arraybuffer' });
    const wb = await parseXlsxWorkbook(buf);
    expect(wb.sheetNames).toEqual(['Inventory']);
    expect(wb.sheets.Inventory.rows).toEqual([
      { Product: 'Widget & Co', Column_2: '', Qty: 42 },
    ]);
  });

  it('parses RFC-4180 CSV with quoted commas in spreadsheetTextToJson & csvToJson', () => {
    const csv = `Name,Location\n"Doe, Alice","Austin, TX"`;
    const r1 = spreadsheetTextToJson(csv);
    const r2 = csvToJson(csv);
    expect(r1.ok).toBe(true);
    expect(r2.ok).toBe(true);
    if (r1.ok && r2.ok) {
      expect(JSON.parse(r1.output)).toEqual([{ Name: 'Doe, Alice', Location: 'Austin, TX' }]);
      expect(JSON.parse(r2.output)).toEqual([{ Name: 'Doe, Alice', Location: 'Austin, TX' }]);
    }
    expect(jsonToCsv('[{"a": {"nested": 1}}]').ok).toBe(true);
  });
});

describe('Upgraded XML, YAML, and Deep Merge JSON helpers', () => {
  it('parses nested XML with attributes cleanly', () => {
    const res = xmlToJson('<catalog><book id="1"><title>Clean</title></book></catalog>');
    expect(res.ok).toBe(true);
    if (res.ok) {
      const obj = JSON.parse(res.output);
      expect(obj.catalog.book['@attributes'].id).toBe('1');
      expect(obj.catalog.book.title).toBe('Clean');
    }
  });

  it('parses multi-level YAML objects & sequences via yamlToJson', () => {
    const res = yamlToJson('service:\n  name: api\n  ports:\n    - 8080\n    - 8443');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(JSON.parse(res.output)).toEqual({
        service: { name: 'api', ports: [8080, 8443] },
      });
    }
  });

  it('deep merges nested objects & respects shallow/replace strategies', () => {
    const a = '{"cfg": {"host": "a", "port": 80}, "tags": ["v1"]}';
    const b = '{"cfg": {"port": 443, "tls": true}, "tags": ["v2"]}';
    const deep = JSON.parse(mergeDatasetObjects([a, b], 'deep').output);
    expect(deep.cfg).toEqual({ host: 'a', port: 443, tls: true });
    expect(deep.tags).toEqual(['v1', 'v2']);

    const shallow = JSON.parse(mergeDatasetObjects([a, b], 'shallow').output);
    expect(shallow.cfg).toEqual({ port: 443, tls: true });
  });
});
