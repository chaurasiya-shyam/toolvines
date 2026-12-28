import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import ImageRotator from './ImageRotator';

const OriginalImage = globalThis.Image;
beforeEach(() => {
  class LoadedImage {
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

function badge() {
  return document.querySelector('div.absolute.top-2.right-2')?.textContent?.trim();
}

function previewName() {
  return document.querySelector('span.truncate.max-w-\\[60\\%\\]')?.textContent;
}

describe('Image rotator queue', () => {
  test('removing an earlier image keeps the same image selected with its own rotation', async () => {
    const { container } = render(<ImageRotator tool={{ id: 'image-rotator' } as never} />);
    await act(async () => {
      fireEvent.change(container.querySelector('input[type=file]') as HTMLInputElement, {
        target: { files: [png('a.png'), png('b.png'), png('c.png')] },
      });
    });
    await waitFor(() => expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(3));

    // Select c.png and rotate it once.
    fireEvent.click(screen.getByLabelText('Remove c.png').parentElement as HTMLElement);
    await waitFor(() => expect(previewName()).toBe('c.png'));
    fireEvent.click(screen.getByRole('button', { name: /\+90°/ }));
    await waitFor(() => expect(badge()).toBe('90°'));

    // Removing a.png must not move the selection to another picture.
    fireEvent.click(screen.getByLabelText('Remove a.png'));
    await waitFor(() => expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(2));
    expect(previewName()).toBe('c.png');
    expect(badge()).toBe('90°');

    // Removing the selected picture selects its neighbour.
    fireEvent.click(screen.getByLabelText('Remove c.png'));
    await waitFor(() => expect(previewName()).toBe('b.png'));
  });
});
