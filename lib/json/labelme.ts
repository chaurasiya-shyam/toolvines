import { parseDatasetJson } from '@/lib/json/dataset';

export function yoloToLabelMe(input: string) {
  const lines = input.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);

  const shapes = lines.map((line, index) => {
    const [classId, xCenter, yCenter, width, height] = line.split(/\s+/).map(Number);

    const xMin = xCenter - width / 2;
    const yMin = yCenter - height / 2;
    const xMax = xCenter + width / 2;
    const yMax = yCenter + height / 2;

    return {
      label: `class_${Number.isNaN(classId) ? index : classId}`,
      points: [
        [Number(xMin.toFixed(6)), Number(yMin.toFixed(6))],
        [Number(xMax.toFixed(6)), Number(yMax.toFixed(6))],
      ],
      shape_type: 'rectangle',
      flags: {},
    };
  });

  return {
    ok: true as const,
    output: JSON.stringify({
      version: '5.0.1',
      flags: {},
      shapes,
      imagePath: 'image.jpg',
      imageData: null,
      imageHeight: 1,
      imageWidth: 1,
    }, null, 2),
  };
}

export function validateLabelMe(input: string) {
  const parsed = parseDatasetJson(input);
  if (!parsed.ok) {
    return parsed;
  }

  const data = parsed.data as { shapes?: unknown[] };

  if (!Array.isArray(data.shapes)) {
    return {
      ok: false,
      issues: [{ severity: 'error' as const, message: 'LabelMe JSON must include shapes array.' }],
      data,
    };
  }

  return {
    ok: true,
    issues: [],
    data,
  };
}
