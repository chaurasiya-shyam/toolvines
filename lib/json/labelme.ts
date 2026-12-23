import { parseDatasetJson } from '@/lib/json/dataset';
import type { ImageSize } from '@/lib/json/yolo';

export function yoloToLabelMe(input: string, size: ImageSize = { width: 1, height: 1 }) {
  const lines = input.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);

  const shapes = lines.map((line, index) => {
    const [classId, xCenter, yCenter, width, height] = line.split(/\s+/).map(Number);

    const xMin = (xCenter - width / 2) * size.width;
    const yMin = (yCenter - height / 2) * size.height;
    const xMax = (xCenter + width / 2) * size.width;
    const yMax = (yCenter + height / 2) * size.height;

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
      imageHeight: size.height,
      imageWidth: size.width,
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
