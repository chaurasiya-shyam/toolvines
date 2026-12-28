import { mkdir, cp, copyFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
const root = resolve(import.meta.dirname, ".."),
  src = resolve(root, "node_modules"),
  out = resolve(root, "public", "local-assets");
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await mkdir(resolve(out, "ocr"), { recursive: true });
for (const file of ["worker.min.js", "worker.min.js.LICENSE.txt"])
  await copyFile(
    resolve(src, "tesseract.js/dist", file),
    resolve(out, "ocr", file),
  );
for (const file of [
  "tesseract-core-lstm.wasm.js",
  "tesseract-core-lstm.wasm",
  "LICENSE",
])
  await copyFile(
    resolve(src, "tesseract.js-core", file),
    resolve(out, "ocr", file),
  );
for (const lang of ["eng", "hin"])
  await copyFile(
    resolve(
      src,
      "@tesseract.js-data",
      lang,
      "4.0.0_best_int",
      lang + ".traineddata.gz",
    ),
    resolve(out, "ocr", lang + ".traineddata.gz"),
  );
for (const folder of ["cmaps", "standard_fonts", "wasm", "iccs"])
  await cp(resolve(src, "pdfjs-dist", folder), resolve(out, "pdf", folder), {
    recursive: true,
  });
await copyFile(resolve(src, "pdfjs-dist/LICENSE"), resolve(out, "pdf/LICENSE"));
await copyFile(
  resolve(src, "pdf-lib/LICENSE.md"),
  resolve(out, "pdf-lib-LICENSE.md"),
);
await writeFile(
  resolve(out, "NOTICE.txt"),
  "Tesseract.js and Tesseract OCR core: Apache-2.0. Language training assets from naptha/tessdata, upstream tessdata_best Apache-2.0; npm packaging MIT. PDF.js Apache-2.0; PDF-lib MIT. Exact source versions and integrity in package-lock.json. All assets are packaged locally, no runtime CDN.\n",
);
