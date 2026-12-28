import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, describe, expect, test, vi } from 'vitest';

const copied: string[] = [];
vi.mock('@/lib/hooks/usePdfLib', () => ({
  usePdfLib: () => ({
    loading: false,
    error: null,
    // Test PDFs encode their page count as the digit after the "%PDF-1.7\n" header.
    loadPdfLib: async () => ({
      PDFDocument: {
        load: async (buf: ArrayBuffer) => {
          const bytes = new Uint8Array(buf);
          return { getPageCount: () => bytes[9] - 48, tag: String.fromCharCode(bytes[11]) };
        },
        create: async () => ({
          copyPages: async (doc: { tag: string }, [index]: number[]) => [`${doc.tag}${index + 1}`],
          addPage: (page: string) => { copied.push(page); },
          save: async () => new Uint8Array([37, 80, 68, 70]),
        }),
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

import PdfMerger from './PdfMerger';

beforeAll(() => {
  (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

function pdf(name: string, pages: number, tag: string) {
  return new File([`%PDF-1.7\n${pages}\n${tag}`], name, { type: 'application/pdf' });
}

async function upload(container: HTMLElement, files: File[]) {
  const input = container.querySelector('input[type=file]') as HTMLInputElement;
  await act(async () => {
    fireEvent.change(input, { target: { files } });
  });
}

function pageLabels() {
  return screen.queryAllByTitle('Remove Page').map((button) => button.closest('div.relative')?.textContent?.trim());
}

function deletedLabels() {
  return screen.queryAllByText('Deleted').map((badge) => badge.closest('div.relative')?.textContent?.replace(/Deleted.*$/, '').trim());
}

describe('PDF merger delete', () => {
  test('removing a file removes its chip and pages and renumbers the rest', async () => {
    const { container } = render(<PdfMerger tool={{} as never} />);
    await upload(container, [pdf('a.pdf', 2, 'A'), pdf('b.pdf', 3, 'B'), pdf('c.pdf', 1, 'C')]);
    await waitFor(() => expect(pageLabels()).toHaveLength(6));
    fireEvent.click(screen.getByLabelText('Remove b.pdf'));
    await waitFor(() => expect(screen.getByText('2 files loaded')).toBeTruthy());
    await waitFor(() => expect(pageLabels()).toEqual(['Doc 1 - Page 1', 'Doc 1 - Page 2', 'Doc 2 - Page 1']));
    expect(screen.queryByLabelText('Remove b.pdf')).toBeNull();
  });

  test('a deleted page stays deleted when an earlier file is removed or pages are reordered', async () => {
    const { container } = render(<PdfMerger tool={{} as never} />);
    await upload(container, [pdf('a.pdf', 2, 'A'), pdf('b.pdf', 2, 'B'), pdf('c.pdf', 2, 'C')]);
    await waitFor(() => expect(pageLabels()).toHaveLength(6));
    // Delete c.pdf page 2 (last tile).
    fireEvent.click(screen.getAllByTitle('Remove Page')[5]);
    await waitFor(() => expect(deletedLabels()).toEqual(['Doc 3 - Page 2']));
    // Removing a.pdf shifts every position by two; the same page must stay deleted.
    fireEvent.click(screen.getByLabelText('Remove a.pdf'));
    await waitFor(() => expect(pageLabels()).toEqual(['Doc 1 - Page 1', 'Doc 1 - Page 2', 'Doc 2 - Page 1']));
    expect(deletedLabels()).toEqual(['Doc 2 - Page 2']);
    // Drag the first page to the end: the deleted page keeps its mark.
    const tiles = () => Array.from(container.querySelectorAll('div.relative[draggable]'));
    fireEvent.dragStart(tiles()[0]);
    fireEvent.dragEnter(tiles()[2]);
    fireEvent.dragEnd(tiles()[0]);
    await waitFor(() => expect(pageLabels()).toEqual(['Doc 1 - Page 2', 'Doc 2 - Page 1', 'Doc 1 - Page 1']));
    expect(deletedLabels()).toEqual(['Doc 2 - Page 2']);
  });

  test('merge leaves out exactly the deleted pages; files with the same name stay separate', async () => {
    copied.length = 0;
    const { container } = render(<PdfMerger tool={{} as never} />);
    // The same file name uploaded twice (separate picks) must stay two separate documents.
    await upload(container, [pdf('scan.pdf', 2, 'A')]);
    await waitFor(() => expect(pageLabels()).toHaveLength(2));
    await upload(container, [pdf('scan.pdf', 2, 'B')]);
    await waitFor(() => expect(pageLabels()).toHaveLength(4));
    await upload(container, [pdf('c.pdf', 1, 'C')]);
    await waitFor(() => expect(pageLabels()).toHaveLength(5));
    fireEvent.click(screen.getAllByTitle('Remove Page')[1]); // first scan.pdf, page 2
    await waitFor(() => expect(screen.getAllByTitle('Remove Page')).toHaveLength(4));
    fireEvent.click(screen.getAllByTitle('Remove Page')[2]); // second scan.pdf, page 2
    await waitFor(() => expect(screen.getAllByTitle('Remove Page')).toHaveLength(3));
    fireEvent.click(screen.getAllByLabelText('Remove scan.pdf')[0]);
    await waitFor(() => expect(pageLabels()).toEqual(['Doc 1 - Page 1', 'Doc 2 - Page 1']));
    expect(deletedLabels()).toEqual(['Doc 1 - Page 2']);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Merge PDFs/ }));
    });
    await waitFor(() => expect(copied).toEqual(['B1', 'C1']));
  });
});
