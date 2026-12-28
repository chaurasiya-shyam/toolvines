import {
  prepareImage,
  inspectImage,
} from "../../../../lib/image-processing/browser.ts";
import { createWorker } from "tesseract.js";
export async function recognize(file, lang) {
  if (lang !== "eng" && lang !== "hin") throw Error("invalidInput");
  const info = await inspectImage(file);
  const scale = Math.min(
    1,
    Math.sqrt(3_000_000 / (info.width * info.height)),
    2000 / Math.max(info.width, info.height),
  );
  const img = await prepareImage(file, {
    format: "jpeg",
    width: Math.max(1, Math.floor(info.width * scale)),
    height: Math.max(1, Math.floor(info.height * scale)),
    quality: 0.92,
    fit: "contain",
  });
  const base = new URL("./local-assets/ocr/", location.href).href;
  const worker = await createWorker(lang, 1, {
    workerPath: base + "worker.min.js",
    corePath: base + "tesseract-core-lstm.wasm.js",
    langPath: base,
    workerBlobURL: false,
    cacheMethod: "none",
    gzip: true,
    errorHandler: () => {},
  });
  let timer;
  try {
    const data = await Promise.race([
      worker.recognize(img.blob),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error("ocrTimeout")), 60_000);
      }),
    ]);
    return data.data.text.slice(0, 100_000);
  } finally {
    clearTimeout(timer);
    await worker.terminate();
  }
}
