import { useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';

import { toast } from '@/hooks/use-toast';
import i18n from '@/i18n';
import { registry } from '@/lib/module-registry';
import {
  useActivityBarStore,
  useBottomPanelStore,
  useCommandPaletteStore,
  useEditorGroupsStore,
  useTabsStore,
  useWorkspaceStore,
} from '@/stores';
import { useHistoryStore } from '@/stores/history-store';
import {
  eventMatchesCombo,
  type KeybindingActionId,
  useKeybindingsStore,
} from '@/stores/keybindings-store';

// ═══════════════════════════════════════════════════════════════════════════
// USE KEYBOARD SHORTCUTS - Global keyboard shortcuts
// Desktop only - Centralised to avoid conflicts
// Reads bindings from the keybindings store (user-customisable)
// ═══════════════════════════════════════════════════════════════════════════

interface KeyboardShortcutsOptions {
  enabled?: boolean;
}

/**
 * One template for the goToTab1..goToTab8 handlers (one concept: "activate the
 * tab at index i and navigate to it"), replacing 8 copy-pasted bodies that
 * differed only in the index.
 */
function makeGoToTab(
  index: number,
  tabs: { path: string }[],
  goToTab: (index: number) => void,
  navigate: (path: string) => void | Promise<unknown>,
): () => void {
  return () => {
    const tab = tabs[index];
    if (tab) {
      goToTab(index);
      void navigate(tab.path);
    }
  };
}

/** Customizable bindings matched in order (lastTab is handled separately, with cycling). */
const MATCHABLE_ACTIONS: KeybindingActionId[] = [
  'commandPalette',
  'toggleSidebar',
  'toggleTabBar',
  'toggleActivityBar',
  'toggleFocusMode',
  'toggleBottomPanel',
  'toggleSplit',
  'nextTab',
  'previousTab',
  'goToTab1',
  'goToTab2',
  'goToTab3',
  'goToTab4',
  'goToTab5',
  'goToTab6',
  'goToTab7',
  'goToTab8',
  'historyUndo',
  'historyRedo',
  'quickCapture',
];

/**
 * Run an undo/redo on the active route's module scope (AgDR-0197). A no-op (empty
 * or exhausted scope) tells the user via a toast instead of silently doing
 * nothing — the gap that made undo "feel broken" even when wired correctly.
 */
function runHistoryNavigation(direction: 'undo' | 'redo'): void {
  const scope = registry.getByRoute(window.location.pathname)?.id ?? '__global__';
  const history = useHistoryStore.getState();
  const can = direction === 'undo' ? history.canUndo(scope) : history.canRedo(scope);
  if (!can) {
    toast({
      title: i18n.t(direction === 'undo' ? 'history.nothingToUndo' : 'history.nothingToRedo'),
    });
    return;
  }
  void (direction === 'undo' ? history.undo(scope) : history.redo(scope));
}

/** True when focus is in a text input, textarea, or contenteditable element. */
function isTypingTarget(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
  );
}

/** Alt+A tab cycling (Alt+Tab-style): first press ping-pongs, holding Alt cycles forward. */
function cycleLastTab(
  isCyclingRef: { current: boolean },
  anchorTabIdRef: { current: string | null },
  navigateToActiveTab: () => void,
) {
  const store = useTabsStore.getState();
  if (store.tabs.length <= 1) return;

  if (!isCyclingRef.current) {
    // First press: start cycling session
    isCyclingRef.current = true;
    anchorTabIdRef.current = store.activeTabId;

    // First action = go to last active tab (ping-pong)
    if (store.lastActiveTabId && store.tabs.some((t) => t.id === store.lastActiveTabId)) {
      store.goToLastTab();
    } else {
      // No last tab memorised, just go to next
      store.goToNextTab();
    }
  } else {
    // Alt still held, subsequent presses: cycle to next tab
    store.goToNextTab();
  }

  navigateToActiveTab();
}

/** Match the event against all customizable bindings and run the first match. */
function runMatchingBinding(
  event: KeyboardEvent,
  getEffectiveCombo: (actionId: KeybindingActionId) => Parameters<typeof eventMatchesCombo>[1],
  handlers: Record<KeybindingActionId, () => void>,
): void {
  for (const actionId of MATCHABLE_ACTIONS) {
    if (eventMatchesCombo(event, getEffectiveCombo(actionId))) {
      event.preventDefault();
      handlers[actionId]();
      return;
    }
  }
}

/**
 * Hook to manage all the application's global keyboard shortcuts.
 * Desktop only - Shortcuts are active only on screens >= 1024px.
 * Shortcuts are read from the keybindings store (customizable).
 *
 * Alt+A behaviour mirrors Windows Alt+Tab:
 *  - Quick press (Alt+A then release Alt): ping-pong between the two most recent tabs.
 *  - Hold Alt and press A repeatedly: cycle through tabs one by one.
 *  - Release Alt: confirm the current tab and memorise it for future ping-pong.
 */
