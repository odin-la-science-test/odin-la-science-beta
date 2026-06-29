import { useThemeStore } from '@/stores';
import { usePanelRegistryStore } from '@/stores/panel-registry-store';

/** Resolves the translation key for an item from the panel registry (or fallback) */
export function getItemLabelKey(itemId: string): string {
  const panel = usePanelRegistryStore.getState().panels[itemId];
  if (panel?.label) return panel.label;
  // Built-ins rendered from activity-bar-store before app-panel-bridge
  // registers their panel.label (race window).
  if (itemId === 'explorer') return 'activityBar.explorer';
  if (itemId === 'history') return 'activityBar.history';
  // Object-safe fallback: a bare itemId is often an i18n NAMESPACE (modules:
  // notes, contacts, microplate, … and history). `t(namespace)` returns the
  // whole object → "Objects are not valid as a React child" crash. Always
  // resolve to the leaf `<id>.title` (the module-title convention, registry.ts)
  // — a leaf key always yields a string (the title, or the key if missing),
  // never an object. The real label still comes from panel.label once the
  // panel registers; this only guards the pre-registration render.
  return `${itemId}.title`;
}

// ─── Density-aware sizing for activity bar ──────────────────────────────

export function useActivityBarDensity() {
  const density = useThemeStore((s) => s.density);
  if (density === 'compact') {
    return { btnSize: 'w-7 h-7', iconSize: 'h-3.5 w-3.5', avatarSize: 'h-5 w-5' };
  }
  // normal & comfortable share the same activity bar sizing
  return { btnSize: 'w-10 h-10', iconSize: 'h-[18px] w-[18px]', avatarSize: 'h-6 w-6' };
}
