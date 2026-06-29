import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  applyWorkspaceSnapshot,
  captureWorkspaceSnapshot,
  getSnapshotKey,
  isApplyingWorkspaceSnapshot,
} from './workspace-snapshot';

// AgDR-0111 coverage: workspace snapshot capture/restore across the 6 layout
// stores. Uses the real stores (Zustand works in vitest) — capture is
// read-only; apply mutates + toggles the re-entrancy guard via a timer.

afterEach(() => {
  vi.useRealTimers();
});

describe('getSnapshotKey', () => {
  it('returns the module path in normal mode and the split sentinel in split mode', () => {
    expect(getSnapshotKey('/lab/notes', false)).toBe('/lab/notes');
    expect(getSnapshotKey('/lab/notes', true)).toBe('__split__');
  });
});

describe('captureWorkspaceSnapshot', () => {
  it('captures the full layout shape; split extras only in split mode', () => {
    const normal = captureWorkspaceSnapshot(false);

    // structural fields always present
    expect(normal).toMatchObject({
      primaryZone: expect.objectContaining({ stack: expect.any(Array) }),
      secondaryZone: expect.objectContaining({ stack: expect.any(Array) }),
      panelPlacements: expect.any(Object),
    });
    expect(typeof normal.bottomPanelVisible).toBe('boolean');
    expect(typeof normal.primaryMode).toBe('string');
    expect(typeof normal.viewMode).toBe('string');
    // not split → no split extras
    expect(normal.splitDirection).toBeUndefined();
    expect(normal.splitPanelSizes).toBeUndefined();

    const split = captureWorkspaceSnapshot(true);
    expect(split.splitPanelSizes).toEqual(expect.any(Array));
  });

  it('excludes activity-panel entries from panelPlacements', () => {
    const snap = captureWorkspaceSnapshot(false);
    expect(Object.values(snap.panelPlacements)).not.toContain('activity-panel');
  });

  it('deep-copies zone stacks (no reference sharing with the store)', () => {
    const a = captureWorkspaceSnapshot(false);
    const b = captureWorkspaceSnapshot(false);
    expect(a.primaryZone.stack).not.toBe(b.primaryZone.stack);
  });
});

describe('applyWorkspaceSnapshot', () => {
  it('toggles the re-entrancy guard true → false after the settle timeout', () => {
    vi.useFakeTimers();
    const snapshot = captureWorkspaceSnapshot(false);

    expect(isApplyingWorkspaceSnapshot()).toBe(false);
    applyWorkspaceSnapshot(snapshot);
    // guard is held through the synchronous store writes...
    expect(isApplyingWorkspaceSnapshot()).toBe(true);
    // ...and released on the next tick (setTimeout 50ms)
    vi.advanceTimersByTime(60);
    expect(isApplyingWorkspaceSnapshot()).toBe(false);
  });

  it('round-trips a captured snapshot without throwing', () => {
    const snapshot = captureWorkspaceSnapshot(true);
    expect(() => applyWorkspaceSnapshot(snapshot)).not.toThrow();
  });

  it('applies horizontal/vertical layout sizes when the snapshot carries them', () => {
    // force the optional size arrays so the `if (snapshot.*Sizes)` apply
    // branches are exercised (capture may leave them null)
    const snapshot = {
      ...captureWorkspaceSnapshot(true),
      horizontalSizes: [40, 60],
      verticalSizes: [70, 30],
    };
    expect(() => applyWorkspaceSnapshot(snapshot)).not.toThrow();
  });
});