export function useKeyboardShortcuts(options: KeyboardShortcutsOptions = {}) {
  const { enabled = true } = options;
  const navigate = useNavigate();

  // Stores
  const {
    toggle: toggleCommandPalette,
    close: closeCommandPalette,
    isOpen: isCommandPaletteOpen,
  } = useCommandPaletteStore();
  const { toggleTabBar, toggleFocusMode } = useWorkspaceStore();
  const { toggleActivityBar, togglePanel } = useActivityBarStore();
  const { tabs, goToTab } = useTabsStore();
  const { getEffectiveCombo, recordingActionId } = useKeybindingsStore();

  // ─── Alt+A tab-cycling state (like Alt+Tab on Windows) ───
  // When Alt is held and 'A' is pressed repeatedly, we cycle through tabs.
  // anchorTabId = the tab we were on BEFORE the cycling session started.
  // When Alt is released, the anchor becomes the lastActiveTabId for future ping-pong.
  const isCyclingRef = useRef(false);
  const anchorTabIdRef = useRef<string | null>(null);

  // Check if we're on desktop
  const isDesktop = useCallback(() => {
    return typeof window !== 'undefined' && window.innerWidth >= 1024;
  }, []);

  /** Navigate to the currently active tab */
  const navigateToActiveTab = useCallback(() => {
    const { tabs: currentTabs, activeTabId } = useTabsStore.getState();
    const active = currentTabs.find((tab) => tab.id === activeTabId);
    if (active) void navigate(active.path);
  }, [navigate]);

  // ─── Action handlers map ───
  const actionHandlers = useCallback(
    (): Record<KeybindingActionId, () => void> => ({
      commandPalette: toggleCommandPalette,
      toggleTabBar,
      toggleSidebar: () => togglePanel('explorer'),
      toggleActivityBar,
      toggleFocusMode,
      nextTab: () => {
        useTabsStore.getState().goToNextTab();
        navigateToActiveTab();
      },
      previousTab: () => {
        useTabsStore.getState().goToPreviousTab();
        navigateToActiveTab();
      },
      lastTab: () => {
        // This is handled specially in handleKeyDown — see Alt+A cycling logic.
        // Fallback: simple ping-pong
        useTabsStore.getState().goToLastTab();
        navigateToActiveTab();
      },
      // goToTab1..goToTab8: activate the tab at index i-1 and navigate to it
      // (one shared body via makeGoToTab — see helper above).
      goToTab1: makeGoToTab(0, tabs, goToTab, navigate),
      goToTab2: makeGoToTab(1, tabs, goToTab, navigate),
      goToTab3: makeGoToTab(2, tabs, goToTab, navigate),
      goToTab4: makeGoToTab(3, tabs, goToTab, navigate),
      goToTab5: makeGoToTab(4, tabs, goToTab, navigate),
      goToTab6: makeGoToTab(5, tabs, goToTab, navigate),
      goToTab7: makeGoToTab(6, tabs, goToTab, navigate),
      goToTab8: makeGoToTab(7, tabs, goToTab, navigate),
      toggleBottomPanel: () => {
        useBottomPanelStore.getState().toggleVisible();
      },
      toggleSplit: () => {
        useEditorGroupsStore.getState().toggleSplit();
      },
      historyUndo: () => runHistoryNavigation('undo'),
      historyRedo: () => runHistoryNavigation('redo'),
      quickCapture: () => {
        // Opens the notes panel in the activity bar
        const abStore = useActivityBarStore.getState();
        abStore.togglePanel('notes');
        // Focus the capture field after a short delay (the panel must open first)
        setTimeout(() => {
          const input = document.querySelector<HTMLElement>('[data-quick-capture-input]');
          input?.focus();
        }, 100);
      },
    }),
    [
      toggleCommandPalette,
      toggleTabBar,
      togglePanel,
      toggleActivityBar,
      toggleFocusMode,
      tabs,
      goToTab,
      navigate,
      navigateToActiveTab,
    ],
  );

  // Handle keyboard shortcuts
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Skip if not on desktop
      if (!isDesktop()) return;

      // Skip if currently recording a new keybinding (let the recorder handle it)
      if (recordingActionId) return;

      // Skip if user is typing — only allow Escape to close the command palette
      if (isTypingTarget(event.target)) {
        if (event.key === 'Escape' && isCommandPaletteOpen) {
          event.preventDefault();
          closeCommandPalette();
        }
        return;
      }

      // ─── Escape (always hardcoded — not rebindable) ───
      if (event.key === 'Escape') {
        if (isCommandPaletteOpen) {
          event.preventDefault();
          closeCommandPalette();
        }
        return;
      }

      // ─── Special handling for lastTab (Alt+A cycling like Alt+Tab) ───
      if (eventMatchesCombo(event, getEffectiveCombo('lastTab'))) {
        event.preventDefault();
        cycleLastTab(isCyclingRef, anchorTabIdRef, navigateToActiveTab);
        return;
      }

      // ─── Match against all customizable keybindings ───
      runMatchingBinding(event, getEffectiveCombo, actionHandlers());
    },
    [
      isDesktop,
      recordingActionId,
      isCommandPaletteOpen,
      closeCommandPalette,
      actionHandlers,
      getEffectiveCombo,
      navigateToActiveTab,
    ],
  );

  // ─── Handle Alt release: end cycling session ───
  const handleKeyUp = useCallback((event: KeyboardEvent) => {
    // When Alt is released and we were in a cycling session, commit the selection.
    // The anchor (where we started) becomes the lastActiveTabId for future ping-pong.
    if (event.key === 'Alt' && isCyclingRef.current) {
      isCyclingRef.current = false;
      const store = useTabsStore.getState();
      if (anchorTabIdRef.current && store.tabs.some((t) => t.id === anchorTabIdRef.current)) {
        // Set lastActiveTabId to the anchor so next Alt+A ping-pongs back
        store.setActiveTab(store.activeTabId!); // no-op for active, but we need to set lastActive
        // Directly patch lastActiveTabId to the anchor
        useTabsStore.setState({ lastActiveTabId: anchorTabIdRef.current });
      }
      anchorTabIdRef.current = null;
    }
  }, []);

  // Register event listeners
  useEffect(() => {
    if (!enabled) return;

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [enabled, handleKeyDown, handleKeyUp]);
}
