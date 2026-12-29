import { PDFDocument, degrees } from "pdf-lib";
const LIMIT = {
  bytes: 50 * 1024 * 1024,
  pages: 300,
  totalBytes: 100 * 1024 * 1024,
};
async function bytes(file) {
  if (!file || file.size < 5 || file.size > LIMIT.bytes)
    throw Error("invalidFile");
  return new Uint8Array(await file.arrayBuffer());
}
async function load(file) {
  let doc;
  try {
    doc = await PDFDocument.load(await bytes(file));
  } catch (e) {
    throw Error(/encrypt/i.test(e?.message) ? "lockedTool" : "invalidFile");
  }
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
    files.length > 30 ||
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
async function edit(file, pages) {
  const doc = await load(file);
  const total = doc.getPageCount();
  if (
    !pages.length ||
    pages.length > LIMIT.pages ||
    pages.some(
      ({ page, turn }) =>
        !Number.isSafeInteger(page) ||
        page < 1 ||
        page > total ||
        ![0, 90, 180, 270].includes(turn),
    )
  )
    throw Error("invalidPages");
  const out = await PDFDocument.create();
  const copies = await out.copyPages(
    doc,
    pages.map(({ page }) => page - 1),
  );
  for (const [i, copy] of copies.entries()) {
    if (pages[i].turn)
      copy.setRotation(
        degrees((copy.getRotation().angle + pages[i].turn) % 360),
      );
    out.addPage(copy);
  }
  return result(out);
}
async function photoPdf(images) {
  const out = await PDFDocument.create();
  for (const image of images) {
    const photo = await out.embedJpg(image);
    // A4, turned to match the photo.
    const [width, height] =
      photo.width > photo.height ? [842, 595] : [595, 842];
    const size = photo.scaleToFit(width, height);
    out.addPage([width, height]).drawImage(photo, {
      x: (width - size.width) / 2,
      y: (height - size.height) / 2,
      ...size,
    });
  }
  return result(out);
}
const operations = { merge, edit, photoPdf };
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
        "lockedTool",
        "invalidInput",
      ].includes(e.message)
        ? e.message
        : "error",
    });
  }
};
