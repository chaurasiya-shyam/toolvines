import JSZip from 'jszip';
import { parseCsvRfc4180, serializeCsvRfc4180 } from '@/lib/developer/dev-formatters';
import { parseJsonInput } from '@/lib/json/parser';

export interface ParsedExcelSheet {
  name: string;
  headers: string[];
  rows: Record<string, unknown>[];
  csvPreview: string;
}

export interface ParsedExcelWorkbook {
  sheetNames: string[];
  sheets: Record<string, ParsedExcelSheet>;
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function colLettersToIndex(letters: string): number {
  let idx = 0;
  for (let i = 0; i < letters.length; i++) {
    idx = idx * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, idx - 1);
}

function indexToColLetters(index: number): string {
  let n = index + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function unescapeXmlEntities(s: string): string {
  return s
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&apos;', "'");
}

function parseSharedStringsXml(xml: string): string[] {
  const strings: string[] = [];
  const siMatches = xml.match(/<si\b[^>]*>[\s\S]*?<\/si>/g) ?? [];
  for (const si of siMatches) {
    const parts: string[] = [];
    const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
    let m: RegExpExecArray | null;
    while ((m = tRegex.exec(si)) !== null) {
      parts.push(unescapeXmlEntities(m[1]));
    }
    strings.push(parts.join(''));
  }
  return strings;
}

function parseSheetMatrix(sheetXml: string, sharedStrings: string[]): unknown[][] {
  const rows: unknown[][] = [];
  const rowRegex = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
  let rMatch: RegExpExecArray | null;

  while ((rMatch = rowRegex.exec(sheetXml)) !== null) {
    const rowBody = rMatch[1];
    const rowArr: unknown[] = [];
    const cellRegex = /<c\b([^>]*)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cMatch: RegExpExecArray | null;

    while ((cMatch = cellRegex.exec(rowBody)) !== null) {
      const attrs = cMatch[1] || '';
      const cellBody = cMatch[2] || '';
      const refMatch = /\br=["']([A-Z]+)\d+["']/i.exec(attrs);
      const colIdx = refMatch ? colLettersToIndex(refMatch[1].toUpperCase()) : rowArr.length;
      const typeMatch = /\bt=["']([^"']+)["']/.exec(attrs);
      const cellType = typeMatch ? typeMatch[1] : '';

      let rawVal = '';
      if (cellType === 'inlineStr') {
        const inlineParts: string[] = [];
        const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
        let tm: RegExpExecArray | null;
        while ((tm = tRegex.exec(cellBody)) !== null) {
          inlineParts.push(unescapeXmlEntities(tm[1]));
        }
        rawVal = inlineParts.join('');
      } else {
        const vMatch = /<v\b[^>]*>([\s\S]*?)<\/v>/.exec(cellBody);
        rawVal = vMatch ? unescapeXmlEntities(vMatch[1]) : '';
      }

      let coerced: unknown = '';
      if (cellType === 's') {
        const strIdx = Number(rawVal);
        coerced = Number.isInteger(strIdx) && strIdx >= 0 ? (sharedStrings[strIdx] ?? '') : rawVal;
      } else if (cellType === 'b') {
        coerced = rawVal === '1' || rawVal.toLowerCase() === 'true';
      } else if (cellType === 'str' || cellType === 'inlineStr' || cellType === 'e') {
        coerced = rawVal;
      } else if (rawVal !== '') {
        const num = Number(rawVal);
        coerced = Number.isFinite(num) && /^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(rawVal.trim()) ? num : rawVal;
      }

      while (rowArr.length < colIdx) rowArr.push('');
      rowArr[colIdx] = coerced;
    }

    if (rowArr.some((v) => v !== '' && v !== null && v !== undefined)) {
      rows.push(rowArr);
    }
  }

  return rows;
}

export async function parseXlsxWorkbook(buffer: ArrayBuffer): Promise<ParsedExcelWorkbook> {
  const zip = await JSZip.loadAsync(buffer);

  const sharedStringsFile = zip.file('xl/sharedStrings.xml');
  const sharedStrings = sharedStringsFile
    ? parseSharedStringsXml(await sharedStringsFile.async('text'))
    : [];

  const relsMap: Record<string, string> = {};
  const relsFile = zip.file('xl/_rels/workbook.xml.rels');
  if (relsFile) {
    const relsXml = await relsFile.async('text');
    const relRegex = /<Relationship\b([^>]+)\/?\s*>/g;
    let m: RegExpExecArray | null;
    while ((m = relRegex.exec(relsXml)) !== null) {
      const id = /\bId=["']([^"']+)["']/.exec(m[1])?.[1];
      const target = /\bTarget=["']([^"']+)["']/.exec(m[1])?.[1];
      if (id && target) {
        const normalized = target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^xl\//, '')}`;
        relsMap[id] = normalized;
      }
    }
  }

  const sheetEntries: Array<{ name: string; path: string }> = [];
  const workbookFile = zip.file('xl/workbook.xml');
  if (workbookFile) {
    const wbXml = await workbookFile.async('text');
    const sheetRegex = /<sheet\b([^>]+)\/?\s*>/g;
    let m: RegExpExecArray | null;
    while ((m = sheetRegex.exec(wbXml)) !== null) {
      const name = unescapeXmlEntities(/\bname=["']([^"']+)["']/.exec(m[1])?.[1] || `Sheet${sheetEntries.length + 1}`);
      const rId = /\br:id=["']([^"']+)["']/.exec(m[1])?.[1];
      const path = (rId && relsMap[rId]) || `xl/worksheets/sheet${sheetEntries.length + 1}.xml`;
      if (zip.file(path)) {
        sheetEntries.push({ name, path });
      }
    }
  }

  if (sheetEntries.length === 0) {
    const found = Object.keys(zip.files)
      .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
      .sort();
    found.forEach((path, idx) => {
      sheetEntries.push({ name: `Sheet${idx + 1}`, path });
    });
  }

  if (sheetEntries.length === 0) {
    throw new Error('No worksheets found inside the uploaded .xlsx workbook.');
  }

  const sheets: Record<string, ParsedExcelSheet> = {};
  const sheetNames: string[] = [];

  for (const entry of sheetEntries) {
    const file = zip.file(entry.path);
    if (!file) continue;
    const xml = await file.async('text');
    const matrix = parseSheetMatrix(xml, sharedStrings);
    const maxCols = Math.max(1, ...matrix.map((r) => r.length));
    const headerRow = matrix[0] ?? [];
    const headers = Array.from({ length: maxCols }, (_, i) => {
      const h = String(headerRow[i] ?? '').trim();
      return h || `Column_${i + 1}`;
    });

    const objects = matrix.slice(1).map((row) => {
      const obj: Record<string, unknown> = {};
      headers.forEach((h, i) => {
        obj[h] = row[i] ?? '';
      });
      return obj;
    });

    const strMatrix = [
      headers,
      ...matrix.slice(1).map((row) => headers.map((_, i) => String(row[i] ?? ''))),
    ];

    sheetNames.push(entry.name);
    sheets[entry.name] = {
      name: entry.name,
      headers,
      rows: objects,
      csvPreview: serializeCsvRfc4180(strMatrix, ','),
    };
  }

  return { sheetNames, sheets };
}

export function buildTabularExportRows(input: string):
  | { ok: true; headers: string[]; rows: Record<string, unknown>[]; csv: string }
  | { ok: false; error: string } {
  const parsed = parseJsonInput(input);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }

  const rawList = Array.isArray(parsed.value) ? parsed.value : [parsed.value];
  const rows = rawList.filter((item) => item && typeof item === 'object') as Record<string, unknown>[];

  if (rows.length === 0) {
    return { ok: false, error: 'JSON must contain an object or non-empty array of objects.' };
  }

  const headers = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
  const normalizedRows = rows.map((row) => {
    const out: Record<string, unknown> = {};
    for (const h of headers) {
      const v = row[h];
      out[h] = v !== null && typeof v === 'object' ? JSON.stringify(v) : v ?? '';
    }
    return out;
  });

  const csvRows = [
    headers,
    ...normalizedRows.map((row) => headers.map((h) => String(row[h] ?? ''))),
  ];

  return {
    ok: true,
    headers,
    rows: normalizedRows,
    csv: serializeCsvRfc4180(csvRows, ','),
  };
}

export async function jsonToXlsxWorkbook(
  input: string,
  sheetName = 'Sheet1'
): Promise<
  | { ok: true; blob: Blob; csv: string; headers: string[]; rows: Record<string, unknown>[] }
  | { ok: false; error: string }
> {
  const table = buildTabularExportRows(input);
  if (!table.ok) return table;

  const cleanSheetName = (sheetName.replace(/[\\/*?:[\]]/g, '').trim() || 'Sheet1').slice(0, 31);
  const colWidths = table.headers.map((h, ci) => {
    const maxLen = Math.max(
      h.length,
      ...table.rows.map((r) => String(r[table.headers[ci]] ?? '').length)
    );
    return Math.min(50, Math.max(10, maxLen + 3));
  });

  const colsXml = `<cols>${colWidths
    .map((w, idx) => `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`)
    .join('')}</cols>`;

  const renderCell = (colIdx: number, rowNum: number, val: unknown, isHeader = false): string => {
    const ref = `${indexToColLetters(colIdx)}${rowNum}`;
    const styleAttr = isHeader ? ' s="1"' : '';
    if (!isHeader && typeof val === 'number' && Number.isFinite(val)) {
      return `<c r="${ref}" t="n"${styleAttr}><v>${val}</v></c>`;
    }
    if (!isHeader && typeof val === 'boolean') {
      return `<c r="${ref}" t="b"${styleAttr}><v>${val ? 1 : 0}</v></c>`;
    }
    return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t xml:space="preserve">${escapeXml(String(val ?? ''))}</t></is></c>`;
  };

  const xmlRows: string[] = [];
  xmlRows.push(
    `<row r="1">${table.headers.map((h, ci) => renderCell(ci, 1, h, true)).join('')}</row>`
  );
  table.rows.forEach((row, rIdx) => {
    const rowNum = rIdx + 2;
    xmlRows.push(
      `<row r="${rowNum}">${table.headers.map((h, ci) => renderCell(ci, rowNum, row[h], false)).join('')}</row>`
    );
  });

  const sheetXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${colsXml}<sheetData>${xmlRows.join('')}</sheetData></worksheet>`;

  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
      `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
      `<Default Extension="xml" ContentType="application/xml"/>` +
      `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
      `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
      `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
      `</Types>`
  );
  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
      `</Relationships>`
  );
  zip.file(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
      `<sheets><sheet name="${escapeXml(cleanSheetName)}" sheetId="1" r:id="rId1"/></sheets>` +
      `</workbook>`
  );
  zip.file(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
      `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
      `</Relationships>`
  );
  zip.file(
    'xl/styles.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
      `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
      `<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>` +
      `<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE0E7FF"/></patternFill></fill></fills>` +
      `<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>` +
      `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
      `<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="1" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs>` +
      `</styleSheet>`
  );
  zip.file('xl/worksheets/sheet1.xml', sheetXml);

  const blob = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  return {
    ok: true,
    blob,
    csv: table.csv,
    headers: table.headers,
    rows: table.rows,
  };
}

export function spreadsheetTextToJson(input: string) {
  const parsed = parseCsvRfc4180(input, ',', true);
  if (parsed.rows.length < 2) {
    return {
      ok: false as const,
      error: 'Spreadsheet input must include headers and at least one data row.',
    };
  }
  const headers = parsed.rows[0].map((h, i) => h.trim() || `Column_${i + 1}`);
  const rows = parsed.rows.slice(1).map((cols) => {
    const obj: Record<string, string> = {};
    headers.forEach((header, idx) => {
      obj[header] = cols[idx] ?? '';
    });
    return obj;
  });
  return {
    ok: true as const,
    output: JSON.stringify(rows, null, 2),
  };
}
