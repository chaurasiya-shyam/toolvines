import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import worker from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import * as PDFLib from "pdf-lib";
import {
  fitWithinOutputLimit,
  prepareImage,
} from "../../../../lib/image-processing/browser.ts";
import {
  RECOMMENDED,
  SMALLEST,
  TARGET_STEPS,
  shrinkPictures,
} from "../../../../lib/pdf/compress.ts";
import {
  pagesAsPictures,
  shrinkInBrowser,
} from "../../../../lib/pdf/compress-browser.ts";
pdfjs.GlobalWorkerOptions.workerSrc = worker;
const assets = new URL("./local-assets/pdf/", location.href).href;
export const LIMIT = {
  bytes: 50 * 1024 * 1024,
  pages: 300,
  totalBytes: 100 * 1024 * 1024,
  pixels: 9_000_000,
};
async function bytes(file) {
  if (!file || file.size < 5 || file.size > LIMIT.bytes)
    throw Error("invalidFile");
  const b = new Uint8Array(await file.arrayBuffer());
  // Some scanners put a few bytes in front of the header.
  if (!new TextDecoder("latin1").decode(b.subarray(0, 1024)).includes("%PDF-"))
    throw Error("invalidFile");
  return b;
}
function within(promise, ms, stop) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => {
        stop?.();
        reject(Error("processingTimeout"));
      }, ms);
    }),
  ]).finally(() => clearTimeout(timer));
}
export async function openReader(
  file,
  { password, pages = LIMIT.pages, fontNames = false } = {},
) {
  const data = file instanceof Uint8Array ? file : await bytes(file);
  const task = pdfjs.getDocument({
    data,
    password: password || undefined,
    enableScripting: false,
    // Font names tell bold and italic apart. Only PDF to Word needs them.
    fontExtraProperties: fontNames,
    useSystemFonts: false,
    cMapUrl: assets + "cmaps/",
    cMapPacked: true,
    standardFontDataUrl: assets + "standard_fonts/",
    wasmUrl: assets + "wasm/",
    iccUrl: assets + "iccs/",
    disableAutoFetch: true,
    disableStream: true,
    maxImageSize: 60_000_000,
    verbosity: 0,
  });
  try {
    const doc = await within(task.promise, 60_000);
    if (doc.numPages > pages) throw Error("tooManyPages");
    // PDF.js keeps this on the loading task only.
    doc.destroy = () => task.destroy();
    return doc;
  } catch (e) {
    await task.destroy();
    if (e?.name === "PasswordException")
      throw Error(password ? "wrongPassword" : "locked");
    if (["processingTimeout", "tooManyPages"].includes(e?.message)) throw e;
    throw Error("invalidFile");
  }
}
export const OPS = pdfjs.OPS;
export async function pageSize(doc, number) {
  const page = await doc.getPage(number);
  const { width, height } = page.getViewport({ scale: 1, rotation: 0 });
  return { width, height, rotate: page.rotate ?? 0 };
}
/** Draws one page for the screen. `layer` adds the text that can be selected and searched. */
export function drawPage(doc, number, scale, turn = 0) {
  let task;
  let text;
  let stopped = false;
  const done = (async () => {
    const page = await doc.getPage(number);
    const viewport = page.getViewport({
      scale,
      rotation: (page.rotate + turn) % 360,
    });
    const sharp = Math.min(
      window.devicePixelRatio || 1,
      2.5,
      Math.sqrt(LIMIT.pixels / (viewport.width * viewport.height)),
    );
    const picture = document.createElement("canvas");
    picture.width = Math.max(1, Math.floor(viewport.width * sharp));
    picture.height = Math.max(1, Math.floor(viewport.height * sharp));
    if (stopped) throw Error("stopped");
    task = page.render({
      canvas: null,
      canvasContext: picture.getContext("2d"),
      viewport,
      transform: [sharp, 0, 0, sharp, 0, 0],
    });
    await within(task.promise, 45_000, () => task.cancel());
    return {
      picture,
      async layer(container) {
        container.replaceChildren();
        text = new pdfjs.TextLayer({
          textContentSource: page.streamTextContent(),
          container,
          viewport,
        });
        await text.render();
      },
    };
  })();
  return {
    done,
    cancel() {
      stopped = true;
      task?.cancel();
      text?.cancel();
    },
  };
}
/** One page as a picture whose longest side is `side` pixels. */
export async function pageCanvas(doc, number, side) {
  const page = await doc.getPage(number);
  const size = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({
    scale: side / Math.max(size.width, size.height),
  });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  const context = canvas.getContext("2d", { alpha: false });
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  const task = page.render({ canvas: null, canvasContext: context, viewport });
  await within(task.promise, 45_000, () => task.cancel());
  page.cleanup();
  return canvas;
}
export const canvasBlob = (canvas, type = "image/jpeg", quality = 0.9) =>
  new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(Error("error"))),
      type,
      quality,
    ),
  );
