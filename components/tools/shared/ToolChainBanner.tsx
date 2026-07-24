'use client';

import Link from 'next/link';
import { ArrowRight, Workflow, ChevronDown } from 'lucide-react';
import type { Tool } from '@/lib/catalog/types';

interface WorkflowChain {
  title: string;
  description: string;
  steps: Array<{
    name: string;
    toolId: string;
    icon: string;
  }>;
}

const WORKFLOW_PRESETS: Record<string, WorkflowChain> = {
  'image-resizer': {
    title: 'Image Optimization Flow',
    description: 'Resize dimensions → Compress file size → Convert to WebP format for fast web delivery.',
    steps: [
      { name: '1. Resize', toolId: 'image-resizer', icon: '🪄' },
      { name: '2. Compress', toolId: 'image-compressor', icon: '🗜️' },
      { name: '3. Upscale', toolId: 'image-upscaler', icon: '🔍' },
    ],
  },
  'image-compressor': {
    title: 'Batch Asset Pipeline',
    description: 'Compress individual photos → Upscale resolution → Export to WebP/PNG.',
    steps: [
      { name: '1. Compress', toolId: 'image-compressor', icon: '🗜️' },
      { name: '2. Batch Compress', toolId: 'batch-image-compressor', icon: '📦' },
      { name: '3. Upscale', toolId: 'image-upscaler', icon: '🔍' },
    ],
  },
  'pdf-merger': {
    title: 'PDF Publishing Flow',
    description: 'Merge pages → Rotate orientations → Add password protection.',
    steps: [
      { name: '1. Merge', toolId: 'pdf-merger', icon: '📎' },
      { name: '2. Rotate', toolId: 'pdf-rotator', icon: '🔄' },
      { name: '3. Protect', toolId: 'pdf-protector', icon: '🔒' },
    ],
  },
  'image-to-text': {
    title: 'Document Digitization Flow',
    description: 'Extract text via OCR → Summarize key points with AI → Save as doc.',
    steps: [
      { name: '1. OCR Extract', toolId: 'image-to-text', icon: '📝' },
      { name: '2. AI Summarize', toolId: 'ai-text-summarizer', icon: '⚡' },
      { name: '3. Convert PDF', toolId: 'pdf-to-word', icon: '📄' },
    ],
  },
};

export function ToolChainBanner({ currentTool }: { currentTool: Tool }) {
  const chain = WORKFLOW_PRESETS[currentTool.id];
  if (!chain) return null;

  return (
    <details className="group rounded-2xl border border-indigo-100 dark:border-indigo-900/50 bg-gradient-to-br from-indigo-50/40 via-white to-violet-50/30 dark:from-indigo-950/30 dark:via-slate-900 dark:to-violet-950/20 p-4 shadow-xs">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 select-none">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
            <Workflow className="h-3.5 w-3.5" />
          </div>
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white flex items-center gap-1.5 leading-none">
              {chain.title}
              <span className="rounded-full bg-indigo-100 dark:bg-indigo-900/50 px-1.5 py-0.5 text-[9px] font-bold text-indigo-700 dark:text-indigo-300 normal-case">
                ToolVines Flow
              </span>
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 leading-none group-open:hidden">
              Click to expand the recommended multi-tool publishing workflow.
            </p>
          </div>
        </div>
        <ChevronDown className="h-4 w-4 text-slate-400 transition-transform duration-200 group-open:rotate-180 shrink-0" />
      </summary>
      
      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/60 animate-in fade-in slide-in-from-top-2 duration-200">
        <p className="text-xs text-slate-650 dark:text-slate-450 font-medium mb-3">{chain.description}</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {chain.steps.map((step, idx) => {
            const isCurrent = step.toolId === currentTool.id;
            return (
              <Link
                key={step.toolId}
                href={`/tools/${step.toolId}`}
                className={`flex items-center justify-between rounded-xl border p-3 text-xs transition-all ${
                  isCurrent
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/50 font-bold text-indigo-900 dark:text-indigo-200 ring-2 ring-indigo-400/30'
                    : 'border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 hover:border-indigo-300 text-slate-700 dark:text-slate-350'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-base">{step.icon}</span>
                  <span>{step.name}</span>
                </div>
                {idx < chain.steps.length - 1 && (
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </details>
  );
}
