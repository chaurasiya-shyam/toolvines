import { beforeEach, describe, expect, it, vi } from 'vitest';
import { extractPdfText, joinTextItems, type OcrWorker } from './pdfOcr';

function fakePdf(pages: string[]) {
  return {
    numPages: pages.length,
    getPage: async (n: number) => ({
      getTextContent: async () => ({ items: pages[n - 1] ? [{ str: pages[n - 1] }] : [] }),
      getViewport: ({ scale }: { scale: number }) => ({ width: 595 * scale, height: 842 * scale }),
      render: () => ({ promise: Promise.resolve() }),
    }),
  };
}

const LONG = 'This page already contains selectable text.';

describe('extractPdfText', () => {
  let worker: { recognize: ReturnType<typeof vi.fn>; terminate: ReturnType<typeof vi.fn> };
  let createOcrWorker: (language: string) => Promise<OcrWorker>;

  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as any);
    worker = {
      recognize: vi.fn(async () => ({ data: { text: 'Scanned words\n' } })),
      terminate: vi.fn(async () => undefined),
    };
    createOcrWorker = vi.fn(async () => worker as unknown as OcrWorker);
  });

  it('reads every page and only OCRs the scanned ones', async () => {
    const result = await extractPdfText(fakePdf([LONG, '', LONG, LONG, '']), { language: 'eng', createOcrWorker });
    expect(result).toMatchObject({ totalPages: 5, pagesRead: 5, ocrPages: 2, emptyPages: 0, stopped: false });
    expect(result.text).toContain('--- Page 2 ---\nScanned words');
    expect(result.text).toContain('--- Page 5 ---\nScanned words');
    expect(createOcrWorker).toHaveBeenCalledTimes(1);
    expect(worker.terminate).toHaveBeenCalledTimes(1);
  });

  it('does not download the OCR engine when no page needs it', async () => {
    await extractPdfText(fakePdf([LONG]), { language: 'eng', createOcrWorker });
    expect(createOcrWorker).not.toHaveBeenCalled();
  });

  it('can OCR pages that already have text', async () => {
    const result = await extractPdfText(fakePdf([LONG]), { language: 'hin', forceOcr: true, createOcrWorker });
    expect(createOcrWorker).toHaveBeenCalledWith('hin');
    expect(result.text).toContain('Scanned words');
  });

  it('says when a page has no text', async () => {
    worker.recognize.mockResolvedValue({ data: { text: '  ' } });
    const result = await extractPdfText(fakePdf(['']), { language: 'eng', createOcrWorker });
    expect(result.emptyPages).toBe(1);
    expect(result.text).toContain('[No text found on this page]');
  });

  it('keeps finished pages when stopped', async () => {
    const controller = new AbortController();
    worker.recognize.mockImplementation(async () => {
      controller.abort();
      return { data: { text: 'First' } };
    });
    const result = await extractPdfText(fakePdf(['', '', '']), { language: 'eng', signal: controller.signal, createOcrWorker });
    expect(result).toMatchObject({ pagesRead: 1, stopped: true });
    expect(worker.terminate).toHaveBeenCalled();
  });

  it('closes the OCR engine when a page fails', async () => {
    worker.recognize.mockRejectedValue(new Error('boom'));
    await expect(extractPdfText(fakePdf(['']), { language: 'eng', createOcrWorker })).rejects.toThrow('boom');
    expect(worker.terminate).toHaveBeenCalled();
  });
});

it('keeps line breaks from the PDF', () => {
  expect(joinTextItems([{ str: 'Hello' }, { str: 'world', hasEOL: true }, { str: 'Next' }])).toBe('Hello world\nNext');
});
