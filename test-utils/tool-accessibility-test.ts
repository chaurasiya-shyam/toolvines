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

  test('renders at least one keyboard-reachable control', () => {
    const { container } = render(React.createElement(Component, getComponentProps(toolId, tool)));
    const focusable = Array.from(
      container.querySelectorAll<HTMLElement>('button, input, textarea, a[href], select, [tabindex]'),
    ).filter((el) => el.getAttribute('tabindex') !== '-1' && !el.hasAttribute('disabled'));
    expect(focusable.length, `${toolId} renders no keyboard-reachable control`).toBeGreaterThan(0);
  });

  test('all rendered buttons have text content or accessible labels', () => {
    render(React.createElement(Component, getComponentProps(toolId, tool)));
    const buttons = screen.queryAllByRole('button');
    for (const button of buttons) {
      const hasLabel = button.getAttribute('aria-label') || button.textContent?.trim();
      expect(hasLabel).toBeTruthy();
    }
  });

  test('every text field has its own accessible name', () => {
    const { container } = render(React.createElement(Component, getComponentProps(toolId, tool)));
    const textboxes = screen.queryAllByRole('textbox');
    const unnamed: string[] = [];
    for (const box of textboxes) {
      if (box.getAttribute('data-testid') === 'mock-ace-editor') continue;
      const id = box.getAttribute('id');
      const labelledBy = (box.getAttribute('aria-labelledby') || '')
        .split(/\s+/)
        .filter(Boolean)
        .some((ref) => (container.ownerDocument.getElementById(ref)?.textContent || '').trim().length > 0);
      const named =
        Boolean(box.getAttribute('aria-label')?.trim()) ||
        labelledBy ||
        Boolean(box.getAttribute('title')?.trim()) ||
        Boolean(box.getAttribute('placeholder')?.trim()) ||
        Boolean(box.closest('label')) ||
        Boolean(id && Array.from(container.querySelectorAll('label')).some((label) => label.htmlFor === id));
      if (!named) unnamed.push(box.outerHTML.slice(0, 120));
    }
    expect(unnamed, `${toolId}: text fields without a label, aria-label or placeholder`).toEqual([]);
  });
}
