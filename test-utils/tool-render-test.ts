import { test, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';
import { getToolById } from '@/lib/catalog/helpers';
import { getToolManifest } from '@/lib/catalog/manifests/registry';
import { getComponentProps } from './tool-test-factory';
import type { ToolTestConfig } from './tool-test-factory';

export function runToolRenderTests(config: ToolTestConfig) {
  const { Component, toolId } = config;
  const tool = getToolById(toolId);
  const manifest = getToolManifest(toolId);

  test('mounts and renders successfully', () => {
    const { container } = render(React.createElement(Component, getComponentProps(toolId, tool, { workflowConfig: manifest.assistant })));
    expect(container).toBeTruthy();
  });

  test('displays component structures', () => {
    const { container } = render(React.createElement(Component, getComponentProps(toolId, tool, { workflowConfig: manifest.assistant })));
    expect(container.firstChild).not.toBeNull();
    expect(container.innerHTML.length).toBeGreaterThan(0);
  });

  test('does not throw console errors on initial load', () => {
    const originalError = console.error;
    const errorSpy = vi.fn();
    console.error = errorSpy;

    try {
      render(React.createElement(Component, getComponentProps(toolId, tool, { workflowConfig: manifest.assistant })));
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      console.error = originalError;
    }
  });
}
