import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('@/lib/image-processing/browser', async (original) => ({
  ...(await original<typeof import('@/lib/image-processing/browser')>()),
  inspectImage: async () => ({ width: 40, height: 30 }),
}));

import ImageCompressor from './ImageCompressor';
import UniversalImageConverter from './UniversalImageConverter';

// jsdom never loads images; resolve every <img>/Image as a 40x30 picture.
const OriginalImage = globalThis.Image;
beforeEach(() => {
  class LoadedImage {
    width = 40;
    height = 30;
    naturalWidth = 40;
    naturalHeight = 30;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(_value: string) { setTimeout(() => this.onload?.(), 0); }
  }
  (globalThis as { Image: unknown }).Image = LoadedImage;
});
afterEach(() => {
  (globalThis as { Image: unknown }).Image = OriginalImage;
});

function png(name: string) {
  return new File([new Uint8Array(64)], name, { type: 'image/png' });
}

async function pick(input: HTMLInputElement, files: File[]) {
  await act(async () => {
    fireEvent.change(input, { target: { files } });
  });
}

function removeButtons() {
  return screen.queryAllByRole('button', { name: /^Remove / }).map((button) => button.getAttribute('aria-label'));
}

describe.each([
  ['Image Compressor', () => <ImageCompressor tool={{ id: 'image-compressor', name: 'Image Compressor' } as never} />],
  ['Image Converter', () => <UniversalImageConverter tool={{ id: 'universal-image-converter', name: 'Image Converter' } as never} />],
])('%s batch queue', (_name, renderTool) => {
  test('"Add more" adds to the queue, and one image can be removed', async () => {
    const { container } = render(renderTool());
    await pick(container.querySelector('input[type=file]') as HTMLInputElement, [png('a.png'), png('b.png')]);
    await waitFor(() => expect(removeButtons()).toEqual(['Remove a.png', 'Remove b.png']));

    const addMore = screen.getByLabelText('Add more images') as HTMLInputElement;
    await pick(addMore, [png('c.png')]);
    await waitFor(() => expect(removeButtons()).toEqual(['Remove a.png', 'Remove b.png', 'Remove c.png']));
    // The picker is cleared so the same file can be chosen again later.
    expect(addMore.value).toBe('');

    fireEvent.click(screen.getByLabelText('Remove b.png'));
    await waitFor(() => expect(removeButtons()).toEqual(['Remove a.png', 'Remove c.png']));
  });
});
