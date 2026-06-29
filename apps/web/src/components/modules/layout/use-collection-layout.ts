import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { createComparisonConfigFromCard } from '@/components/modules/shared';
import { useCollections, useDefaultCollection } from '@/features/collections';
import { useDensity, useModuleEvent, useModuleShell } from '@/hooks';
import { useStatusBarItems } from '@/hooks/use-status-bar-items';
import { logger } from '@/lib/logger';
import {
  createExportAction,
  createNewItemAction,
  createViewModeAction,
} from '@/lib/module-action-builders';
import type { ModuleAction } from '@/lib/module-registry/types';
import { exportToCSV } from '@/lib/utils';
import { useModuleCollectionStore, useViewStore } from '@/stores';
import type { SidebarSectionMeta } from '@/stores/panel-registry/types';
import type { StatusBarItem } from '@/stores/status-bar-store';

import type { CollectionLayoutProps, CollectionLayoutState } from './collection-layout-types';
import { useCollectionFilters } from './use-collection-filters';

// ═══════════════════════════════════════════════════════════════════════════
// USE COLLECTION LAYOUT — Orchestrates useCollectionFilters + toolbar/status
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Delay (ms) before clearing selectedItem/formMode after the detail panel
 * starts closing — must match the panel's close animation so content does not
 * vanish mid-transition.
 */
const DETAIL_CLOSE_ANIMATION_MS = 200;

/**
 * AgDR-LOCAL-0046 §6 / AgDR-LOCAL-0021: the SINGLE generic edit-affordance gate.
 * The active collection resolves exactly as in collection-selector.tsx
 * (store activeId → useCollections → useDefaultCollection fallback). A read-only
 * system reference catalog (`active.system === true`) hides/disables the
 * create / in-cell-edit / bulk-delete affordances; any non-system collection (a
 * fork) keeps them on. The rule fails CLOSED on a resolved system collection but
 * stays editable for absence/non-system — non-collection modules have no system
 * collections, so the result is always `true` for them.
 *
 * Extracted from `useCollectionLayout` so the orchestrator's per-branch
 * complexity stays within budget (the resolution itself is the only thing
 * keyed on this gate).
 */
function useIsCollectionEditable(moduleKey: string): boolean {
  const activeCollectionId = useModuleCollectionStore(
    (s) => s.activeCollectionIds[moduleKey] ?? null,
  );
  const { data: moduleCollections = [] } = useCollections(moduleKey);
  const { data: defaultCollection } = useDefaultCollection(moduleKey);
  const activeCollection =
    moduleCollections.find((c) => c.id === activeCollectionId) ?? defaultCollection ?? null;
  return !(activeCollection?.system ?? false);
}

/** Inputs for {@link buildStatusBarItems} — the status-bar projection of the layout state. */
interface StatusBarInputs {
  statusPrefix: string;
  groupId: string | undefined;
  totalCount: number;
  filteredCount: number;
  selectedCount: number;
  shouldShowPagination: boolean;
  currentPage: number;
  totalPages: number;
  hasCardView: boolean;
  viewMode: string;
  sort: { key?: string; direction?: string };
  t: (key: string, opts?: Record<string, unknown>) => string;
}

/**
 * Pure projection of the layout state into status-bar items. Extracted from the
 * `useMemo` in `useCollectionLayout` so the orchestrator keeps its per-branch
 * complexity within budget — each `if` here is a presence test for one segment
 * (count / filtered / selected / page / view / sort), behaviour-identical to the
 * previous inline builder.
 */
