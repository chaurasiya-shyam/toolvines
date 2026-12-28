import {
  fitWithinOutputLimit,
  IMAGE_PREPARATION_LIMITS,
  inspectImage,
  prepareImage,
} from "@/lib/image-processing/browser";
import { normalizeDigits } from "./recipes";
export type PdfTask = "merge" | "extract" | "photos";
type PdfFile = { bytes: ArrayBuffer; width?: number; height?: number };
export type PdfResult = { blob: Blob; pages: number; bytes: number };
const MAX_INPUT = 12 * 1024 * 1024;
/** Photos are re-encoded (≤1.5 MB each) before the PDF step, so originals may be larger. */
const MAX_PHOTO_INPUT = IMAGE_PREPARATION_LIMITS.inputBytes;
const MAX_PHOTO_TOTAL = 8 * IMAGE_PREPARATION_LIMITS.inputBytes;
/** A4 at 300 dpi on the long side; enough for printing, small enough to encode reliably. */
const PHOTO_LONG_SIDE = 3508;
export function validatePdfSelection(
  task: PdfTask,
  files: readonly Blob[],
  range: string,
) {
  if (
    files.length < 1 ||
    files.length > 8 ||
    (task === "merge" && files.length < 2) ||
    (task === "extract" && files.length !== 1)
  )
    throw new Error("invalid");
  const perFile = task === "photos" ? MAX_PHOTO_INPUT : MAX_INPUT;
  const total = task === "photos" ? MAX_PHOTO_TOTAL : MAX_INPUT;
  if (
    files.some((f) => !f.size || f.size > perFile) ||
    files.reduce((n, f) => n + f.size, 0) > total
  )
    throw new Error("invalid");
  if (task === "extract" && !/^\d+(?:-\d+)?(?:,\d+(?:-\d+)?)*$/.test(range))
    throw new Error("invalid");
}
export function normalizeRange(range: string) {
  const value = normalizeDigits(range).replace(/\s/g, "");
  if (value.length > 240) throw new Error("invalid");
  return value;
}
export async function preparePdf(
  task: PdfTask,
  files: readonly Blob[],
  range: string,
  signal: AbortSignal,
): Promise<PdfResult> {
  const selectedRange = normalizeRange(range);
  validatePdfSelection(task, files, selectedRange);
  const inputs: PdfFile[] = [];
  let bytes = 0;
  for (const file of files) {
    if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
    if (task === "photos") {
      const info = await inspectImage(file);
      const size = fitWithinOutputLimit(
        info.width,
        info.height,
        PHOTO_LONG_SIDE,
      );
      const result = await prepareImage(file, {
        width: size.width,
        height: size.height,
        fit: "stretch",
        format: "jpeg",
        maxBytes: 1500000,
        quality: 0.85,
        signal,
      });
      inputs.push({
        bytes: await result.blob.arrayBuffer(),
        width: result.width,
        height: result.height,
      });
    } else {
      inputs.push({ bytes: await file.arrayBuffer() });
    }
    bytes += inputs[inputs.length - 1].bytes.byteLength;
    if (bytes > MAX_INPUT) throw new Error("invalid");
  }
  if (signal.aborted) throw new DOMException("Cancelled", "AbortError");
  return new Promise((resolve, reject) => {
    const worker = new Worker("/workers/local-work-pdf.js");
    const clean = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
      worker.terminate();
    };
    const abort = () => {
      clean();
      reject(new DOMException("Cancelled", "AbortError"));
    };
    const timer = setTimeout(() => {
      clean();
      reject(new Error("timeout"));
    }, 30000);
    signal.addEventListener("abort", abort, { once: true });
    worker.onerror = () => {
      clean();
      reject(new Error("invalid"));
    };
    worker.onmessage = ({ data }) => {
      clean();
      if (
        !data?.ok ||
        !(data.buffer instanceof ArrayBuffer) ||
        data.buffer.byteLength < 8 ||
        data.buffer.byteLength > 20 * 1024 * 1024 ||
        !Number.isSafeInteger(data.pages) ||
        data.pages < 1 ||
        data.pages > 80
      ) {
        reject(new Error("invalid"));
        return;
      }
      resolve({
        blob: new Blob([data.buffer], { type: "application/pdf" }),
        pages: data.pages,
        bytes: data.buffer.byteLength,
      });
    };
    try {
      worker.postMessage(
        { kind: task, files: inputs, range: selectedRange },
        inputs.map((file) => file.bytes),
      );
    } catch (error) {
      clean();
      reject(error);
    }
  });
}
