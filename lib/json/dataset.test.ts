import { describe, test, expect } from 'vitest';
import { yoloToLabelMe } from './labelme';
import { validateYoloLabels, yoloToCoco, labelmeToYolo } from './yolo';
import { validateCocoDataset, cocoToYolo } from './coco';

describe('Dataset Utilities', () => {
  describe('YOLO Labels', () => {
    const validYolo = '0 0.500000 0.500000 0.200000 0.200000\n1 0.300000 0.400000 0.100000 0.150000';
    const invalidYolo = '0 nan 0.500000 0.200000 0.200000';

    test('validates valid YOLO format successfully', () => {
      const res = validateYoloLabels(validYolo);
      expect(res.ok).toBe(true);
      expect(res.labels.length).toBe(2);
      expect(res.labels[0].classId).toBe(0);
      expect(res.labels[0].xCenter).toBe(0.5);
    });

    test('detects invalid YOLO labels', () => {
      const res = validateYoloLabels(invalidYolo);
      expect(res.ok).toBe(false);
      expect(res.issues.some((issue) => issue.severity === 'error')).toBe(true);
    });

    test('converts YOLO to COCO json structure', () => {
      const res = yoloToCoco(validYolo);
      expect(res.ok).toBe(true);
      if (res.ok) {
        const coco = JSON.parse(res.output);
        expect(coco.annotations.length).toBe(2);
        expect(coco.categories.length).toBe(2);
        expect(coco.annotations[0].bbox).toEqual([0.4, 0.4, 0.2, 0.2]);
      }
    });
  });

  describe('COCO Dataset', () => {
    const validCoco = JSON.stringify({
      images: [{ id: 1, file_name: 'img1.jpg', width: 640, height: 480 }],
      categories: [{ id: 10, name: 'car' }],
      annotations: [{ id: 1, image_id: 1, category_id: 10, bbox: [100, 80, 50, 40] }],
    });

    test('validates valid COCO dataset successfully', () => {
      const res = validateCocoDataset(validCoco);
      expect(res.ok).toBe(true);
      expect(res.issues.length).toBe(0);
    });

    test('detects missing images/annotations/categories error', () => {
      const invalidCoco = JSON.stringify({
        images: [],
      });
      const res = validateCocoDataset(invalidCoco);
      expect(res.ok).toBe(false);
      expect(res.issues.some((i) => i.severity === 'error')).toBe(true);
    });

    test('converts COCO to YOLO label format', () => {
      const res = cocoToYolo(validCoco);
      expect(res.ok).toBe(true);
      if (res.ok) {
        const lines = res.output.trim().split('\n');
        expect(lines.length).toBe(1);
        const parts = lines[0].split(' ').map(Number);
        expect(parts[0]).toBe(0); // Index of class 10 (first class) is 0
        // xCenter = (100 + 50/2)/640 = 125/640 = 0.1953125
        expect(parts[1]).toBeCloseTo(0.195312, 5);
      }
    });
  });

  describe('LabelMe Dataset', () => {
    test('converts LabelMe shapes to YOLO rows', () => {
      const labelme = JSON.stringify({
        imageWidth: 100,
        imageHeight: 200,
        shapes: [
          {
            label: 'cat',
            points: [
              [10, 20],
              [30, 40],
            ],
          },
        ],
      });
      const res = labelmeToYolo(labelme);
      expect(res.ok).toBe(true);
      if (res.ok) {
        const parts = res.output.split(' ').map(Number);
        expect(parts[0]).toBe(0); // class 0
        expect(parts[1]).toBe(0.2); // xCenter
        expect(parts[2]).toBe(0.15); // yCenter
        expect(parts[3]).toBe(0.2); // width
        expect(parts[4]).toBe(0.1); // height
      }
    });

    test('boxes every polygon point and circles, and needs the image size', () => {
      const file = {
        imageWidth: 100,
        imageHeight: 100,
        shapes: [
          { label: 'a', shape_type: 'polygon', points: [[10, 10], [50, 20], [40, 70]] },
          { label: 'b', shape_type: 'circle', points: [[50, 50], [60, 50]] },
        ],
      };
      const res = labelmeToYolo(JSON.stringify(file));
      if (!res.ok) throw new Error(res.error);
      expect(res.output).toBe('0 0.300000 0.400000 0.400000 0.600000\n1 0.500000 0.500000 0.200000 0.200000');
      expect(labelmeToYolo(JSON.stringify({ shapes: file.shapes })).ok).toBe(false);
    });

    test('scales YOLO boxes to the image size', () => {
      const size = { width: 200, height: 100 };
      const coco = yoloToCoco('0 0.5 0.5 0.2 0.4', size);
      if (!coco.ok) throw new Error(coco.error);
      expect(JSON.parse(coco.output).annotations[0].bbox).toEqual([80, 30, 40, 40]);
      expect(JSON.parse(yoloToLabelMe('0 0.5 0.5 0.2 0.4', size).output).shapes[0].points).toEqual([[80, 30], [120, 70]]);
    });
  });
});
