import { describe, expect, test } from 'vitest';
import { FILE_SAVED_EVENT, announceSavedFile, handFileOver, nextStepsFor, takeHandedFile } from './hand-off';

const file = (name: string, type: string) => new File(['x'], name, { type });

describe('handing a file to the next tool', () => {
  test('the next tool gets the file once', () => {
    const photo = file('a.jpg', 'image/jpeg');
    handFileOver(photo);
    expect(takeHandedFile(() => true)).toBe(photo);
    expect(takeHandedFile(() => true)).toBeNull();
  });

  test('a file the tool cannot open is dropped, not kept for a later tool', () => {
    handFileOver(file('a.pdf', 'application/pdf'));
    expect(takeHandedFile(() => false)).toBeNull();
    expect(takeHandedFile(() => true)).toBeNull();
  });

  test('suggests other tools for photos and PDFs, never the current one', () => {
    expect(nextStepsFor(file('a.jpg', 'image/jpeg'), 'image-resizer').map((step) => step.toolId)).not.toContain('image-resizer');
    expect(nextStepsFor(file('a.pdf', 'application/pdf'), 'pdf-merger').map((step) => step.toolId)).not.toContain('pdf-merger');
    expect(nextStepsFor(file('a.zip', 'application/zip'), 'pdf-merger')).toEqual([]);
    expect(nextStepsFor(file('locked.pdf', 'application/pdf'), 'pdf-protector')).toEqual([]);
  });

  test('says whether the page showed its own message', () => {
    expect(announceSavedFile(new Blob(['x']), 'a.txt')).toBe(false);
    const show = (event: Event) => event.preventDefault();
    window.addEventListener(FILE_SAVED_EVENT, show);
    expect(announceSavedFile(new Blob(['x']), 'a.txt')).toBe(true);
    window.removeEventListener(FILE_SAVED_EVENT, show);
  });
});