function buildStatusBarItems(inputs: StatusBarInputs): StatusBarItem[] {
  const {
    statusPrefix,
    groupId,
    totalCount,
    filteredCount,
    selectedCount,
    shouldShowPagination,
    currentPage,
    totalPages,
    hasCardView,
    viewMode,
    sort,
    t,
  } = inputs;
  const sbi: StatusBarItem[] = [];
  if (totalCount > 0)
    sbi.push({
      id: `${statusPrefix}:count`,
      position: 'left',
      text: t('statusBar.items', { count: totalCount }),
      icon: 'database',
      priority: 10,
      groupId,
    });
  if (totalCount > 0 && filteredCount !== totalCount)
    sbi.push({
      id: `${statusPrefix}:filtered`,
      position: 'left',
      text: t('statusBar.filtered', { count: filteredCount }),
      icon: 'filter',
      priority: 20,
      groupId,
    });
  if (selectedCount > 0)
    sbi.push({
      id: `${statusPrefix}:selected`,
      position: 'left',
      text: t('statusBar.selected', { count: selectedCount }),
      icon: 'check-square',
      priority: 30,
      groupId,
    });
  if (shouldShowPagination)
    sbi.push({
      id: `${statusPrefix}:page`,
      position: 'left',
      text: `${t('common.page')} ${currentPage}/${totalPages}`,
      icon: 'file-text',
      priority: 25,
      groupId,
    });
  if (hasCardView)
    sbi.push({
      id: `${statusPrefix}:view`,
      position: 'right',
      text: t('statusBar.view', {
        mode: viewMode === 'table' ? t('common.viewTable') : t('common.viewCards'),
      }),
      priority: 10,
      groupId,
    });
  if (sort.key)
    sbi.push({
      id: `${statusPrefix}:sort`,
      position: 'right',
      text: t('statusBar.sort', { field: sort.key }) + (sort.direction === 'asc' ? ' ↑' : ' ↓'),
      priority: 20,
      groupId,
    });
  return sbi;
}

