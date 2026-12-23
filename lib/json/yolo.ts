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

/** YOLO boxes are fractions of the image, so other formats need its size in pixels. */
export interface ImageSize {
  width: number;
  height: number;
}

export function yoloToCoco(input: string, size: ImageSize = { width: 1, height: 1 }) {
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
      Number(((label.xCenter - label.width / 2) * size.width).toFixed(6)),
      Number(((label.yCenter - label.height / 2) * size.height).toFixed(6)),
      Number((label.width * size.width).toFixed(6)),
      Number((label.height * size.height).toFixed(6)),
    ],
    area: Number((label.width * size.width * label.height * size.height).toFixed(6)),
    iscrowd: 0,
  }));

  const categories = Array.from(new Set(validated.labels.map((label) => label.classId))).map((classId) => ({
    id: classId + 1,
    name: `class_${classId}`,
  }));

  return {
    ok: true as const,
    output: JSON.stringify({
      images: [{ id: 1, file_name: 'image.jpg', width: size.width, height: size.height }],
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

  const data = parsed.data as {
    imageWidth?: number;
    imageHeight?: number;
    shapes?: Array<{ label: string; points: number[][]; shape_type?: string }>;
  };
  const imageWidth = Number(data.imageWidth);
  const imageHeight = Number(data.imageHeight);
  if (!(imageWidth > 0) || !(imageHeight > 0)) {
    return {
      ok: false as const,
      error: 'This LabelMe file has no imageWidth and imageHeight, which YOLO needs to scale the boxes.',
      issues: [],
    };
  }
  const classMap = new Map<string, number>();

  const drawable = (data.shapes ?? []).filter((shape) => (shape.points ?? []).length >= 2);
  const rows = drawable.map((shape) => {
    if (!classMap.has(shape.label)) {
      classMap.set(shape.label, classMap.size);
    }

    // A circle is stored as its centre and one point on the edge. Every other shape uses all its points.
    let xs = shape.points.map((point) => point[0]);
    let ys = shape.points.map((point) => point[1]);
    if (shape.shape_type === 'circle') {
      const radius = Math.hypot(xs[1] - xs[0], ys[1] - ys[0]);
      xs = [xs[0] - radius, xs[0] + radius];
      ys = [ys[0] - radius, ys[0] + radius];
    }
    const limit = (value: number, max: number) => Math.min(max, Math.max(0, value)) / max;
    const xMin = limit(Math.min(...xs), imageWidth);
    const xMax = limit(Math.max(...xs), imageWidth);
    const yMin = limit(Math.min(...ys), imageHeight);
    const yMax = limit(Math.max(...ys), imageHeight);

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
