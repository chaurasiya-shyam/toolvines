/* eslint-disable react-hooks/purity */
'use client';

import { useState, useMemo } from 'react';
import { Plus, Trash2, ArrowDown, Play, Copy, RefreshCcw, Sparkles } from 'lucide-react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';

type TransformType =
  | 'b64-enc' | 'b64-dec'
  | 'url-enc' | 'url-dec'
  | 'html-fmt' | 'html-min'
  | 'css-fmt' | 'js-fmt'
  | 'json-fmt' | 'sha256' | 'md5';

interface Step {
  id: string;
  type: TransformType;
}

const TRANSFORM_OPTIONS: { value: TransformType; label: string; desc: string }[] = [
  { value: 'b64-enc', label: 'Base64 Encode', desc: 'Convert text to base64 string' },
  { value: 'b64-dec', label: 'Base64 Decode', desc: 'Decode base64 string to original text' },
  { value: 'url-enc', label: 'URL Encode', desc: 'Percent-encode special characters' },
  { value: 'url-dec', label: 'URL Decode', desc: 'Decode percent-encoded strings' },
  { value: 'html-fmt', label: 'HTML Format', desc: 'Beautify HTML markup' },
  { value: 'html-min', label: 'HTML Minify', desc: 'Compress and minify HTML' },
  { value: 'css-fmt', label: 'CSS Format', desc: 'Format and beautify CSS' },
  { value: 'js-fmt', label: 'JS Format', desc: 'Format Javascript syntax' },
  { value: 'json-fmt', label: 'JSON Format', desc: 'Prettify JSON output' },
  { value: 'sha256', label: 'SHA-256 Hash', desc: 'Generate secure SHA-256 checksum' },
  { value: 'md5', label: 'MD5 Hash', desc: 'Generate MD5 hash string' },
];

// Helper formatters
const beautifyHtml = (html: string) => {
  const voidEls = new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);
  const clean = html.replace(/\s+/g, ' ').replace(/>\s+</g, '><');
  const lines = clean.replace(/(<\/?[^>]+>)/g, '\n$1\n').split('\n').map(l => l.trim()).filter(Boolean);
  let pad = 0;
  let formatted = '';
  lines.forEach((line) => {
    if (line.startsWith('</')) pad = Math.max(0, pad - 1);
    formatted += '  '.repeat(pad) + line + '\n';
    if (line.startsWith('<') && !line.startsWith('</') && !line.endsWith('/>')) {
      const tag = line.match(/^<([a-zA-Z0-9:-]+)/)?.[1]?.toLowerCase();
      if (tag && !voidEls.has(tag)) pad++;
    }
  });
  return formatted.trim();
};

const minifyHtml = (html: string) =>
  html.replace(/\s+/g, ' ').replace(/>\s+</g, '><').replace(/<!--[\s\S]*?-->/g, '').trim();

const formatCss = (code: string) => {
  let formatted = '', depth = 0;
  const lines = code.replace(/([{}])/g, '\n$1\n').split('\n').filter(Boolean);
  lines.forEach((line) => {
    line = line.trim();
    if (line === '}') depth = Math.max(0, depth - 1);
    formatted += '  '.repeat(depth) + line + '\n';
    if (line === '{') depth++;
  });
  return formatted.trim();
};

