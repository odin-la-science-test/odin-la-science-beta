import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';

import type { ActiveFilter, FilterConfig, SortConfig } from '@/components/modules/types';
import { useFavoritesByModule } from '@/features/favorites';
import type { ModuleShellReturn } from '@/hooks';
import { usePagination, useRetryFeedback, useSelection } from '@/hooks';
import { registry } from '@/lib/module-registry/registry';
import { toDisplay } from '@/lib/to-display';
import { getNestedValue } from '@/lib/utils';
import { useCollectionView, useModuleCollectionStore, useViewStore } from '@/stores';
import { useModuleToolbarStore } from '@/stores/module-toolbar-store';

import type {
  CollectionLayoutProps,
  CollectionLayoutState,
  FormMode,
} from './collection-layout-types';

function matchesFilter<T extends { id: number }>(
  item: T,
  activeFilters: ActiveFilter[],
  filters: FilterConfig[],
  favoriteEntityIds: Set<number | string>,
): boolean {
  return activeFilters.every((af) => {
    const filterConfig = filters.find((f) => f.key === af.key);
    if (filterConfig?.type === 'favorite') {
      return af.value === true ? favoriteEntityIds.has(item.id) : true;
    }
    // multi-select (issue #270): active value is an array of selected option
    // values; an item matches if its field value is in the selected set. Empty
    // selection = no filter (matches all). Mirrors the scalar `select` getValue
    // logic, applied per-element.
    if (filterConfig?.type === 'multi-select' && Array.isArray(af.value)) {
      if (af.value.length === 0) return true;
      const value = getNestedValue(item, af.key);
      return af.value.some((selected) => value === selected);
    }
    // predicate-backed option (issue #269): a DERIVED filter whose option
    // carries a predicate is matched by calling it, not by field equality —
    // lets a `select` filter match computed state for a field that does not
    // exist on the item. Falls back to the historical equality when the matched
    // option has no predicate (existing select/boolean behaviour unchanged).
    const matchedOption = filterConfig?.options?.find((o) => o.value === af.value);
    if (matchedOption?.predicate) {
      return matchedOption.predicate(item);
    }
    const value = getNestedValue(item, af.key);
    if (typeof af.value === 'boolean') return value === af.value;
    return value === af.value;
  });
}

type Shell = ModuleShellReturn<CollectionLayoutState>;

