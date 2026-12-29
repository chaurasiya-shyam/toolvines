'use client';

import type { ReactNode } from 'react';
import { Download } from 'lucide-react';
import { CopyBtn } from '@/components/tools/shared/CopyBtn';
import { triggerDownload } from '@/lib/tool-utils';

function renderInline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, index) => {
    if (/^\*\*[^*]+\*\*$/.test(part)) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (/^`[^`]+`$/.test(part)) {
      return (
        <code key={index} className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[0.9em] dark:bg-slate-800">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

const splitCells = (row: string) => row.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((cell) => cell.replace(/\\\|/g, '|').trim());
const isTableRow = (line: string) => /^\s*\|.*\|\s*$/.test(line);
const isTableRule = (line: string) => isTableRow(line) && splitCells(line).every((cell) => /^:?-+:?$/.test(cell));

function saveTable(rows: string[][]) {
  const csv = rows
    .map((row) => row.map((cell) => `"${cell.replace(/\*\*|`/g, '').replace(/"/g, '""')}"`).join(','))
    .join('\r\n');
  // The marker at the start makes Excel read ₹ and other symbols correctly.
  triggerDownload(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }), 'table.csv');
}

function MarkdownTable({ rows }: { rows: string[][] }) {
  const [header, ...body] = rows;
  return (
    <div className="space-y-2">
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-slate-100 dark:bg-slate-800">
            <tr>
              {header.map((cell, index) => (
                <th key={index} scope="col" className="px-3 py-2 font-semibold">{renderInline(cell)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {body.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-t border-slate-200 dark:border-slate-700">
                {row.map((cell, index) => (
                  <td key={index} className="px-3 py-2 align-top">{renderInline(cell)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        type="button"
        onClick={() => saveTable(rows)}
        className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:underline dark:text-indigo-300"
      >
        <Download aria-hidden className="h-4 w-4" /> Download table as CSV
      </button>
    </div>
  );
}

export function CodeBlock({ code, language, wrap = false }: { code: string; language?: string; wrap?: boolean }) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200 py-1 pl-3 pr-1 dark:border-slate-700">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-400">{language || 'code'}</span>
        <CopyBtn value={code} />
      </div>
      <pre className={`${wrap ? 'whitespace-pre-wrap break-words' : 'overflow-x-auto'} p-3 font-mono text-[13px] leading-6 text-slate-900 dark:text-slate-100`}>{code}</pre>
    </div>
  );
}

const LIST_ITEM = /^(\s*)([-*•]|\d+[.)])\s+(.*)$/;

/** Draws the Markdown an AI answer uses: headings, lists, tables, code and plain paragraphs. */
export function AiMarkdown({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    const key = index;

    if (!line.trim()) {
      index += 1;
    } else if (/^\s*```/.test(line)) {
      const language = line.trim().slice(3).trim();
      const code: string[] = [];
      index += 1;
      while (index < lines.length && !/^\s*```\s*$/.test(lines[index])) code.push(lines[index++]);
      index += 1;
      blocks.push(<CodeBlock key={key} code={code.join('\n')} language={language} />);
    } else if (isTableRow(line)) {
      const rows: string[][] = [];
      while (index < lines.length && isTableRow(lines[index])) {
        if (!isTableRule(lines[index])) rows.push(splitCells(lines[index]));
        index += 1;
      }
      if (rows.length > 0) blocks.push(<MarkdownTable key={key} rows={rows} />);
    } else if (/^\s*([-*_=])\1{2,}\s*$/.test(line)) {
      blocks.push(<hr key={key} className="border-slate-200 dark:border-slate-700" />);
      index += 1;
    } else if (/^#{1,6}\s/.test(line)) {
      const level = line.match(/^#+/)![0].length;
      const heading = renderInline(line.replace(/^#+\s+/, ''));
      blocks.push(
        level <= 2 ? (
          <h3 key={key} className="pt-2 text-lg font-bold text-slate-900 dark:text-white">{heading}</h3>
        ) : (
          <h4 key={key} className="pt-1 text-base font-semibold text-slate-900 dark:text-white">{heading}</h4>
        ),
      );
      index += 1;
    } else if (LIST_ITEM.test(line)) {
      const items: ReactNode[] = [];
      while (index < lines.length && LIST_ITEM.test(lines[index])) {
        const [, indent, marker, content] = lines[index].match(LIST_ITEM)!;
        items.push(
          <li key={index} className="flex gap-2" style={{ marginLeft: `${Math.min(3, Math.floor(indent.length / 2)) * 1.25}rem` }}>
            <span aria-hidden className="shrink-0 text-slate-500 dark:text-slate-400">{/\d/.test(marker) ? marker : '•'}</span>
            <span className="min-w-0">{renderInline(content.replace(/^\[([ xX])\]\s*/, (_, mark) => (mark === ' ' ? '☐ ' : '☑ ')))}</span>
          </li>,
        );
        index += 1;
      }
      blocks.push(<ul key={key} className="space-y-1.5">{items}</ul>);
    } else {
      const paragraph: string[] = [];
      while (
        index < lines.length &&
        lines[index].trim() &&
        !/^\s*(```|#{1,6}\s)/.test(lines[index]) &&
        !isTableRow(lines[index]) &&
        !LIST_ITEM.test(lines[index])
      ) {
        paragraph.push(lines[index++]);
      }
      blocks.push(<p key={key} className="whitespace-pre-wrap">{renderInline(paragraph.join('\n'))}</p>);
    }
  }

  return <div className="space-y-3 break-words text-[15px] leading-7 text-slate-800 dark:text-slate-200">{blocks}</div>;
}
