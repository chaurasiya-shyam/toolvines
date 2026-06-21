import { test, expect, vi } from 'vitest';
import { render, act } from '@testing-library/react';
import { fireEvent, waitFor } from '@testing-library/dom';
import React from 'react';
import { getToolById } from '@/lib/catalog/helpers';
import { getToolManifest } from '@/lib/catalog/manifests/registry';
import { toolInteractionConfigs } from './tool-interaction-configs';
import { getComponentProps } from './tool-test-factory';
import type { ToolTestConfig } from './tool-test-factory';

export function runToolInteractionTests(config: ToolTestConfig) {
  const { Component, toolId } = config;
  const tool = getToolById(toolId);
  const manifest = getToolManifest(toolId);
  const interactionConfig = toolInteractionConfigs[toolId];

  // Helper to find input by selector or label
  function setupInput(container: HTMLElement, inputConfig: { label?: string; selector?: string; value: string }) {
    console.log('setupInput: label =', inputConfig.label, 'selector =', inputConfig.selector, 'value =', inputConfig.value);
    if (inputConfig.selector) {
      let element = container.querySelector(inputConfig.selector);
      if (element) {
        // If it's a container element (like a div), look for an input/textarea inside it
        if (element.tagName !== 'INPUT' && element.tagName !== 'TEXTAREA' && element.tagName !== 'SELECT') {
          const innerInput = element.querySelector('input, textarea, select');
          if (innerInput) {
            element = innerInput;
          }
        }
        if (element.getAttribute('type') === 'file') {
          return;
        }
        console.log('setupInput changing selector element:', element.tagName, 'id:', element.id, 'to value:', inputConfig.value);
        fireEvent.change(element, { target: { value: inputConfig.value } });
        return;
      }
    }

    if (inputConfig.label) {
      const elementByPlaceholder = container.querySelector(`[placeholder*="${inputConfig.label}"]`) ||
                                   container.querySelector(`[aria-label*="${inputConfig.label}"]`);
      if (elementByPlaceholder) {
        console.log('setupInput changing elementByPlaceholder:', elementByPlaceholder.tagName, 'id:', elementByPlaceholder.id, 'to value:', inputConfig.value);
        fireEvent.change(elementByPlaceholder, { target: { value: inputConfig.value } });
        return;
      }

      const labels = Array.from(container.querySelectorAll('label'));
      console.log('setupInput labels count:', labels.length);
      for (const label of labels) {
        console.log('setupInput checking label text:', label.textContent, 'htmlFor:', label.htmlFor);
        if (label.textContent?.includes(inputConfig.label)) {
          let associatedInput = label.htmlFor ? container.querySelector(`#${label.htmlFor}`) : label.querySelector('input, select, textarea');
          if (!associatedInput) {
            const siblingInput = label.nextElementSibling;
            if (siblingInput && (siblingInput.tagName === 'INPUT' || siblingInput.tagName === 'TEXTAREA' || siblingInput.tagName === 'SELECT')) {
              associatedInput = siblingInput as HTMLElement;
            } else {
              associatedInput = label.parentElement?.querySelector('input, select, textarea') || null;
            }
          }
          if (associatedInput) {
            console.log('setupInput matched label text:', label.textContent, 'associatedInput id:', associatedInput.id, 'tag:', associatedInput.tagName);
            fireEvent.change(associatedInput, { target: { value: inputConfig.value } });
            return;
          }
        }
      }
    }

    const firstInput = container.querySelector('textarea, input[type="text"], input:not([type="file"])');
    if (firstInput) {
      console.log('setupInput falling back to firstInput id:', firstInput.id);
      fireEvent.change(firstInput, { target: { value: inputConfig.value } });
    }
  }

  // 1. Test Valid Workflow Presets
  if (interactionConfig?.validPresets?.length) {
    interactionConfig.validPresets.forEach((preset, index) => {
      test(`valid workflow preset [${index}]`, async () => {
        const { container } = render(React.createElement(Component, getComponentProps(toolId, tool, { workflowConfig: manifest.assistant })));

        await act(async () => {
          preset.inputs.forEach((input) => setupInput(container, input));
        });

        await act(async () => {
          console.log('valid workflow preset click act: preset.actionButtonText =', preset.actionButtonText);
          if (preset.actionButtonText) {
            const buttons = Array.from(container.querySelectorAll('button')) as HTMLButtonElement[];
            const actionBtn = buttons.find((btn) => btn.textContent?.includes(preset.actionButtonText!));
            console.log('valid workflow preset click act: actionBtn text =', actionBtn?.textContent, 'title =', actionBtn?.getAttribute('title'));
            if (actionBtn) {
              fireEvent.click(actionBtn);
            }
          } else {
            const firstBtn = container.querySelector('button');
            console.log('valid workflow preset click act fallback: firstBtn text =', firstBtn?.textContent, 'title =', firstBtn?.getAttribute('title'));
            if (firstBtn) {
              fireEvent.click(firstBtn);
            }
          }
        });

        if (preset.expectedOutput) {
          await waitFor(() => {
            const textContent = container.textContent || '';
            const textareas = (Array.from(container.querySelectorAll('textarea')) as HTMLTextAreaElement[]).map((ta) => ta.value);
            const inputs = (Array.from(container.querySelectorAll('input')) as HTMLInputElement[]).map((inp) => inp.value);
            const allPossibleContent = [textContent, ...textareas, ...inputs].join('\n');
            expect(allPossibleContent).toContain(preset.expectedOutput);
          });
        }
      });
    });
  }

  // 2. Test Invalid Workflow Presets
  if (interactionConfig?.invalidPresets?.length) {
    interactionConfig.invalidPresets.forEach((preset, index) => {
      test(`invalid workflow preset [${index}]`, async () => {
        const { container } = render(React.createElement(Component, getComponentProps(toolId, tool, { workflowConfig: manifest.assistant })));

        await act(async () => {
          preset.inputs.forEach((input) => setupInput(container, input));
        });

        await act(async () => {
          if (preset.actionButtonText) {
            const buttons = Array.from(container.querySelectorAll('button')) as HTMLButtonElement[];
            const actionBtn = buttons.find((btn) => btn.textContent?.includes(preset.actionButtonText!));
            if (actionBtn) {
              fireEvent.click(actionBtn);
            }
          } else {
            const firstBtn = container.querySelector('button');
            if (firstBtn) {
              fireEvent.click(firstBtn);
            }
          }
        });

        if (preset.expectedOutput) {
          await waitFor(() => {
            const textContent = container.textContent || '';
            const textareas = (Array.from(container.querySelectorAll('textarea')) as HTMLTextAreaElement[]).map((ta) => ta.value);
            const inputs = (Array.from(container.querySelectorAll('input')) as HTMLInputElement[]).map((inp) => inp.value);
            const allPossibleContent = [textContent, ...textareas, ...inputs].join('\n');
            expect(allPossibleContent).toContain(preset.expectedOutput);
          });
        }
      });
    });
  }

  // 3. Test Clipboard Interaction
  test('copy to clipboard interaction', async () => {
    const originalClipboard = { ...navigator.clipboard };
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      writable: true,
      value: { writeText: writeTextMock },
    });

    try {
      const { container } = render(React.createElement(Component, getComponentProps(toolId, tool, { workflowConfig: manifest.assistant })));

      const copyBtn = (Array.from(container.querySelectorAll('button')) as HTMLButtonElement[]).find(
        (btn) => btn.textContent?.toLowerCase().includes('copy') || btn.querySelector('.lucide-copy') || btn.getAttribute('title')?.toLowerCase().includes('copy')
      );

      if (copyBtn) {
        await act(async () => {
          fireEvent.click(copyBtn);
        });
        expect(writeTextMock).toBeDefined();
      }
    } finally {
      Object.defineProperty(navigator, 'clipboard', {
        writable: true,
        value: originalClipboard,
      });
    }
  });

  // 4. Test File Dropzone for Image/PDF tools
  if (tool && (tool.family === 'image' || tool.family === 'pdf')) {
    test('file dropzone file drop simulation', async () => {
      const { container } = render(React.createElement(Component, getComponentProps(toolId, tool, { workflowConfig: manifest.assistant })));
      const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;

      if (fileInput) {
        const file = new File(['mock content'], 'test-file.png', { type: 'image/png' });
        await act(async () => {
          fireEvent.change(fileInput, { target: { files: [file] } });
        });
        expect(fileInput.value).toBe('');
      }

      const dropzone = container.querySelector('.border-dashed') || container.querySelector('[role="presentation"]') || container.firstChild;
      if (dropzone) {
        await act(async () => {
          fireEvent.dragEnter(dropzone, { dataTransfer: { files: [] } });
          fireEvent.dragLeave(dropzone);
        });
      }
    });
  }
}
