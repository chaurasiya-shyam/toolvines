export type FormatterMode = 'beautify' | 'minify';
export type SqlDialect = 'generic' | 'mysql' | 'postgresql' | 'sqlite' | 'mssql';
export type SqlKeywordCase = 'upper' | 'lower' | 'preserve';

export interface CssFormatResult {
  formatted: string;
  valid: boolean;
  diagnostics: string[];
  stats: {
    rules: number;
    declarations: number;
    variables: number;
    originalBytes: number;
    outputBytes: number;
  };
}

export interface YamlDiagnostic {
  line: number;
  column: number;
  message: string;
}

export interface YamlValidationResult {
  valid: boolean;
  errors: YamlDiagnostic[];
  parsed: unknown;
  jsonPreview: string;
  stats: {
    lines: number;
    keys: number;
    listItems: number;
    documents: number;
  };
}

export interface CsvParseResult {
  delimiter: string;
  rows: string[][];
  warnings: string[];
  consistentColumns: boolean;
  maxColumns: number;
}

// ─── CSS Formatter & Minifier ────────────────────────────────────────────────

export function formatCssCode(
  input: string,
  options: { mode?: FormatterMode; indentSize?: number; sortProperties?: boolean } = {}
): CssFormatResult {
  const mode = options.mode ?? 'beautify';
  const indentSize = Math.max(1, Math.min(8, options.indentSize ?? 2));
  const sortProperties = options.sortProperties ?? false;
  const originalBytes = new TextEncoder().encode(input).length;

  const diagnostics: string[] = [];
  let braceDepth = 0;
  let rules = 0;
  let declarations = 0;
  let variables = 0;

  // Tokenize preserving comments, quoted strings, and url(...) parentheses
  type Tok = { kind: 'comment' | 'string' | 'punct' | 'text'; value: string; line: number };
  const tokens: Tok[] = [];
  let i = 0;
  let line = 1;
  let textBuf = '';

  const flushText = (ln: number) => {
    if (textBuf) {
      tokens.push({ kind: 'text', value: textBuf, line: ln });
      textBuf = '';
    }
  };

  while (i < input.length) {
    const ch = input[i];
    const next = input[i + 1] ?? '';

    if (ch === '\n') line++;

    if (ch === '/' && next === '*') {
      flushText(line);
      const startLine = line;
      let comment = '/*';
      i += 2;
      while (i < input.length) {
        if (input[i] === '\n') line++;
        if (input[i] === '*' && input[i + 1] === '/') {
          comment += '*/';
          i += 2;
          break;
        }
        comment += input[i++];
      }
      if (!comment.endsWith('*/')) {
        diagnostics.push(`Line ${startLine}: Unclosed CSS comment (missing */).`);
      }
      tokens.push({ kind: 'comment', value: comment, line: startLine });
      continue;
    }

    if (ch === '"' || ch === "'") {
      flushText(line);
      const quote = ch;
      const startLine = line;
      let str = ch;
      i++;
      while (i < input.length) {
        const c = input[i];
        if (c === '\n') {
          diagnostics.push(`Line ${startLine}: Unescaped newline inside CSS string literal.`);
          break;
        }
        str += c;
        if (c === '\\' && i + 1 < input.length) {
          str += input[i + 1];
          i += 2;
          continue;
        }
        if (c === quote) {
          i++;
          break;
        }
        i++;
      }
      if (!str.endsWith(quote) || str.length < 2) {
        diagnostics.push(`Line ${startLine}: Unclosed string quote (${quote}).`);
      }
      tokens.push({ kind: 'string', value: str, line: startLine });
      continue;
    }

    if (ch === '{' || ch === '}' || ch === ';') {
      flushText(line);
      if (ch === '{') braceDepth++;
      else if (ch === '}') {
        braceDepth--;
        if (braceDepth < 0) {
          diagnostics.push(`Line ${line}: Unexpected closing brace '}' without matching '{'.`);
          braceDepth = 0;
        }
      }
      tokens.push({ kind: 'punct', value: ch, line });
      i++;
      continue;
    }

    textBuf += ch;
    i++;
  }
  flushText(line);

  if (braceDepth > 0) {
    diagnostics.push(`End of input: ${braceDepth} unclosed '{' brace${braceDepth > 1 ? 's' : ''}.`);
  }

  // Count variables & declarations roughly
  const varMatches = input.match(/--[a-zA-Z0-9_-]+\s*:/g);
  variables = varMatches ? varMatches.length : 0;

  if (mode === 'minify') {
    let min = '';
    for (const tok of tokens) {
      if (tok.kind === 'comment') {
        if (tok.value.startsWith('/*!')) min += tok.value; // preserve license banner
        continue;
      }
      if (tok.kind === 'string') {
        min += tok.value;
        continue;
      }
      if (tok.kind === 'punct') {
        if (tok.value === '{') {
          rules++;
          min = min.trimEnd() + '{';
        } else if (tok.value === '}') {
          if (min.endsWith(';')) min = min.slice(0, -1);
          min = min.trimEnd() + '}';
        } else {
          declarations++;
          min = min.trimEnd() + ';';
        }
        continue;
      }
      const collapsed = tok.value
        .replace(/\s+/g, ' ')
        .replace(/\s*:\s*/g, ':')
        .replace(/\s*,\s*/g, ',');
      if (min.endsWith('{') || min.endsWith('}') || min.endsWith(';')) {
        min += collapsed.trimStart();
      } else {
        min += collapsed;
      }
    }
    const output = min.trim();
    return {
      formatted: output,
      valid: diagnostics.length === 0,
      diagnostics,
      stats: {
        rules,
        declarations,
        variables,
        originalBytes,
        outputBytes: new TextEncoder().encode(output).length,
      },
    };
  }

  // Beautify mode with optional alphabetical declaration sorting per leaf block
  const indentUnit = ' '.repeat(indentSize);
  let depth = 0;
  const outLines: string[] = [];
  let headerBuf = '';
  let blockDecls: string[] = [];

  const cleanHeader = (raw: string) =>
    raw
      .replace(/\s+/g, ' ')
      .replace(/\s*,\s*/g, ', ')
      .trim();

  const cleanDecl = (raw: string) => {
    const colon = raw.indexOf(':');
    if (colon === -1) return raw.replace(/\s+/g, ' ').trim();
    const prop = raw.slice(0, colon).trim();
    const val = raw.slice(colon + 1).replace(/\s+/g, ' ').trim();
    return `${prop}: ${val}`;
  };

  const flushDecls = (d: number) => {
    if (blockDecls.length === 0) return;
    const list = sortProperties
      ? [...blockDecls].sort((a, b) => a.localeCompare(b))
      : blockDecls;
    for (const item of list) {
      outLines.push(`${indentUnit.repeat(d)}${item};`);
    }
    blockDecls = [];
  };

  for (const tok of tokens) {
    if (tok.kind === 'comment') {
      flushDecls(depth);
      if (headerBuf.trim()) {
        outLines.push(`${indentUnit.repeat(depth)}${cleanHeader(headerBuf)}`);
        headerBuf = '';
      }
      outLines.push(`${indentUnit.repeat(depth)}${tok.value}`);
      continue;
    }

    if (tok.kind === 'string') {
      headerBuf += tok.value;
      continue;
    }

    if (tok.kind === 'text') {
      headerBuf += tok.value;
      continue;
    }

    if (tok.value === '{') {
      flushDecls(depth);
      rules++;
      const sel = cleanHeader(headerBuf);
      outLines.push(`${indentUnit.repeat(depth)}${sel ? `${sel} {` : '{'}`);
      headerBuf = '';
      depth++;
    } else if (tok.value === ';') {
      const cleaned = cleanDecl(headerBuf);
      if (cleaned) {
        declarations++;
        if (depth > 0) blockDecls.push(cleaned);
        else outLines.push(`${cleaned};`);
      }
      headerBuf = '';
    } else if (tok.value === '}') {
      // Handle trailing declaration inside block missing final semicolon
      if (headerBuf.trim()) {
        const trailing = cleanDecl(headerBuf);
        if (trailing) {
          declarations++;
          blockDecls.push(trailing);
        }
        headerBuf = '';
      }
      flushDecls(depth);
      depth = Math.max(0, depth - 1);
      outLines.push(`${indentUnit.repeat(depth)}}`);
      if (depth === 0) outLines.push('');
    }
  }

  if (headerBuf.trim()) {
    outLines.push(cleanHeader(headerBuf));
  }

  const output = outLines.join('\n').trim();
  return {
    formatted: output,
    valid: diagnostics.length === 0,
    diagnostics,
    stats: {
      rules,
      declarations,
      variables,
      originalBytes,
      outputBytes: new TextEncoder().encode(output).length,
    },
  };
}

// ─── YAML 1.2 Validator & Parser ─────────────────────────────────────────────

function stripYamlComment(line: string): { content: string; unclosedQuote?: string; unclosedLineQuote: boolean } {
  let quote: '"' | "'" | null = null;
  let escaped = false;
  let out = '';

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote === '"') {
      out += ch;
      if (escaped) {
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        escaped = true;
        continue;
      }
      if (ch === '"') quote = null;
      continue;
    }
    if (quote === "'") {
      out += ch;
      if (ch === "'") {
        if (line[i + 1] === "'") {
          out += "'";
          i++;
        } else {
          quote = null;
        }
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      out += ch;
      continue;
    }
    if (ch === '#' && (i === 0 || /\s/.test(line[i - 1]))) {
      break;
    }
    out += ch;
  }

  return {
    content: out,
    unclosedQuote: quote ?? undefined,
    unclosedLineQuote: quote !== null,
  };
}

