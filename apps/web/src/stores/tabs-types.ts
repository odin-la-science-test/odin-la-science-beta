// ═══════════════════════════════════════════════════════════════════════════
// TABS TYPES — Type definitions and constants for the tabs store
// ═══════════════════════════════════════════════════════════════════════════

import { randomBase36 } from '@/lib/random-id';

export interface Tab {
  id: string;
  path: string;
  title: string;
  icon: string;
  svgIcon?: string;
  /** Module registry id — used to match drill-down navigations to the same tab */
  moduleId?: string;
  // Tab context for session restore
  scrollPosition?: number;
  filters?: Record<string, string[]>;
  selectedItemId?: number | string;
  /** Pinned tabs are locked to the left and cannot be closed accidentally */
  pinned?: boolean;
  /** Tab group id for color-coded grouping (null = ungrouped) */
  groupId?: string | null;
}

/** Tab group definition */
export interface TabGroup {
  id: string;
  label: string;
  color: string; // Tailwind-compatible color key
}

// Available group colors. Display names go through i18n via `labelKey` (config-
// object indirection per CONVENTIONS §General conventions #3 — the keys are added
// manually in the locale JSON); the consumer renders them with `t(color.labelKey)`.
export const TAB_GROUP_COLORS = [
  { id: 'red', labelKey: 'tabs.groups.colors.red', value: 'rgb(239 68 68)' },
  { id: 'orange', labelKey: 'tabs.groups.colors.orange', value: 'rgb(249 115 22)' },
  { id: 'amber', labelKey: 'tabs.groups.colors.amber', value: 'rgb(245 158 11)' },
  { id: 'green', labelKey: 'tabs.groups.colors.green', value: 'rgb(34 197 94)' },
  { id: 'emerald', labelKey: 'tabs.groups.colors.emerald', value: 'rgb(16 185 129)' },
  { id: 'cyan', labelKey: 'tabs.groups.colors.cyan', value: 'rgb(6 182 212)' },
  { id: 'blue', labelKey: 'tabs.groups.colors.blue', value: 'rgb(59 130 246)' },
  { id: 'violet', labelKey: 'tabs.groups.colors.violet', value: 'rgb(139 92 246)' },
  { id: 'pink', labelKey: 'tabs.groups.colors.pink', value: 'rgb(236 72 153)' },
] as const;

export type TabGroupColorId = (typeof TAB_GROUP_COLORS)[number]['id'];

export const MAX_CLOSED_HISTORY = 10;

/** Generates a unique ID for tabs */
export const generateTabId = () => `tab-${Date.now()}-${randomBase36(7)}`;
