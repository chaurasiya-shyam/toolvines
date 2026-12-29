/** Reads text from a PDF: embedded text where a page has it, OCR where it does not. */

export const OCR_LANGUAGES = [
  { code: 'eng', label: 'English' },
  { code: 'hin', label: 'Hindi' },
  { code: 'eng+hin', label: 'English + Hindi' },
  { code: 'fra', label: 'French' },
  { code: 'deu', label: 'German' },
  { code: 'spa', label: 'Spanish' },
  { code: 'por', label: 'Portuguese' },
  { code: 'ita', label: 'Italian' },
  { code: 'nld', label: 'Dutch' },
  { code: 'rus', label: 'Russian' },
  { code: 'ara', label: 'Arabic' },
  { code: 'chi_sim', label: 'Chinese (Simplified)' },
  { code: 'jpn', label: 'Japanese' },
  { code: 'kor', label: 'Korean' },
] as const;

/** A page with fewer embedded characters than this is treated as a scan. */
const MIN_EMBEDDED_CHARS = 20;
/** Longest side of the image sent to OCR. About 300 DPI for A4 without exhausting phone memory. */
const MAX_RENDER_PX = 3300;

export interface OcrWorker {
  recognize(image: HTMLCanvasElement): Promise<{ data: { text: string } }>;
  terminate(): Promise<unknown>;
}

export interface ExtractPdfTextOptions {
  language: string;
  /** OCR every page, for PDFs whose embedded text is garbled. */
  forceOcr?: boolean;
  signal?: AbortSignal;
  onProgress?: (message: string) => void;
  /** Replaced in tests. */
  createOcrWorker?: (language: string) => Promise<OcrWorker>;
}

export interface ExtractPdfTextResult {
  text: string;
  totalPages: number;
  pagesRead: number;
  ocrPages: number;
  emptyPages: number;
  stopped: boolean;
}

interface PdfTextItem {
  str?: string;
  hasEOL?: boolean;
}

export function joinTextItems(items: readonly PdfTextItem[]): string {
  let text = '';
  for (const item of items) {
    if (typeof item.str !== 'string') continue;
    const needsSpace = text !== '' && !/\s$/.test(text) && item.str !== '' && !/^\s/.test(item.str);
    text += (needsSpace ? ' ' : '') + item.str + (item.hasEOL ? '\n' : '');
  }
  return text.replace(/[ \t]+\n/g, '\n').trim();
}

export async function createOcrWorker(language: string): Promise<OcrWorker> {
  const { createWorker } = await import('tesseract.js');
  return createWorker(language.split('+')) as unknown as Promise<OcrWorker>;
}

export async function renderPage(page: any): Promise<HTMLCanvasElement> {
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(300 / 72, MAX_RENDER_PX / Math.max(base.width, base.height));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const canvasContext = canvas.getContext('2d');
  if (!canvasContext) throw new Error('This browser could not prepare the page for OCR.');
  await page.render({ canvas: null, canvasContext, viewport }).promise;
  return canvas;
}

export async function extractPdfText(pdf: any, options: ExtractPdfTextOptions): Promise<ExtractPdfTextResult> {
  const { language, forceOcr = false, signal, onProgress, createOcrWorker: makeWorker = createOcrWorker } = options;
  const totalPages: number = pdf.numPages;
  const sections: string[] = [];
  let worker: OcrWorker | null = null;
  let ocrPages = 0;
  let emptyPages = 0;

  try {
    for (let pageNumber = 1; pageNumber <= totalPages; pageNumber++) {
      if (signal?.aborted) break;
      onProgress?.(`Reading page ${pageNumber} of ${totalPages}...`);

      const page = await pdf.getPage(pageNumber);
      let text = joinTextItems((await page.getTextContent()).items);

      if (forceOcr || text.replace(/\s/g, '').length < MIN_EMBEDDED_CHARS) {
        if (!worker) {
          onProgress?.('Downloading the text recognition engine. This happens once per language.');
          worker = await makeWorker(language);
          if (signal?.aborted) break;
        }
        onProgress?.(`Recognising text on page ${pageNumber} of ${totalPages}...`);
        const canvas = await renderPage(page);
        const recognised = (await worker.recognize(canvas)).data.text.trim();
        // Free the bitmap now; long scans otherwise run phones out of memory.
        canvas.width = 0;
        canvas.height = 0;
        ocrPages++;
        if (recognised) text = recognised;
      }

      page.cleanup?.();
      if (!text) emptyPages++;
      sections.push(`--- Page ${pageNumber} ---\n${text || '[No text found on this page]'}`);
    }
  } finally {
    await worker?.terminate();
  }

  return {
    text: sections.join('\n\n'),
    totalPages,
    pagesRead: sections.length,
    ocrPages,
    emptyPages,
    stopped: sections.length < totalPages,
  };
}