function splitYamlFlowItems(inner: string, delim: ','): string[] {
  const parts: string[] = [];
  let cur = '';
  let depthCurly = 0;
  let depthSq = 0;
  let quote: '"' | "'" | null = null;
  let esc = false;

  for (let i = 0; i < inner.length; i++) {
    const c = inner[i];
    if (quote) {
      cur += c;
      if (quote === '"' && !esc && c === '\\') {
        esc = true;
        continue;
      }
      if (esc) {
        esc = false;
        continue;
      }
      if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      cur += c;
      continue;
    }
    if (c === '{') depthCurly++;
    else if (c === '}') depthCurly--;
    else if (c === '[') depthSq++;
    else if (c === ']') depthSq--;

    if (c === delim && depthCurly === 0 && depthSq === 0) {
      parts.push(cur.trim());
      cur = '';
    } else {
      cur += c;
    }
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function findUnquotedColon(text: string): number {
  let quote: '"' | "'" | null = null;
  let esc = false;
  let flowDepth = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (quote === '"' && !esc && c === '\\') {
        esc = true;
        continue;
      }
      if (esc) {
        esc = false;
        continue;
      }
      if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      continue;
    }
    if (c === '{' || c === '[') flowDepth++;
    else if (c === '}' || c === ']') flowDepth = Math.max(0, flowDepth - 1);
    else if (c === ':' && flowDepth === 0) {
      const next = text[i + 1];
      if (next === undefined || next === ' ' || next === '\t') return i;
    }
  }
  return -1;
}

