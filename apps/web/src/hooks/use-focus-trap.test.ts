import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { useFocusTrap } from './use-focus-trap';

// A focus trap for hand-rolled motion.div dialogs (#328). jsdom does not move
// focus on Tab natively, but the hook intercepts the Tab keydown and calls
// .focus() explicitly — so the boundary wrap + restore are observable here.

function buildOverlay(): {
  container: HTMLDivElement;
  first: HTMLButtonElement;
  last: HTMLButtonElement;
} {
  const container = document.createElement('div');
  container.tabIndex = -1;
  const first = document.createElement('button');
  first.textContent = 'first';
  const middle = document.createElement('button');
  middle.textContent = 'middle';
  const last = document.createElement('button');
  last.textContent = 'last';
  container.append(first, middle, last);
  document.body.append(container);
  return { container, first, last };
}

function tab(target: HTMLElement, shiftKey = false): void {
  target.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true }),
  );
}

describe('useFocusTrap', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('wraps Tab from the last tabbable back to the first', () => {
    const { container, first, last } = buildOverlay();
    const ref = { current: container };
    renderHook(() => useFocusTrap(ref, true));

    last.focus();
    expect(document.activeElement).toBe(last);
    tab(container);
    expect(document.activeElement).toBe(first);
  });

  it('wraps Shift+Tab from the first tabbable to the last', () => {
    const { container, first, last } = buildOverlay();
    const ref = { current: container };
    renderHook(() => useFocusTrap(ref, true));

    first.focus();
    tab(container, true);
    expect(document.activeElement).toBe(last);
  });

  it('does not interfere when inactive', () => {
    const { container, last } = buildOverlay();
    const ref = { current: container };
    renderHook(() => useFocusTrap(ref, false));

    last.focus();
    tab(container);
    // No trap engaged → focus stays where jsdom left it (no wrap to first).
    expect(document.activeElement).toBe(last);
  });

  it('restores focus to the previously-focused element on deactivation', () => {
    const trigger = document.createElement('button');
    trigger.textContent = 'trigger';
    document.body.append(trigger);
    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    const { container } = buildOverlay();
    const ref = { current: container };
    const { unmount } = renderHook(() => useFocusTrap(ref, true));

    container.focus();
    expect(document.activeElement).toBe(container);
    unmount();
    // On teardown the trap returns focus to the trigger (dialog APG pattern).
    expect(document.activeElement).toBe(trigger);
  });
});