export function useCollectionLayout<T extends { id: number; confidenceScore?: number }>(
  props: CollectionLayoutProps<T>,
) {
  const {
    moduleKey: moduleKeyProp,
    title,
    icon: iconName,
    filters: filtersProp,
    comparison,
    showCompare = true,
    exportConfig,
    showExport = true,
    IdentificationToolsComponent,
    onBatchDelete,
    newItemConfig,
    renderEditor,
    hasEdit = Boolean(renderEditor),
    useMobileMenuItems,
    onItemClick,
    renderDetail,
    entityActions,
    contextBarTrailingSlot,
  } = props;

  const { t } = useTranslation();
  const d = useDensity();
  const hasFilters = Boolean(filtersProp);

  const sidebarSections = useMemo(() => {
    const s: SidebarSectionMeta[] = [];
    if (hasFilters) s.push({ id: 'filters', labelKey: 'common.filters' });
    if (IdentificationToolsComponent)
      s.push({ id: 'identification', labelKey: 'modules.identification' });
    return s;
  }, [hasFilters, IdentificationToolsComponent]);

  const hasSidebarSections = sidebarSections.length > 0;
  const searchInSidebar = (props.search ?? true) && hasSidebarSections;

  const shell = useModuleShell<CollectionLayoutState>({
    moduleKey: moduleKeyProp,
    title,
    iconName,
    hasDetail: true,
    sidebarSections,
  });

  // Binary table/cards toggle for modules WITHOUT a declared collection capability.
  // Collection modules use the multi-view CollectionViewToggle (rendered in the
  // context bar) which writes the chosen ViewType to the per-collection store.
  const toggleViewMode = useViewStore((s) => s.toggleViewMode);

  const isEditable = useIsCollectionEditable(moduleKeyProp);

  const filters = useCollectionFilters<T>(props, shell, hasSidebarSections);

  const {
    searchQuery,
    setSearchQuery,
    activeFilters,
    setActiveFilters,
    sort,
    setSort,
    selectedItem,
    setSelectedItem,
    identificationResults,
    setIdentificationResults,
    comparisonPanelOpen,
    setComparisonPanelOpen,
    formMode,
    setFormMode,
    allItems,
    isLoading,
    isError,
    refetch,
    retryWithFeedback,
    isRetrying,
    items,
    filteredItems,
    sortedItems,
    isSearching,
    viewMode,
    pagination,
    stats,
    columns,
    cardConfig,
    hasCardView,
    selection,
    handleBatchDelete,
  } = filters;

  // Cancellable timer for the post-close selection clear (see handleCloseDetail
  // + the detailOpen transition effect): a re-open within the close-animation
  // window must abort the clear so the fresh selection isn't blanked.
  const detailClearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const statusPrefix = moduleKeyProp;
  const statusBarItems: StatusBarItem[] = useMemo(
    () =>
      buildStatusBarItems({
        statusPrefix,
        groupId: shell.editorGroupId,
        totalCount: allItems?.length ?? 0,
        filteredCount: filteredItems.length,
        selectedCount: selection.selectionCount,
        shouldShowPagination: pagination.shouldShowPagination,
        currentPage: pagination.currentPage,
        totalPages: pagination.totalPages,
        hasCardView,
        viewMode,
        sort,
        t,
      }),
    [
      statusPrefix,
      shell.editorGroupId,
      allItems?.length,
      filteredItems.length,
      selection.selectionCount,
      viewMode,
      hasCardView,
      sort,
      pagination.shouldShowPagination,
      pagination.currentPage,
      pagination.totalPages,
      t,
    ],
  );

  useStatusBarItems(statusPrefix, statusBarItems);

  const comparisonConfig = useMemo(() => {
    if (!cardConfig) return null;
    const additionalFields = comparison?.fields(t);
    return createComparisonConfigFromCard(cardConfig, additionalFields);
  }, [cardConfig, comparison, t]);

  const handleExport = useCallback(() => {
    if (!sortedItems?.length) {
      logger.warn('No data to export');
      return;
    }
    const timestamp = new Date().toISOString().split('T')[0];
    exportToCSV(
      sortedItems,
      `${moduleKeyProp}_${timestamp}`,
      exportConfig?.getColumns(sortedItems, t),
    );
  }, [sortedItems, moduleKeyProp, exportConfig, t]);

  const handleSelect = (item: T) => {
    if (selection.isSelectionMode) return;
    if (onItemClick) {
      onItemClick(item);
      return;
    }
    if (selectedItem?.id === item.id && shell.detailOpen) {
      handleCloseDetail();
      return;
    }
    // Cancel any pending post-close clear: re-opening within the close
    // animation window must not have its fresh selection wiped by a stale
    // timer (the "click item → details, re-click → empty sidebar" bug).
    cancelPendingDetailClear();
    setFormMode(null);
    setSelectedItem(item);
    shell.setDetailOpen(true);
  };
  const cancelPendingDetailClear = () => {
    if (detailClearTimer.current !== null) {
      clearTimeout(detailClearTimer.current);
      detailClearTimer.current = null;
    }
  };
  const handleCloseDetail = () => {
    // The post-close clear is scheduled by the detailOpen transition effect
    // below (single source of truth), so any close path — toggle, X, Escape —
    // goes through the same cancellable timer.
    shell.setDetailOpen(false);
  };
  const handleEdit = useCallback(() => {
    if (selectedItem && hasEdit && renderEditor) setFormMode('edit');
  }, [selectedItem, hasEdit, renderEditor, setFormMode]);
  const handleOpenCreate = useCallback(() => {
    cancelPendingDetailClear();
    setFormMode('create');
    setSelectedItem(null);
    shell.setDetailOpen(true);
  }, [shell, setFormMode, setSelectedItem]);
  const handleCancelForm = useCallback(() => {
    setFormMode(null);
    if (!selectedItem) shell.setDetailOpen(false);
  }, [selectedItem, shell, setFormMode]);
  // Create and update share the same post-save behaviour: leave edit mode and
  // show the saved item in the detail panel. Kept as one callback, returned
  // under both names so the consumer's onCreated/onUpdated API is unchanged.
  const handleSaved = useCallback(
    (item: T) => {
      setFormMode(null);
      setSelectedItem(item);
    },
    [setFormMode, setSelectedItem],
  );

  const handleIdentificationResults = (results: unknown[]) => {
    const safeResults = Array.isArray(results) ? (results as T[]) : [];
    setIdentificationResults(safeResults);
    setSearchQuery('');
    setActiveFilters([]);
    setSelectedItem(null);
    shell.setDetailOpen(false);
    selection.exitSelectionMode();
    if (safeResults.length > 0 && safeResults[0]!.confidenceScore !== undefined)
      setSort({ key: 'confidenceScore', direction: 'desc' });
  };
  const handleClearIdentification = () => {
    setIdentificationResults(null);
    if (props.defaultSort) setSort(props.defaultSort);
  };

  // eslint-disable-next-line react-hooks/rules-of-hooks -- conditional call is safe: useMobileMenuItems is stable per module definition and never changes at runtime
  const mobileMenuItems = useMobileMenuItems ? useMobileMenuItems() : undefined;

  useEffect(() => {
    const actions: ModuleAction[] = [];
    // AgDR-LOCAL-0046 §6: the New-item action is only registered when the active
    // collection is editable (a read-only system reference catalog hides it).
    if (newItemConfig && renderEditor && isEditable)
      actions.push(
        createNewItemAction({ labelKey: newItemConfig.labelKey, onNew: handleOpenCreate }),
      );
    // Binary toggle only for non-collection modules; collection modules get the
    // multi-view CollectionViewToggle in the context bar instead.
    if (hasCardView && !props.collection)
      actions.push(
        createViewModeAction({ viewMode: viewMode as 'table' | 'cards', onToggle: toggleViewMode }),
      );
    // AgDR-LOCAL-0025: no "Select" mode button — selection is entered by the
    // per-item checkbox (every view) + the Cmd+K "toggle selection" command.
    if (showExport)
      actions.push(
        createExportAction({ onExport: handleExport, canExport: sortedItems.length > 0 }),
      );
    shell.registerToolbar({ moduleKey: moduleKeyProp, actions });
  }, [
    moduleKeyProp,
    newItemConfig,
    renderEditor,
    isEditable,
    hasCardView,
    props.collection,
    viewMode,
    showExport,
    sortedItems.length,
    toggleViewMode,
    handleExport,
    handleOpenCreate,
    shell,
  ]);

  useModuleEvent(
    'platform:toggleSelection',
    useCallback(() => {
      if (showCompare || onBatchDelete) selection.toggleSelectionMode();
    }, [showCompare, onBatchDelete, selection]),
  );

  const prevDetailOpen = useRef(shell.detailOpen);
  useEffect(() => {
    const was = prevDetailOpen.current;
    prevDetailOpen.current = shell.detailOpen;
    if (was && !shell.detailOpen) {
      // Closing: clear the selection AFTER the close animation, but cancellably
      // — if the panel re-opens within the window, the clear is aborted so it
      // can't blank a fresh selection (the empty-sidebar-on-re-click bug).
      cancelPendingDetailClear();
      detailClearTimer.current = setTimeout(() => {
        setSelectedItem(null);
        setFormMode(null);
        detailClearTimer.current = null;
      }, DETAIL_CLOSE_ANIMATION_MS);
    } else if (!was && shell.detailOpen) {
      // Re-opened before the pending clear fired — abort it.
      cancelPendingDetailClear();
    }
  }, [shell.detailOpen, setSelectedItem, setFormMode]);

  // Cancel any pending detail clear on unmount.
  useEffect(() => () => cancelPendingDetailClear(), []);

  const showForm = Boolean(formMode && renderEditor);
  const showDetail = Boolean(selectedItem && !formMode);

  // AgDR-LOCAL-0046 §6: gate the in-cell field-patch + bulk-delete affordances on
  // the same edit-affordance gate. Passing `undefined` for onFieldPatch disables
  // cell editing (and the Kanban drag-as-edit alias derived from it); dropping
  // handleBatchDelete removes the bulk-delete selection action.
  const editableOnFieldPatch = isEditable ? props.onFieldPatch : undefined;
  const editableBatchDelete = isEditable ? handleBatchDelete : undefined;

  return {
    t,
    d,
    hasFilters,
    sidebarSections,
    hasSidebarSections,
    searchInSidebar,
    shell,
    viewMode,
    toggleViewMode,
    searchQuery,
    setSearchQuery,
    activeFilters,
    setActiveFilters,
    sort,
    setSort,
    selectedItem,
    identificationResults,
    comparisonPanelOpen,
    setComparisonPanelOpen,
    formMode,
    allItems,
    isLoading,
    isError,
    refetch,
    retryWithFeedback,
    isRetrying,
    items,
    filteredItems,
    sortedItems,
    isSearching,
    pagination,
    stats,
    columns,
    cardConfig,
    hasCardView,
    filters: filters.filters,
    selection,
    handleBatchDelete: editableBatchDelete,
    onFieldPatch: editableOnFieldPatch,
    isEditable,
    comparisonConfig,
    mobileMenuItems,
    handleSelect,
    handleCloseDetail,
    handleEdit,
    handleOpenCreate,
    handleCancelForm,
    handleCreated: handleSaved,
    handleUpdated: handleSaved,
    handleIdentificationResults,
    handleClearIdentification,
    handleExport,
    showForm,
    showDetail,
    renderDetail,
    renderEditor,
    entityActions,
    contextBarTrailingSlot,
    newItemConfig,
    hasEdit,
  };
}