function mutation(operation, args, transfer = []) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(
      new URL("./pdf-mutations.worker.js", import.meta.url),
      { type: "module" },
    );
    const timer = setTimeout(
      () => finish(undefined, Error("processingTimeout")),
      120_000,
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
export const merge = (files) => mutation("merge", [files]);
/** `pages` holds { page, turn } in the new order; page counts from 1. */
export const edit = (file, pages) => mutation("edit", [file, pages]);

export async function photoPdf(files, onProgress) {
  if (
    !files.length ||
    files.length > 60 ||
    files.reduce((s, f) => s + f.size, 0) > LIMIT.totalBytes * 3
  )
    throw Error("invalidFile");
  const images = [];
  for (const [i, file] of files.entries()) {
    onProgress?.({ key: "readingPage", page: i + 1, total: files.length });
    const photo = await photoSize(file);
    const { width, height } = fitWithinOutputLimit(
      photo.width,
      photo.height,
      2200,
    );
    const { blob } = await prepareImage(file, {
      format: "jpeg",
      width,
      height,
      quality: 0.85,
    });
    images.push(await blob.arrayBuffer());
  }
  return mutation("photoPdf", [images], images);
}
/** Width and height as the photo is seen, after its rotation note is applied. */
export async function photoSize(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw Error("badPhoto");
  }
  const { width, height } = bitmap;
  bitmap.close();
  return { width, height };
}
export async function pdfImage(file, number) {
  const doc = await openReader(file);
  try {
    if (!Number.isSafeInteger(number) || number < 1 || number > doc.numPages)
      throw Error("invalidPages");
    return await canvasBlob(await pageCanvas(doc, number, 2400));
  } finally {
    await doc.destroy();
  }
}

/** The same shrinking as the website: pictures first, whole pages as pictures only for a hard limit. */
export async function compressPdf(file, mode, maxBytes, onProgress) {
  const original = await bytes(file);
  let doc;
  const open = async () => {
    try {
      doc = await PDFLib.PDFDocument.load(original, { updateMetadata: false });
      return doc;
    } catch (e) {
      throw Error(/encrypt/i.test(e?.message) ? "lockedTool" : "invalidFile");
    }
  };
  let best = original;
  let flattened = false;
  const keep = (next) => {
    if (next.length >= best.length) return false;
    best = next;
    return true;
  };
  await open();
  keep(await doc.save({ useObjectStreams: true }));
  const steps =
    mode === "limit"
      ? TARGET_STEPS
      : [mode === "smallest" ? SMALLEST : RECOMMENDED];
  for (const step of steps) {
    if (mode === "limit" && best.length <= maxBytes) break;
    await open();
    const changed = await shrinkPictures(
      PDFLib,
      doc,
      step,
      shrinkInBrowser,
      (page, total) => onProgress?.({ key: "picture", page, total }),
    );
    if (!changed) break;
    keep(await doc.save({ useObjectStreams: true }));
  }
  if (mode === "limit" && best.length > maxBytes) {
    for (const [scale, quality] of [
      [1.5, 0.6],
      [1.15, 0.45],
      [0.85, 0.35],
      [0.65, 0.25],
    ]) {
      const flat = await pagesAsPictures(
        PDFLib,
        original,
        scale,
        quality,
        (page, total) => onProgress?.({ key: "writingPage", page, total }),
        openReader,
      );
      if (keep(flat)) flattened = true;
      if (best.length <= maxBytes) break;
    }
  }
  if (best.length > original.length * 0.98 && !(maxBytes >= original.length))
    throw Error(mode === "limit" ? "overLimitAlready" : "alreadySmall");
  return {
    blob: new Blob([best], { type: "application/pdf" }),
    flattened,
    over: mode === "limit" && best.length > maxBytes,
  };
}
