'use client';

import { useEffect, useRef } from 'react';

/**
 * Hook to trap keyboard focus within a container element.
 * Useful for modals, dialogs, and slide-over panels.
 * Handles:
 * - Trapping focus inside focusable children during Tab and Shift+Tab.
 * - Closing the overlay on Escape key press.
 * - Restoring focus to the previously active element when unmounted or deactivated.
 */
export function useFocusTrap(isOpen: boolean, onClose: () => void) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  // Kept in a ref so a new callback on every render does not move the focus back to the start.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!isOpen) return;

    const currentContainer = containerRef.current;
    if (!currentContainer) return;

    const focusableSelector =
      'a[href], area[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), iframe, object, embed, *[tabindex]:not([tabindex="-1"]), *[contenteditable]';

    const getFocusableElements = (): HTMLElement[] => {
      if (!currentContainer) return [];
      const list = Array.from(currentContainer.querySelectorAll<HTMLElement>(focusableSelector));
      return list.filter((el) => {
        const tabIndex = el.getAttribute('tabindex');
        if (tabIndex === '-1') return false;
        
        // Ensure the element is visible
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          style.display !== 'none' &&
          style.visibility !== 'hidden'
        );
      });
    };

    // Store the element that triggered the modal open
    const originalActiveElement = document.activeElement as HTMLElement | null;

    const focusable = getFocusableElements();
    // Small timeout to allow animation or DOM updates to finish
    const timer = setTimeout(() => focusable[0]?.focus(), 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
        return;
      }

      if (e.key === 'Tab') {
        const currentFocusable = getFocusableElements();
        if (currentFocusable.length === 0) {
          e.preventDefault();
          return;
        }

        const first = currentFocusable[0];
        const last = currentFocusable[currentFocusable.length - 1];

        if (e.shiftKey) {
          // Shift + Tab: if focus is on the first element, wrap to the last
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          // Tab: if focus is on the last element, wrap to the first
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
      // Return focus to the triggering element
      if (originalActiveElement && typeof originalActiveElement.focus === 'function') {
        originalActiveElement.focus();
      }
    };
  }, [isOpen]);

  return containerRef;
}
