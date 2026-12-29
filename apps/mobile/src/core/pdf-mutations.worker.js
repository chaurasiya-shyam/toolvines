import { PDFDocument, degrees } from "pdf-lib";
const LIMIT = {
  bytes: 20 * 1024 * 1024,
  pages: 60,
  totalBytes: 40 * 1024 * 1024,
  pixels: 3_000_000,
};
function pageList(text, total) {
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
async function bytes(file) {
  if (!file || file.size < 5 || file.size > LIMIT.bytes)
    throw Error("invalidFile");
  const b = new Uint8Array(await file.arrayBuffer());
  if (new TextDecoder().decode(b.slice(0, 5)) !== "%PDF-")
    throw Error("invalidFile");
  return b;
}
async function load(file) {
  const doc = await PDFDocument.load(await bytes(file), {
    ignoreEncryption: false,
    throwOnInvalidObject: true,
  });
  if (doc.getPageCount() > LIMIT.pages) throw Error("tooManyPages");
  return doc;
}
async function result(doc) {
  const b = await doc.save({ useObjectStreams: true });
  if (b.length > LIMIT.bytes) throw Error("invalidFile");
  const check = await PDFDocument.load(b);
  if (check.getPageCount() !== doc.getPageCount() || !check.getPageCount())
    throw Error("invalidFile");
  return new Blob([b], { type: "application/pdf" });
}
async function merge(files) {
  if (
    files.length < 2 ||
    files.length > 10 ||
    files.reduce((s, f) => s + f.size, 0) > LIMIT.totalBytes
  )
    throw Error("invalidFile");
  const out = await PDFDocument.create();
  for (const file of files) {
    const doc = await load(file);
    if (out.getPageCount() + doc.getPageCount() > LIMIT.pages)
      throw Error("tooManyPages");
    for (const p of await out.copyPages(doc, doc.getPageIndices()))
      out.addPage(p);
  }
  return result(out);
}
async function edit(file, range, rotation = 0) {
  if (![0, 90, 180, 270].includes(rotation)) throw Error("invalidInput");
  const doc = await load(file);
  const out = await PDFDocument.create();
  const indexes = pageList(
    range || "1-" + doc.getPageCount(),
    doc.getPageCount(),
  );
  for (const p of await out.copyPages(doc, indexes)) {
    if (rotation)
      p.setRotation(degrees((p.getRotation().angle + rotation) % 360));
    out.addPage(p);
  }
  return result(out);
}
async function photoPdf(images) {
  const out = await PDFDocument.create();
  for (const image of images) {
    const embedded = await out.embedJpg(image);
    const p = out.addPage([595, 842]);
    const dims = embedded.scaleToFit(595, 842);
    p.drawImage(embedded, {
      x: (595 - dims.width) / 2,
      y: (842 - dims.height) / 2,
      ...dims,
    });
  }
  return result(out);
}
async function compressPdf(file, maxBytes) {
  const doc = await load(file);
  const blob = await result(doc);
  if (blob.size >= file.size || blob.size > maxBytes)
    throw Error("cannotCompress");
  return blob;
}
const operations = { merge, edit, photoPdf, compressPdf };
self.onmessage = async ({ data }) => {
  try {
    if (!Object.hasOwn(operations, data.operation)) throw Error("invalidInput");
    const blob = await operations[data.operation](...data.args);
    self.postMessage({ blob });
  } catch (e) {
    self.postMessage({
      error: [
        "invalidPages",
        "tooManyPages",
        "invalidFile",
        "cannotCompress",
        "invalidInput",
      ].includes(e.message)
        ? e.message
        : "error",
    });
  }
};
