import { useEffect } from 'react';

import { type StatusBarItem, useStatusBarStore } from '@/stores/status-bar-store';

// ═══════════════════════════════════════════════════════════════════════════
// USE STATUS BAR ITEMS - Hook for modules to register contextual items
//
// Usage:
//   useStatusBarItems('bacteriology', [
//     { id: 'bacteriology:count', position: 'left', text: '34 bacteria' },
//     { id: 'bacteriology:filtered', position: 'left', text: '12 filtered' },
//   ]);
//
// Items are automatically cleaned up when the component unmounts.
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Register status bar items for a module. Items are set on mount/update
 * and automatically removed (by prefix) on unmount.
 *
 * @param prefix - Module prefix used for cleanup (e.g. 'bacteriology')
 * @param items - Array of status bar items to display. MUST be a stable reference
 *   (memoize it via `useMemo` in the caller) — the effect re-runs on reference change.
 */
export function useStatusBarItems(prefix: string, items: StatusBarItem[]) {
  const setItems = useStatusBarStore((s) => s.setItems);
  const removeByPrefix = useStatusBarStore((s) => s.removeByPrefix);

  useEffect(() => {
    if (items.length > 0) {
      setItems(items);
    }
    // Cleanup: remove all items for this module when unmounting
    return () => {
      removeByPrefix(`${prefix}:`);
    };
    // `items` must be a stable reference (callers memoize it via useMemo). Depending on the
    // reference avoids JSON.stringify, which silently drops the non-serializable `onClick`
    // handler and would otherwise register a stale callback.
  }, [prefix, items, setItems, removeByPrefix]);
}