function sha256(ascii: string): string {
  function rightRotate(value: number, amount: number) {
    return (value >>> amount) | (value << (32 - amount));
  }
  const h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const k = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const wordsLength = ((ascii.length + 8) >> 6) + 1;
  const wordsArr = new Array(wordsLength * 16).fill(0);
  for (let i = 0; i < ascii.length; i++) {
    wordsArr[i >> 2] |= ascii.charCodeAt(i) << (24 - (i % 4) * 8);
  }
  wordsArr[ascii.length >> 2] |= 0x80 << (24 - (ascii.length % 4) * 8);
  wordsArr[wordsArr.length - 1] = ascii.length * 8;
  for (let i = 0; i < wordsArr.length; i += 16) {
    const w = new Array(64).fill(0);
    for (let t = 0; t < 16; t++) w[t] = wordsArr[i + t];
    for (let t = 16; t < 64; t++) {
      const s0 = rightRotate(w[t - 15], 7) ^ rightRotate(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = rightRotate(w[t - 2], 17) ^ rightRotate(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, hs] = h;
    for (let t = 0; t < 64; t++) {
      const s1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hs + s1 + ch + k[t] + w[t]) | 0;
      const s0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (s0 + maj) | 0;
      hs = g; g = f; f = e; e = (d + temp1) | 0;
      d = c; c = b; b = a; a = (temp1 + temp2) | 0;
    }
    h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
    h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + hs) | 0;
  }
  return h.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
}

function md5(string: string): string {
  function md5cycle(x: any, k: any) {
    let a = x[0], b = x[1], c = x[2], d = x[3];
    a = ff(a, b, c, d, k[0], 7, -680876936);
    d = ff(d, a, b, c, k[1], 12, -389564586);
    c = ff(c, d, a, b, k[2], 17, 606105819);
    b = ff(b, c, d, a, k[3], 22, -1044525330);
    a = ff(a, b, c, d, k[4], 7, -176418897);
    d = ff(d, a, b, c, k[5], 12, 1200080426);
    c = ff(c, d, a, b, k[6], 17, -1473231341);
    b = ff(b, c, d, a, k[7], 22, -45705983);
    a = ff(a, b, c, d, k[8], 7, 1770035416);
    d = ff(d, a, b, c, k[9], 12, -1958414417);
    c = ff(c, d, a, b, k[10], 17, -42063);
    b = ff(b, c, d, a, k[11], 22, -1990404162);
    a = ff(a, b, c, d, k[12], 7, 1804603682);
    d = ff(d, a, b, c, k[13], 12, -40341101);
    c = ff(c, d, a, b, k[14], 17, -1502002290);
    b = ff(b, c, d, a, k[15], 22, 1236535329);
    a = gg(a, b, c, d, k[1], 5, -165796510);
    d = gg(d, a, b, c, k[6], 9, -1069501632);
    c = gg(c, d, a, b, k[11], 14, 643717713);
    b = gg(b, c, d, a, k[0], 20, -373897302);
    a = gg(a, b, c, d, k[5], 5, -701558691);
    d = gg(d, a, b, c, k[10], 9, 38016083);
    c = gg(c, d, a, b, k[15], 14, -660478335);
    b = gg(b, c, d, a, k[4], 20, -405537848);
    a = gg(a, b, c, d, k[9], 5, 568446438);
    d = gg(d, a, b, c, k[14], 9, -1019803690);
    c = gg(c, d, a, b, k[3], 14, -187363961);
    b = gg(b, c, d, a, k[8], 20, 1163531501);
    a = gg(a, b, c, d, k[13], 5, -1444681467);
    d = gg(d, a, b, c, k[2], 9, -51403784);
    c = gg(c, d, a, b, k[7], 14, 1735328473);
    b = gg(b, c, d, a, k[12], 20, -1926607734);
    a = hh(a, b, c, d, k[5], 4, -378558);
    d = hh(d, a, b, c, k[8], 11, -2022574463);
    c = hh(c, d, a, b, k[11], 16, 1839030562);
    b = hh(b, c, d, a, k[14], 23, -35309556);
    a = hh(a, b, c, d, k[1], 4, -1530992060);
    d = hh(d, a, b, c, k[4], 11, 1272893353);
    c = hh(c, d, a, b, k[7], 16, -155497632);
    b = hh(b, c, d, a, k[10], 23, -1094730640);
    a = hh(a, b, c, d, k[13], 4, 681279174);
    d = hh(d, a, b, c, k[0], 11, -358537222);
    c = hh(c, d, a, b, k[3], 16, -722521979);
    b = hh(b, c, d, a, k[6], 23, 76029189);
    a = hh(a, b, c, d, k[9], 4, -640364487);
    d = hh(d, a, b, c, k[12], 11, -421815835);
    c = hh(c, d, a, b, k[15], 16, 530742520);
    b = hh(b, c, d, a, k[2], 23, -995338651);
    a = ii(a, b, c, d, k[0], 6, -198630844);
    d = ii(d, a, b, c, k[7], 10, 1126891415);
    c = ii(c, d, a, b, k[14], 15, -1416354905);
    b = ii(b, c, d, a, k[5], 21, -57434055);
    a = ii(a, b, c, d, k[12], 6, 1700485571);
    d = ii(d, a, b, c, k[3], 10, -1894986606);
    c = ii(c, d, a, b, k[10], 15, -1051523);
    b = ii(b, c, d, a, k[1], 21, -2054922799);
    a = ii(a, b, c, d, k[8], 6, 1873313359);
    d = ii(d, a, b, c, k[15], 10, -30611744);
    c = ii(c, d, a, b, k[6], 15, -1560198380);
    b = ii(b, c, d, a, k[13], 21, 1309151649);
    a = ii(a, b, c, d, k[4], 6, -145523070);
    d = ii(d, a, b, c, k[11], 10, -1120210379);
    c = ii(c, d, a, b, k[2], 15, 718787259);
    b = ii(b, c, d, a, k[9], 21, -343485551);
    x[0] = (x[0] + a) | 0; x[1] = (x[1] + b) | 0; x[2] = (x[2] + c) | 0; x[3] = (x[3] + d) | 0;
  }
  function cmn(q: any, a: any, b: any, x: any, s: any, t: any) {
    const r = (a + q + x + t) | 0;
    return ((r << s) | (r >>> (32 - s))) + b;
  }
  function ff(a: any, b: any, c: any, d: any, x: any, s: any, t: any) {
    return cmn((b & c) | (~b & d), a, b, x, s, t);
  }
  function gg(a: any, b: any, c: any, d: any, x: any, s: any, t: any) {
    return cmn((b & d) | (c & ~d), a, b, x, s, t);
  }
  function hh(a: any, b: any, c: any, d: any, x: any, s: any, t: any) {
    return cmn(b ^ c ^ d, a, b, x, s, t);
  }
  function ii(a: any, b: any, c: any, d: any, x: any, s: any, t: any) {
    return cmn(c ^ (b | ~d), a, b, x, s, t);
  }
  const words: number[] = [];
  for (let i = 0; i < string.length; i++) {
    words[i >> 2] |= string.charCodeAt(i) << ((i % 4) * 8);
  }
  words[string.length >> 2] |= 0x80 << ((string.length % 4) * 8);
  words[((string.length + 8) >> 6) * 16 + 14] = string.length * 8;
  const h = [1732584193, -271733879, -1732584194, 271733878];
  for (let i = 0; i < words.length; i += 16) {
    md5cycle(h, words.slice(i, i + 16));
  }
  return h.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
}

