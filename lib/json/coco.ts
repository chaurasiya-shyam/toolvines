import { parseDatasetJson, type DatasetIssue } from '@/lib/json/dataset';

type CocoImage = { id: number; file_name: string; width?: number; height?: number };
type CocoCategory = { id: number; name: string };
type CocoAnnotation = { id: number; image_id: number; category_id: number; bbox?: number[] };

type CocoDataset = {
  images?: CocoImage[];
  categories?: CocoCategory[];
  annotations?: CocoAnnotation[];
};

export function validateCocoDataset(input: string) {
  const parsed = parseDatasetJson(input);
  if (!parsed.ok) {
    return parsed;
  }

  const data = parsed.data as CocoDataset;
  const issues: DatasetIssue[] = [];

  if (!Array.isArray(data.images)) {
    issues.push({ severity: 'error', message: 'Missing images array.' });
  }

  if (!Array.isArray(data.categories)) {
    issues.push({ severity: 'error', message: 'Missing categories array.' });
  }

  if (!Array.isArray(data.annotations)) {
    issues.push({ severity: 'error', message: 'Missing annotations array.' });
  }

  const imageIds = new Set((data.images ?? []).map((image) => image.id));
  const categoryIds = new Set((data.categories ?? []).map((category) => category.id));

  (data.annotations ?? []).forEach((annotation) => {
    if (!imageIds.has(annotation.image_id)) {
      issues.push({ severity: 'error', message: `Annotation ${annotation.id} references missing image_id ${annotation.image_id}.` });
    }

    if (!categoryIds.has(annotation.category_id)) {
      issues.push({ severity: 'error', message: `Annotation ${annotation.id} references missing category_id ${annotation.category_id}.` });
    }

    if (annotation.bbox && annotation.bbox.length !== 4) {
      issues.push({ severity: 'warning', message: `Annotation ${annotation.id} bbox should contain 4 numbers.` });
    }
  });

  return {
    ok: issues.every((issue) => issue.severity !== 'error'),
    issues,
    data,
  };
}

export function cocoToYolo(input: string) {
  const validated = validateCocoDataset(input);
  if (!validated.ok) {
    return {
      ok: false as const,
      error: 'COCO validation failed. Fix errors before conversion.',
      issues: validated.issues,
    };
  }

  const data = validated.data as CocoDataset;
  const imageById = new Map((data.images ?? []).map((image) => [image.id, image]));
  const categoryIndex = new Map((data.categories ?? []).map((category, index) => [category.id, index]));

  const labels = (data.annotations ?? []).map((annotation) => {
    const image = imageById.get(annotation.image_id);
    const bbox = annotation.bbox ?? [0, 0, 0, 0];
    const width = image?.width ?? 1;
    const height = image?.height ?? 1;

    const xCenter = (bbox[0] + bbox[2] / 2) / width;
    const yCenter = (bbox[1] + bbox[3] / 2) / height;
    const w = bbox[2] / width;
    const h = bbox[3] / height;

    return `${categoryIndex.get(annotation.category_id) ?? 0} ${xCenter.toFixed(6)} ${yCenter.toFixed(6)} ${w.toFixed(6)} ${h.toFixed(6)}`;
  });

  return {
    ok: true as const,
    output: labels.join('\n'),
    issues: validated.issues,
  };
}
