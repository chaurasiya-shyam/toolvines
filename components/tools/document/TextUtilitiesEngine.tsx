'use client';

/* eslint-disable react-hooks/set-state-in-effect */

import { useMemo, useState, useEffect } from 'react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import type { ToolRendererProps } from '@/components/tools/registry-types';
import { Download } from 'lucide-react';
import { SimpleLruCache } from '@/lib/computationCache';
import { sanitizeHtml } from '@/lib/sanitize-client';

const diffCache = new SimpleLruCache<{ text: string; type: 'add' | 'remove' | 'same' }[]>(30);
const sortCache = new SimpleLruCache<string>(30);
const densityCache = new SimpleLruCache<{ word: string; count: number; percent: string }[]>(30);

type TextTab =
  | 'case-converter' | 'remove-duplicate-lines' | 'text-sorter' | 'text-reverser' | 'slug-generator'
  | 'character-counter' | 'line-counter' | 'reading-time-calculator' | 'keyword-density-checker' | 'text-diff-checker'
  | 'find-replace-tool' | 'regex-tester' | 'regex-generator' | 'markdown-editor' | 'markdown-to-html'
  | 'html-to-markdown' | 'remove-extra-spaces' | 'remove-empty-lines' | 'random-text-generator' | 'lorem-ipsum-generator';

// Text processors helper functions
const convertCase = (text: string, mode: 'upper' | 'lower' | 'title' | 'sentence' | 'camel' | 'snake' | 'hindi') => {
  if (mode === 'upper') return text.toUpperCase();
  if (mode === 'lower') return text.toLowerCase();
  if (mode === 'title') {
    return text.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.substr(1).toLowerCase());
  }
  if (mode === 'sentence') {
    return text.toLowerCase().replace(/(^\s*|[.!?]\s+)([a-z])/g, (m) => m.toUpperCase());
  }
  if (mode === 'camel') {
    return text.toLowerCase().replace(/[^a-zA-Z0-9]+(.)/g, (m, chr) => chr.toUpperCase());
  }
  if (mode === 'snake') {
    return text.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
  }
  return text;
};

const removeDuplicates = (text: string) => {
  const lines = text.split('\n');
  const unique = [...new Set(lines)];
  return unique.join('\n');
};

const sortLines = (text: string, dir: 'asc' | 'desc', type: 'alpha' | 'numeric' | 'length') => {
  const cacheKey = `${text}:::${dir}:::${type}`;
  const cached = sortCache.get(cacheKey);
  if (cached) return cached;

  const lines = text.split('\n');
  lines.sort((a, b) => {
    let comparison = 0;
    if (type === 'numeric') {
      const numA = parseFloat(a) || 0;
      const numB = parseFloat(b) || 0;
      comparison = numA - numB;
    } else if (type === 'length') {
      comparison = a.length - b.length;
    } else {
      comparison = a.localeCompare(b);
    }
    return dir === 'asc' ? comparison : -comparison;
  });
  const result = lines.join('\n');
  sortCache.set(cacheKey, result);
  return result;
};

const reverseText = (text: string) => {
  return text.split('').reverse().join('');
};

const generateSlug = (text: string) => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// Markdown Parser
const parseMarkdown = (md: string) => {
  let html = md
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  
  // Headings
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');
  
  // Bold & Italic
  html = html.replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>');
  html = html.replace(/\*(.*)\*/gim, '<em>$1</em>');
  
  // Lists
  html = html.replace(/^\s*-\s+(.*$)/gim, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>)/gim, '<ul>$1</ul>');
  
  // Code blocks
  html = html.replace(/`(.*?)`/gim, '<code>$1</code>');
  
  // Paragraphs
  html = html.replace(/\r?\n\r?\n/g, '</p><p>');
  return `<p>${html}</p>`;
};

