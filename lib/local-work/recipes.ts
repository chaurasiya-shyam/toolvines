/** Bounded, local intent recognition; never sends, submits, or executes external commands. */
export type Recipe = { kind: 'image'; maxKb?: number; width?: number; height?: number } | { kind: 'application' } | { kind: 'land' };
export function normalizeDigits(input: string) {
  return input.replace(/[०-९]/g, digit => String(digit.charCodeAt(0) - 0x966));
}
export function recognizeRecipe(input: string): Recipe | null {
  if (input.length > 160) return null;
  const text = normalizeDigits(input).toLowerCase().trim();
  // Ignore text containing URLs, shell-like characters, or identifiers; this isn't a general chatbot.
  if (!/^[\p{L}\p{M}\p{N}\s.,×xX?।-]+$/u.test(text)) return null;
  if (/\b(?:application|form|aavedan|avedan)\b|आवेदन|फॉर्म/.test(text)) return { kind: 'application' };
  if (/\b(?:bigha|biswa|land|acre|hectare|jameen)\b|बीघा|बिस्वा|जमीन|ज़मीन|एकड़|हेक्टेयर/.test(text)) return { kind: 'land' };
  if (!/\b(?:photo|image|signature|tasveer|hastakshar)\b|फोटो|तस्वीर|हस्ताक्षर/.test(text)) return null;
  if (/\d[.,]\d|\b(?:mb|gb|mib|kib)\b|एमबी|जीबी|\b(?:minimum|min|at least)\b|न्यूनतम|कम से कम/.test(text)) return null;
  const kb = [...text.matchAll(/(\d+)\s*(?:kb\b|केबी)/g)];
  const pixels = [...text.matchAll(/(\d+)\s*[x×]\s*(\d+)/g)];
  if (kb.length > 1 || pixels.length > 1) return null;
  const maxKb = kb[0] ? Number(kb[0][1]) : undefined;
  const width = pixels[0] ? Number(pixels[0][1]) : undefined;
  const height = pixels[0] ? Number(pixels[0][2]) : undefined;
  if (maxKb !== undefined && (maxKb < 1 || maxKb > 20000)) return null;
  if (width !== undefined && height !== undefined && (width < 1 || height < 1 || width > 8192 || height > 8192 || width * height > 16000000)) return null;
  return { kind:'image', maxKb, width, height };
}

export type LandUnit = 'm2' | 'hectare' | 'acre' | 'bigha' | 'biswa';
const STANDARD: Partial<Record<LandUnit,number>> = { m2: 1, hectare: 10000, acre: 4046.8564224 };
export function convertLand(value: number, from: LandUnit, to: LandUnit, squareMetresPerBigha: number, biswaPerBigha: number): number {
  if (!Number.isFinite(value) || value <= 0 || value > 1e9) throw new Error('invalid');
  const factor = (unit: LandUnit): number => {
    if (STANDARD[unit]) return STANDARD[unit]!;
    if (!Number.isFinite(squareMetresPerBigha) || squareMetresPerBigha <= 0 || squareMetresPerBigha > 1e7) throw new Error('factor');
    if (unit === 'bigha') return squareMetresPerBigha;
    if (!Number.isFinite(biswaPerBigha) || biswaPerBigha <= 0 || biswaPerBigha > 1e4) throw new Error('factor');
    return squareMetresPerBigha / biswaPerBigha;
  };
  return value * factor(from) / factor(to);
}
