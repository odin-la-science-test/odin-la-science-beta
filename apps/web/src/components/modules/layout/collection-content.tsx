import { type ReactNode, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';

import { ComparisonTabContent } from '@/components/modules/shared/comparison-tab-content';
import type { ComparisonConfig } from '@/components/modules/shared/comparison-types';
import { EntityActionsBar } from '@/components/modules/shared/entity-actions-bar';
import type { ModuleShellReturn } from '@/hooks/use-module-shell';
import type { UseSelectionReturn } from '@/hooks/use-selection';
import { useBottomPanelStore } from '@/stores/bottom-panel-store';
import { type ComparisonItem, useComparisonStore } from '@/stores/comparison-store';

import { type FormMode, MAX_COMPARISON_ITEMS } from './collection-layout-types';

// ═══════════════════════════════════════════════════════════════════════════
// COLLECTION CONTENT — Detail/form panels, comparison, and mobile overlays
// ═══════════════════════════════════════════════════════════════════════════

// ─── Desktop sidebar content (detail/form portaled into secondary sidebar) ───

function resolveFormTitle(
  t: (key: string) => string,
  formMode: FormMode,
  newItemConfig?: { createTitle?: string; editTitle?: string },
): string {
  if (formMode === 'create') {
    return newItemConfig?.createTitle ? t(newItemConfig.createTitle) : t('common.create');
  }
  return newItemConfig?.editTitle ? t(newItemConfig.editTitle) : t('common.edit');
}

// AgDR-LOCAL-0021 §5: getFavoriteLabel/getFavoriteRoute resolve a stored favourite
// to a human label + deep-link route (never a raw numeric id). Shared by the desktop
// and mobile detail panels.
interface EntityActions<T> {
  // Canonical cross-module entity slug (LOCAL-0008 morph map / AgDR-0231), resolved
  // from the registry by the page factory. The favourite descriptor keys on this
  // (not the page-config moduleKey) so a favourite write hits the right entity.
  entitySlug?: string;
  annotations?: { entityType: string };
  // Audit-trail overlay (AgDR-LOCAL-0032) — resolved by the page factory; the
  // display label is "Audit trail" while the internal slug stays `activity`.
  activity?: { entityType: string };
  signets?: { moduleId: string };
  favorite?: boolean;
  getFavoriteLabel?: (item: T) => string;
  getFavoriteRoute?: (item: T) => string;
  renderFavoriteAction?: (props: { entityId: number }) => ReactNode;
}

/**
 * Resolve the `favorite` descriptor for the EntityActionsBar. Returns undefined when
 * a custom renderFavoriteAction owns the UI or favourite is off. The config-supplied
 * resolvers are preferred (the page factory guarantees them when favourite is on);
 * the id-based branches are defensive defaults only.
 */
function resolveFavoriteDescriptor<T extends { id: number }>(
  entityActions: EntityActions<T>,
  item: T,
  moduleKeyProp: string,
): { moduleId: string; label: string; route: string } | undefined {
  if (entityActions.renderFavoriteAction || !entityActions.favorite) return undefined;
  return {
    // AgDR-0231: the favourite overlay keys on the canonical entity slug (resolved
    // from the registry by the factory), falling back to the module key defensively.
    moduleId: entityActions.entitySlug ?? moduleKeyProp,
    label: entityActions.getFavoriteLabel ? entityActions.getFavoriteLabel(item) : String(item.id),
    route: entityActions.getFavoriteRoute
      ? entityActions.getFavoriteRoute(item)
      : `/${moduleKeyProp}/${item.id}`,
  };
}

// Shared by the desktop detail portal and the mobile overlays — both panels take
// the same detail/form rendering contract; the only difference is the portal
// target they render into (DRY, AgDR-0154 — one representation per knowledge).
interface CollectionPortalProps<T extends { id: number }> {
  shell: ModuleShellReturn;
  showForm: boolean;
  showDetail: boolean;
  formMode: FormMode;
  selectedItem: T | null;
  newItemConfig?: { labelKey: string; createTitle?: string; editTitle?: string };
  moduleKeyProp: string;
  hasEdit: boolean;
  renderDetail: (props: { item: T; onClose: () => void; onEdit?: () => void }) => ReactNode;
  renderEditor?: (props: {
    item?: T;
    onSaved: (item: T) => void;
    onCancel: () => void;
    moduleKey: string;
  }) => ReactNode;
  onCloseDetail: () => void;
  onEdit: () => void;
  onCreated: (item: T) => void;
  onUpdated: (item: T) => void;
  onCancelForm: () => void;
  entityActions?: EntityActions<T>;
}

export function DesktopDetailPortal<T extends { id: number }>({
  shell,
  showForm,
  showDetail,
  formMode,
  selectedItem,
  newItemConfig,
  moduleKeyProp,
  hasEdit,
  renderDetail,
  renderEditor,
  onCloseDetail,
  onEdit,
  onCreated,
  onUpdated,
  onCancelForm,
  entityActions,
}: CollectionPortalProps<T>) {
  const { t } = useTranslation();

  if (!shell.isDesktop || !shell.detailPortalTarget) return null;

  let content: ReactNode = null;

  if (showForm && renderEditor) {
    content = (
      <div className="flex h-full flex-col overflow-hidden">
        <div className="flex shrink-0 items-center justify-between border-b border-border/50 px-3 py-2">
          <h2 className="truncate text-sm font-semibold">
            {resolveFormTitle(t, formMode, newItemConfig)}
          </h2>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">
          {renderEditor({
            item: formMode === 'edit' ? (selectedItem ?? undefined) : undefined,
            onSaved: formMode === 'edit' ? onUpdated : onCreated,
            onCancel: onCancelForm,
            moduleKey: moduleKeyProp,
          })}
        </div>
      </div>
    );
  } else if (showDetail && selectedItem) {
    content = (
      <div className="flex h-full flex-col overflow-hidden">
        {entityActions && (
          <EntityActionsBar
            entityId={selectedItem.id}
            annotations={entityActions.annotations}
            activity={entityActions.activity}
            signets={entityActions.signets}
            renderFavoriteAction={entityActions.renderFavoriteAction}
            favorite={resolveFavoriteDescriptor(entityActions, selectedItem, moduleKeyProp)}
          />
        )}
        {renderDetail({
          item: selectedItem,
          onClose: onCloseDetail,
          onEdit: hasEdit ? onEdit : undefined,
        })}
      </div>
    );
  }

  if (!content) return null;

  return createPortal(content, shell.detailPortalTarget);
}

// ─── Comparison panel wrapper (now uses bottom panel) ───

const COMPARISON_TAB_ID = 'comparison';

interface CollectionComparisonPanelProps<T extends { id: number }> {
  comparisonConfig: ComparisonConfig<T> | null;
  comparisonPanelOpen: boolean;
  onClose: () => void;
  selection: UseSelectionReturn<T>;
  moduleKey: string;
}

export function CollectionComparisonPanel<T extends { id: number }>({
  comparisonConfig,
  comparisonPanelOpen,
  onClose,
  selection,
  moduleKey,
}: CollectionComparisonPanelProps<T>) {
  const openComparison = useComparisonStore((s) => s.open);
  const closeComparison = useComparisonStore((s) => s.close);
  const setComparisonItems = useComparisonStore((s) => s.setItems);
  const setBottomVisible = useBottomPanelStore((s) => s.setVisible);
  const setBottomActiveTab = useBottomPanelStore((s) => s.setActiveTab);
  const registerTab = useBottomPanelStore((s) => s.registerTab);
  const unregisterTab = useBottomPanelStore((s) => s.unregisterTab);

  // Register comparison tab on mount
  useEffect(() => {
    registerTab({
      id: COMPARISON_TAB_ID,
      labelKey: 'modules.comparison.title',
      icon: 'git-compare-arrows',
      moduleKey,
      priority: 5,
      component: ComparisonTabContent,
      // Contextual: opened by the context:selection "Comparer" action, never
      // listed as a standalone opener in the overflow ⋯/⋮ (AgDR-LOCAL-0026) —
      // that is what made it openable empty.
      context: 'selection',
    });
    return () => unregisterTab(COMPARISON_TAB_ID);
  }, [moduleKey, registerTab, unregisterTab]);

  // Sync comparison open/close to bottom panel
  useEffect(() => {
    if (comparisonPanelOpen && comparisonConfig) {
      openComparison(
        // AgDR-LOCAL-0025: compare limit enforced HERE (action time), not on the
        // unbounded selection — compare the first MAX_COMPARISON_ITEMS selected.
        selection.selectedItems.slice(0, MAX_COMPARISON_ITEMS),
        comparisonConfig as ComparisonConfig<ComparisonItem>,
        (id) => {
          selection.deselect(id);
          if (selection.selectionCount <= 2) onClose();
        },
      );
      setBottomActiveTab(COMPARISON_TAB_ID);
      setBottomVisible(true);
    } else {
      closeComparison();
    }
  }, [comparisonPanelOpen]); // eslint-disable-line react-hooks/exhaustive-deps -- setBottomVisible and closeComparison are stable store actions

  // Keep items in sync while panel is open
  useEffect(() => {
    if (comparisonPanelOpen) {
      setComparisonItems(selection.selectedItems.slice(0, MAX_COMPARISON_ITEMS));
    }
  }, [selection.selectedItems, comparisonPanelOpen, setComparisonItems]);

  return null; // Rendering is handled by the bottom panel system
}

// ─── Mobile overlays (detail + form) ───

export function MobileOverlays<T extends { id: number }>({
  shell,
  showForm,
  showDetail,
  formMode,
  selectedItem,
  newItemConfig,
  moduleKeyProp,
  hasEdit,
  renderDetail,
  renderEditor,
  onCloseDetail,
  onEdit,
  onCreated,
  onUpdated,
  onCancelForm,
  entityActions,
}: CollectionPortalProps<T>) {
  const { t } = useTranslation();

  if (shell.isDesktop || !shell.mobileOverlayTarget) return null;

  let content: ReactNode = null;

  if (showDetail && selectedItem) {
    content = (
      <div className="flex h-full flex-col overflow-hidden">
        {entityActions && (
          <EntityActionsBar
            entityId={selectedItem.id}
            annotations={entityActions.annotations}
            activity={entityActions.activity}
            signets={entityActions.signets}
            renderFavoriteAction={entityActions.renderFavoriteAction}
            favorite={resolveFavoriteDescriptor(entityActions, selectedItem, moduleKeyProp)}
          />
        )}
        {renderDetail({
          item: selectedItem,
          onClose: onCloseDetail,
          onEdit: hasEdit ? onEdit : undefined,
        })}
      </div>
    );
  } else if (showForm && renderEditor) {
    content = (
      <div className="flex h-full flex-col overflow-hidden">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-border/50 px-4">
          <h2 className="text-base font-semibold">
            {resolveFormTitle(t, formMode, newItemConfig)}
          </h2>
          <button
            onClick={onCancelForm}
            aria-label={t('common.close')}
            className="rounded-md p-1.5 transition-colors hover:bg-muted/50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">
          {renderEditor({
            item: formMode === 'edit' ? (selectedItem ?? undefined) : undefined,
            onSaved: formMode === 'edit' ? onUpdated : onCreated,
            onCancel: onCancelForm,
            moduleKey: moduleKeyProp,
          })}
        </div>
      </div>
    );
  }

  if (!content) return null;

  // Render into the shell-managed mobile overlay via portal
  return createPortal(content, shell.mobileOverlayTarget);
}
