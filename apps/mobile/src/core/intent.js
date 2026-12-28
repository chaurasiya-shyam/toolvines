import {
  recognizeRecipe,
  normalizeDigits,
} from "../../../../lib/local-work/recipes.ts";
export function route(text) {
  if (
    typeof text !== "string" ||
    text.length > 160 ||
    !text.trim() ||
    !/^([\p{L}\p{M}\p{N}\s.,×xX?।-])+$/u.test(text)
  )
    return null;
  const s = normalizeDigits(text.trim()).toLowerCase();
  if (/\d[.,]\d|\d\s*(?:mb|gb|kib|mib)\b|minimum|min\s|न्यूनतम/.test(s))
    return null;
  const kb = s.match(/(\d+)\s*(?:kb|केबी|के बी)/);
  const amount = kb ? Number(kb[1]) : undefined;
  if (
    amount !== undefined &&
    (!Number.isSafeInteger(amount) || amount < 1 || amount > 20000)
  )
    return null;
  const pdf = /pdf|पीडीएफ|पी डी एफ/.test(s);
  if (pdf) {
    const matches = [
      [/merge|जोड़|जोड|मिल/, "merge"],
      [/compress|छोट|कम|संपीड़/, "pdfCompress"],
      [/photo|फोटो|image|चित्र/, "photoPdf"],
      [/split|page|पेज|पन्न/, "edit"],
    ].filter(([pattern]) => pattern.test(s));
    if (matches.length !== 1 && matches.length > 0) return null;
    return { tool: matches[0]?.[1] || "reader", kb: amount };
  }
  const recipe = recognizeRecipe(s);
  if (recipe?.kind === "image")
    return {
      tool: "image",
      kb: recipe.maxKb,
      width: recipe.width,
      height: recipe.height,
    };
  if (recipe?.kind === "application") return { tool: "pack" };
  if (recipe?.kind === "land") return { tool: "land" };
  const matches = [
    [/age|उम्र|आयु/, "age"],
    [/emi|ईएमआई|किस्त/, "emi"],
    [/gst|जीएसटी/, "gst"],
    [/ocr|टेक्स्ट निकाल|पाठ निकाल/, "ocr"],
  ].filter(([pattern]) => pattern.test(s));
  return matches.length === 1 ? { tool: matches[0][1] } : null;
}
export { calculate, age } from "../../../../lib/local-work/calculators.ts";
