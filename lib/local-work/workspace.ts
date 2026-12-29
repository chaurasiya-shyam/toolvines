import { recognizeRecipe, type Recipe } from "./recipes";
import type { PdfTask } from "./pdf";
export type WorkCalculator = "age" | "gst" | "emi";
export type WorkspaceRecipe =
  | Recipe
  | { kind: "pdf"; task?: PdfTask }
  | { kind: "calculator"; task?: WorkCalculator };
export function routeWorkspace(input: string): WorkspaceRecipe | null {
  if (
    input.length > 160 ||
    !/^[\p{L}\p{M}\p{N}\s.,×xX?।-]+$/u.test(input.trim())
  )
    return null;
  const q = input.toLowerCase();
  if (/\bpdf\b|पीडीएफ|पी डी एफ/.test(q)) {
    if (/\b(?:photo|image)\b|फोटो|तस्वीर/.test(q))
      return { kind: "pdf", task: "photos" };
    if (/\b(?:extract|split|page)\b|पन्न|पेज|निकाल/.test(q))
      return { kind: "pdf", task: "extract" };
    return { kind: "pdf", task: "merge" };
  }
  if (/\bgst\b|जीएसटी/.test(q)) return { kind: "calculator", task: "gst" };
  if (/\bemi\b|ईएमआई|किस्त/.test(q)) return { kind: "calculator", task: "emi" };
  if (/\bage\b|उम्र|आयु/.test(q)) return { kind: "calculator", task: "age" };
  return recognizeRecipe(input);
}
