import type { ComponentType, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import type { TFunction } from 'i18next';
import { UserPlus } from 'lucide-react';

import {
  CollectionLayout,
  type CollectionTranslations,
} from '@/components/modules/layout/collection-layout';
import type {
  DetailRenderProps,
  EditorRenderProps,
} from '@/components/modules/layout/collection-layout-types';
import type { MobileMenuItem } from '@/components/modules/layout/module-header';
import type { ComparisonField } from '@/components/modules/shared/comparison-types';
import type { CardConfig, ColumnDef, FilterConfig, StatItem } from '@/components/modules/types';
import { Button } from '@/components/ui/button';
import { useGuestGuard } from '@/hooks/use-guest-guard';
import { registry } from '@/lib/module-registry/registry';
import type { CollectionCapability } from '@/lib/module-registry/types';

import { resolveEntityActions } from './entity-actions';

// ═══════════════════════════════════════════════════════════════════════════
// CREATE COLLECTION PAGE — Factory for generating collection module pages
//
// Wraps CollectionLayout with a typed config object.
// Each module calls createCollectionPage({ ... }) to get a page component.
// ═══════════════════════════════════════════════════════════════════════════

export interface CollectionPageConfig<T extends { id: number; confidenceScore?: number }> {
  moduleKey: string;
  iconName: string;
  backTo?: string;

  translations: (t: TFunction) => CollectionTranslations;

  useData: (params?: Record<string, unknown>) => {
    data?: T[];
    isLoading: boolean;
    isError?: boolean;
    refetch?: () => void;
  };
  useSearch?: (query: string) => { data?: T[]; isLoading: boolean };

  columns: (data: T[], t: TFunction) => ColumnDef<T>[];
  cardConfig?: (t: TFunction) => CardConfig<T>;

  filters?: FilterConfig[] | ((t: TFunction) => FilterConfig[]);
  /** Hook that returns dynamic filters (e.g. from labels API). Takes priority over filters. */
  useFilters?: () => FilterConfig[];
  computeStats?: (data: T[], t: TFunction) => StatItem[];
  defaultSort?: { key: string; direction: 'asc' | 'desc' };
  search?: boolean;

  onItemClick?: (item: T) => void;
  renderDetail: (props: DetailRenderProps<T>) => ReactNode;
  renderEditor?: (props: EditorRenderProps<T>) => ReactNode;
  hasEdit?: boolean;

  comparison?: { fields: (t: TFunction) => ComparisonField<T>[] };
  showCompare?: boolean;

  exportConfig?: {
    getColumns: (data: T[], t: TFunction) => { key: keyof T; header: string }[];
  };
  showExport?: boolean;

  IdentificationToolsComponent?: ComponentType<{
    onResults?: (results: unknown[]) => void;
    onAction?: () => void;
  }>;

  /** Hook that returns a batch delete handler. Called inside the rendered component. */
  useBatchDelete?: () => (ids: Set<string | number>) => void;

  newItemConfig?: { labelKey: string; createTitle?: string; editTitle?: string };
  useMobileMenuItems?: () => MobileMenuItem[];

  /** Optional ReactNode rendered on the right of the context bar (e.g. view-mode toggle). */
  contextBarTrailingSlot?: ReactNode;

  /** Optional collection capability (AgDR-LOCAL-0021) — enables per-(user, collection) view persistence. */
  collection?: CollectionCapability;

  /**
   * Optional Kanban mutation hook (AgDR-LOCAL-0021). Called at render to obtain a
   * `(item, newStatus) => void` mutation; when present, Kanban cards become
   * drag-and-droppable between status columns.
   */
  useKanbanMove?: () => (item: T, newStatus: string) => void;

  /**
   * Optional unified in-view field-patch hook (AgDR-LOCAL-0021 §3 / AgDR-0202).
   * Called at render to obtain a `(item, fields) => void` mutation; powers in-cell
   * editing in table/cards AND (when `collection.kanban.statusField` is declared)
   * Kanban drag-as-edit. Back it with the module's update mutation (optimistic).
   */
  useFieldPatch?: () => (item: T, fields: Partial<T>) => void;

  /**
   * Entity actions (annotations, audit trail, signets, favorites).
   *
   * AgDR-LOCAL-0021 §5 (favorite-label contract): when `favorite` is enabled it
   * MUST be an object supplying `getLabel`/`getRoute` resolvers, so a stored
   * favourite carries a human label + a deep-link route — never a raw numeric id.
   * Set `favorite: false` to disable it. When `entityActions` is omitted entirely,
   * favorite is OFF (no resolvers are available), while annotations + signets still
   * default-on to `{ entityType / moduleId: moduleKey }`.
   *
   * Audit-trail overlay (AgDR-LOCAL-0032): annotations + activity default-on to
   * `{ entityType: moduleKey }`; set `activity: false` to opt a product out. The
   * internal slug stays `activity`; the display label is "Audit trail".
   *
   * Set the whole field to `false` to disable all entity actions.
   */
  entityActions?:
    | false
    | {
        annotations?: false | { entityType: string };
        activity?: false | { entityType: string };
        signets?: false | { moduleId: string };
        favorite: false | { getLabel: (item: T) => string; getRoute: (item: T) => string };
        renderFavoriteAction?: (props: { entityId: number }) => ReactNode;
      };
}

export function createCollectionPage<T extends { id: number; confidenceScore?: number }>(
  config: CollectionPageConfig<T>,
) {
  return function CollectionPage() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { isGuest } = useGuestGuard();
    const translations = config.translations(t);
    const batchDeleteHandler = config.useBatchDelete ? config.useBatchDelete() : undefined;
    const hookFilters = config.useFilters ? config.useFilters() : undefined;
    const onKanbanMove = config.useKanbanMove ? config.useKanbanMove() : undefined;
    const onFieldPatch = config.useFieldPatch ? config.useFieldPatch() : undefined;

    // The canonical cross-module entity slug (LOCAL-0008 morph map / AgDR-0231),
    // resolved from the registry — NOT the page-config `moduleKey` (which may be a
    // plural/route-ish id). Every overlay (annotations / activity / signets /
    // favorite) keys on this so its write matches the backend allow-list + the audit
    // projection; a divergent free string is what AgDR-0231's parity guard catches.
    const entitySlug = registry.getEntitySlug(config.moduleKey);

    // Auto-derive entity actions via the shared §5 resolver (annotations + activity +
    // signets default-on to entitySlug, favorite only with §5 resolvers). Collection
    // gets the AgDR-LOCAL-0032 audit overlay (includeActivity).
    const resolvedEntityActions = resolveEntityActions(config.entityActions, entitySlug, {
      includeActivity: true,
    });

    return (
      <>
        {isGuest && (
          <div className="flex items-center justify-center gap-3 border-b border-primary/15 bg-primary/5 px-4 py-2 text-sm">
            <span className="text-muted-foreground">{t('guest.dataLimited')}</span>
            <Button
              size="xs"
              onClick={() => void navigate('/register')}
              className="shrink-0 gap-1.5"
            >
              <UserPlus className="h-3 w-3" />
              {t('guest.signUp')}
            </Button>
          </div>
        )}
        <CollectionLayout<T>
          moduleKey={config.moduleKey}
          title={translations.title}
          icon={config.iconName}
          backTo={config.backTo}
          useData={config.useData}
          useSearch={config.useSearch}
          columns={config.columns}
          cardConfig={config.cardConfig}
          filters={
            hookFilters ??
            (typeof config.filters === 'function' ? config.filters(t) : config.filters)
          }
          computeStats={config.computeStats}
          defaultSort={config.defaultSort}
          search={config.search}
          onItemClick={config.onItemClick}
          renderDetail={config.renderDetail}
          renderEditor={config.renderEditor}
          hasEdit={config.hasEdit}
          comparison={config.comparison}
          showCompare={config.showCompare}
          exportConfig={config.exportConfig}
          showExport={config.showExport}
          IdentificationToolsComponent={config.IdentificationToolsComponent}
          onBatchDelete={batchDeleteHandler}
          newItemConfig={config.newItemConfig}
          useMobileMenuItems={config.useMobileMenuItems}
          entityActions={resolvedEntityActions}
          translations={translations}
          contextBarTrailingSlot={config.contextBarTrailingSlot}
          collection={config.collection}
          onKanbanMove={onKanbanMove}
          onFieldPatch={onFieldPatch}
        />
      </>
    );
  };
}