function runTransform(type: TransformType, input: string): string {
  try {
    switch (type) {
      case 'b64-enc':
        return btoa(unescape(encodeURIComponent(input)));
      case 'b64-dec':
        return decodeURIComponent(escape(atob(input)));
      case 'url-enc':
        return encodeURIComponent(input);
      case 'url-dec':
        return decodeURIComponent(input);
      case 'html-fmt':
        return beautifyHtml(input);
      case 'html-min':
        return minifyHtml(input);
      case 'css-fmt':
        return formatCss(input);
      case 'js-fmt':
        return input.replace(/([{}])/g, '\n$1\n').split('\n').map(l => l.trim()).filter(Boolean).join('\n');
      case 'json-fmt':
        return JSON.stringify(JSON.parse(input), null, 2);
      case 'sha256':
        return sha256(input);
      case 'md5':
        return md5(input);
      default:
        return input;
    }
  } catch (err: any) {
    return `[ERROR: ${err.message || 'Invalid input for this operation'}]`;
  }
}

export default function ToolChainPipeline() {
  const [input, setInput] = useState('');
  const [steps, setSteps] = useState<Step[]>([
    { id: '1', type: 'b64-enc' },
  ]);

  const outputs = useMemo(() => {
    let current = input;
    const nextOutputs: string[] = [];
    steps.forEach((step) => {
      current = runTransform(step.type, current);
      nextOutputs.push(current);
    });
    return nextOutputs;
  }, [input, steps]);

  const addStep = (type: TransformType) => {
    if (steps.length >= 5) return;
    setSteps([...steps, { id: Date.now().toString(), type }]);
  };

  const removeStep = (id: string) => {
    setSteps(steps.filter((s) => s.id !== id));
  };

  const finalOutput = outputs[outputs.length - 1] || '';

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-indigo-100 bg-linear-to-r from-indigo-50/50 to-violet-50/50 p-5 shadow-xs">
        <h2 className="text-sm font-black text-slate-800 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-indigo-650" />
          Multi-Step Transformer Pipeline
        </h2>
        <p className="text-xs text-slate-500 mt-1">Chain operations together sequentially. The output of each step becomes the input to the next.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* Left Workflow builder */}
        <div className="space-y-5">
          {/* Main Input */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <label className="tv-label">Initial Input Data</label>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type or paste initial string here..."
              rows={4}
              className="tv-input focus:border-indigo-500"
            />
          </div>

          {/* Steps list */}
          <div className="space-y-4">
            {steps.map((step, idx) => {
              const opt = TRANSFORM_OPTIONS.find((o) => o.value === step.type);
              const outputVal = outputs[idx] || '';
              return (
                <div key={step.id} className="relative">
                  {idx > 0 && (
                    <div className="flex justify-center my-2 text-indigo-400">
                      <ArrowDown className="h-5 w-5" />
                    </div>
                  )}
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-indigo-200 transition-all flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="h-5 w-5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-black flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <h4 className="text-xs font-black text-slate-800">{opt?.label}</h4>
                      </div>
                      <p className="text-[10px] text-slate-400">{opt?.desc}</p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {/* Step Output Preview */}
                      <div className="text-[10px] bg-slate-50 border border-slate-100 p-2 rounded-xl max-w-[200px] truncate font-mono text-slate-600">
                        {outputVal.startsWith('[ERROR') ? (
                          <span className="text-red-500 font-semibold">Error...</span>
                        ) : (
                          outputVal || '(empty)'
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeStep(step.id)}
                        className="tv-icon-btn hover:bg-rose-50 hover:text-rose-600"
                        title="Delete step"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Final Outcome */}
          {steps.length > 0 && (
            <div className="rounded-2xl border border-indigo-200 bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Final Pipeline Output</span>
                <CopyBtn value={finalOutput} />
              </div>
              <textarea
                value={finalOutput}
                readOnly
                placeholder="Final output will appear here..."
                rows={5}
                className="tv-input bg-slate-50/50 font-mono text-xs focus:ring-0 cursor-text"
              />
            </div>
          )}
        </div>

        {/* Right selector sidebar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 h-fit">
          <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">
            Add Pipeline Steps
          </h3>
          <div className="flex flex-col gap-2 max-h-[480px] overflow-y-auto pr-1">
            {TRANSFORM_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => addStep(opt.value)}
                disabled={steps.length >= 5}
                className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/30 hover:border-indigo-300 hover:bg-indigo-50/20 p-2.5 text-left transition-all disabled:opacity-50"
              >
                <Plus className="h-4 w-4 text-indigo-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-slate-800 leading-none">{opt.label}</h4>
                  <p className="text-[10px] text-slate-400 mt-1 leading-snug">{opt.desc}</p>
                </div>
              </button>
            ))}
          </div>
          {steps.length >= 5 && (
            <p className="text-[10px] text-amber-600 font-semibold text-center mt-2">Pipeline capped at maximum 5 steps.</p>
          )}
        </div>
      </div>
    </div>
  );
}
