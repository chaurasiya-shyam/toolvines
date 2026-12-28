/* Classic isolated worker. Inputs are local ArrayBuffers; no remote user data requests. */
"use strict";
const MiB = 1024 * 1024;
const MAX_INPUT = 12 * MiB;
const MAX_OUTPUT = 20 * MiB;
const MAX_PAGES = 80;
function fail() {
  throw new Error("invalid");
}
function pdfHeader(buffer) {
  const bytes = new Uint8Array(buffer);
  return (
    bytes.length >= 8 &&
    bytes[0] === 37 &&
    bytes[1] === 80 &&
    bytes[2] === 68 &&
    bytes[3] === 70 &&
    bytes[4] === 45
  );
}
function parseRange(text, pages) {
  if (
    typeof text !== "string" ||
    text.length > 240 ||
    !/^\d+(?:-\d+)?(?:,\d+(?:-\d+)?)*$/.test(text)
  )
    fail();
  const indices = [];
  for (const segment of text.split(",")) {
    const [start, end = start] = segment.split("-").map(Number);
    if (
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end) ||
      start < 1 ||
      end < start ||
      end > pages
    )
      fail();
    for (let i = start; i <= end; i++) {
      if (indices.includes(i - 1) || indices.length >= MAX_PAGES) fail();
      indices.push(i - 1);
    }
  }
  return indices;
}
async function transform(data) {
  const { kind, files, range = "" } = data;
  if (
    !["merge", "extract", "photos"].includes(kind) ||
    !Array.isArray(files) ||
    files.length < 1 ||
    files.length > 8
  )
    fail();
  if (
    (kind === "merge" && files.length < 2) ||
    (kind === "extract" && files.length !== 1)
  )
    fail();
  let total = 0;
  for (const entry of files) {
    if (
      !(entry.bytes instanceof ArrayBuffer) ||
      entry.bytes.byteLength === 0 ||
      entry.bytes.byteLength > MAX_INPUT
    )
      fail();
    total += entry.bytes.byteLength;
  }
  if (total > MAX_INPUT) fail();
  importScripts("/libs/pdf/pdf-lib.min.js");
  const { PDFDocument, PDFName } = self.PDFLib;
  const result = await PDFDocument.create();
  for (const entry of files) {
    if (kind === "photos") {
      if (
        !Number.isSafeInteger(entry.width) ||
        !Number.isSafeInteger(entry.height) ||
        entry.width < 1 ||
        entry.height < 1 ||
        entry.width * entry.height > 16000000
      )
        fail();
      const embedded = await result.embedJpg(entry.bytes);
      if (embedded.width !== entry.width || embedded.height !== entry.height)
        fail();
      const scale = Math.min(1, 595 / embedded.width, 842 / embedded.height);
      const width = embedded.width * scale,
        height = embedded.height * scale;
      result
        .addPage([width, height])
        .drawImage(embedded, { x: 0, y: 0, width, height });
    } else {
      if (!pdfHeader(entry.bytes)) fail();
      const source = await PDFDocument.load(entry.bytes, {
        ignoreEncryption: false,
        throwOnInvalidObject: true,
      });
      const pages = source.getPageCount();
      if (pages < 1 || pages > MAX_PAGES) fail();
      const indexes =
        kind === "extract" ? parseRange(range, pages) : source.getPageIndices();
      if (result.getPageCount() + indexes.length > MAX_PAGES) fail();
      // Remove these from the source pages before copying: the copier follows
      // every reference, so links/widgets would otherwise pull unselected pages,
      // comments and form values into the saved file even if deleted afterwards.
      for (const index of indexes) {
        const node = source.getPage(index).node;
        node.delete(PDFName.of("Annots"));
        node.delete(PDFName.of("AA"));
        node.delete(PDFName.of("B"));
      }
      for (const page of await result.copyPages(source, indexes)) {
        // Deliberately omit annotations (including interactive form fields and links) and page actions.
        // This is not a certified sanitization or redaction engine.
        page.node.delete(PDFName.of("Annots"));
        page.node.delete(PDFName.of("AA"));
        page.node.delete(PDFName.of("B"));
        result.addPage(page);
      }
    }
  }
  const pages = result.getPageCount();
  if (pages < 1 || pages > MAX_PAGES) fail();
  const bytes = await result.save();
  if (
    !(bytes instanceof Uint8Array) ||
    bytes.byteLength === 0 ||
    bytes.byteLength > MAX_OUTPUT
  )
    fail();
  const buffer = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength,
  );
  const reopened = await PDFDocument.load(buffer, {
    ignoreEncryption: false,
    throwOnInvalidObject: true,
  });
  if (reopened.getPageCount() !== pages || !pdfHeader(buffer)) fail();
  return { buffer, pages };
}
self.onmessage = async ({ data }) => {
  try {
    const output = await transform(data);
    self.postMessage({ ok: true, ...output }, [output.buffer]);
  } catch {
    self.postMessage({ ok: false });
  }
};
