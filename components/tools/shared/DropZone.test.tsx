import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { DropZone } from './DropZone';
import { checkImageReadable } from '@/lib/validation';

vi.mock('@/lib/validation', () => ({ checkImageReadable: vi.fn() }));

describe('DropZone image validation ownership', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('createImageBitmap', vi.fn());
    vi.mocked(checkImageReadable).mockResolvedValue('Damaged image');
  });
  afterEach(() => vi.unstubAllGlobals());

  test('default tools retain the image readability gate', async () => {
    const onFiles = vi.fn();
    const { container } = render(<DropZone accept="image/png" onFiles={onFiles} />);
    const file = new File(['invalid'], 'sample.png', { type: 'image/png' });
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } });
    await waitFor(() => expect(checkImageReadable).toHaveBeenCalledWith(file));
    await waitFor(() => expect(container.textContent).toContain('Damaged image'));
    expect(onFiles).not.toHaveBeenCalled();
  });

  test('header-validating tools receive original bytes without pre-decoding', () => {
    const onFiles = vi.fn();
    const { container } = render(<DropZone accept="image/png" onFiles={onFiles} imageValidation="tool" />);
    const file = new File(['invalid'], 'sample.png', { type: 'image/png' });
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } });
    expect(onFiles).toHaveBeenCalledWith([file]);
    expect(checkImageReadable).not.toHaveBeenCalled();
  });

  test('delegation does not disable file-size limits', () => {
    const onFiles = vi.fn();
    const { container } = render(<DropZone accept="image/png" onFiles={onFiles} imageValidation="tool" maxSize={2} />);
    const file = new File(['invalid'], 'sample.png', { type: 'image/png' });
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } });
    expect(container.textContent).toContain('exceeds the maximum size');
    expect(onFiles).not.toHaveBeenCalled();
    expect(checkImageReadable).not.toHaveBeenCalled();
  });
});

describe('DropZone duplicate files', () => {
  test('keeps different files that share a name and skips the same file picked twice', () => {
    const onFiles = vi.fn();
    const { container } = render(<DropZone accept="application/pdf" multiple onFiles={onFiles} />);
    const first = new File(['first'], 'page1.pdf', { type: 'application/pdf', lastModified: 1 });
    const other = new File(['other file'], 'page1.pdf', { type: 'application/pdf', lastModified: 2 });
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [first, other, first] } });
    expect(onFiles).toHaveBeenCalledWith([first, other]);
  });
});
