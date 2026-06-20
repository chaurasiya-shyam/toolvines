import { test, expect } from 'vitest';
import { render } from '@testing-library/react';
import React from 'react';
import { getToolById } from '@/lib/catalog/helpers';
import { getComponentProps } from './tool-test-factory';
import type { ToolTestConfig } from './tool-test-factory';

export function runToolPerformanceTests(config: ToolTestConfig) {
  const { Component, toolId } = config;
  const tool = getToolById(toolId);

  test('initial renders in less than 1000ms', () => {
    const start = performance.now();
    render(React.createElement(Component, getComponentProps(toolId, tool)));
    const duration = performance.now() - start;
    expect(duration).toBeLessThan(1000);
  });
}
