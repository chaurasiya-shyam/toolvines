'use client';

import { useEffect } from 'react';

export default function ShortcutListener() {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // 1. Ctrl + Enter or Cmd + Enter: Run calculation or generate draft
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const buttons = Array.from(document.querySelectorAll('button:not([disabled])')) as HTMLButtonElement[];
        
        // Find best match for calculation or action triggers
        const targetBtn = buttons.find((btn) => {
          const txt = btn.textContent?.toLowerCase() || '';
          return (
            txt.includes('calculate') ||
            txt.includes('generate') ||
            txt.includes('merge') ||
            txt.includes('split') ||
            txt.includes('convert') ||
            txt.includes('compress') ||
            txt.includes('run') ||
            txt.includes('apply') ||
            txt.includes('extract')
          );
        });

        const fallbackSubmit = document.querySelector('button[type="submit"]:not([disabled])') as HTMLButtonElement | null;

        if (targetBtn) {
          e.preventDefault();
          targetBtn.click();
        } else if (fallbackSubmit) {
          e.preventDefault();
          fallbackSubmit.click();
        }
      }

      // 2. Escape: Dismiss panels or trigger Clear operations
      if (e.key === 'Escape') {
        const buttons = Array.from(document.querySelectorAll('button:not([disabled])')) as HTMLButtonElement[];
        
        // Find clear/reset buttons
        const clearBtn = buttons.find((btn) => {
          const txt = btn.textContent?.toLowerCase() || '';
          return (
            txt.includes('clear workspace') ||
            txt.includes('clear all') ||
            txt.includes('clear image') ||
            txt.includes('reset')
          );
        });

        if (clearBtn) {
          e.preventDefault();
          clearBtn.click();
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return null;
}
