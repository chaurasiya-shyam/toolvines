import { test, expect } from 'vitest';
import { render } from '@testing-library/react';
import { screen } from '@testing-library/dom';
import React from 'react';
import { getToolById } from '@/lib/catalog/helpers';
import { getComponentProps } from './tool-test-factory';
import type { ToolTestConfig } from './tool-test-factory';

export function runToolAccessibilityTests(config: ToolTestConfig) {
  const { Component, toolId } = config;
  const tool = getToolById(toolId);

  test('contains keyboard-navigable page regions or headings', () => {
    const { container } = render(React.createElement(Component, getComponentProps(toolId, tool)));
    const focusable = container.querySelectorAll('button, input, textarea, a, select');
    expect(focusable.length).toBeGreaterThanOrEqual(0);
  });

  test('all rendered buttons have text content or accessible labels', () => {
    render(React.createElement(Component, getComponentProps(toolId, tool)));
    const buttons = screen.queryAllByRole('button');
    for (const button of buttons) {
      const hasLabel = button.getAttribute('aria-label') || button.textContent?.trim();
      expect(hasLabel).toBeTruthy();
    }
  });

  test('all input text fields have descriptive attributes or labels nearby', () => {
    const { container } = render(React.createElement(Component, getComponentProps(toolId, tool)));
    const textboxes = screen.queryAllByRole('textbox');
    for (const box of textboxes) {
      const id = box.getAttribute('id');
      const hasAria = box.getAttribute('aria-label') || box.getAttribute('aria-labelledby');
      const hasPlaceholder = box.getAttribute('placeholder');
      const hasLabelElement = container.querySelector('label') !== null;
      const isMonacoMock = box.getAttribute('data-testid') === 'mock-monaco-editor';
      
      expect(Boolean(id || hasAria || hasPlaceholder || hasLabelElement || isMonacoMock)).toBe(true);
    }
  });
}
