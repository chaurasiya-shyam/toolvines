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

describe('DropZone large files', () => {
  function sized(name: string, megabytes: number) {
    const file = new File(['%PDF-'], name, { type: 'application/pdf' });
    Object.defineProperty(file, 'size', { value: megabytes * 1024 * 1024 });
    return file;
  }

  test('a file over 25 MB asks first, and Continue anyway hands it to the tool', () => {
    const onFiles = vi.fn();
    const { container, getByRole } = render(<DropZone accept="application/pdf" onFiles={onFiles} />);
    const big = sized('scan.pdf', 60);
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [big] } });
    expect(onFiles).not.toHaveBeenCalled();
    expect(container.textContent).toContain('scan.pdf');
    expect(container.textContent).toContain('on a phone');
    fireEvent.click(getByRole('button', { name: 'Continue anyway' }));
    expect(onFiles).toHaveBeenCalledWith([big]);
  });

  test('Cancel drops the large file', () => {
    const onFiles = vi.fn();
    const { container, getByRole } = render(<DropZone accept="application/pdf" onFiles={onFiles} />);
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [sized('scan.pdf', 30)] } });
    fireEvent.click(getByRole('button', { name: 'Cancel' }));
    expect(onFiles).not.toHaveBeenCalled();
    expect(container.querySelector('input[type="file"]')).not.toBeNull();
  });

  test('files over 100 MB are refused, and a tool limit stays a hard limit', () => {
    const onFiles = vi.fn();
    const { container, rerender } = render(<DropZone accept="application/pdf" onFiles={onFiles} />);
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [sized('huge.pdf', 120)] } });
    expect(container.textContent).toContain('exceeds the maximum size');
    rerender(<DropZone accept="application/pdf" onFiles={onFiles} maxSize={30 * 1024 * 1024} />);
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [sized('scan.pdf', 40)] } });
    expect(container.textContent).toContain('exceeds the maximum size');
    expect(container.textContent).not.toContain('Continue anyway');
    expect(onFiles).not.toHaveBeenCalled();
  });
});
