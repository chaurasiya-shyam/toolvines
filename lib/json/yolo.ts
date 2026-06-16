import { parseDatasetJson, type DatasetIssue } from '@/lib/json/dataset';

type YoloLabel = {
  classId: number;
  xCenter: number;
  yCenter: number;
  width: number;
  height: number;
};

function parseYoloLines(input: string) {
  const lines = input.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  return lines.map((line) => {
    const [classId, xCenter, yCenter, width, height] = line.split(/\s+/).map(Number);
    return {
      classId,
      xCenter,
      yCenter,
      width,
      height,
    } satisfies YoloLabel;
  });
}

export function validateYoloLabels(input: string) {
  const issues: DatasetIssue[] = [];
  const labels = parseYoloLines(input);

  labels.forEach((label, index) => {
    if ([label.xCenter, label.yCenter, label.width, label.height].some((value) => Number.isNaN(value))) {
      issues.push({ severity: 'error', message: `Line ${index + 1}: invalid numeric label values.` });
      return;
    }

    if (label.width <= 0 || label.height <= 0) {
      issues.push({ severity: 'error', message: `Line ${index + 1}: bounding box width and height must be > 0.` });
    }

    if ([label.xCenter, label.yCenter, label.width, label.height].some((value) => value < 0 || value > 1)) {
      issues.push({ severity: 'warning', message: `Line ${index + 1}: values are expected in normalized [0, 1] range.` });
    }
  });

  return {
    ok: issues.every((issue) => issue.severity !== 'error'),
    labels,
    issues,
  };
}

export function yoloToCoco(input: string) {
  const validated = validateYoloLabels(input);
  if (!validated.ok) {
    return {
      ok: false as const,
      error: 'YOLO validation failed.',
      issues: validated.issues,
    };
  }

  const annotations = validated.labels.map((label, index) => ({
    id: index + 1,
    image_id: 1,
    category_id: label.classId + 1,
    bbox: [
      Number((label.xCenter - label.width / 2).toFixed(6)),
      Number((label.yCenter - label.height / 2).toFixed(6)),
      Number(label.width.toFixed(6)),
      Number(label.height.toFixed(6)),
    ],
    area: Number((label.width * label.height).toFixed(6)),
    iscrowd: 0,
  }));

  const categories = Array.from(new Set(validated.labels.map((label) => label.classId))).map((classId) => ({
    id: classId + 1,
    name: `class_${classId}`,
  }));

  return {
    ok: true as const,
    output: JSON.stringify({
      images: [{ id: 1, file_name: 'image.jpg', width: 1, height: 1 }],
      categories,
      annotations,
    }, null, 2),
    issues: validated.issues,
  };
}

export function labelmeToYolo(input: string) {
  const parsed = parseDatasetJson(input);
  if (!parsed.ok) {
    return {
      ok: false as const,
      error: 'Invalid LabelMe JSON input.',
      issues: parsed.issues,
    };
  }

  const data = parsed.data as { shapes?: Array<{ label: string; points: number[][] }> };
  const classMap = new Map<string, number>();

  const rows = (data.shapes ?? []).map((shape) => {
    if (!classMap.has(shape.label)) {
      classMap.set(shape.label, classMap.size);
    }

    const [p1, p2] = shape.points;
    const xMin = Math.min(p1?.[0] ?? 0, p2?.[0] ?? 0);
    const yMin = Math.min(p1?.[1] ?? 0, p2?.[1] ?? 0);
    const xMax = Math.max(p1?.[0] ?? 0, p2?.[0] ?? 0);
    const yMax = Math.max(p1?.[1] ?? 0, p2?.[1] ?? 0);

    const xCenter = (xMin + xMax) / 2;
    const yCenter = (yMin + yMax) / 2;
    const width = xMax - xMin;
    const height = yMax - yMin;

    return `${classMap.get(shape.label) ?? 0} ${xCenter.toFixed(6)} ${yCenter.toFixed(6)} ${width.toFixed(6)} ${height.toFixed(6)}`;
  });

  return {
    ok: true as const,
    output: rows.join('\n'),
    issues: [],
  };
}