function parseYamlScalarOrFlow(raw: string, lineNum: number, errors: YamlDiagnostic[]): unknown {
  const s = raw.trim();
  if (!s || s === '~' || s === 'null' || s === 'Null' || s === 'NULL') return null;
  if (s === 'true' || s === 'True' || s === 'TRUE') return true;
  if (s === 'false' || s === 'False' || s === 'FALSE') return false;

  if (
    (s.startsWith('"') && s.endsWith('"') && s.length >= 2) ||
    (s.startsWith("'") && s.endsWith("'") && s.length >= 2)
  ) {
    return s.slice(1, -1).replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/''/g, "'");
  }

  if (s.startsWith('[')) {
    if (!s.endsWith(']')) {
      errors.push({ line: lineNum, column: 1, message: 'Unclosed inline flow sequence ([ without matching ]).'});
      return s;
    }
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    return splitYamlFlowItems(inner, ',').map((item) => parseYamlScalarOrFlow(item, lineNum, errors));
  }

  if (s.startsWith('{')) {
    if (!s.endsWith('}')) {
      errors.push({ line: lineNum, column: 1, message: 'Unclosed inline flow mapping ({ without matching }).' });
      return s;
    }
    const inner = s.slice(1, -1).trim();
    if (!inner) return {};
    const obj: Record<string, unknown> = {};
    for (const pair of splitYamlFlowItems(inner, ',')) {
      const ci = findUnquotedColon(pair);
      if (ci === -1) {
        errors.push({ line: lineNum, column: 1, message: `Invalid flow mapping entry "${pair}" (expected "key: value").` });
        continue;
      }
      const k = pair.slice(0, ci).trim().replace(/^["']|["']$/g, '');
      const v = pair.slice(ci + 1).trim();
      if (!k) {
        errors.push({ line: lineNum, column: 1, message: 'Empty key in flow mapping.' });
        continue;
      }
      obj[k] = parseYamlScalarOrFlow(v, lineNum, errors);
    }
    return obj;
  }

  if (/^[-+]?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][-+]?\d+)?$/.test(s)) {
    const num = Number(s);
    if (Number.isFinite(num)) return num;
  }

  if (!/^https?:\/\//i.test(s) && (/(?:^|\s):(?:\s|$)/.test(s) || /^-\s+.*:/.test(s))) {
    errors.push({
      line: lineNum,
      column: 1,
      message: 'Unexpected ":" inside unquoted YAML value; quote strings containing colons.',
    });
  }

  return s;
}

