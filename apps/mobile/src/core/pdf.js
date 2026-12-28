import * as pdfjs from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { prepareImage } from "../../../../lib/image-processing/browser.ts";
pdfjs.GlobalWorkerOptions.workerSrc = worker;
const assets = new URL("./local-assets/pdf/", location.href).href;
export const LIMIT = {
  bytes: 20 * 1024 * 1024,
  pages: 60,
  totalBytes: 40 * 1024 * 1024,
  pixels: 3_000_000,
};
export function pageList(text, total) {
  if (!/^[\d,\s-]+$/.test(text) || text.length > 600)
    throw Error("invalidPages");
  const out = [];
  for (const range of text.split(",")) {
    const m = range.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!m) throw Error("invalidPages");
    const a = +m[1],
      b = +(m[2] ?? m[1]);
    if (a < 1 || b < a || b > total || !Number.isSafeInteger(b))
      throw Error("invalidPages");
    for (let p = a; p <= b; p++) {
      out.push(p - 1);
      if (out.length > LIMIT.pages) throw Error("tooManyPages");
    }
  }
  if (!out.length) throw Error("invalidPages");
  return out;
}
export async function bytes(file) {
  if (!file || file.size < 5 || file.size > LIMIT.bytes)
    throw Error("invalidFile");
  const b = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(b.slice(0, 5)) !== "%PDF-")
    throw Error("invalidFile");
  return b;
}
export async function openReader(file) {
  const data = await bytes(file);
  const task = pdfjs.getDocument({
    data,
    isEvalSupported: false,
    enableScripting: false,
    disableFontFace: false,
    useSystemFonts: false,
    cMapUrl: assets + "cmaps/",
    cMapPacked: true,
    standardFontDataUrl: assets + "standard_fonts/",
    wasmUrl: assets + "wasm/",
    iccUrl: assets + "iccs/",
    disableAutoFetch: true,
    disableStream: true,
    stopAtErrors: true,
    isImageDecoderSupported: false,
    maxImageSize: LIMIT.pixels,
    verbosity: 0,
  });
  let timer;
  try {
    const doc = await Promise.race([
      task.promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error("processingTimeout")), 30_000);
      }),
    ]);
    if (doc.numPages > LIMIT.pages) throw Error("tooManyPages");
    return doc;
  } catch (e) {
    await task.destroy();
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
export async function renderPage(doc, page, canvas, zoom = 1) {
  const p = await doc.getPage(page);
  const view = p.getViewport({ scale: 1 });
  const scale = Math.min(
    zoom,
    Math.sqrt(LIMIT.pixels / (view.width * view.height)),
    2000 / Math.max(view.width, view.height),
  );
  if (!Number.isFinite(scale) || scale <= 0) throw Error("invalidFile");
  const vp = p.getViewport({ scale });
  canvas.width = Math.max(1, Math.floor(vp.width));
  canvas.height = Math.max(1, Math.floor(vp.height));
  const job = p.render({
    canvasContext: canvas.getContext("2d"),
    canvas,
    viewport: vp,
  });
  let timer;
  try {
    await Promise.race([
      job.promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => {
          job.cancel();
          reject(Error("processingTimeout"));
        }, 30_000);
      }),
    ]);
  } finally {
    clearTimeout(timer);
    p.cleanup();
  }
}
function mutation(operation, args, transfer = []) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(
      new URL("./pdf-mutations.worker.js", import.meta.url),
      { type: "module" },
    );
    const timer = setTimeout(
      () => finish(undefined, Error("processingTimeout")),
      45_000,
    );
    function finish(blob, error) {
      clearTimeout(timer);
      worker.terminate();
      if (error) reject(error);
      else resolve(blob);
    }
    worker.onmessage = ({ data }) =>
      data.error ? finish(undefined, Error(data.error)) : finish(data.blob);
    worker.onerror = () => finish(undefined, Error("error"));
    worker.postMessage({ operation, args }, transfer);
  });
}
export async function merge(files) {
  return mutation("merge", [files]);
}
export async function edit(file, range, rotation = 0) {
  return mutation("edit", [file, range, rotation]);
}
export async function compressPdf(file, maxBytes) {
  return mutation("compressPdf", [file, maxBytes]);
}
export async function photoPdf(files) {
  if (
    !files.length ||
    files.length > 20 ||
    files.reduce((s, f) => s + f.size, 0) > LIMIT.totalBytes
  )
    throw Error("invalidFile");
  const images = [];
  let total = 0;
  for (const f of files) {
    const img = await prepareImage(f, {
      format: "jpeg",
      fit: "contain",
      width: 1400,
      height: 1900,
      quality: 0.86,
      maxBytes: 800_000,
    });
    const buffer = await img.blob.arrayBuffer();
    total += buffer.byteLength;
    if (total > LIMIT.bytes) throw Error("invalidFile");
    images.push(buffer);
  }
  return mutation("photoPdf", [images], images);
}
export async function pdfImage(file, page) {
  const doc = await openReader(file);
  try {
    if (!Number.isSafeInteger(page) || page < 1 || page > doc.numPages)
      throw Error("invalidPages");
    const canvas = document.createElement("canvas");
    await renderPage(doc, page, canvas, 2);
    const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.9));
    if (!blob) throw Error("invalidFile");
    return blob;
  } finally {
    await doc.destroy();
  }
}
