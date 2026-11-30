// client/src/utils/useAccessibleModal.js
import { useEffect, useRef } from 'react';

/**
 * Custom React hook ensuring WCAG AA compliant modal accessibility:
 * - Traps keyboard focus within the dialog (Tab / Shift+Tab cycling)
 * - Listens for Escape key to dismiss dialog
 * - Auto-focuses the first focusable element (or autoFocus element) on open
 * - Restores focus to the triggering element upon closing
 */
export function useAccessibleModal({ isOpen, onClose }) {
  const dialogRef = useRef(null);
  const previousActiveElementRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    // Save triggering element to return focus later
    previousActiveElementRef.current = document.activeElement;

    const dialogNode = dialogRef.current;
    if (!dialogNode) return;

    const getFocusables = () => {
      const selector = [
        'button:not([disabled])',
        '[href]',
        'input:not([disabled])',
        'select:not([disabled])',
        'textarea:not([disabled])',
        '[tabindex]:not([tabindex="-1"])'
      ].join(', ');
      return Array.from(dialogNode.querySelectorAll(selector));
    };

    // Defer initial focus to next frame
    const timer = setTimeout(() => {
      const focusables = getFocusables();
      if (focusables.length > 0) {
        const target = focusables.find((el) => el.hasAttribute('autofocus')) || focusables[0];
        target.focus();
      } else {
        dialogNode.focus();
      }
    }, 50);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }

      if (e.key === 'Tab') {
        const focusables = getFocusables();
        if (focusables.length === 0) {
          e.preventDefault();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first || document.activeElement === dialogNode) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', handleKeyDown);
      // Return focus to previously active element
      if (
        previousActiveElementRef.current &&
        typeof previousActiveElementRef.current.focus === 'function'
      ) {
        previousActiveElementRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  return dialogRef;
}
