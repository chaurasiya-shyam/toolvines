/**
 * Robustly extracts and parses JSON objects or arrays from AI / LLM string responses.
 * Handles markdown code blocks, conversational prefixes/suffixes (e.g. "Here is a...", "### SSC 20..."),
 * trailing commas, and control characters.
 */
export function extractJsonFromAiResponse<T = any>(text: string): T {
  if (!text || typeof text !== 'string') {
    throw new Error('AI response is empty or non-string');
  }

  const raw = text.trim();

  // 1. Direct JSON parse attempt
  try {
    return JSON.parse(raw);
  } catch {
    // Continue to advanced extraction
  }

  // 2. Extract content from markdown code block (```json ... ``` or ``` ... ```)
  const codeBlockMatch = raw.match(/```(?:json|JSON)?\s*([\s\S]*?)\s*```/);
  if (codeBlockMatch && codeBlockMatch[1]) {
    const candidate = codeBlockMatch[1].trim();
    try {
      return JSON.parse(candidate);
    } catch {
      // Continue to bracket extraction if candidate contains markdown headers or text
    }
  }

  // 3. Extract JSON object {...} or array [...] via boundary indices
  const firstObj = raw.indexOf('{');
  const lastObj = raw.lastIndexOf('}');
  const firstArr = raw.indexOf('[');
  const lastArr = raw.lastIndexOf(']');

  let startIndex = -1;
  let endIndex = -1;

  if (firstObj !== -1 && lastObj > firstObj) {
    startIndex = firstObj;
    endIndex = lastObj;
  }

  if (firstArr !== -1 && lastArr > firstArr) {
    if (startIndex === -1 || (firstArr < startIndex && lastArr > lastObj)) {
      startIndex = firstArr;
      endIndex = lastArr;
    }
  }

  if (startIndex !== -1 && endIndex !== -1) {
    const jsonCandidate = raw.substring(startIndex, endIndex + 1).trim();
    try {
      return JSON.parse(jsonCandidate);
    } catch {
      // Clean trailing commas and retry
      try {
        const cleaned = jsonCandidate
          .replace(/,\s*([}\]])/g, '$1')
          .replace(/[\u0000-\u001F\u007F-\u009F]/g, '');
        return JSON.parse(cleaned);
      } catch {
        // Fallthrough to final attempt
      }
    }
  }

  // 4. Fallback sanitization
  const sanitized = raw
    .replace(/^```(json|JSON)?/i, '')
    .replace(/```$/, '')
    .replace(/,\s*([}\]])/g, '$1')
    .trim();

  return JSON.parse(sanitized);
}
