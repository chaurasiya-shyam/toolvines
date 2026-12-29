import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getToolById } from '@/lib/catalog';
import { defineToolTests } from '@/test-utils/tool-test-factory';
import AnnotateImage from './AnnotateImage';

defineToolTests({ Component: AnnotateImage, toolId: 'annotate-image' });

describe('AnnotateImage', () => {
  it('adds, undoes and deletes marks with the keyboard only', () => {
    render(<AnnotateImage tool={getToolById('annotate-image')!} />);
    fireEvent.click(screen.getByRole('button', { name: 'Try it with a sample picture' }));
    const canvas = screen.getByRole('img', { name: /Picture with 0 marks/ });

    fireEvent.click(screen.getByRole('button', { name: 'Hide' }));
    fireEvent.keyDown(canvas, { key: 'Enter' });
    expect(screen.getByRole('img', { name: /Picture with 1 mark\./ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Black' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.keyDown(document.body, { key: 'Delete' });
    expect(screen.getByRole('img', { name: /Picture with 0 marks/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getByRole('img', { name: /Picture with 1 mark\./ })).toBeInTheDocument();
  });

  it('adds typed text once and ignores empty text', () => {
    render(<AnnotateImage tool={getToolById('annotate-image')!} />);
    fireEvent.click(screen.getByRole('button', { name: 'Try it with a sample picture' }));
    fireEvent.click(screen.getByRole('button', { name: 'Text' }));
    fireEvent.keyDown(screen.getByRole('img', { name: /Picture with/ }), { key: 'Enter' });
    const box = screen.getByRole('textbox', { name: 'Text to add' });
    fireEvent.change(box, { target: { value: 'Click here' } });
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(screen.getByRole('img', { name: /Picture with 1 mark\./ })).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole('img', { name: /Picture with/ }), { key: 'Enter' });
    fireEvent.blur(screen.getByRole('textbox', { name: 'Text to add' }));
    expect(screen.getByRole('img', { name: /Picture with 1 mark\./ })).toBeInTheDocument();
  });
});
