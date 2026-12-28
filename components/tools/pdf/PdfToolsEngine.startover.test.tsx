import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, describe, expect, test, vi } from 'vitest';

let pageCountDelay = 0;
vi.mock('@/lib/hooks/usePdfLib', () => ({
  usePdfLib: () => ({
    loading: false,
    error: null,
    // Test PDFs encode their page count as the digit after the "%PDF-1.7\n" header.
    loadPdfLib: async () => ({
      PDFDocument: {
        load: async (buf: ArrayBuffer) => {
          const pages = new Uint8Array(buf)[9] - 48;
          const delay = pageCountDelay;
          if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
          return { getPageCount: () => pages };
        },
      },
    }),
  }),
}));
vi.mock('@/lib/pdf/loader', () => ({ loadPdfJs: async () => null }));
vi.mock('@/lib/validation', async (original) => ({
  ...(await original<typeof import('@/lib/validation')>()),
  validatePdfFile: async () => null,
}));
vi.mock('@/components/tools/shared/PdfViewer', () => ({ default: () => null }));
vi.mock('./PdfPageGrid', () => ({ default: () => null }));

import PdfToolsEngine from './PdfToolsEngine';

beforeAll(() => {
  (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

function pdf(name: string, pages: number) {
  return new File([`%PDF-1.7\n${pages}\n`], name, { type: 'application/pdf' });
}

function pdfInput() {
  return screen.getByLabelText('PDF file upload') as HTMLInputElement;
}

async function pick(file: File) {
  const input = pdfInput();
  await act(async () => {
    fireEvent.change(input, { target: { files: [file] } });
  });
  return input;
}

describe('PDF tools: Start Over and replacing a file', () => {
  test('after Start Over, choosing the same file again loads it', async () => {
    render(<PdfToolsEngine tool={{ id: 'pdf-rotator' } as never} />);
    const file = pdf('report.pdf', 3);
    const input = await pick(file);
    await waitFor(() => expect(screen.queryAllByText(/\b3 pages/).length).toBeGreaterThan(0));
    // The picker is cleared, so the browser fires a change event for the same file next time.
    expect(input.value).toBe('');

    fireEvent.click(screen.getAllByRole('button', { name: /Start Over/ })[0]);
    await waitFor(() => expect(screen.queryAllByText("report.pdf")).toHaveLength(0));

    await pick(file);
    await waitFor(() => expect(screen.queryAllByText("report.pdf").length).toBeGreaterThan(0));
    await waitFor(() => expect(screen.queryAllByText(/\b3 pages/).length).toBeGreaterThan(0));
  });

  test('a slow page count from the previous file does not overwrite the new file', async () => {
    render(<PdfToolsEngine tool={{ id: 'pdf-rotator' } as never} />);
    pageCountDelay = 80;
    await pick(pdf('big.pdf', 9));
    pageCountDelay = 0;
    await pick(pdf('small.pdf', 2));
    await waitFor(() => expect(screen.queryAllByText(/\b2 pages/).length).toBeGreaterThan(0));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 150)); });
    expect(screen.queryAllByText(/\b9 pages/)).toHaveLength(0);
    expect(screen.queryAllByText(/\b2 pages/).length).toBeGreaterThan(0);
  });
});
