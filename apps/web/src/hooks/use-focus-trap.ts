import { type RefObject, useEffect } from 'react';

// Tabbable selector — interactive elements that participate in sequential focus
// navigation. Excludes `tabindex="-1"` (programmatically focusable but skipped
// by Tab) and disabled controls.
const TABBABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/**
 * Hand-rolled focus trap for modal overlays that are NOT built on the shared
 * Base-UI `<Dialog>` primitive (which traps for free) — e.g. the `motion.div`
 * bottom-sheet / slide-in overlays in the LOCAL-0035 panel/dialog matrix, where
 * the spring animation needs a raw `motion.div`.
 *
 * While `active`, Tab / Shift+Tab cycle within `containerRef`, honouring the
 * overlay's `aria-modal="true"` promise (WCAG 2.4.3 Focus Order) instead of
 * letting focus escape into the (visually but not semantically) inert
 * background. On deactivation, focus is restored to the element that was
 * focused before the trap engaged (the trigger), per the dialog APG pattern.
 *
 * The container itself should carry `tabIndex={-1}` and receive initial focus;
 * this hook only manages the Tab boundary + restore.
 */
export function useFocusTrap(containerRef: RefObject<HTMLElement | null>, active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      // The selector already excludes :disabled and tabindex="-1". We do NOT
      // filter on layout-based visibility (offsetParent): it is null for the
      // whole tree under a position:fixed overlay and in jsdom, and these
      // overlays render their controls conditionally (never display:none), so
      // every match is operable.
      const tabbables = Array.from(container.querySelectorAll<HTMLElement>(TABBABLE_SELECTOR));

      const first = tabbables[0];
      const last = tabbables.at(-1);
      // Nothing tabbable inside: keep focus pinned on the container.
      if (!first || !last) {
        e.preventDefault();
        container.focus();
        return;
      }

      const activeEl: HTMLElement | null = document.activeElement as HTMLElement | null;

      if (e.shiftKey) {
        // Shift+Tab off the first (or off the container) wraps to the last.
        if (activeEl === first || activeEl === container) {
          e.preventDefault();
          last.focus();
        }
      } else if (activeEl === last) {
        // Tab off the last wraps to the first.
        e.preventDefault();
        first.focus();
      }
    };

    container.addEventListener('keydown', handleKeyDown);
    return () => {
      container.removeEventListener('keydown', handleKeyDown);
      // Restore focus to the trigger if it is still in the document.
      if (previouslyFocused && document.contains(previouslyFocused)) {
        previouslyFocused.focus();
      }
    };
  }, [active, containerRef]);
}