export function validateAndParseYaml(yamlText: string): YamlValidationResult {
  const errors: YamlDiagnostic[] = [];
  const rawLines = yamlText.replace(/\r\n/g, '\n').split('\n');
  let keys = 0;
  let listItems = 0;
  let documents = 1;

  interface PrepLine {
    lineNum: number;
    indent: number;
    text: string;
  }

  const lines: PrepLine[] = [];
  for (let i = 0; i < rawLines.length; i++) {
    const raw = rawLines[i];
    const lineNum = i + 1;

    // Check leading tabs cleanly
    const leadingMatch = /^([ \t]*)(.*)$/.exec(raw);
    const leading = leadingMatch?.[1] ?? '';
    if (leading.includes('\t')) {
      errors.push({
        line: lineNum,
        column: leading.indexOf('\t') + 1,
        message: 'YAML forbids tab characters for indentation; use spaces.',
      });
    } else if (raw.includes('\t')) {
      // tabs inside unquoted structure outside quotes also suspicious, ignore if inside string
    }

    const { content, unclosedQuote, unclosedLineQuote } = stripYamlComment(raw);
    const trimmed = content.trim();
    if (!trimmed) continue;

    if (unclosedLineQuote) {
      errors.push({
        line: lineNum,
        column: 1,
        message: `Unclosed quoted string (${unclosedQuote}).`,
      });
    }

    if (trimmed === '---' || trimmed === '...') {
      if (trimmed === '---' && lines.length > 0) documents++;
      continue;
    }

    // Check obvious malformed brackets / colons like "{{{:::" or "-baditem"
    if (/^[{\[]/.test(trimmed)) {
      const openCurl = (trimmed.match(/\{/g) || []).length;
      const closeCurl = (trimmed.match(/\}/g) || []).length;
      const openSq = (trimmed.match(/\[/g) || []).length;
      const closeSq = (trimmed.match(/\]/g) || []).length;
      if (openCurl !== closeCurl || openSq !== closeSq) {
        errors.push({
          line: lineNum,
          column: 1,
          message: 'Unbalanced flow delimiters ({}/[]) on line.',
        });
      }
    }

    if (/^-[^\s-]/.test(trimmed)) {
      errors.push({
        line: lineNum,
        column: leading.length + 1,
        message: 'Sequence dash "-" must be followed by whitespace (e.g., "- item").',
      });
    }

    // Check colon without space when intended as key:value (excluding URLs/quoted values)
    const unquotedNoUrl = trimmed.replace(/https?:\/\/\S+/gi, '').replace(/(['"]).*?\1/g, '');
    if (
      !trimmed.startsWith('"') &&
      !trimmed.startsWith("'") &&
      !trimmed.startsWith('{') &&
      !trimmed.startsWith('[') &&
      !/^-\s+["']/.test(trimmed) &&
      findUnquotedColon(trimmed) === -1 &&
      /:[^\s/]/.test(unquotedNoUrl)
    ) {
      errors.push({
        line: lineNum,
        column: trimmed.indexOf(':') + leading.length + 1,
        message: 'Mapping colon ":" must be followed by a space (e.g., "key: value").',
      });
    }

    lines.push({
      lineNum,
      indent: leading.replace(/\t/g, '  ').length,
      text: trimmed,
    });
  }

  // Recursive indentation parser for structural & duplicate-key checks
  let cursor = 0;

  function parseBlock(minIndent: number): unknown {
    if (cursor >= lines.length) return {};
    const first = lines[cursor];

    if (first.text === '-' || first.text.startsWith('- ')) {
      const arr: unknown[] = [];
      const seqIndent = first.indent;
      while (cursor < lines.length && lines[cursor].indent === seqIndent && (lines[cursor].text === '-' || lines[cursor].text.startsWith('- '))) {
        listItems++;
        const cur = lines[cursor];
        const rest = cur.text === '-' ? '' : cur.text.slice(2).trim();
        cursor++;

        if (!rest) {
          if (cursor < lines.length && lines[cursor].indent > seqIndent) {
            arr.push(parseBlock(lines[cursor].indent));
          } else {
            arr.push(null);
          }
          continue;
        }

        const ci = findUnquotedColon(rest);
        if (ci !== -1) {
          const itemObj: Record<string, unknown> = {};
          const k = rest.slice(0, ci).trim().replace(/^["']|["']$/g, '');
          const v = rest.slice(ci + 1).trim();
          keys++;
          if (v === '|' || v === '>') {
            const scalarLines: string[] = [];
            while (cursor < lines.length && lines[cursor].indent > seqIndent + 1) {
              scalarLines.push(lines[cursor].text);
              cursor++;
            }
            itemObj[k] = scalarLines.join(v === '|' ? '\n' : ' ');
          } else if (v) {
            itemObj[k] = parseYamlScalarOrFlow(v, cur.lineNum, errors);
          } else if (cursor < lines.length && lines[cursor].indent > seqIndent + 2) {
            itemObj[k] = parseBlock(lines[cursor].indent);
          } else {
            itemObj[k] = null;
          }

          // Parse sibling keys belonging to the same sequence object (at indent >= seqIndent + 2)
          while (
            cursor < lines.length &&
            lines[cursor].indent > seqIndent &&
            !(lines[cursor].text === '-' || lines[cursor].text.startsWith('- '))
          ) {
            const sub = lines[cursor];
            const subColon = findUnquotedColon(sub.text);
            if (subColon === -1) {
              errors.push({
                line: sub.lineNum,
                column: sub.indent + 1,
                message: `Expected "key: value" inside mapping, got "${sub.text}".`,
              });
              cursor++;
              continue;
            }
            const sk = sub.text.slice(0, subColon).trim().replace(/^["']|["']$/g, '');
            const sv = sub.text.slice(subColon + 1).trim();
            if (Object.prototype.hasOwnProperty.call(itemObj, sk)) {
              errors.push({ line: sub.lineNum, column: sub.indent + 1, message: `Duplicate mapping key "${sk}".` });
            }
            keys++;
            cursor++;
            if (sv) {
              itemObj[sk] = parseYamlScalarOrFlow(sv, sub.lineNum, errors);
            } else if (cursor < lines.length && lines[cursor].indent > sub.indent) {
              itemObj[sk] = parseBlock(lines[cursor].indent);
            } else {
              itemObj[sk] = null;
            }
          }
          arr.push(itemObj);
        } else {
          arr.push(parseYamlScalarOrFlow(rest, cur.lineNum, errors));
        }
      }
      return arr;
    }

    if (first.text.startsWith('{') || first.text.startsWith('[')) {
      cursor++;
      return parseYamlScalarOrFlow(first.text, first.lineNum, errors);
    }

    const mapIndent = first.indent;
    if (mapIndent < minIndent) return {};

    const obj: Record<string, unknown> = {};
    while (cursor < lines.length) {
      const cur = lines[cursor];
      if (cur.indent < mapIndent) break;
      if (cur.indent > mapIndent) {
        errors.push({
          line: cur.lineNum,
          column: cur.indent + 1,
          message: `Unexpected indentation (${cur.indent} spaces; expected ${mapIndent}).`,
        });
        cursor++;
        continue;
      }
      if (cur.text === '-' || cur.text.startsWith('- ')) break;

      const colonIdx = findUnquotedColon(cur.text);
      if (colonIdx === -1) {
        // Standalone root scalar document?
        if (Object.keys(obj).length === 0 && lines.length === 1 && !/[{}:[\]]/.test(cur.text)) {
          cursor++;
          return parseYamlScalarOrFlow(cur.text, cur.lineNum, errors);
        }
        errors.push({
          line: cur.lineNum,
          column: cur.indent + 1,
          message: `Invalid YAML line "${cur.text}" — missing "key: value" colon separator.`,
        });
        cursor++;
        continue;
      }

      const rawKey = cur.text.slice(0, colonIdx).trim();
      const key = rawKey.replace(/^["']|["']$/g, '');
      const val = cur.text.slice(colonIdx + 1).trim();

      if (!key) {
        errors.push({ line: cur.lineNum, column: cur.indent + 1, message: 'Mapping key cannot be empty.' });
      } else if (Object.prototype.hasOwnProperty.call(obj, key)) {
        errors.push({ line: cur.lineNum, column: cur.indent + 1, message: `Duplicate mapping key "${key}".` });
      }
      keys++;
      cursor++;

      if (val === '|' || val === '|-' || val === '>' || val === '>-') {
        const blockLines: string[] = [];
        const baseIndent = cursor < lines.length ? lines[cursor].indent : mapIndent + 2;
        while (cursor < lines.length && lines[cursor].indent >= Math.max(mapIndent + 1, baseIndent)) {
          blockLines.push(lines[cursor].text);
          cursor++;
        }
        obj[key] = blockLines.join(val.startsWith('|') ? '\n' : ' ');
      } else if (val) {
        obj[key] = parseYamlScalarOrFlow(val, cur.lineNum, errors);
      } else if (cursor < lines.length && (lines[cursor].indent > mapIndent || (lines[cursor].indent === mapIndent && (lines[cursor].text === '-' || lines[cursor].text.startsWith('- '))))) {
        obj[key] = parseBlock(lines[cursor].indent);
      } else {
        obj[key] = null;
      }
    }
    return obj;
  }

  let parsed: unknown = null;
  if (lines.length > 0) {
    parsed = parseBlock(0);
    while (cursor < lines.length) {
      errors.push({
        line: lines[cursor].lineNum,
        column: lines[cursor].indent + 1,
        message: `Unexpected trailing structure at indentation ${lines[cursor].indent}.`,
      });
      cursor++;
    }
  } else {
    parsed = {};
  }

  return {
    valid: errors.length === 0,
    errors,
    parsed,
    jsonPreview: JSON.stringify(parsed, null, 2),
    stats: {
      lines: rawLines.length,
      keys,
      listItems,
      documents,
    },
  };
}

// ─── RFC-4180 CSV Parser & Formatter ─────────────────────────────────────────

export function detectCsvDelimiter(sample: string): string {
  const candidates = [',', ';', '\t', '|'];
  const firstLines = sample.split(/\r?\n/).slice(0, 5).filter((l) => l.trim().length > 0);
  if (firstLines.length === 0) return ',';

  let bestDelim = ',';
  let bestScore = -1;
  for (const delim of candidates) {
    const counts = firstLines.map((l) => l.split(delim).length);
    if (counts[0] <= 1) continue;
    const consistent = counts.every((c) => c === counts[0]);
    const score = (consistent ? 100 : 0) + counts[0];
    if (score > bestScore) {
      bestScore = score;
      bestDelim = delim;
    }
  }
  return bestDelim;
}

export function parseCsvRfc4180(
  input: string,
  delimiter = ',',
  autoDetect = false
): CsvParseResult {
  const cleanText = input.replace(/^\uFEFF/, ''); // Strip UTF-8 BOM
  if (!cleanText.trim()) {
    return {
      delimiter,
      rows: [],
      warnings: [],
      consistentColumns: true,
      maxColumns: 0,
    };
  }

  const effectiveDelim =
    autoDetect ? detectCsvDelimiter(cleanText) : delimiter === '\\t' ? '\t' : delimiter || ',';

  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  const warnings: string[] = [];

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"') {
        if (next === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"' && field.length === 0) {
      inQuotes = true;
      continue;
    }

    if (ch === effectiveDelim) {
      row.push(field.trim());
      field = '';
      continue;
    }

    if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
      i++;
      continue;
    }

    if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
      continue;
    }

    field += ch;
  }

  if (inQuotes) {
    warnings.push('Unclosed quoted field detected at end of CSV input.');
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  const nonEmptyRows = rows.filter((r) => !(r.length === 1 && r[0] === ''));
  const colLengths = nonEmptyRows.map((r) => r.length);
  const maxColumns = colLengths.length > 0 ? Math.max(...colLengths) : 0;
  const minColumns = colLengths.length > 0 ? Math.min(...colLengths) : 0;
  const consistentColumns = minColumns === maxColumns;

  if (!consistentColumns) {
    warnings.push(`Row column count varies (${minColumns} to ${maxColumns} columns).`);
  }

  return {
    delimiter: effectiveDelim,
    rows: nonEmptyRows,
    warnings,
    consistentColumns,
    maxColumns,
  };
}

export function serializeCsvRfc4180(rows: string[][], delimiter = ','): string {
  const delim = delimiter === '\\t' ? '\t' : delimiter;
  return rows
    .map((r) =>
      r
        .map((cell) => {
          const s = cell ?? '';
          if (s.includes(delim) || s.includes('"') || s.includes('\n') || s.includes('\r')) {
            return `"${s.replace(/"/g, '""')}"`;
          }
          return s;
        })
        .join(delim)
    )
    .join('\n');
}

export function formatCsvAlignedTable(rows: string[][]): string {
  if (rows.length === 0) return '';
  const maxCols = Math.max(...rows.map((r) => r.length));
  const widths = Array.from({ length: maxCols }, (_, ci) =>
    Math.max(...rows.map((r) => (r[ci] ?? '').length), 1)
  );
  return rows
    .map((r) =>
      Array.from({ length: maxCols }, (_, ci) => (r[ci] ?? '').padEnd(widths[ci])).join(' | ')
    )
    .join('\n');
}

export function csvToMarkdownTable(rows: string[][]): string {
  if (rows.length === 0) return '';
  const maxCols = Math.max(...rows.map((r) => r.length), 1);
  const header = `| ${Array.from({ length: maxCols }, (_, i) => (rows[0]?.[i] ?? '').replace(/\|/g, '\\|')).join(' | ')} |`;
  const sep = `| ${Array.from({ length: maxCols }, () => '---').join(' | ')} |`;
  const body = rows
    .slice(1)
    .map((r) => `| ${Array.from({ length: maxCols }, (_, i) => (r[i] ?? '').replace(/\|/g, '\\|')).join(' | ')} |`)
    .join('\n');
  return body ? `${header}\n${sep}\n${body}` : `${header}\n${sep}`;
}

// ─── SQL Formatter (Dialect & String-Literal Safe) ───────────────────────────

const BASE_SQL_KEYWORDS = [
  'SELECT', 'DISTINCT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'IN', 'EXISTS',
  'LEFT OUTER JOIN', 'RIGHT OUTER JOIN', 'FULL OUTER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'CROSS JOIN', 'JOIN', 'ON',
  'GROUP BY', 'HAVING', 'ORDER BY', 'ASC', 'DESC', 'LIMIT', 'OFFSET', 'UNION ALL', 'UNION',
  'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'CREATE TABLE', 'ALTER TABLE', 'DROP TABLE',
  'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'AS', 'IS NULL', 'IS NOT NULL', 'WITH', 'OVER', 'PARTITION BY',
];

const DIALECT_KEYWORDS: Record<SqlDialect, string[]> = {
  generic: [],
  postgresql: ['RETURNING', 'ILIKE', 'ON CONFLICT', 'DO UPDATE', 'DO NOTHING', 'COALESCE', 'JSONB_AGG'],
  mysql: ['AUTO_INCREMENT', 'ON DUPLICATE KEY UPDATE', 'IFNULL', 'GROUP_CONCAT', 'ENGINE'],
  sqlite: ['AUTOINCREMENT', 'PRAGMA', 'IFNULL', 'GLOB', 'ON CONFLICT'],
  mssql: ['TOP', 'ISNULL', 'NVARCHAR', 'VARCHAR', 'FETCH NEXT', 'ROWS ONLY', 'NOLOCK'],
};

const BREAK_BEFORE_KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'LEFT OUTER JOIN', 'RIGHT OUTER JOIN', 'FULL OUTER JOIN',
  'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'CROSS JOIN', 'JOIN', 'ON',
  'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'OFFSET', 'UNION ALL', 'UNION',
  'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'RETURNING', 'ON CONFLICT', 'WITH',
]);

export function formatSqlCode(
  input: string,
  options: {
    dialect?: SqlDialect;
    mode?: FormatterMode;
    keywordCase?: SqlKeywordCase;
    indentSize?: number;
  } = {}
): string {
  const dialect = options.dialect ?? 'generic';
  const mode = options.mode ?? 'beautify';
  const keywordCase = options.keywordCase ?? 'upper';
  const indentUnit = ' '.repeat(Math.max(1, Math.min(8, options.indentSize ?? 2)));

  // Preserve string literals, quoted identifiers, and comments intact
  const protectedTokens: string[] = [];
  const hold = (tok: string) => {
    const idx = protectedTokens.length;
    protectedTokens.push(tok);
    return `__SQLTOK_${idx}__`;
  };

  let sanitized = input
    .replace(/\/\*[\s\S]*?\*\//g, (m) => hold(m))
    .replace(/--[^\r\n]*/g, (m) => hold(m))
    .replace(/'(?:''|\\'|[^'])*'/g, (m) => hold(m))
    .replace(/"(?:""|\\"|[^"])*"/g, (m) => hold(m))
    .replace(/`[^`]*`/g, (m) => hold(m));

  const allKeywords = [...BASE_SQL_KEYWORDS, ...DIALECT_KEYWORDS[dialect]].sort(
    (a, b) => b.length - a.length
  );

  for (const kw of allKeywords) {
    const escaped = kw.replace(/\s+/g, '\\s+');
    sanitized = sanitized.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), (match) => {
      const normalized = match.replace(/\s+/g, ' ');
      if (keywordCase === 'upper') return normalized.toUpperCase();
      if (keywordCase === 'lower') return normalized.toLowerCase();
      return normalized;
    });
  }

  if (mode === 'minify') {
    const minified = sanitized
      .replace(/\s+/g, ' ')
      .replace(/\s*,\s*/g, ', ')
      .replace(/\(\s+/g, '(')
      .replace(/\s+\)/g, ')')
      .trim();
    return minified.replace(/__SQLTOK_(\d+)__/g, (_, i) => protectedTokens[Number(i)] ?? '');
  }

  let formatted = sanitized.replace(/\s+/g, ' ').trim();

  for (const kw of [...BREAK_BEFORE_KEYWORDS].sort((a, b) => b.length - a.length)) {
    const escaped = kw.replace(/\s+/g, '\\s+');
    formatted = formatted.replace(new RegExp(`\\s*\\b${escaped}\\b`, 'gi'), (m) => `\n${m.trim()}`);
  }

  formatted = formatted.replace(/\s+\b(AND|OR)\b\s+/gi, (_, op) => `\n${indentUnit}${op} `);

  // Break SELECT projection list cleanly onto indented lines
  formatted = formatted.replace(
    /^(\s*SELECT\b)\s+([\s\S]*?)(\nFROM\b)/gim,
    (_, sel, cols, from) => {
      const parts = splitTopLevelComma(cols);
      if (parts.length <= 1) return `${sel} ${cols.trim()}${from}`;
      return `${sel}\n${parts.map((c) => `${indentUnit}${c}`).join(',\n')}${from}`;
    }
  );

  // Respect dialect hint for LIMIT vs TOP comments only if empty/unchanged? Keep pure SQL clean.
  const restored = formatted
    .split('\n')
    .map((l) => l.trimEnd())
    .filter(Boolean)
    .join('\n')
    .replace(/__SQLTOK_(\d+)__/g, (_, i) => protectedTokens[Number(i)] ?? '');

  return restored.trim();
}

function splitTopLevelComma(text: string): string[] {
  const out: string[] = [];
  let cur = '';
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '(') depth++;
    else if (c === ')') depth = Math.max(0, depth - 1);
    if (c === ',' && depth === 0) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += c;
    }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

// ─── JavaScript Formatter & Minifier ─────────────────────────────────────────

export function formatJsCode(
  code: string,
  options: { mode?: FormatterMode; indentSize?: number } = {}
): string {
  const mode = options.mode ?? 'beautify';
  const indentSize = Math.max(1, Math.min(8, options.indentSize ?? 2));
  const ind = ' '.repeat(indentSize);

  let out = '';
  let depth = 0;
  let inString = false;
  let strChar = '';
  let i = 0;

  while (i < code.length) {
    const ch = code[i];
    const next = code[i + 1] ?? '';

    if (inString) {
      out += ch;
      if (ch === '\\' && i + 1 < code.length) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === strChar) inString = false;
      i++;
      continue;
    }

    if (ch === '/' && next === '/') {
      let j = i;
      let comment = '';
      while (j < code.length && code[j] !== '\n') {
        comment += code[j++];
      }
      if (mode === 'beautify') {
        out += comment + '\n' + ind.repeat(depth);
      }
      i = j + 1;
      continue;
    }

    if (ch === '/' && next === '*') {
      let comment = '/*';
      i += 2;
      while (i < code.length) {
        const c = code[i];
        const cn = code[i + 1] ?? '';
        comment += c;
        if (c === '*' && cn === '/') {
          comment += cn;
          i += 2;
          break;
        }
        i++;
      }
      if (mode === 'beautify' || comment.startsWith('/*!')) {
        out += comment + (mode === 'beautify' ? '\n' + ind.repeat(depth) : '');
      }
      continue;
    }

    if (ch === '"' || ch === "'" || ch === '`') {
      inString = true;
      strChar = ch;
      out += ch;
      i++;
      continue;
    }

    if (mode === 'minify') {
      if (ch === '\n' || ch === '\r' || ch === '\t') {
        if (!out.endsWith(' ') && !out.endsWith('{') && !out.endsWith(';') && !out.endsWith('(')) {
          out += ' ';
        }
        i++;
        continue;
      }
      if (ch === ' ' && (out.endsWith(' ') || out.endsWith('{') || out.endsWith('}') || out.endsWith(';') || out.endsWith(','))) {
        i++;
        continue;
      }
      if ((ch === '{' || ch === '}' || ch === ';' || ch === ',') && out.endsWith(' ')) {
        out = out.slice(0, -1);
      }
      out += ch;
      i++;
      continue;
    }

    if (ch === '{') {
      out = out.trimEnd();
      out += ' {\n' + ind.repeat(depth + 1);
      depth++;
      i++;
      continue;
    }

    if (ch === '}') {
      depth = Math.max(0, depth - 1);
      out = out.trimEnd();
      out += '\n' + ind.repeat(depth) + '}';
      let j = i + 1;
      while (j < code.length && (code[j] === ' ' || code[j] === '\t')) j++;
      if (j < code.length && !['}', ';', ')', ','].includes(code[j])) {
        out += '\n' + ind.repeat(depth);
      }
      i++;
      continue;
    }

    if (ch === ';') {
      out = out.trimEnd() + ';\n' + ind.repeat(depth);
      i++;
      while (i < code.length && (code[i] === ' ' || code[i] === '\n' || code[i] === '\r' || code[i] === '\t')) i++;
      continue;
    }

    if (ch === '\n' || ch === '\r') {
      i++;
      continue;
    }
    if (ch === '\t') {
      out += ' ';
      i++;
      continue;
    }
    if (ch === ' ' && (out.endsWith(' ') || out.endsWith('\n'))) {
      i++;
      continue;
    }

    out += ch;
    i++;
  }

  return out.trim();
}
