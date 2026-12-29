import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('@/components/tools/shared/PdfViewer', () => ({ default: () => null }));

import ImageToPdf from './ImageToPdf';

let counter = 0;
let revoked: string[] = [];
const originalCreate = URL.createObjectURL;
const originalRevoke = URL.revokeObjectURL;

beforeEach(() => {
  counter = 0;
  revoked = [];
  URL.createObjectURL = vi.fn(() => `blob:thumb-${++counter}`);
  URL.revokeObjectURL = vi.fn((url: string) => { revoked.push(url); });
});

afterEach(() => {
  URL.createObjectURL = originalCreate;
  URL.revokeObjectURL = originalRevoke;
});

function image(name: string) {
  // DropZone rejects images smaller than 1 KB for this tool.
  return new File([new Uint8Array(2048)], name, { type: 'image/png' });
}

async function upload(container: HTMLElement, files: File[]) {
  const input = container.querySelector('input[type=file]') as HTMLInputElement;
  await act(async () => {
    fireEvent.change(input, { target: { files } });
  });
}

function queuedNames() {
  return Array.from(document.querySelectorAll('li img')).map((img) => img.getAttribute('alt'));
}

function liveThumbnails() {
  return Array.from(document.querySelectorAll('li img')).map((img) => img.getAttribute('src') ?? '');
}

describe('Image to PDF queue', () => {
  test('removing or moving an image keeps the other thumbnails working', async () => {
    const { container } = render(<ImageToPdf tool={{} as never} />);
    await upload(container, [image('a.png'), image('b.png'), image('c.png')]);
    await waitFor(() => expect(queuedNames()).toEqual(['a.png', 'b.png', 'c.png']));

    fireEvent.click(screen.getByLabelText('Remove b.png'));
    await waitFor(() => expect(queuedNames()).toEqual(['a.png', 'c.png']));
    fireEvent.click(screen.getByLabelText('Move c.png up'));
    await waitFor(() => expect(queuedNames()).toEqual(['c.png', 'a.png']));

    // Only the removed image's URL is released; the queued ones stay usable.
    expect(revoked).toEqual(['blob:thumb-2']);
    for (const src of liveThumbnails()) expect(revoked).not.toContain(src);
  });

  test('a second upload adds to the queue instead of replacing it', async () => {
    const { container } = render(<ImageToPdf tool={{} as never} />);
    await upload(container, [image('a.png')]);
    await waitFor(() => expect(queuedNames()).toEqual(['a.png']));
    await upload(container, [image('b.png'), image('c.png')]);
    await waitFor(() => expect(queuedNames()).toEqual(['a.png', 'b.png', 'c.png']));
    expect(screen.getByText('3 image(s) queued')).toBeTruthy();
    expect(revoked).toEqual([]);
  });
});