const parseHtmlToMarkdown = (html: string) => {
  let md = html;
  md = md.replace(/<h1>(.*?)<\/h1>/gim, '# $1\n');
  md = md.replace(/<h2>(.*?)<\/h2>/gim, '## $1\n');
  md = md.replace(/<h3>(.*?)<\/h3>/gim, '### $1\n');
  md = md.replace(/<strong>(.*?)<\/strong>/gim, '**$1**');
  md = md.replace(/<em>(.*?)<\/em>/gim, '*$1*');
  md = md.replace(/<li>(.*?)<\/li>/gim, '- $1');
  md = md.replace(/<p>(.*?)<\/p>/gim, '$1\n\n');
  md = md.replace(/<br\s*\/?>/gim, '\n');
  return md.replace(/<[^>]*>/g, ''); // strip remaining tags
};

export default function TextUtilitiesEngine({ tool }: ToolRendererProps) {
  const [activeTab, setActiveTab] = useState<TextTab>(() => {
    if (!tool?.id) return 'case-converter';
    return tool.id as TextTab;
  });

  const defaultExamples = useMemo(() => ({
    'case-converter': 'Hello World! Translate this text into different casing standards.',
    'remove-duplicate-lines': 'apple\nbanana\napple\norange\nbanana',
    'text-sorter': 'banana\norange\napple\npear',
    'text-reverser': 'Hello World!',
    'slug-generator': 'How to Build an Awesome Website 2026!',
    'character-counter': 'Hello World! This is some sample text to count words and characters.',
    'line-counter': 'Line One\nLine Two\n\nLine Four\nLine Five',
    'reading-time-calculator': 'This is a short paragraph. A normal human reads about 200 to 250 words per minute. This tool calculates reading and speaking times based on word count.',
    'keyword-density-checker': 'casing standards Hello World! Translate this text into different casing standards.',
    'text-diff-checker': 'Hello World! This is some sample text for processing.\nThis is a duplicate line.',
    'find-replace-tool': 'The quick brown fox jumps over the lazy dog.',
    'regex-tester': 'Contact us at contact@example.com or support@company.org',
    'regex-generator': '',
    'markdown-editor': '# Heading 1\nThis is some **bold** and *italic* text.\n- List item 1\n- List item 2',
    'markdown-to-html': '# Heading 1\nThis is some **bold** and *italic* text.',
    'html-to-markdown': '<h1>Heading 1</h1><p>This is some <strong>bold</strong> and <em>italic</em> text.</p>',
    'remove-extra-spaces': 'This   is    a   text    with    too    many    spaces.',
    'remove-empty-lines': 'Line 1\n\nLine 2\n\n\nLine 3',
    'random-text-generator': '',
    'lorem-ipsum-generator': '',
  }), []);

  const [inputText, setInputText] = useState<string>('');
  const [inputTextB, setInputTextB] = useState<string>(''); // For diff checking
  const [caseType, setCaseType] = useState<'upper' | 'lower' | 'title' | 'sentence' | 'camel' | 'snake' | 'hindi'>('upper');
  const [hindiText, setHindiText] = useState('');
  const [isTranslatingHindi, setIsTranslatingHindi] = useState(false);

  useEffect(() => {
    if (activeTab !== 'case-converter' || caseType !== 'hindi' || !inputText) {
      return;
    }

    let active = true;
    const translateToHindi = async () => {
      setIsTranslatingHindi(true);
      try {
        const { callOpenAi } = await import('@/lib/ai-service');
        const prompt = `Translate the following text to Hindi. If it contains names or phonetic sounds, transliterate them appropriately (e.g., "Rajesh" becomes "राजेश"). Make it sound natural.
CRITICAL: Return ONLY the translated/transliterated Hindi text. No notes, no explanation, no English quotes.
Text: "${inputText}"`;
        const translation = await callOpenAi({
          systemPrompt: 'You are a professional Hindi translator and transliterator. Respond with the translated text only.',
          userPrompt: prompt,
          tool: 'case-converter'
        });
        if (active) {
          setHindiText(translation || '');
        }
      } catch (err) {
        // Fallback to Google Transliteration if AI fails / is unconfigured
        try {
          const response = await fetch(
            `https://inputtools.google.com/request?text=${encodeURIComponent(inputText)}&itc=hi-t-i0-und&num=1&cp=0&cs=1&ie=utf-8&oe=utf-8&app=demopage`
          );
          if (response.ok) {
            const data = await response.json();
            if (data[0] === 'SUCCESS') {
              const words = data[1].map((item: any) => item[1][0]);
              if (active) {
                setHindiText(words.join(' '));
              }
              return;
            }
          }
        } catch {}
        if (active) {
          setHindiText('Translation failed. Please check your API keys or network connection.');
        }
      } finally {
        if (active) {
          setIsTranslatingHindi(false);
        }
      }
    };

    translateToHindi();

    return () => {
      active = false;
    };
  }, [activeTab, caseType, inputText]);

  const handleDownload = () => {
    if (!outputText) return;
    
    let extension = 'txt';
    let mimeType = 'text/plain';
    
    switch (activeTab) {
      case 'markdown-editor':
      case 'markdown-to-html':
        extension = 'html';
        mimeType = 'text/html';
        break;
      case 'html-to-markdown':
        extension = 'md';
        mimeType = 'text/markdown';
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
  
  // Sorter options
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [sortType, setSortType] = useState<'alpha' | 'numeric' | 'length'>('alpha');

  // Find & Replace options
  const [findText, setFindText] = useState<string>('duplicate');
  const [replaceText, setReplaceText] = useState<string>('repeated');
  const [matchCase, setMatchCase] = useState<boolean>(false);
  const [useRegex, setUseRegex] = useState<boolean>(false);

  // Regex Tester options
  const [regexPattern, setRegexPattern] = useState<string>('[a-zA-Z]+');
  const [regexFlags, setRegexFlags] = useState<string>('g');

  // Regex Generator options
  const [regexPatternType, setRegexPatternType] = useState<'email' | 'url' | 'phone' | 'number' | 'date'>('email');

  // Random generator options
  const [genLength, setGenLength] = useState<number>(100);
  const [genType, setGenType] = useState<'chars' | 'words' | 'paragraphs'>('words');
  const [randomTextOutput, setRandomTextOutput] = useState('');
  const [loremIpsumOutput, setLoremIpsumOutput] = useState('');

  useEffect(() => {
    if (activeTab === 'random-text-generator') {
      const pool = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ';
      let out = '';
      for (let i = 0; i < genLength; i++) {
        out += pool.charAt(Math.floor(Math.random() * pool.length));
      }
      const timer = setTimeout(() => {
        setRandomTextOutput(out);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [activeTab, genLength]);

  useEffect(() => {
    if (activeTab === 'lorem-ipsum-generator') {
      const lorem = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua';
      const wordsArr = lorem.split(' ');
      let loremOut = '';
      for (let i = 0; i < genLength; i++) {
        loremOut += wordsArr[i % wordsArr.length] + ' ';
      }
      const timer = setTimeout(() => {
        setLoremIpsumOutput(loremOut.trim() + '.');
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [activeTab, genLength]);

  const densityAnalysis = useMemo(() => {
    const cacheKey = inputText;
    const cached = densityCache.get(cacheKey);
    if (cached) return cached;

    const cleanText = inputText.toLowerCase().replace(/[^\w\s]/g, ' ');
    const words = cleanText.split(/\s+/).filter(Boolean);
    const countMap: Record<string, number> = {};
    words.forEach(w => {
      countMap[w] = (countMap[w] ?? 0) + 1;
    });
    const result = Object.entries(countMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([word, count]) => ({
        word,
        count,
        percent: ((count / words.length) * 100).toFixed(1)
      }));

    densityCache.set(cacheKey, result);
    return result;
  }, [inputText]);

  const diffResult = useMemo(() => {
    const cacheKey = `${inputText}:::${inputTextB}`;
    const cached = diffCache.get(cacheKey);
    if (cached) return cached;

    const wordsA = inputText.split(/\s+/);
    const wordsB = inputTextB.split(/\s+/);
    const output: { text: string; type: 'add' | 'remove' | 'same' }[] = [];
    
    const setA = new Set(wordsA);
    const setB = new Set(wordsB);

    wordsA.forEach(w => {
      if (setB.has(w)) {
        output.push({ text: w + ' ', type: 'same' });
      } else {
        output.push({ text: w + ' ', type: 'remove' });
      }
    });

    wordsB.forEach(w => {
      if (!setA.has(w)) {
        output.push({ text: w + ' ', type: 'add' });
      }
    });

    diffCache.set(cacheKey, output);
    return output;
  }, [inputText, inputTextB]);

  const outputText = useMemo(() => {
    switch (activeTab) {
      case 'case-converter':
        if (caseType === 'hindi') {
          return isTranslatingHindi ? 'Translating / Converting to Hindi...' : hindiText;
        }
        return convertCase(inputText, caseType);
      case 'remove-duplicate-lines':
        return removeDuplicates(inputText);
      case 'text-sorter':
        return sortLines(inputText, sortDirection, sortType);
      case 'text-reverser':
        return reverseText(inputText);
      case 'slug-generator':
        return generateSlug(inputText);
      case 'character-counter':
        return `Characters (with spaces): ${inputText.length}\nCharacters (no spaces): ${inputText.replace(/\s/g, '').length}`;
      case 'line-counter':
        return `Total Lines: ${inputText.split('\n').length}\nEmpty Lines: ${inputText.split('\n').filter(l => !l.trim()).length}`;
      case 'reading-time-calculator':
        const wCount = inputText.split(/\s+/).filter(Boolean).length;
        const readTime = Math.ceil(wCount / 200);
        const speakTime = Math.ceil(wCount / 130);
        return `Word Count: ${wCount}\nSilent Reading Time: ~${readTime} min\nSpeaking Time (Speeches): ~${speakTime} min`;
      case 'keyword-density-checker':
        return densityAnalysis.map(d => `${d.word}: ${d.count} times (${d.percent}%)`).join('\n');
      case 'find-replace-tool':
        const flags = matchCase ? 'g' : 'gi';
        if (useRegex) {
          try {
            const rx = new RegExp(findText, flags);
            return inputText.replace(rx, replaceText);
          } catch (e) {
            return 'Invalid Regex Pattern';
          }
        }
        const escFind = findText.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
        return inputText.replace(new RegExp(escFind, flags), replaceText);
      case 'regex-tester':
        try {
          const rx = new RegExp(regexPattern, regexFlags);
          const matches = [...inputText.matchAll(rx)];
          if (matches.length === 0) return 'No matches found.';
          return matches.map((m, i) => `Match ${i + 1}: "${m[0]}" at index ${m.index}`).join('\n');
        } catch (e) {
          return 'Invalid Regular Expression';
        }
      case 'regex-generator':
        if (regexPatternType === 'email') return `/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$/`;
        if (regexPatternType === 'url') return `/^(https?:\\/\\/)?([a-z0-9]+([\\-\\.]{1}[a-z0-9]+)*)\\.[a-z]{2,5}(:[0-9]{1,5})?(\\/.*)?$/i`;
        if (regexPatternType === 'phone') return `/^\\+?[1-9]\\d{1,14}$/`;
        if (regexPatternType === 'number') return `/^[-+]?\\d*\\.?\\d+$/`;
        if (regexPatternType === 'date') return `/^\\d{4}-\\d{2}-\\d{2}$/`;
        return '';
      case 'markdown-editor':
      case 'markdown-to-html':
        return parseMarkdown(inputText);
      case 'html-to-markdown':
        return parseHtmlToMarkdown(inputText);
      case 'remove-extra-spaces':
        return inputText.replace(/[ \t]+/g, ' ').replace(/^\s+|\s+$/gm, '');
      case 'remove-empty-lines':
        return inputText.split('\n').filter(l => l.trim()).join('\n');
      case 'random-text-generator':
        return randomTextOutput;
      case 'lorem-ipsum-generator':
        return loremIpsumOutput;
      default:
        return inputText;
    }
  }, [activeTab, inputText, caseType, sortDirection, sortType, findText, replaceText, matchCase, useRegex, regexPattern, regexFlags, regexPatternType, densityAnalysis, randomTextOutput, loremIpsumOutput]);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Inputs Panel */}
        <div className="relative overflow-hidden lg:col-span-6 space-y-6 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-6 shadow-md">
          {/* Top-Right Soft Radial Ambient Light Spotlight */}
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-gradient-to-br from-indigo-500/20 via-purple-500/20 to-cyan-400/20 blur-3xl" />

          <div className="relative z-10 space-y-5">
            <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider border-b border-slate-100 dark:border-slate-800/80 pb-3">
              Source Text
            </h3>

            <div className="space-y-4">
              {activeTab !== 'regex-generator' && activeTab !== 'random-text-generator' && activeTab !== 'lorem-ipsum-generator' && (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-black uppercase text-slate-700 dark:text-slate-300" htmlFor="text-input-field">
                      Input Text
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const example = defaultExamples[activeTab];
                          if (example) setInputText(example);
                          if (activeTab === 'text-diff-checker') setInputTextB('Hello World! This is some changed sample text.');
                        }}
                        className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                      >
                        💡 Use Example
                      </button>
                      {inputText && (
                        <button
                          type="button"
                          onClick={() => {
                            setInputText('');
                            if (activeTab === 'text-diff-checker') setInputTextB('');
                          }}
                          className="text-[11px] font-semibold text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                  <textarea
                    id="text-input-field"
                    rows={8}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Type or paste text here..."
                    className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 p-3 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 transition-all"
                  />
                </div>
              )}

              {activeTab === 'text-diff-checker' && (
                <div>
                  <label className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 block mb-1.5" htmlFor="text-input-b-field">Comparison Text (New version)</label>
                  <textarea
                    id="text-input-b-field"
                    rows={8}
                    value={inputTextB}
                    onChange={(e) => setInputTextB(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/80 p-3 text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 transition-all"
                  />
                </div>
              )}

              {/* Case Converter Specific */}
              {activeTab === 'case-converter' && (
                <div>
                  <label className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 block mb-1.5" htmlFor="case-select">Casing Mode</label>
                  <select
                    id="case-select"
                    value={caseType}
                    onChange={(e) => setCaseType(e.target.value as any)}
                    className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    <option value="upper">UPPERCASE</option>
                    <option value="lower">lowercase</option>
                    <option value="title">Title Case</option>
                    <option value="sentence">Sentence case</option>
                    <option value="camel">camelCase</option>
                    <option value="snake">snake_case</option>
                    <option value="hindi">Hindi / हिंदी</option>
                  </select>
                </div>
              )}

              {/* Text Sorter Specific */}
              {activeTab === 'text-sorter' && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 block mb-1.5" htmlFor="sort-direction-select">Direction</label>
                    <select
                      id="sort-direction-select"
                      value={sortDirection}
                      onChange={(e) => setSortDirection(e.target.value as any)}
                      className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-bold text-slate-800 dark:text-slate-200"
                    >
                      <option value="asc">A - Z</option>
                      <option value="desc">Z - A</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 block mb-1.5" htmlFor="sort-type-select">Type</label>
                    <select
                      id="sort-type-select"
                      value={sortType}
                      onChange={(e) => setSortType(e.target.value as any)}
                      className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-bold text-slate-800 dark:text-slate-200"
                    >
                      <option value="alpha">Alphabetical</option>
                      <option value="numeric">Numeric</option>
                      <option value="length">Line Length</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Find and Replace Specific */}
              {activeTab === 'find-replace-tool' && (
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 block mb-1.5" htmlFor="find-text-input">Find Text</label>
                    <input
                      id="find-text-input"
                      type="text"
                      value={findText}
                      onChange={(e) => setFindText(e.target.value)}
                      className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-bold text-slate-800 dark:text-slate-200"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 block mb-1.5" htmlFor="replace-text-input">Replace With</label>
                    <input
                      id="replace-text-input"
                      type="text"
                      value={replaceText}
                      onChange={(e) => setReplaceText(e.target.value)}
                      className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-bold text-slate-800 dark:text-slate-200"
                    />
                  </div>
                  <div className="flex gap-4 pt-1">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={matchCase}
                        onChange={(e) => setMatchCase(e.target.checked)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      Match Case
                    </label>
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useRegex}
                        onChange={(e) => setUseRegex(e.target.checked)}
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      Use Regex
                    </label>
                  </div>
                </div>
              )}

              {/* Regex Tester Specific */}
              {activeTab === 'regex-tester' && (
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 block mb-1.5" htmlFor="regex-pattern-input">Regex Pattern</label>
                    <input
                      id="regex-pattern-input"
                      type="text"
                      value={regexPattern}
                      onChange={(e) => setRegexPattern(e.target.value)}
                      className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-mono text-slate-800 dark:text-slate-200"
                      placeholder="e.g. \b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 block mb-1.5" htmlFor="regex-flags-input">Flags</label>
                    <input
                      id="regex-flags-input"
                      type="text"
                      value={regexFlags}
                      onChange={(e) => setRegexFlags(e.target.value)}
                      className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-mono text-slate-800 dark:text-slate-200"
                      placeholder="g, i, m"
                    />
                  </div>
                </div>
              )}

              {/* Regex Generator Specific */}
              {activeTab === 'regex-generator' && (
                <div>
                  <label className="text-xs font-black uppercase text-slate-700 dark:text-slate-300 block mb-1.5" htmlFor="regex-type-select">Select Common Pattern</label>
                  <select
                    id="regex-type-select"
                    value={regexPatternType}
                    onChange={(e) => setRegexPatternType(e.target.value as any)}
                    className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    <option value="email">Email Address</option>
                    <option value="url">URL Format</option>
                    <option value="phone">Phone Number</option>
                    <option value="number">Digits / Decimals</option>
                    <option value="date">ISO Date (YYYY-MM-DD)</option>
                  </select>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Output Panel */}
        <div className="relative overflow-hidden lg:col-span-6 rounded-3xl border border-slate-200/90 dark:border-slate-800/80 backdrop-blur-xl bg-white/80 dark:bg-slate-900/70 p-6 shadow-md flex flex-col justify-between">
          {/* Top-Right Soft Radial Ambient Light Spotlight */}
          <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-gradient-to-br from-purple-500/20 via-cyan-500/20 to-indigo-400/20 blur-3xl" />

          <div className="relative z-10 flex flex-col h-full justify-between space-y-4">
            <div>
              <span className="text-[11px] font-black text-indigo-600 dark:text-indigo-400 uppercase tracking-widest block font-sans">
                Output
              </span>

              {/* Specific rendering for diff checker */}
              {activeTab === 'text-diff-checker' ? (
                <div className="mt-3 bg-white/90 dark:bg-slate-950/70 p-3.5 border border-slate-200 dark:border-slate-700 rounded-2xl max-h-[300px] overflow-y-auto text-xs font-mono leading-relaxed">
                  {diffResult.map((d, i) => (
                    <span
                      key={i}
                      className={
                        d.type === 'add'
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 font-bold px-1 py-0.5 rounded'
                          : d.type === 'remove'
                          ? 'bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 line-through px-1 py-0.5 rounded'
                          : ''
                      }
                    >
                      {d.text}
                    </span>
                  ))}
                </div>
              ) : activeTab === 'markdown-editor' || activeTab === 'markdown-to-html' ? (
                <div
                  className="mt-3 bg-white/90 dark:bg-slate-950/70 p-4 border border-slate-200 dark:border-slate-700 rounded-2xl prose prose-sm max-h-[300px] overflow-y-auto dark:prose-invert"
                  dangerouslySetInnerHTML={{ __html: sanitizeHtml(outputText) }}
                />
              ) : (
                <textarea
                  aria-label="Output text"
                  readOnly
                  rows={8}
                  value={outputText}
                  className="w-full mt-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-950/60 p-3.5 font-mono text-xs text-slate-900 dark:text-slate-100 cursor-default focus:outline-none"
                />
              )}
            </div>

            <div className="mt-5 flex justify-end gap-3 border-t border-slate-100 dark:border-slate-800/80 pt-4">
              {!['regex-generator', 'random-text-generator', 'lorem-ipsum-generator'].includes(activeTab) && (
                <button
                  type="button"
                  onClick={handleDownload}
                  className="py-2 px-4 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-extrabold shadow-2xs transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-slate-500" />
                  Download .txt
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