export function useCollectionFilters<T extends { id: number; confidenceScore?: number }>(
  props: CollectionLayoutProps<T>,
  shell: Shell,
  hasSidebarSections: boolean,
) {
  const {
    moduleKey: moduleKeyProp,
    useData,
    useSearch,
    columns: getColumns,
    cardConfig: getCardConfig,
    filters: filtersProp,
    computeStats,
    defaultSort,
    search: hasSearch = true,
    onBatchDelete,
    translations,
  } = props;

  const { t } = useTranslation();
  const setToolbarSearch = useModuleToolbarStore((s) => s.setToolbarSearch);
  const searchInToolbar = hasSearch && !hasSidebarSections;

  const [searchQuery, setSearchQuery] = useState(shell.savedState?.searchQuery ?? '');
  const [activeFilters, setActiveFilters] = useState<ActiveFilter[]>(() => {
    if (shell.savedState?.activeFilters) return shell.savedState.activeFilters;
    if (!filtersProp) return [];
    const filters = Array.isArray(filtersProp) ? filtersProp : [];
    return filters
      .filter((f): f is FilterConfig & { defaultValue: string | string[] } => {
        return f.defaultValue !== undefined;
      })
      .map((f) => ({ key: f.key, value: f.defaultValue }));
  });
  const [sort, setSort] = useState<SortConfig>(
    shell.savedState?.sort ?? defaultSort ?? { key: '', direction: 'asc' },
  );
  const [selectedItem, setSelectedItem] = useState<T | null>(null);
  const [identificationResults, setIdentificationResults] = useState<T[] | null>(null);
  const [comparisonPanelOpen, setComparisonPanelOpen] = useState(
    () => shell.savedState?.comparisonPanelOpen ?? false,
  );
  const [formMode, setFormMode] = useState<FormMode>(shell.savedState?.formMode ?? null);

  useEffect(() => {
    if (searchInToolbar) {
      setToolbarSearch({
        query: searchQuery,
        setQuery: setSearchQuery,
        placeholder: translations.searchPlaceholder,
      });
    }
    return () => {
      if (searchInToolbar) setToolbarSearch(null);
    };
  }, [searchInToolbar, searchQuery, translations.searchPlaceholder, setToolbarSearch]);

  const [searchParams, setSearchParams] = useSearchParams();
  const selectedParam = searchParams.get('selected');
  const hasHandledSelectedParam = useRef(false);

  const activeCollectionId = useModuleCollectionStore(
    (s) => s.activeCollectionIds[moduleKeyProp] ?? null,
  );
  const {
    data: allItems,
    isLoading,
    isError,
    refetch,
  } = useData({ collectionId: activeCollectionId });
  const refetchAsync = useCallback(() => {
    refetch?.();
    return Promise.resolve();
  }, [refetch]);
  const { execute: retryWithFeedback, isRetrying } = useRetryFeedback(refetchAsync);

  useEffect(() => {
    shell.restoreItem(allItems, setSelectedItem, () => shell.setDetailOpen(false));
  }, [allItems, shell.restoreItem]); // eslint-disable-line react-hooks/exhaustive-deps -- shell setters are stable store actions

  useEffect(() => {
    if (hasHandledSelectedParam.current || !selectedParam || !allItems?.length) return;
    const id = Number.parseInt(selectedParam, 10);
    if (Number.isNaN(id)) return;
    const item = allItems.find((i) => i.id === id);
    if (item) {
      hasHandledSelectedParam.current = true;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sync URL param→selected item on mount
      setSelectedItem(item);
      setFormMode(null);
      shell.setDetailOpen(true);
      setSearchParams(
        (prev) => {
          prev.delete('selected');
          return prev;
        },
        { replace: true },
      );
    }
  }, [selectedParam, allItems, shell, setSearchParams]);

  const defaultSearchHook = useMemo(
    () =>
      (_q: string): { data: T[] | undefined; isLoading: boolean } => ({
        data: undefined,
        isLoading: false,
      }),
    [],
  );
  const { data: searchResults, isLoading: isSearching } = (useSearch ?? defaultSearchHook)(
    searchQuery,
  );
  const items = identificationResults ?? (searchQuery.length >= 2 ? searchResults : allItems);

  const filters = useMemo(
    () => (typeof filtersProp === 'function' ? filtersProp(t) : filtersProp) ?? [],
    [filtersProp, t],
  );
  // Favourites are WRITTEN keyed on the canonical entity slug (resolveFavoriteDescriptor
  // uses entitySlug ?? moduleKey), so the READ must resolve the same slug — else the
  // favourites filter never matches on modules whose slug differs from the moduleKey
  // (bacteriology→bacterium, mycology→fungus, …) (#320). getEntitySlug falls back to the
  // moduleKey for non-divergent modules, so they are unaffected.
  const moduleFavorites = useFavoritesByModule(registry.getEntitySlug(moduleKeyProp));
  const favoriteEntityIds = useMemo(
    () => new Set(moduleFavorites.map((f) => f.entityId)),
    [moduleFavorites],
  );
  const filteredItems = useMemo(() => {
    if (!Array.isArray(items)) return [];
    return items.filter((item) => matchesFilter(item, activeFilters, filters, favoriteEntityIds));
  }, [items, activeFilters, filters, favoriteEntityIds]);

  const sortedItems = useMemo(() => {
    if (!filteredItems.length) return [];
    if (!sort.key) return filteredItems;
    return [...filteredItems].sort((a, b) => {
      const aVal = getNestedValue(a, sort.key);
      const bVal = getNestedValue(b, sort.key);
      if (aVal === bVal) return 0;
      if (aVal === null || aVal === undefined) return 1;
      if (bVal === null || bVal === undefined) return -1;
      let cmp: number;
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        cmp = aVal < bVal ? -1 : 1;
      } else {
        cmp = toDisplay(aVal) < toDisplay(bVal) ? -1 : 1;
      }
      return sort.direction === 'asc' ? cmp : -cmp;
    });
  }, [filteredItems, sort]);

  // View mode: per-(user, collection) when the module declares a collection
  // capability (AgDR-LOCAL-0021), else the historical global table/cards memory.
  const globalViewMode = useViewStore((s) => s.viewMode);
  const collectionView = useCollectionView(moduleKeyProp, props.collection?.views[0] ?? 'table');
  // `string` for collection modules — a standard catalogue view (AgDR-0207) OR a
  // module-specific custom view id (AgDR-0207 trip-wire (a)); narrow table/cards
  // (a `ViewType`) for non-collection modules on the historical global toggle.
  const viewMode: string = props.collection ? collectionView : globalViewMode;
  const pagination = usePagination({
    items: sortedItems,
    initialPage: shell.savedState?.currentPage ?? 1,
    resetDeps: [searchQuery, activeFilters, sort],
  });
  const stats = useMemo(
    () => computeStats?.(filteredItems, t) ?? [],
    [filteredItems, computeStats, t],
  );
  const columns = useMemo(() => getColumns(sortedItems, t), [sortedItems, getColumns, t]);
  const cardConfig = useMemo(() => getCardConfig?.(t), [getCardConfig, t]);
  const hasCardView = !!cardConfig;

  const restoredSelectionIds = useMemo(
    () => {
      const ids = shell.savedState?.selectionIds;
      return ids?.length ? new Set(ids) : undefined;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only
    [],
  );
  // AgDR-LOCAL-0025: selection is UNBOUNDED — the compare limit
  // (MAX_COMPARISON_ITEMS) is a constraint of the *compare action*, enforced at
  // compare time (collection-content caps to the first N), not by capping the
  // shared selection store (which would wrongly block bulk delete/export of many
  // rows). Per PatternFly/Helios bulk-selection (no selection cap).
  const selection = useSelection<T>(Array.isArray(items) ? items : [], {
    initialSelectedIds: restoredSelectionIds,
    initialIsSelectionMode: shell.savedState?.isSelectionMode ?? false,
  });

  shell.persistRef.current = {
    searchQuery,
    activeFilters,
    sort,
    selectedItemId: selectedItem?.id ?? undefined,
    formMode,
    currentPage: pagination.currentPage,
    selectionIds: [...selection.selectedIds],
    isSelectionMode: selection.isSelectionMode,
    comparisonPanelOpen,
  };

  const handleBatchDelete = useMemo(() => {
    if (!onBatchDelete) return undefined;
    return (ids: Set<string | number>) => {
      onBatchDelete(ids);
      selection.exitSelectionMode();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- selection identity changes; exitSelectionMode is stable
  }, [onBatchDelete, selection.exitSelectionMode]);

  return {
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
    filters,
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
  };
}
