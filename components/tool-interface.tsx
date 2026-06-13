'use client';

import NextImage from 'next/image';
import { useMemo, useState } from 'react';
import type { ChangeEvent } from 'react';
import type { Tool } from '@/lib/mock-data';

function createDownloadLink(filename: string, content: BlobPart, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function ImageToolInterface({ tool }: { tool: Tool }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');
  const [outputPreview, setOutputPreview] = useState<string>('');
  const [width, setWidth] = useState<number>(1200);
  const [height, setHeight] = useState<number>(800);
  const [originalWidth, setOriginalWidth] = useState<number>(1200);
  const [originalHeight, setOriginalHeight] = useState<number>(800);
  const [quality, setQuality] = useState<number>(82);
  const [lockAspectRatio, setLockAspectRatio] = useState(true);

  const hasResult = Boolean(outputPreview);
  const ratio = originalWidth / Math.max(originalHeight, 1);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) {
      return;
    }

    const fileReader = new FileReader();
    fileReader.onload = () => {
      const imageSrc = fileReader.result as string;
      const imageElement = new Image();

      imageElement.onload = () => {
        setOriginalWidth(imageElement.width);
        setOriginalHeight(imageElement.height);
        setWidth(imageElement.width);
        setHeight(imageElement.height);
      };

      imageElement.src = imageSrc;
      setFile(selectedFile);
      setPreview(imageSrc);
      setOutputPreview('');
    };

    fileReader.readAsDataURL(selectedFile);
  }

  function handleWidthChange(nextWidth: number) {
    setWidth(nextWidth);

    if (lockAspectRatio) {
      setHeight(Math.max(1, Math.round(nextWidth / ratio)));
    }
  }

  function handleHeightChange(nextHeight: number) {
    setHeight(nextHeight);

    if (lockAspectRatio) {
      setWidth(Math.max(1, Math.round(nextHeight * ratio)));
    }
  }

  function processImage() {
    if (!preview || !file) {
      return;
    }

    const imageElement = new Image();
    imageElement.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, width);
      canvas.height = Math.max(1, height);

      const context = canvas.getContext('2d');
      if (!context) {
        return;
      }

      context.drawImage(imageElement, 0, 0, canvas.width, canvas.height);

      const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const dataUrl = canvas.toDataURL(mimeType, quality / 100);
      setOutputPreview(dataUrl);
    };
    imageElement.src = preview;
  }

  function downloadImage() {
    if (!outputPreview || !file) {
      return;
    }

    const link = document.createElement('a');
    link.href = outputPreview;
    const extension = file.type === 'image/png' ? 'png' : 'jpg';
    link.download = `${tool.id}-${Date.now()}.${extension}`;
    link.click();
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_0.95fr]">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <label className="mb-3 block text-sm font-semibold text-slate-700">Upload image</label>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={handleFileChange}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
        />

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">Width</label>
            <input
              type="number"
              min={1}
              value={width}
              onChange={(event) => handleWidthChange(Number(event.target.value))}
              className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">Height</label>
            <input
              type="number"
              min={1}
              value={height}
              onChange={(event) => handleHeightChange(Number(event.target.value))}
              className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <label className="text-sm font-medium text-slate-700">Lock aspect ratio</label>
          <input
            type="checkbox"
            checked={lockAspectRatio}
            onChange={(event) => setLockAspectRatio(event.target.checked)}
            className="h-4 w-4 accent-indigo-600"
          />
        </div>

        <div className="mt-4">
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Quality {quality}%
          </label>
          <input
            type="range"
            min={40}
            max={100}
            value={quality}
            onChange={(event) => setQuality(Number(event.target.value))}
            className="w-full"
          />
        </div>

        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={processImage}
            className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            {tool.id === 'image-compressor' ? 'Compress Image' : 'Resize Image'}
          </button>
          <button
            type="button"
            disabled={!hasResult}
            onClick={downloadImage}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Download
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-3 text-sm font-semibold text-slate-700">Preview</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Original</p>
            {preview ? (
              <div className="relative h-52 w-full">
                <NextImage src={preview} alt="Original upload" fill unoptimized className="rounded-lg object-contain" />
              </div>
            ) : (
              <div className="flex h-52 items-center justify-center rounded-lg bg-white text-sm text-slate-500">Upload an image to begin</div>
            )}
          </div>
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Output</p>
            {outputPreview ? (
              <div className="relative h-52 w-full">
                <NextImage src={outputPreview} alt="Resized output" fill unoptimized className="rounded-lg object-contain" />
              </div>
            ) : (
              <div className="flex h-52 items-center justify-center rounded-lg bg-white text-sm text-slate-500">Run tool to preview output</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function PdfToolInterface({ tool }: { tool: Tool }) {
  const [files, setFiles] = useState<File[]>([]);
  const [pageRange, setPageRange] = useState('1-3');
  const [outputName, setOutputName] = useState(`${tool.id}-output.pdf`);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = event.target.files ? Array.from(event.target.files) : [];
    setFiles(selectedFiles);
  }

  function downloadPlan() {
    const summary = [
      `Tool: ${tool.name}`,
      `Files: ${files.map((file) => file.name).join(', ') || 'none'}`,
      `Page range: ${pageRange}`,
      `Output: ${outputName}`,
      'Status: Ready for processing',
    ].join('\n');

    createDownloadLink('pdf-workflow-plan.txt', summary, 'text/plain');
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_0.95fr]">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <label className="mb-2 block text-sm font-semibold text-slate-700">Upload PDF files</label>
        <input
          type="file"
          multiple
          accept="application/pdf"
          onChange={handleFileChange}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
        />

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">Page range</label>
            <input
              type="text"
              value={pageRange}
              onChange={(event) => setPageRange(event.target.value)}
              className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm"
              placeholder="1-3, 6"
            />
          </div>
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">Output name</label>
            <input
              type="text"
              value={outputName}
              onChange={(event) => setOutputName(event.target.value)}
              className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={downloadPlan}
          className="mt-5 inline-flex items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Prepare PDF Workflow
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-3 text-sm font-semibold text-slate-700">Selected files</p>
        <ul className="space-y-2 text-sm text-slate-600">
          {files.length > 0 ? (
            files.map((file) => (
              <li key={file.name} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                {file.name}
              </li>
            ))
          ) : (
            <li className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center text-slate-500">
              No files selected
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}

function DocumentToolInterface({ tool }: { tool: Tool }) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');

  const stats = useMemo(() => {
    const trimmed = input.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const chars = input.length;
    const sentences = trimmed ? trimmed.split(/[.!?]+/).filter(Boolean).length : 0;

    return { words, chars, sentences };
  }, [input]);

  function cleanText() {
    const cleaned = input
      .replace(/\r\n/g, '\n')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    setOutput(cleaned);
  }

  function copyOutput() {
    if (!output) {
      return;
    }

    navigator.clipboard.writeText(output);
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_0.95fr]">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <label className="mb-2 block text-sm font-semibold text-slate-700">Input text</label>
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          rows={11}
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6"
          placeholder="Paste document text here"
        />

        {tool.id === 'doc-text-cleaner' ? (
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={cleanText}
              className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Clean Text
            </button>
            <button
              type="button"
              onClick={copyOutput}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:border-indigo-200 hover:text-indigo-700"
            >
              Copy Output
            </button>
          </div>
        ) : null}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        {tool.id === 'doc-text-cleaner' ? (
          <>
            <p className="mb-2 text-sm font-semibold text-slate-700">Output</p>
            <textarea
              value={output}
              onChange={(event) => setOutput(event.target.value)}
              rows={11}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6"
              placeholder="Cleaned text appears here"
            />
          </>
        ) : (
          <div className="space-y-3">
            <p className="text-sm font-semibold text-slate-700">Live stats</p>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
              <p>Words: {stats.words}</p>
              <p>Characters: {stats.chars}</p>
              <p>Sentences: {stats.sentences}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function AiToolInterface({ tool }: { tool: Tool }) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [tone, setTone] = useState('concise');

  function summarizeText(text: string) {
    const sentences = text.split(/[.!?]+/).map((item) => item.trim()).filter(Boolean);
    return sentences.slice(0, 3).join('. ') + (sentences.length > 0 ? '.' : '');
  }

  function rewriteText(text: string) {
    const collapsed = text.replace(/\s+/g, ' ').trim();
    if (!collapsed) {
      return '';
    }

    if (tone === 'professional') {
      return `Professional tone:\n${collapsed}`;
    }

    if (tone === 'friendly') {
      return `Friendly tone:\n${collapsed}`;
    }

    return `Concise tone:\n${collapsed}`;
  }

  function runAiTool() {
    if (!input.trim()) {
      return;
    }

    if (tool.id === 'ai-text-summarizer') {
      setOutput(summarizeText(input));
      return;
    }

    setOutput(rewriteText(input));
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_0.95fr]">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <label className="mb-2 block text-sm font-semibold text-slate-700">Input text</label>
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          rows={10}
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6"
          placeholder="Paste content to transform"
        />

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Output tone</label>
          {['concise', 'professional', 'friendly'].map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setTone(option)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold capitalize ${
                tone === option
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              {option}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={runAiTool}
          className="mt-4 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Generate Output
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-2 text-sm font-semibold text-slate-700">Output</p>
        <textarea
          value={output}
          readOnly
          rows={10}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6"
          placeholder="Generated output appears here"
        />
      </div>
    </div>
  );
}

function CalculatorToolInterface({ tool }: { tool: Tool }) {
  const [dob, setDob] = useState('');
  const [targetDate, setTargetDate] = useState(new Date().toISOString().slice(0, 10));
  const [heightCm, setHeightCm] = useState(170);
  const [weightKg, setWeightKg] = useState(65);

  const ageResult = useMemo(() => {
    if (!dob || tool.id !== 'age-calculator') {
      return '';
    }

    const start = new Date(dob);
    const end = new Date(targetDate);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
      return 'Please use a valid date range.';
    }

    let years = end.getFullYear() - start.getFullYear();
    let months = end.getMonth() - start.getMonth();
    let days = end.getDate() - start.getDate();

    if (days < 0) {
      months -= 1;
      days += new Date(end.getFullYear(), end.getMonth(), 0).getDate();
    }

    if (months < 0) {
      years -= 1;
      months += 12;
    }

    return `${years} years, ${months} months, ${days} days`;
  }, [dob, targetDate, tool.id]);

  const bmiResult = useMemo(() => {
    if (tool.id !== 'bmi-calculator') {
      return null;
    }

    const heightMeters = heightCm / 100;
    const bmi = weightKg / (heightMeters * heightMeters);

    if (!Number.isFinite(bmi)) {
      return null;
    }

    const rounded = bmi.toFixed(1);

    let category = 'Underweight';
    if (bmi >= 18.5 && bmi < 25) {
      category = 'Normal';
    } else if (bmi >= 25 && bmi < 30) {
      category = 'Overweight';
    } else if (bmi >= 30) {
      category = 'Obese';
    }

    return { value: rounded, category };
  }, [heightCm, weightKg, tool.id]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      {tool.id === 'age-calculator' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">Date of birth</label>
            <input
              type="date"
              value={dob}
              onChange={(event) => setDob(event.target.value)}
              className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">Calculate on date</label>
            <input
              type="date"
              value={targetDate}
              onChange={(event) => setTargetDate(event.target.value)}
              className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>
          <div className="sm:col-span-2 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">Result</p>
            <p className="mt-1 text-lg font-semibold text-slate-900">{ageResult || 'Enter DOB to calculate age.'}</p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">Height (cm)</label>
            <input
              type="number"
              min={50}
              value={heightCm}
              onChange={(event) => setHeightCm(Number(event.target.value))}
              className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">Weight (kg)</label>
            <input
              type="number"
              min={20}
              value={weightKg}
              onChange={(event) => setWeightKg(Number(event.target.value))}
              className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>
          <div className="sm:col-span-2 rounded-xl border border-cyan-100 bg-cyan-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-cyan-700">Result</p>
            <p className="mt-1 text-lg font-semibold text-slate-900">
              {bmiResult ? `BMI ${bmiResult.value} (${bmiResult.category})` : 'Update values to calculate BMI.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function UtilityToolInterface({ tool }: { tool: Tool }) {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');

  function runUtility() {
    if (!input.trim()) {
      setOutput('');
      return;
    }

    if (tool.id === 'json-formatter') {
      try {
        const parsed = JSON.parse(input);
        setOutput(JSON.stringify(parsed, null, 2));
      } catch {
        setOutput('Invalid JSON. Please check input syntax.');
      }
      return;
    }

    try {
      const decoded = decodeURIComponent(input);
      if (decoded !== input) {
        setOutput(decoded);
        return;
      }
      setOutput(encodeURIComponent(input));
    } catch {
      setOutput(encodeURIComponent(input));
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_0.95fr]">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <label className="mb-2 block text-sm font-semibold text-slate-700">Input</label>
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          rows={10}
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm leading-6"
          placeholder={tool.id === 'json-formatter' ? 'Paste JSON here' : 'Paste URL or text to encode/decode'}
        />
        <button
          type="button"
          onClick={runUtility}
          className="mt-4 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Run Utility
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <p className="mb-2 text-sm font-semibold text-slate-700">Output</p>
        <textarea
          value={output}
          readOnly
          rows={10}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6"
          placeholder="Output appears here"
        />
      </div>
    </div>
  );
}

export function ToolInterface({ tool }: { tool: Tool }) {
  if (tool.family === 'image') {
    return <ImageToolInterface tool={tool} />;
  }

  if (tool.family === 'pdf') {
    return <PdfToolInterface tool={tool} />;
  }

  if (tool.family === 'document') {
    return <DocumentToolInterface tool={tool} />;
  }

  if (tool.family === 'ai') {
    return <AiToolInterface tool={tool} />;
  }

  if (tool.family === 'calculator') {
    return <CalculatorToolInterface tool={tool} />;
  }

  return <UtilityToolInterface tool={tool} />;
}
