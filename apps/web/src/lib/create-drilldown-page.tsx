import type { ReactNode } from 'react';
import { useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import type { TFunction } from 'i18next';

import {
  CollectionLayout,
  type CollectionTranslations,
} from '@/components/modules/layout/collection-layout';
import type {
  DetailRenderProps,
  EditorRenderProps,
} from '@/components/modules/layout/collection-layout-types';
import type { CardConfig, ColumnDef, FilterConfig, StatItem } from '@/components/modules/types';
import { registry } from '@/lib/module-registry/registry';
import type { CollectionCapability } from '@/lib/module-registry/types';
import { useBreadcrumbStore } from '@/stores/breadcrumb-store';

import { resolveEntityActions } from './entity-actions';

// =====================================================================
// CREATE DRILLDOWN PAGE - Factory for parent->child collection pages
//
// Wraps CollectionLayout with automatic route param extraction, breadcrumb
// registration, and parent-scoped data loading.
// =====================================================================

export interface DrilldownPageConfig<
  TParent,
  TChild extends { id: number; confidenceScore?: number },
> {
  moduleKey: string;
  icon: string;
  parentRoute: string;

  // Parent
  useParentDetail: (id: number) => { data?: TParent };
  getParentName: (parent: TParent) => string;

  // Child data
  useData: (parentId: number) => {
    data?: TChild[];
    isLoading: boolean;
    isError?: boolean;
    refetch?: () => void;
  };

  // Rendering
  columns: (data: TChild[], t: TFunction) => ColumnDef<TChild>[];
  cardConfig?: (t: TFunction) => CardConfig<TChild>;

  // Optional features
  /** Optional collection capability (AgDR-LOCAL-0021) — drives the declared view catalogue. */
  collection?: CollectionCapability;
  /**
   * Optional Kanban mutation hook (AgDR-LOCAL-0021). Receives the parent id, returns
   * a `(item, newStatus) => void` mutation; enables drag-and-drop between Kanban columns.
   */
  useKanbanMove?: (parentId: number) => (item: TChild, newStatus: string) => void;
  /**
   * Optional unified in-view field-patch hook (AgDR-LOCAL-0021 §3 / AgDR-0202).
   * Receives the parent id, returns a `(item, fields) => void` mutation; powers
   * in-cell editing AND (with a declared status field) Kanban drag-as-edit.
   */
  useFieldPatch?: (parentId: number) => (item: TChild, fields: Partial<TChild>) => void;
  filters?: FilterConfig[] | ((t: TFunction) => FilterConfig[]);
  computeStats?: (data: TChild[], t: TFunction) => StatItem[];
  defaultSort?: { key: string; direction: 'asc' | 'desc' };
  search?: boolean;

  // Detail/Editor
  renderDetail: (props: DetailRenderProps<TChild>) => ReactNode;
  renderEditor?: (props: EditorRenderProps<TChild> & { parentId: number }) => ReactNode;

  // New item
  newItemConfig?: { labelKey: string; createTitle?: string; editTitle?: string };

  // Translations
  translations: (t: TFunction, parentName?: string) => CollectionTranslations;

  /** Optional ReactNode rendered on the right of the context bar (e.g. view-mode toggle). */
  contextBarTrailingSlot?: ReactNode;

  /**
   * Entity actions (annotations, signets, favorites).
   *
   * AgDR-LOCAL-0021 §5 (favorite-label contract + drill-down parity): drill-down
   * pages carry the same entityActions contract as createCollectionPage and forward
   * it to CollectionLayout. When `favorite` is enabled it MUST be an object supplying
   * `getLabel`/`getRoute`, so a stored favourite carries a human label + a deep-link
   * route — never a raw numeric id. Set `favorite: false` to disable it. When
   * `entityActions` is omitted entirely, favorite is OFF (no resolvers available),
   * while annotations + signets still default-on to `{ entityType / moduleId: moduleKey }`.
   *
   * Set the whole field to `false` to disable all entity actions.
   */
  entityActions?:
    | false
    | {
        annotations?: false | { entityType: string };
        signets?: false | { moduleId: string };
        favorite:
          | false
          | { getLabel: (item: TChild) => string; getRoute: (item: TChild) => string };
        renderFavoriteAction?: (props: { entityId: number }) => ReactNode;
      };
}

export function createDrilldownPage<
  TParent,
  TChild extends { id: number; confidenceScore?: number },
>(config: DrilldownPageConfig<TParent, TChild>) {
  return function DrilldownPage() {
    const { id } = useParams();
    const parentId = Number(id);
    const { t } = useTranslation();
    const { data: parentDetail } = config.useParentDetail(parentId);
    const setLabel = useBreadcrumbStore((s) => s.setLabel);
    const removeLabel = useBreadcrumbStore((s) => s.removeLabel);

    const parentName = parentDetail ? config.getParentName(parentDetail) : undefined;

    // Register parent name in breadcrumb store. The parent crumb's URL segment
    // (`${parentRoute}/${parentId}`) has NO detail route of its own — a drill-down
    // parent only exists as the list page's `?selected=:id` open-detail surface — so
    // register a distinct navigation href pointing there instead of letting the crumb
    // link to the bare segment, which would 404 (ux-sweep #462).
    useEffect(() => {
      if (parentName) {
        setLabel(
          `${config.parentRoute}/${parentId}`,
          parentName,
          `${config.parentRoute}?selected=${parentId}`,
        );
      }
      return () => removeLabel(`${config.parentRoute}/${parentId}`);
    }, [parentName, parentId, setLabel, removeLabel]);

    // Scope data hook to parent ID
    const useData = useMemo(() => () => config.useData(parentId), [parentId]);
    const onKanbanMove = config.useKanbanMove ? config.useKanbanMove(parentId) : undefined;
    const onFieldPatch = config.useFieldPatch ? config.useFieldPatch(parentId) : undefined;

    const translations = config.translations(t, parentName);

    // Canonical entity slug (LOCAL-0008 morph map / AgDR-0231) resolved from the
    // registry; falls back to config.moduleKey when the child key is not a registered
    // module (drill-down sub-entities have no canonical slug — see AgDR-LOCAL-0032 §3).
    const entitySlug = registry.getEntitySlug(config.moduleKey);

    // AgDR-LOCAL-0021 §5 drill-down entity-actions parity via the shared resolver.
    // No audit overlay (omit includeActivity) — drill-down sub-entities have no
    // canonical audit slug (AgDR-LOCAL-0032 §3).
    const resolvedEntityActions = resolveEntityActions(config.entityActions, entitySlug);

    return (
      <CollectionLayout<TChild>
        moduleKey={config.moduleKey}
        title={translations.title}
        icon={config.icon}
        backTo={config.parentRoute}
        useData={useData}
        columns={config.columns}
        cardConfig={config.cardConfig}
        collection={config.collection}
        onKanbanMove={onKanbanMove}
        onFieldPatch={onFieldPatch}
        filters={typeof config.filters === 'function' ? config.filters(t) : config.filters}
        computeStats={config.computeStats}
        defaultSort={config.defaultSort}
        search={config.search}
        translations={translations}
        renderDetail={config.renderDetail}
        renderEditor={
          config.renderEditor
            ? ({ item, onSaved, onCancel, moduleKey }) =>
                config.renderEditor!({ item, onSaved, onCancel, moduleKey, parentId })
            : undefined
        }
        newItemConfig={config.newItemConfig}
        entityActions={resolvedEntityActions}
        contextBarTrailingSlot={config.contextBarTrailingSlot}
      />
    );
  };
}
