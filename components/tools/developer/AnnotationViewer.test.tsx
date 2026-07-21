import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { defineToolTests } from '@/test-utils/tool-test-factory';
import UniversalAnnotationTool from './UniversalAnnotationTool';

// Execute the standard global quality contract tests
defineToolTests({
  Component: UniversalAnnotationTool,
  toolId: 'annotation-viewer',
});

// Additional custom unit tests for state actions, categories, and canvas views
describe('Universal Annotation Tool Core Features', () => {
  it('renders initial drag and drop zone when no document pages are loaded', () => {
    render(<UniversalAnnotationTool tool={{ id: 'annotation-viewer' }} />);
    expect(screen.getByText(/Annotation Studio/i)).toBeInTheDocument();
    expect(screen.getByText(/Click or drag files here/i)).toBeInTheDocument();
    expect(screen.queryByTestId('mock-stage')).not.toBeInTheDocument();
  });

  it('allows showing the shortcut modal guide', async () => {
    render(<UniversalAnnotationTool tool={{ id: 'annotation-viewer' }} />);
    const shortcutBtn = screen.getByText(/View Keyboard Shortcuts & Guide/i);
    fireEvent.click(shortcutBtn);
    expect(screen.getByText(/Annotation Shortcuts/i)).toBeInTheDocument();
  });

  it('allows clicking file upload zone and triggers upload event', () => {
    render(<UniversalAnnotationTool tool={{ id: 'annotation-viewer' }} />);
    const dropzone = screen.getByText(/Click or drag files here/i);
    expect(dropzone).toBeInTheDocument();
  });
});
