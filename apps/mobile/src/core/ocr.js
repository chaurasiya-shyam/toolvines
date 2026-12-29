import { createWorker } from "tesseract.js";
import {
  fitWithinOutputLimit,
  prepareImage,
} from "../../../../lib/image-processing/browser.ts";
import { photoSize } from "./pdf";

const LANGUAGES = { eng: ["eng"], hin: ["hin"], both: ["hin", "eng"] };
/** Opens the text reader once, so many pages can be read without loading it again. */
export async function openTextReader(lang) {
  if (!Object.hasOwn(LANGUAGES, lang)) throw Error("invalidInput");
  const base = new URL("./local-assets/ocr/", location.href).href;
  const worker = await createWorker(LANGUAGES[lang], 1, {
    workerPath: base + "worker.min.js",
    corePath: base + "tesseract-core-lstm.wasm.js",
    langPath: base,
    workerBlobURL: false,
    cacheMethod: "none",
    gzip: true,
    errorHandler: () => {},
  });
  return {
    async read(picture) {
      let timer;
      try {
        const { data } = await Promise.race([
          worker.recognize(picture),
          new Promise((_, reject) => {
            timer = setTimeout(() => reject(Error("ocrTimeout")), 90_000);
          }),
        ]);
        return data.text;
      } finally {
        clearTimeout(timer);
      }
    },
    close: () => worker.terminate(),
  };
}
/** A photo turned upright and brought to a size that is read well. */
export async function photoForReading(file) {
  const size = await photoSize(file);
  const { width, height } = fitWithinOutputLimit(size.width, size.height, 2600);
  return (
    await prepareImage(file, { format: "jpeg", width, height, quality: 0.92 })
  ).blob;
}
