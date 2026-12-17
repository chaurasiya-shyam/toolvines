import { parseCsvRfc4180 } from '@/lib/developer/dev-formatters';
import { parseJsonInput } from '@/lib/json/parser';

function csvEscape(value: unknown) {
  const raw = typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value ?? '');
  if (raw.includes(',') || raw.includes('"') || raw.includes('\n')) {
    return `"${raw.replaceAll('"', '""')}"`;
  }

  return raw;
}

export function jsonToCsv(input: string) {
  const parsed = parseJsonInput(input);

  if (!parsed.ok) {
    return {
      ok: false as const,
      error: parsed.error,
    };
  }

  const data = Array.isArray(parsed.value) ? parsed.value : [parsed.value];
  const rows = data.filter((row) => row && typeof row === 'object') as Record<string, unknown>[];

  if (rows.length === 0) {
    return {
      ok: false as const,
      error: 'JSON must be an object or array of objects for CSV conversion.',
    };
  }

  const headers = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
  const body = rows.map((row) => headers.map((header) => csvEscape(row[header])).join(','));

  return {
    ok: true as const,
    output: [headers.map((h) => csvEscape(h)).join(','), ...body].join('\n'),
  };
}

export function csvToJson(input: string) {
  const parsed = parseCsvRfc4180(input, ',', true);
  if (parsed.rows.length < 2) {
    return {
      ok: false as const,
      error: 'CSV must include headers and at least one row.',
    };
  }

  const headers = parsed.rows[0].map((item, idx) => item.trim() || `Column_${idx + 1}`);
  const rows = parsed.rows.slice(1).map((cols) =>
    headers.reduce<Record<string, string>>((acc, header, index) => {
      acc[header] = cols[index] ?? '';
      return acc;
    }, {})
  );

  return {
    ok: true as const,
    output: JSON.stringify(rows, null, 2),
  };
}
