import type { ComponentType, ReactNode } from 'react';
import type { TFunction } from 'i18next';

import type { ComparisonField } from '@/components/modules/shared/comparison-types';
import type {
  ActiveFilter,
  CardConfig,
  ColumnDef,
  FilterConfig,
  SortConfig,
  StatItem,
} from '@/components/modules/types';
import type { CollectionCapability } from '@/lib/module-registry/types';

import type { MobileMenuItem } from './module-header';

// ═══════════════════════════════════════════════════════════════════════════
// COLLECTION LAYOUT TYPES
// ═══════════════════════════════════════════════════════════════════════════

export const MAX_COMPARISON_ITEMS = 5;

// ─── Render prop types ───

export interface DetailRenderProps<T> {
  item: T;
  onClose: () => void;
  onEdit?: () => void;
}

export interface EditorRenderProps<T> {
  item?: T;
  onSaved: (item: T) => void;
  onCancel: () => void;
  moduleKey: string;
}

// ─── Translation keys ───

export interface CollectionTranslations {
  title: string;
  searchPlaceholder: string;
  loading: string;
  error: string;
  errorDesc: string;
  emptyTitle: string;
  emptyDatabase: string;
  searchNoResults: (query: string) => string;
  filterNoMatch: string;
}

// ─── Props ───

export interface CollectionLayoutProps<T extends { id: number; confidenceScore?: number }> {
  // Identity
  moduleKey: string;
  title: string;
  icon: string;
  backTo?: string;

  // Data
  useData: (params?: Record<string, unknown>) => {
    data?: T[];
    isLoading: boolean;
    isError?: boolean;
    refetch?: () => void;
  };
  useSearch?: (query: string) => { data?: T[]; isLoading: boolean };

  // Rendering (declarative)
  columns: (data: T[], t: TFunction) => ColumnDef<T>[];
  cardConfig?: (t: TFunction) => CardConfig<T>;

  // Optional features
  filters?: FilterConfig[] | ((t: TFunction) => FilterConfig[]);
  computeStats?: (data: T[], t: TFunction) => StatItem[];
  defaultSort?: { key: string; direction: 'asc' | 'desc' };
  search?: boolean;

  // Item click — if provided, clicking a row calls this instead of opening detail panel (drill-down pattern)
  onItemClick?: (item: T) => void;

  // Detail/Editor
  renderDetail: (props: DetailRenderProps<T>) => ReactNode;
  renderEditor?: (props: EditorRenderProps<T>) => ReactNode;
  hasEdit?: boolean;

  // Comparison
  comparison?: { fields: (t: TFunction) => ComparisonField<T>[] };
  showCompare?: boolean;

  // Export
  exportConfig?: {
    getColumns: (data: T[], t: TFunction) => { key: keyof T; header: string }[];
  };
  showExport?: boolean;

  // Batch delete
  onBatchDelete?: (ids: Set<string | number>) => void;

  // Identification (scientific modules only)
  IdentificationToolsComponent?: ComponentType<{
    onResults?: (results: unknown[]) => void;
    onAction?: () => void;
  }>;

  // New item
  newItemConfig?: { labelKey: string; createTitle?: string; editTitle?: string };

  // Mobile menu
  useMobileMenuItems?: () => MobileMenuItem[];

  // Entity actions (annotations, collections, favorite).
  // AgDR-LOCAL-0021 §5: getFavoriteLabel/getFavoriteRoute resolve a stored
  // favourite to a human label + deep-link route (never a raw numeric id).
  entityActions?: {
    annotations?: { entityType: string };
    activity?: { entityType: string };
    signets?: { moduleId: string };
    favorite?: boolean;
    getFavoriteLabel?: (item: T) => string;
    getFavoriteRoute?: (item: T) => string;
    renderFavoriteAction?: (props: { entityId: number }) => ReactNode;
  };

  // Translations
  translations: CollectionTranslations;

  /** Optional ReactNode rendered on the right of the context bar (e.g. view-mode toggle) */
  contextBarTrailingSlot?: ReactNode;

  /**
   * Optional collection capability (AgDR-LOCAL-0021). When provided, the view is
   * persisted per-(user, collection) via the collection-view store instead of the
   * global view store; absent, behaviour is unchanged (global table/cards memory).
   */
  collection?: CollectionCapability;

  /**
   * Optional Kanban mutation handler (AgDR-LOCAL-0021). When supplied, the Kanban
   * view's cards become drag-and-droppable between status columns; on drop this is
   * called with the moved item and the target column's status value.
   */
  onKanbanMove?: (item: T, newStatus: string) => void;

  /**
   * Optional unified in-view field-patch handler (AgDR-LOCAL-0021 §3, applies
   * AgDR-0202). Powers in-cell editing in table/cards AND, when a Kanban status
   * field is declared, the drag-as-edit alias `onMove`. `(item, fields) => void`,
   * backed by the module's update mutation.
   */
  onFieldPatch?: (item: T, fields: Partial<T>) => void;
}

export type FormMode = 'create' | 'edit' | null;

/** State persisted by CollectionLayout via useModuleShell (see use-collection-filters). */
export interface CollectionLayoutState extends Record<string, unknown> {
  searchQuery?: string;
  activeFilters?: ActiveFilter[];
  sort?: SortConfig;
  selectedItemId?: number;
  formMode?: FormMode;
  currentPage?: number;
  selectionIds?: (string | number)[];
  isSelectionMode?: boolean;
  comparisonPanelOpen?: boolean;
}
