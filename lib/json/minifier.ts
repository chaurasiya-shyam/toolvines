import { parseJsonInput } from '@/lib/json/parser';

export type MinifyResult = {
  ok: true;
  output: string;
  beforeBytes: number;
  afterBytes: number;
  savingsPercent: number;
} | {
  ok: false;
  error: string;
};

export function minifyJson(input: string): MinifyResult {
  const parsed = parseJsonInput(input);

  if (!parsed.ok) {
    return {
      ok: false,
      error: parsed.error,
    };
  }

  const beforeBytes = new Blob([input]).size;
  const output = JSON.stringify(parsed.value);
  const afterBytes = new Blob([output]).size;
  const savingsPercent = beforeBytes > 0 ? Math.max(0, Math.round(((beforeBytes - afterBytes) / beforeBytes) * 100)) : 0;

  return {
    ok: true,
    output,
    beforeBytes,
    afterBytes,
    savingsPercent,
  };
}
