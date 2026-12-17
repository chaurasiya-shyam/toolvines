import { describe, expect, it } from 'vitest';
import {
  csvToMarkdownTable,
  detectCsvDelimiter,
  formatCssCode,
  formatJsCode,
  formatSqlCode,
  parseCsvRfc4180,
  serializeCsvRfc4180,
  validateAndParseYaml,
} from './dev-formatters';

describe('formatCssCode', () => {
  it('beautifies selectors, media queries, strings with braces, and sorts declarations when requested', () => {
    const css = `.card{color:red;background:url("https://a.com/{x}");z-index:10;border:1px solid #ccc}`;
    const res = formatCssCode(css, { mode: 'beautify', indentSize: 2, sortProperties: true });
    expect(res.valid).toBe(true);
    expect(res.formatted).toContain('.card {\n  background: url("https://a.com/{x}");\n  border: 1px solid #ccc;\n  color: red;\n  z-index: 10;\n}');
    expect(res.stats.rules).toBe(1);
    expect(res.stats.declarations).toBe(4);
  });

  it('minifies CSS and flags unclosed braces cleanly', () => {
    const min = formatCssCode('/* note */\n.a { color: #fff; margin: 0; }', { mode: 'minify' });
    expect(min.valid).toBe(true);
    expect(min.formatted).toBe('.a{color:#fff;margin:0}');

    const broken = formatCssCode('.a { color: red;', { mode: 'beautify' });
    expect(broken.valid).toBe(false);
    expect(broken.diagnostics[0]).toContain('unclosed');
  });
});

describe('validateAndParseYaml', () => {
  it('parses valid nested mappings and sequence items into JSON preview', () => {
    const yaml = [
      'service:',
      '  name: api',
      '  replicas: 3',
      '  enabled: true',
      'routes:',
      '  - path: /health',
      '    method: GET',
      '  - path: /ai',
      '    method: POST',
    ].join('\n');

    const res = validateAndParseYaml(yaml);
    expect(res.valid).toBe(true);
    expect(res.errors).toHaveLength(0);
    expect(res.parsed).toEqual({
      service: { name: 'api', replicas: 3, enabled: true },
      routes: [
        { path: '/health', method: 'GET' },
        { path: '/ai', method: 'POST' },
      ],
    });
  });

  it('catches invalid brackets, tabs, duplicate keys, missing colon space, and unclosed quotes', () => {
    expect(validateAndParseYaml('{{{:::').valid).toBe(false);
    expect(validateAndParseYaml('a:\n\tbad: 1').valid).toBe(false);
    expect(validateAndParseYaml('key: 1\nkey: 2').errors[0].message).toContain('Duplicate');
    expect(validateAndParseYaml('key: "unclosed').errors[0].message).toContain('Unclosed');
    expect(validateAndParseYaml('key:no_space').valid).toBe(false);
  });
});

describe('RFC-4180 CSV parser & formatter', () => {
  it('handles quoted commas, escaped quotes, newlines in cells, and real tabs', () => {
    const csv = `Name,Location,Note\n"Doe, Alice","Austin, TX","Says ""Hi"""\n"Smith, Bob","New York,\nNY",OK`;
    const parsed = parseCsvRfc4180(csv, ',', false);
    expect(parsed.consistentColumns).toBe(true);
    expect(parsed.rows).toHaveLength(3);
    expect(parsed.rows[1]).toEqual(['Doe, Alice', 'Austin, TX', 'Says "Hi"']);
    expect(parsed.rows[2][1]).toBe('New York,\nNY');

    const tsv = 'A\tB\n1\t2';
    expect(detectCsvDelimiter(tsv)).toBe('\t');
    expect(parseCsvRfc4180(tsv, '\\t').rows).toEqual([['A', 'B'], ['1', '2']]);

    expect(serializeCsvRfc4180(parsed.rows, ',')).toContain('"Doe, Alice"');
    expect(csvToMarkdownTable(parsed.rows)).toContain('| Name | Location | Note |');
  });
});

describe('formatSqlCode and formatJsCode', () => {
  it('formats SQL respecting dialects while leaving string literals untouched', () => {
    const sql = `select id, name from users where status = 'select from where' returning id;`;
    const formatted = formatSqlCode(sql, { dialect: 'postgresql', keywordCase: 'upper', mode: 'beautify' });
    expect(formatted).toContain("WHERE status = 'select from where'");
    expect(formatted).toContain('\nRETURNING id;');
    expect(formatSqlCode(sql, { dialect: 'postgresql', mode: 'minify' })).toContain("WHERE status = 'select from where' RETURNING id;");
  });

  it('minifies JavaScript safely without corrupting strings', () => {
    const js = `// comment\nfunction add(a, b) { const label = "a + b; {}"; return a + b; }`;
    const min = formatJsCode(js, { mode: 'minify' });
    expect(min).not.toContain('// comment');
    expect(min).toContain('"a + b; {}"');
  });
});
