'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { Download } from 'lucide-react';

type DevTab =
  | 'html-formatter' | 'css-formatter' | 'js-formatter' | 'sql-formatter' | 'xml-formatter'
  | 'xml-validator' | 'yaml-validator' | 'csv-viewer' | 'csv-formatter' | 'curl-generator'
  | 'api-request-builder' | 'http-header-parser' | 'user-agent-parser' | 'color-picker' | 'color-contrast-checker';

export default function DeveloperToolsEngine({ tool }: ToolRendererProps) {
  const [activeTab, setActiveTab] = useState<DevTab>(() => {
    if (!tool?.id) return 'html-formatter';
    return tool.id as DevTab;
  });

  const defaultExamples = useMemo(() => ({
    'html-formatter': '<div>\n<p>Hello World!</p>\n</div>',
    'css-formatter': 'body {\n  background-color: #ffffff;\n  color: #333333;\n  margin: 0;\n}',
    'js-formatter': 'function greet(name) {\n  console.log("Hello, " + name + "!");\n}',
    'sql-formatter': 'SELECT id, name, email FROM users WHERE active = 1 ORDER BY created_at DESC LIMIT 10;',
    'xml-formatter': '<?xml version="1.0" encoding="UTF-8"?>\n<note>\n  <to>Tove</to>\n  <from>Jani</from>\n  <heading>Reminder</heading>\n  <body>Don\'t forget me this weekend!</body>\n</note>',
    'xml-validator': '<?xml version="1.0" encoding="UTF-8"?>\n<note>\n  <to>Tove</to>\n  <from>Jani</from>\n  <heading>Reminder</heading>\n  <body>Don\'t forget me this weekend!</body>\n</note>',
    'yaml-validator': 'title: ToolVines\nfeatures:\n  - Fast\n  - Free\n  - Clean UX',
    'csv-viewer': 'Name,Email,Role\nJohn Doe,john@example.com,Admin\nJane Smith,jane@example.com,User',
    'csv-formatter': 'Name,Email,Role\nJohn Doe,john@example.com,Admin\nJane Smith,jane@example.com,User',
    'curl-generator': '',
    'api-request-builder': '',
    'http-header-parser': 'Host: localhost:3000\nUser-Agent: Mozilla/5.0\nAccept: text/html\nAccept-Language: en-US,en;q=0.9',
    'user-agent-parser': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    'color-picker': '',
    'color-contrast-checker': '',
  }), []);

  const [inputText, setInputText] = useState<string>(() => {
    const initialTab = tool?.id as DevTab || 'html-formatter';
    return defaultExamples[initialTab] || '';
  });

  useEffect(() => {
    const example = defaultExamples[activeTab];
    if (example !== undefined) {
      setInputText(example);
    }
  }, [activeTab, defaultExamples]);

  const handleDownload = () => {
    if (!outputText) return;
    
    let extension = 'txt';
    let mimeType = 'text/plain';
    
    switch (activeTab) {
      case 'html-formatter':
        extension = 'html';
        mimeType = 'text/html';
        break;
      case 'css-formatter':
        extension = 'css';
        mimeType = 'text/css';
        break;
      case 'js-formatter':
      case 'api-request-builder':
        extension = 'js';
        mimeType = 'application/javascript';
        break;
      case 'sql-formatter':
        extension = 'sql';
        mimeType = 'application/sql';
        break;
      case 'xml-formatter':
      case 'xml-validator':
        extension = 'xml';
        mimeType = 'application/xml';
        break;
      case 'yaml-validator':
        extension = 'yaml';
        mimeType = 'text/yaml';
        break;
      case 'csv-viewer':
      case 'csv-formatter':
        extension = 'csv';
        mimeType = 'text/csv';
        break;
      case 'curl-generator':
        extension = 'sh';
        mimeType = 'application/x-sh';
        break;
      default:
        extension = 'txt';
        mimeType = 'text/plain';
    }

    const blob = new Blob([outputText], { type: `${mimeType};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `output.${extension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };
  
  // Format options
  const [indentSize, setIndentSize] = useState<number>(2);
  const [htmlMode, setHtmlMode] = useState<'beautify' | 'minify'>('beautify');

  // CSV options
  const [csvDelimiter, setCsvDelimiter] = useState<string>(',');

  // CURL generator options
  const [httpMethod, setHttpMethod] = useState<string>('GET');
  const [targetUrl, setTargetUrl] = useState<string>('https://api.example.com/data');
  const [headerKey, setHeaderKey] = useState<string>('Authorization');
  const [headerVal, setHeaderVal] = useState<string>('Bearer token123');

  // Color Contrast options
  const [colorFg, setColorFg] = useState<string>('#ffffff');
  const [colorBg, setColorBg] = useState<string>('#4f46e5');

  // Enhanced HTML formatting quality helper
  const beautifyHtml = (html: string, indent: number) => {
    let formatted = '';
    let pad = 0;
    const reg = /(<\/?[^>]+>)/g;
    const cleanHtml = html
      .replace(/\s+/g, ' ')
      .replace(/>\s+</g, '><');
    const lines = cleanHtml.replace(reg, '\n$1\n').split('\n').filter(Boolean);
    
    const voidElements = ['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'];

    lines.forEach((line) => {
      line = line.trim();
      if (!line) return;

      if (line.startsWith('</')) {
        pad = Math.max(0, pad - 1);
      }

      formatted += ' '.repeat(pad * indent) + line + '\n';

      if (line.startsWith('<') && !line.startsWith('</') && !line.endsWith('/>')) {
        const tagNameMatch = line.match(/^<([a-zA-Z0-9:-]+)/);
        if (tagNameMatch) {
          const tagName = tagNameMatch[1].toLowerCase();
          if (!voidElements.includes(tagName)) {
            pad += 1;
          }
        }
      }
    });

    return formatted.trim();
  };

  const minifyHtml = (html: string) => {
    return html
      .replace(/\s+/g, ' ')
      .replace(/>\s+</g, '><')
      .replace(/<!--[\s\S]*?-->/g, '')
      .trim();
  };

  const formatHtmlXml = (code: string, tab: number) => {
    return beautifyHtml(code, tab);
  };

  const formatCss = (code: string, tab: number) => {
    let formatted = '';
    let indent = 0;
    const lines = code.replace(/[{}]/g, (m) => `\n${m}\n`).split('\n').filter(Boolean);
    
    lines.forEach((line) => {
      line = line.trim();
      if (line === '}') indent = Math.max(0, indent - 1);
      formatted += ' '.repeat(indent * tab) + line + '\n';
      if (line === '{') indent += 1;
    });
    return formatted.trim();
  };

  const formatSql = (code: string) => {
    const keywords = ['SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'JOIN', 'ON', 'GROUP BY', 'ORDER BY', 'INSERT', 'UPDATE', 'DELETE', 'SET', 'LIMIT'];
    let sql = code.trim();
    keywords.forEach((kw) => {
      const rx = new RegExp(`\\b${kw}\\b`, 'gi');
      sql = sql.replace(rx, `\n${kw}`);
    });
    return sql.split('\n').map(l => l.trim()).filter(Boolean).join('\n');
  };

  const validateXml = (code: string) => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(code, 'application/xml');
    const parsererror = doc.querySelector('parsererror');
    if (parsererror) {
      return `XML Invalid:\n${parsererror.textContent}`;
    }
    return 'XML Valid. No syntax errors detected.';
  };

  const validateYaml = (code: string) => {
    const lines = code.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.includes('\t')) {
        return `YAML Invalid:\nLine ${i + 1} contains tab character. YAML must use space indentation.`;
      }
    }
    return 'YAML syntax check passed (checks tabs and simple structure).';
  };

  const parseCsv = (text: string, delim: string) => {
    const lines = text.split('\n').filter(Boolean);
    return lines.map((line) => {
      return line.split(delim).map(cell => cell.replace(/^["']|["']$/g, '').trim());
    });
  };

  // Relative luminance helper
  const getLuminance = (hex: string) => {
    let r = parseInt(hex.slice(1, 3), 16) / 255;
    let g = parseInt(hex.slice(3, 5), 16) / 255;
    let b = parseInt(hex.slice(5, 7), 16) / 255;
    
    const scale = (val: number) => {
      return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * scale(r) + 0.7152 * scale(g) + 0.0722 * scale(b);
  };

  const contrastRatio = useMemo(() => {
    const lum1 = getLuminance(colorFg);
    const lum2 = getLuminance(colorBg);
    const brightest = Math.max(lum1, lum2);
    const darkest = Math.min(lum1, lum2);
    return parseFloat(((brightest + 0.05) / (darkest + 0.05)).toFixed(2));
  }, [colorFg, colorBg]);

  const outputText = useMemo(() => {
    switch (activeTab) {
      case 'html-formatter':
        return htmlMode === 'minify' ? minifyHtml(inputText) : beautifyHtml(inputText, indentSize);
      case 'xml-formatter':
        return formatHtmlXml(inputText, indentSize);
      case 'css-formatter':
        return formatCss(inputText, indentSize);
      case 'js-formatter':
        // Lightweight formatter
        return inputText.replace(/[{};]/g, (m) => `${m}\n`).split('\n').map(l => l.trim()).filter(Boolean).join('\n');
      case 'sql-formatter':
        return formatSql(inputText);
      case 'xml-validator':
        return validateXml(inputText);
      case 'yaml-validator':
        return validateYaml(inputText);
      case 'csv-formatter':
        const rows = parseCsv(inputText, csvDelimiter);
        return rows.map(r => r.join(' | ')).join('\n');
      case 'curl-generator':
        return `curl -X ${httpMethod} "${targetUrl}" \\\n  -H "${headerKey}: ${headerVal}"`;
      case 'api-request-builder':
        return `fetch("${targetUrl}", {\n  method: "${httpMethod}",\n  headers: {\n    "${headerKey}": "${headerVal}"\n  }\n})\n.then(response => response.json())\n.then(data => console.log(data));`;
      case 'http-header-parser':
        const headers = inputText.split('\n').filter(l => l.includes(':'));
        return headers.map(h => {
          const idx = h.indexOf(':');
          return `Key: ${h.substring(0, idx).trim()}\nValue: ${h.substring(idx + 1).trim()}`;
        }).join('\n\n');
      case 'user-agent-parser':
        const ua = inputText.toLowerCase();
        let os = 'Unknown OS';
        if (ua.includes('windows')) os = 'Windows';
        else if (ua.includes('macintosh')) os = 'macOS';
        else if (ua.includes('linux')) os = 'Linux';
        else if (ua.includes('android')) os = 'Android';
        else if (ua.includes('iphone') || ua.includes('ipad')) os = 'iOS';

        let browser = 'Unknown Browser';
        if (ua.includes('chrome')) browser = 'Chrome';
        else if (ua.includes('safari') && !ua.includes('chrome')) browser = 'Safari';
        else if (ua.includes('firefox')) browser = 'Firefox';
        else if (ua.includes('edge')) browser = 'Edge';
        
        return `Operating System: ${os}\nBrowser: ${browser}\nRaw String: ${inputText}`;
      case 'color-picker':
        return `HEX: ${colorFg}\nRGB: rgb(${parseInt(colorFg.slice(1, 3), 16)}, ${parseInt(colorFg.slice(3, 5), 16)}, ${parseInt(colorFg.slice(5, 7), 16)})`;
      case 'color-contrast-checker':
        const passAA = contrastRatio >= 4.5;
        const passAAA = contrastRatio >= 7.0;
        return `Contrast Ratio: ${contrastRatio}:1\nWCAG AA Compliance: ${passAA ? 'PASS ✅' : 'FAIL ❌'}\nWCAG AAA Compliance: ${passAAA ? 'PASS ✅' : 'FAIL ❌'}`;
      default:
        return inputText;
    }
  }, [activeTab, inputText, indentSize, htmlMode, csvDelimiter, httpMethod, targetUrl, headerKey, headerVal, colorFg, contrastRatio]);

  const csvTableData = useMemo(() => {
    if (activeTab !== 'csv-viewer') return [];
    return parseCsv(inputText, csvDelimiter);
  }, [inputText, csvDelimiter, activeTab]);

  return (
    <div className="space-y-6">
      {/* Selector tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-1.5 p-1.5 bg-slate-100 rounded-2xl">
        {(
          [
            ['html-formatter', '🌐 HTML Formatter'],
            ['css-formatter', '🎨 CSS Formatter'],
            ['js-formatter', '⚙️ JS Formatter'],
            ['sql-formatter', '📊 SQL Formatter'],
            ['xml-formatter', '📦 XML Formatter'],
            ['xml-validator', '🔬 XML Validate'],
            ['yaml-validator', '📝 YAML Validate'],
            ['csv-viewer', '🗂️ CSV Viewer'],
            ['csv-formatter', '📋 CSV Format'],
            ['curl-generator', '🌀 cURL Gen'],
            ['api-request-builder', '📡 API Builder'],
            ['http-header-parser', '🕵️ Header Parse'],
            ['user-agent-parser', '💻 UA Parse'],
            ['color-picker', '🎨 Color Picker'],
            ['color-contrast-checker', '🌓 WCAG Contrast'],
          ] as const
        ).map(([tab, label]) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`py-2 px-1 text-center text-xs font-bold rounded-xl transition-all ${
              activeTab === tab
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel */}
        <div className="lg:col-span-6 space-y-5 rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">
            Configuration Panel
          </h3>

          <div className="space-y-4">
            {/* Indent option for formatters */}
            {['html-formatter', 'css-formatter', 'js-formatter', 'xml-formatter'].includes(activeTab) && (
              <div className="space-y-4">
                {activeTab === 'html-formatter' && (
                  <div>
                    <label className="tv-label">Formatter Mode</label>
                    <div className="flex rounded-xl bg-slate-100 p-0.5 gap-0.5 mt-1 border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setHtmlMode('beautify')}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-[10px] transition-all ${
                          htmlMode === 'beautify' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        Beautify / Format
                      </button>
                      <button
                        type="button"
                        onClick={() => setHtmlMode('minify')}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-[10px] transition-all ${
                          htmlMode === 'minify' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        Minify HTML
                      </button>
                    </div>
                  </div>
                )}
                {!(activeTab === 'html-formatter' && htmlMode === 'minify') && (
                  <div>
                    <label className="tv-label" htmlFor="indent-size-select">Indentation Size</label>
                    <select
                      id="indent-size-select"
                      value={indentSize}
                      onChange={(e) => setIndentSize(Number(e.target.value))}
                      className="tv-input"
                    >
                      <option value="2">2 Spaces</option>
                      <option value="4">4 Spaces</option>
                      <option value="8">8 Spaces</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* Delimiter option for CSV */}
            {['csv-viewer', 'csv-formatter'].includes(activeTab) && (
              <div>
                <label className="tv-label" htmlFor="csv-delimiter-select">CSV Separator</label>
                <select
                  id="csv-delimiter-select"
                  value={csvDelimiter}
                  onChange={(e) => setCsvDelimiter(e.target.value)}
                  className="tv-input"
                >
                  <option value=",">Comma (,)</option>
                  <option value=";">Semicolon (;)</option>
                  <option value="\t">Tab</option>
                </select>
              </div>
            )}

            {/* HTTP options for builders */}
            {['curl-generator', 'api-request-builder'].includes(activeTab) && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="tv-label" htmlFor="http-method-select">Method</label>
                    <select
                      id="http-method-select"
                      value={httpMethod}
                      onChange={(e) => setHttpMethod(e.target.value)}
                      className="tv-input"
                    >
                      <option value="GET">GET</option>
                      <option value="POST">POST</option>
                      <option value="PUT">PUT</option>
                      <option value="DELETE">DELETE</option>
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="tv-label" htmlFor="target-url-input">Target URL</label>
                    <input
                      id="target-url-input"
                      type="text"
                      value={targetUrl}
                      onChange={(e) => setTargetUrl(e.target.value)}
                      className="tv-input"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="tv-label" htmlFor="header-key-input">Header Key</label>
                    <input
                      id="header-key-input"
                      type="text"
                      value={headerKey}
                      onChange={(e) => setHeaderKey(e.target.value)}
                      className="tv-input"
                    />
                  </div>
                  <div>
                    <label className="tv-label" htmlFor="header-val-input">Header Value</label>
                    <input
                      id="header-val-input"
                      type="text"
                      value={headerVal}
                      onChange={(e) => setHeaderVal(e.target.value)}
                      className="tv-input"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Colors picker / contrast */}
            {['color-picker', 'color-contrast-checker'].includes(activeTab) && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="tv-label" htmlFor="color-fg-picker">Foreground / Primary</label>
                  <input
                    id="color-fg-picker"
                    type="color"
                    value={colorFg}
                    onChange={(e) => setColorFg(e.target.value)}
                    className="w-full h-10 border rounded-lg cursor-pointer"
                  />
                  <input
                    aria-label="Hex color foreground"
                    type="text"
                    value={colorFg}
                    onChange={(e) => setColorFg(e.target.value)}
                    className="tv-input mt-2"
                  />
                </div>
                {activeTab === 'color-contrast-checker' && (
                  <div>
                    <label className="tv-label" htmlFor="color-bg-picker">Background</label>
                    <input
                      id="color-bg-picker"
                      type="color"
                      value={colorBg}
                      onChange={(e) => setColorBg(e.target.value)}
                      className="w-full h-10 border rounded-lg cursor-pointer"
                    />
                    <input
                      aria-label="Hex color background"
                      type="text"
                      value={colorBg}
                      onChange={(e) => setColorBg(e.target.value)}
                      className="tv-input mt-2"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Standard raw text area */}
            {!['color-picker', 'color-contrast-checker', 'curl-generator', 'api-request-builder'].includes(activeTab) && (
              <div>
                <label className="tv-label" htmlFor="developer-input-text">Input Code / Payload</label>
                <textarea
                  id="developer-input-text"
                  rows={16}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  className="tv-textarea font-mono text-xs"
                />
              </div>
            )}
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="lg:col-span-6 space-y-6">
          <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-violet-50 p-6 shadow-xs h-full flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest block font-sans">
                Output / Result
              </span>

              {/* Special CSV sheet rendering */}
              {activeTab === 'csv-viewer' ? (
                <div className="mt-3 overflow-x-auto max-h-[300px] border border-slate-200 rounded-xl bg-white">
                  <table className="min-w-full divide-y divide-slate-200 text-xs">
                    <tbody className="divide-y divide-slate-100">
                      {csvTableData.map((row, rIdx) => (
                        <tr key={rIdx} className={rIdx === 0 ? 'bg-slate-50 font-bold' : ''}>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-3 py-2 whitespace-nowrap text-slate-800">
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <textarea
                  aria-label="Output code"
                  readOnly
                  rows={16}
                  value={outputText}
                  className="tv-textarea mt-3 font-mono text-xs bg-slate-50/50 cursor-default"
                />
              )}
            </div>

            <div className="mt-5 flex justify-end gap-3 border-t border-indigo-100/50 pt-4">
              {!['color-picker', 'color-contrast-checker'].includes(activeTab) && (
                <button
                  type="button"
                  onClick={handleDownload}
                  className="py-1.5 px-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-slate-500" />
                  Download
                </button>
              )}
              <CopyBtn value={outputText} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
