import { openWord } from "../../../../lib/document/word-pages.ts";
import { wordToPdf } from "../../../../lib/document/pages-to-pdf.ts";
import { pdfToWord } from "../../../../lib/document/pdf-to-docx.ts";
import { LIMIT, OPS, openReader, pageCanvas } from "./pdf";

async function checkWord(file) {
  if (!file || file.size < 100 || file.size > LIMIT.bytes)
    throw Error("invalidFile");
  const [p, k] = new Uint8Array(await file.slice(0, 2).arrayBuffer());
  if (p !== 0x50 || k !== 0x4b) throw Error("notWord");
}
export async function showWord(file, stage) {
  await checkWord(file);
  try {
    return await openWord(file, stage);
  } catch {
    throw Error("badWord");
  }
}
export async function makePdf(file, title, onProgress) {
  await checkWord(file);
  try {
    return await wordToPdf(file, title, (page, total) =>
      onProgress?.({ key: "writingPage", page, total }),
    );
  } catch {
    throw Error("badWord");
  }
}
/** With `lang`, scanned pages are read too. */
export async function makeWord(file, title, { password, lang }, onProgress) {
  const doc = await openReader(file, { password, fontNames: true });
  let reader;
  try {
    const total = doc.numPages;
    const read = async (page) => {
      reader ??= await (await import("./ocr")).openTextReader(lang);
      const canvas = await pageCanvas(doc, page, 2600);
      const text = await reader.read(canvas);
      canvas.width = canvas.height = 0;
      return text;
    };
    let page = 0;
    return await pdfToWord(
      doc,
      OPS,
      title,
      () => {
        page = Math.min(total, page + 1);
        onProgress?.({ key: "readingPage", page, total });
      },
      lang ? read : undefined,
    );
  } finally {
    await reader?.close();
    await doc.destroy();
  }
}
/** Plain text of a photo, or of every page of a PDF. */
export async function readText(file, lang, onProgress) {
  const ocr = await import("./ocr");
  if (!file.type.includes("pdf") && !/\.pdf$/i.test(file.name || "")) {
    const photo = await ocr.photoForReading(file);
    const reader = await ocr.openTextReader(lang);
    try {
      return (await reader.read(photo)).trim();
    } finally {
      await reader.close();
    }
  }
  const doc = await openReader(file);
  let reader;
  try {
    const parts = [];
    for (let page = 1; page <= doc.numPages; page++) {
      onProgress?.({ key: "readingPage", page, total: doc.numPages });
      const content = await (await doc.getPage(page)).getTextContent();
      let text = content.items
        .map((i) => (i.str ?? "") + (i.hasEOL ? "\n" : ""))
        .join("");
      if (text.replace(/\s/g, "").length < 20) {
        reader ??= await ocr.openTextReader(lang);
        text = await reader.read(await pageCanvas(doc, page, 2600));
      }
      parts.push(text.trim());
    }
    return parts.join("\n\n").trim();
  } finally {
    await reader?.close();
    await doc.destroy();
  }
}
