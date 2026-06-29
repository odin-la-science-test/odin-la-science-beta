import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

// ═══════════════════════════════════════════════════════════════════════════
// MODULE TYPES - Shared types for all module pages
// ═══════════════════════════════════════════════════════════════════════════

// ─── Data Table Types ───
export interface ColumnDef<T> {
  key: keyof T | string;
  header: string | ReactNode;
  sortable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
  /**
   * Cell overflow behaviour (AgDR-0209 / Carbon "overflow content"). Defaults to
   * single-line truncation with an ellipsis, bounded to `width`. `'clamp-2'` allows
   * up to two lines then ellipsis (e.g. long breadcrumb paths). `true` keeps the
   * legacy free-wrapping behaviour. The full value stays reachable via the detail
   * panel (tap on mobile) and the hover `title` on plain-text cells.
   */
  wrap?: boolean | 'clamp-2';
  render?: (value: unknown, row: T) => ReactNode;
}

export interface SortConfig {
  key: string;
  direction: 'asc' | 'desc';
}

// ─── Filter Types ───
export interface FilterOption {
  value: string;
  label: string;
  count?: number;
  /**
   * Optional predicate for DERIVED filter options (additive — issue #269). When
   * present, `matchesFilter` calls this instead of the default field-equality
   * check, so an option can match on computed state (e.g. inventory low-stock =
   * `quantity <= minQuantity`, expired = `expirationDate` in the past) rather
   * than a literal field whose value equals the option `value`. An option with
   * no predicate keeps the historical `getValue(item, filter.key) === value`
   * behaviour untouched. `unknown` item type keeps the helper module-agnostic;
   * each config narrows it.
   */
  predicate?: (item: unknown) => boolean;
}

export interface FilterConfig {
  key: string;
  label: string;
  type: 'select' | 'multi-select' | 'boolean' | 'range' | 'favorite';
  options?: FilterOption[];
  icon?: LucideIcon;
  /** Default value applied when no saved state exists (e.g. show only ACTIVE by default) */
  defaultValue?: string | string[];
}

export interface ActiveFilter {
  key: string;
  value: string | string[] | boolean | [number, number];
}

// ─── Stats Types ───
export interface StatItem {
  label: string;
  value: string | number;
  icon?: LucideIcon;
  trend?: {
    value: number;
    direction: 'up' | 'down' | 'neutral';
  };
  color?: 'default' | 'success' | 'warning' | 'destructive';
}

// ─── View Mode Types ───
export type ViewMode = 'table' | 'cards';

// ─── Card Configuration Types ───
export interface CardFieldConfig<T> {
  key: keyof T | string;
  /** Short label displayed (can be abbreviated) */
  label?: string;
  /** Full label for tooltip (if different from label) */
  fullLabel?: string;
  render?: (value: unknown, row: T) => ReactNode;
}

export interface CardConfig<T> {
  /** Main title field (e.g., species name) */
  titleField: keyof T;
  /** Optional subtitle field (e.g., strain) */
  subtitleField?: keyof T;
  /** Optional avatar renderer — displayed to the left of the title */
  avatarRender?: (row: T) => ReactNode;
  /** Badges to display (categories, types, etc.) */
  badges?: CardFieldConfig<T>[];
  /** Description or main info field */
  descriptionField?: keyof T;
  /** Label for description field */
  descriptionLabel?: string;
  /** Grid of key info to show at bottom */
  infoFields?: CardFieldConfig<T>[];
}
