import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Search as SearchIcon } from 'lucide-react';

import {
  CollectionSelector,
  EmptyState,
  LoadingState,
  ModuleContextBar,
  Pagination,
} from '@/components/modules/shared';
import type { ActiveFilter, CardConfig, ColumnDef, SortConfig } from '@/components/modules/types';
import { CollectionView } from '@/components/modules/views/collection-view';
import { CollectionViewToggle } from '@/components/modules/views/collection-view-toggle';
import type { ViewFieldMap } from '@/components/modules/views/types';
import { Button } from '@/components/ui';
import { DynamicIcon } from '@/components/ui/dynamic-icon';
import type { ModuleAction } from '@/lib/module-registry/types';
import { cn } from '@/lib/utils';

import {
  CollectionComparisonPanel,
  DesktopDetailPortal,
  MobileOverlays,
} from './collection-content';
import {
  ActiveFiltersBanner,
  CollectionSidebar,
  IdentificationBanner,
  SelectionModeBar,
} from './collection-header';
import type { CollectionLayoutProps, CollectionTranslations } from './collection-layout-types';
import { ModuleContent } from './module-content';
import { ModuleHeader } from './module-header';
import { ModuleLayout } from './module-layout';
import { useCollectionLayout } from './use-collection-layout';

// Re-export types for consumers
export type { CollectionLayoutProps, CollectionTranslations } from './collection-layout-types';

// ─── Internal helpers ─────────────────────────────────────────────────────────

// AgDR-0241 pattern 1 (no dead-end empty states): a genuinely-empty dataset must
// show the first-run message + create CTA, NOT a "no row matches the filter"
// message — even when a default filter value is active (e.g. projects seeds the
// status filter to ['ACTIVE','DRAFT'] on mount). `hasUnfilteredData` (length of the
// raw, pre-filter/pre-search dataset) is the discriminator: false → first-run empty,
// true → the search/filter genuinely narrowed a non-empty set to zero.
function getEmptyDescription(
  searchQuery: string,
  activeFilters: ActiveFilter[],
  hasUnfilteredData: boolean,
  translations: CollectionTranslations,
): string {
  if (!hasUnfilteredData) return translations.emptyDatabase;
  if (searchQuery) return translations.searchNoResults(searchQuery);
  if (activeFilters.length > 0) return translations.filterNoMatch;
  return translations.emptyDatabase;
}

// ─── Internal sub-component ───────────────────────────────────────────────────

interface CollectionDataViewProps<T extends { id: number; confidenceScore?: number }> {
  isLoading: boolean;
  isSearching: boolean;
  isError: boolean | undefined;
  refetch?: () => void;
  retryWithFeedback: () => void;
  isRetrying: boolean;
  sortedItems: T[];
  searchQuery: string;
  activeFilters: ActiveFilter[];
  /** Length of the raw, pre-filter/pre-search dataset > 0 (AgDR-0241 empty-state discriminator). */
  hasUnfilteredData: boolean;
  translations: CollectionTranslations;
  moduleIcon: ReactNode;
  viewMode: string;
  fields?: ViewFieldMap;
  onMove?: (item: T, newStatus: string) => void;
  onPatch?: (item: T, fields: Partial<T>) => void;
  cardConfig: CardConfig<T> | undefined;
  columns: ColumnDef<T>[];
  sort: SortConfig;
  onSort: (sort: SortConfig) => void;
  selectedId: number | undefined;
  onSelect: (item: T) => void;
  isSelectionMode: boolean;
  selectedIds: Set<string | number>;
  onToggleSelection: (item: T) => void;
  onSelectAll: (items: T[]) => void;
  onClearSelection: () => void;
  isMaxSelectionReached: boolean;
  paginatedItems: T[];
  shouldShowPagination: boolean;
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  accentColor?: string;
  newItemConfig?: { labelKey: string };
  hasEditor: boolean;
  isEditable: boolean;
  onOpenCreate: () => void;
}

function CollectionDataView<T extends { id: number; confidenceScore?: number }>({
  isLoading,
  isSearching,
  isError,
  refetch,
  retryWithFeedback,
  isRetrying,
  sortedItems,
  searchQuery,
  activeFilters,
  hasUnfilteredData,
  translations,
  moduleIcon,
  viewMode,
  fields,
  onMove,
  onPatch,
  cardConfig,
  columns,
  sort,
  onSort,
  selectedId,
  onSelect,
  isSelectionMode,
  selectedIds,
  onToggleSelection,
  onSelectAll,
  onClearSelection,
  isMaxSelectionReached,
  paginatedItems,
  shouldShowPagination,
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  accentColor,
  newItemConfig,
  hasEditor,
  isEditable,
  onOpenCreate,
}: Readonly<CollectionDataViewProps<T>>) {
  const { t } = useTranslation();

  if (isLoading || isSearching) {
    return <LoadingState message={translations.loading} customColor={accentColor} />;
  }

  if (isError) {
    const retryAction = refetch ? (
      <Button onClick={() => retryWithFeedback()} variant="outline" disabled={isRetrying}>
        {t('common.retry')}
      </Button>
    ) : undefined;
    return (
      <EmptyState
        title={translations.error}
        description={translations.errorDesc}
        action={retryAction}
      />
    );
  }

  if (sortedItems.length === 0) {
    // AgDR-0241 pattern 1: distinguish a genuinely-empty dataset (first-run) from a
    // filtered/searched-to-empty result. A genuine first-run wins over a default
    // filter value — so the create CTA shows even when `activeFilters` is seeded.
    // s3#1 (#706): also gate on isEditable — a read-only system reference catalog's
    // empty state shows no create button.
    const isFirstRunEmpty = !hasUnfilteredData;
    const isNarrowedToEmpty = !isFirstRunEmpty && (!!searchQuery || activeFilters.length > 0);
    const emptyDescription = getEmptyDescription(
      searchQuery,
      activeFilters,
      hasUnfilteredData,
      translations,
    );
    const createAction =
      isFirstRunEmpty && newItemConfig && hasEditor && isEditable ? (
        <Button size="sm" onClick={onOpenCreate} variant="accent">
          {t(newItemConfig.labelKey)}
        </Button>
      ) : undefined;
    return (
      <EmptyState
        icon={isNarrowedToEmpty ? SearchIcon : moduleIcon}
        title={isNarrowedToEmpty ? t('common.noResults') : translations.emptyTitle}
        description={emptyDescription}
        action={createAction}
      />
    );
  }

  // Rich views (kanban/gantt/timeline/calendar) render the full sorted set and
  // paginate by their own grouping; table/cards render the paginated page.
  const isRichView = viewMode !== 'table' && viewMode !== 'cards';
  const dataGrid = (
    <CollectionView
      view={viewMode}
      data={isRichView ? sortedItems : paginatedItems}
      columns={columns}
      cardConfig={cardConfig}
      sort={sort}
      onSort={onSort}
      selectedId={selectedId}
      onSelect={onSelect}
      isSelectionMode={isSelectionMode}
      selectedIds={selectedIds}
      onToggleSelection={onToggleSelection}
      onSelectAll={onSelectAll}
      onClearSelection={onClearSelection}
      isMaxSelectionReached={isMaxSelectionReached}
      fields={fields}
      onMove={onMove}
      onPatch={onPatch}
    />
  );

  return (
    <>
      {dataGrid}
      {!isRichView && shouldShowPagination && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={totalItems}
          pageSize={pageSize}
          onPageChange={onPageChange}
        />
      )}
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// COLLECTION LAYOUT — Unified layout for all collection/CRUD modules
// ═══════════════════════════════════════════════════════════════════════════

export function CollectionLayout<T extends { id: number; confidenceScore?: number }>(
  props: Readonly<CollectionLayoutProps<T>>,
) {
  const {
    moduleKey: moduleKeyProp,
    title,
    icon: iconName,
    backTo = '/',
    renderDetail,
    renderEditor,
    hasEdit = !!renderEditor,
    newItemConfig,
    entityActions,
    IdentificationToolsComponent,
    translations,
    contextBarTrailingSlot,
    showCompare = true,
    filters: filtersProp,
    search: hasSearch = true,
  } = props;

  const {
    d,
    hasSidebarSections,
    searchInSidebar,
    shell,
    viewMode,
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
    filters,
    isLoading,
    isError,
    refetch,
    retryWithFeedback,
    isRetrying,
    allItems,
    filteredItems: _filteredItems,
    sortedItems,
    pagination,
    stats,
    columns,
    cardConfig,
    selection,
    handleBatchDelete,
    comparisonConfig,
    mobileMenuItems,
    handleSelect,
    handleCloseDetail,
    handleEdit,
    handleOpenCreate,
    handleCancelForm,
    handleCreated,
    handleUpdated,
    handleIdentificationResults,
    handleClearIdentification,
    showForm,
    showDetail,
    isSearching,
    onFieldPatch,
    isEditable,
  } = useCollectionLayout(props);

  const moduleIcon = <DynamicIcon name={iconName} className="h-8 w-8 text-muted-foreground/50" />;
  const collectionSlot = <CollectionSelector moduleKey={moduleKeyProp} />;

  // Flatten the declared collection capability (AgDR-LOCAL-0021) into the field
  // mappings the rich views read (kanban status, calendar date, timeline/gantt range).
  const viewFields: ViewFieldMap | undefined = props.collection && {
    status: props.collection.kanban?.statusField,
    statuses: props.collection.kanban?.statuses,
    date: props.collection.calendar?.dateField,
    start: props.collection.timeline?.startField ?? props.collection.gantt?.startField,
    end: props.collection.timeline?.endField ?? props.collection.gantt?.endField,
    entityType: props.collection.graph?.entityType,
    labelField: props.collection.graph?.labelField,
    canvasKey: moduleKeyProp,
    editable: props.collection.editable?.fields,
  };

  // The unified field-patch channel (AgDR-LOCAL-0021 §3, applies AgDR-0202):
  // in-view edits + drag-as-edit route through `onFieldPatch`. Kanban's `onMove` is
  // its alias — derived from `onFieldPatch` + the declared status field when the
  // module did not supply a bespoke `onKanbanMove`.
  // `onFieldPatch` comes from useCollectionLayout already gated on the
  // edit-affordance gate (AgDR-LOCAL-0046 §6): it is `undefined` on a read-only
  // system reference catalog, which disables in-cell editing AND the Kanban
  // drag-as-edit alias derived from it below.
  const statusField = props.collection?.kanban?.statusField;
  // A bespoke onKanbanMove (a module's own drag mutation) is also a write, so it is
  // gated on the same edit-affordance gate — a read-only system reference catalog
  // disables Kanban drag entirely (AgDR-LOCAL-0046 §6).
  const onKanbanMove =
    (isEditable ? props.onKanbanMove : undefined) ??
    (statusField && onFieldPatch
      ? (item: T, newStatus: string) => {
          // Computed-key patch: `statusField` is a runtime string, so the single-key
          // object is type-erased to `Partial<T>` at this boundary (same pattern as
          // use-inline-auto-save). The runtime key is the module's declared status field.
          // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- computed runtime key → type-erased single-field patch, same boundary as use-inline-auto-save
          onFieldPatch(item, { [statusField]: newStatus } as Partial<T>);
        }
      : undefined);

  // AgDR-LOCAL-0025: the view switcher is the collection's representation control
  // and lives with the data (the context bar, alongside stats + the module slot),
  // NOT in the Module Action Band — for a data collection the view switcher belongs
  // near the data with the filters, separate from the primary actions (Shopify
  // Polaris Index filters; the VS-Code "controls in the toolbar" model fits a text
  // editor, not a data collection).
  const trailingSlot = props.collection ? (
    <div className="flex items-center gap-2">
      <CollectionViewToggle
        collectionKey={moduleKeyProp}
        views={props.collection.views}
        customViews={props.collection.customViews}
        view={viewMode}
      />
      {contextBarTrailingSlot}
    </div>
  ) : (
    contextBarTrailingSlot
  );

  // AgDR-LOCAL-0025: feed the contextual selection bar declarative
  // context:selection actions, derived from real capability — compare iff a
  // comparisonConfig exists (built from cardConfig) and not opted out; batch
  // delete iff the module wired it (backend batch route). SelectionModeBar
  // renders them generically; destructive actions confirm (boring-standard).
  const selectionActions: ModuleAction[] = [];
  if (showCompare && comparisonConfig) {
    selectionActions.push({
      id: 'compare',
      labelKey: 'modules.comparison.compare',
      icon: 'git-compare-arrows',
      category: 'output',
      context: 'selection',
      priority: 'primary',
      mobile: true,
      isDisabled: () => selection.selectionCount < 2,
      action: () => {
        if (selection.selectionCount >= 2) setComparisonPanelOpen(true);
      },
    });
  }
  if (handleBatchDelete) {
    selectionActions.push({
      id: 'batch-delete',
      labelKey: 'common.deleteSelected',
      icon: 'trash-2',
      category: 'domain',
      context: 'selection',
      priority: 'primary',
      mobile: true,
      variant: 'destructive',
      confirm: {
        titleKey: 'common.deleteSelected',
        descriptionKey: 'common.batchDeleteConfirm',
        confirmKey: 'common.delete',
      },
      action: () => handleBatchDelete(selection.selectedIds),
    });
  }

  return (
    <ModuleLayout>
      <ModuleHeader
        title={title}
        iconName={iconName}
        backTo={backTo}
        mobileMenuItems={mobileMenuItems}
        showFilters={hasSidebarSections || hasSearch}
      />

      <div className="relative flex flex-1 overflow-hidden">
        <CollectionSidebar
          hasSidebarSections={hasSidebarSections}
          hasSearch={hasSearch}
          searchInSidebar={searchInSidebar}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder={translations.searchPlaceholder}
          hasFilters={!!filtersProp}
          filters={filters}
          activeFilters={activeFilters}
          onFiltersChange={setActiveFilters}
          shell={shell}
          IdentificationToolsComponent={IdentificationToolsComponent}
          onIdentificationResults={handleIdentificationResults}
        />

        {/* Main Content */}
        <ModuleContent data-tour="module-content">
          <div className={cn('flex-1 overflow-y-auto', d.contentPadding, d.contentGap)}>
            <IdentificationBanner
              identificationResults={identificationResults}
              onClear={handleClearIdentification}
            />
            <ActiveFiltersBanner
              activeFilters={activeFilters}
              onClear={() => setActiveFilters([])}
            />
            <SelectionModeBar selection={selection} actions={selectionActions} />

            {/* Context bar (stats + collection selector + optional trailing slot).
                Always rendered (outside loading): the leading collection slot carries
                the collection selector and its create-collection "+" affordance, which
                must stay reachable even when a module has no stats and no trailing
                slot (AgDR-LOCAL-0023). */}
            {!isLoading && (
              <ModuleContextBar
                stats={stats}
                leadingSlot={collectionSlot}
                trailingSlot={trailingSlot}
              />
            )}

            {/* Data display + pagination */}
            <CollectionDataView
              isLoading={isLoading}
              isSearching={isSearching}
              isError={isError}
              refetch={refetch}
              retryWithFeedback={() => void retryWithFeedback()}
              isRetrying={isRetrying}
              sortedItems={sortedItems}
              searchQuery={searchQuery}
              activeFilters={activeFilters}
              hasUnfilteredData={(allItems?.length ?? 0) > 0}
              translations={translations}
              moduleIcon={moduleIcon}
              viewMode={viewMode}
              fields={viewFields}
              onMove={onKanbanMove}
              onPatch={onFieldPatch}
              cardConfig={cardConfig}
              columns={columns}
              sort={sort}
              onSort={setSort}
              selectedId={selectedItem?.id}
              onSelect={handleSelect}
              isSelectionMode={selection.isSelectionMode}
              selectedIds={selection.selectedIds}
              onToggleSelection={selection.toggleSelection}
              onSelectAll={selection.selectAll}
              onClearSelection={selection.clearSelection}
              isMaxSelectionReached={selection.isMaxReached}
              paginatedItems={pagination.paginatedItems}
              shouldShowPagination={pagination.shouldShowPagination}
              currentPage={pagination.currentPage}
              totalPages={pagination.totalPages}
              totalItems={sortedItems.length}
              pageSize={pagination.pageSize}
              onPageChange={pagination.setCurrentPage}
              accentColor={shell.accentColor}
              newItemConfig={newItemConfig}
              hasEditor={!!renderEditor}
              isEditable={isEditable}
              onOpenCreate={handleOpenCreate}
            />
          </div>
        </ModuleContent>

        {/* The comparison panel + its bottom-panel tab mount only when compare is
            a real capability — same gate as the context:selection "Comparer"
            action above (showCompare not opted out AND a comparisonConfig exists,
            AgDR-LOCAL-0025). Mounting it unconditionally registered a "Comparaison"
            tab that leaked into the classic-mode overflow ⋯ even for opted-out
            modules (notes, contacts, signets…). */}
        {showCompare && comparisonConfig && (
          <CollectionComparisonPanel
            comparisonConfig={comparisonConfig}
            comparisonPanelOpen={comparisonPanelOpen}
            onClose={() => setComparisonPanelOpen(false)}
            selection={selection}
            moduleKey={moduleKeyProp}
          />
        )}

        <DesktopDetailPortal
          shell={shell}
          showForm={showForm}
          showDetail={showDetail}
          formMode={formMode}
          selectedItem={selectedItem}
          newItemConfig={newItemConfig}
          moduleKeyProp={moduleKeyProp}
          hasEdit={hasEdit}
          renderDetail={renderDetail}
          renderEditor={renderEditor}
          onCloseDetail={handleCloseDetail}
          onEdit={handleEdit}
          onCreated={handleCreated}
          onUpdated={handleUpdated}
          onCancelForm={handleCancelForm}
          entityActions={entityActions}
        />

        <MobileOverlays
          shell={shell}
          showForm={showForm}
          showDetail={showDetail}
          formMode={formMode}
          selectedItem={selectedItem}
          newItemConfig={newItemConfig}
          moduleKeyProp={moduleKeyProp}
          hasEdit={hasEdit}
          renderDetail={renderDetail}
          renderEditor={renderEditor}
          onCloseDetail={handleCloseDetail}
          onEdit={handleEdit}
          onCreated={handleCreated}
          onUpdated={handleUpdated}
          onCancelForm={handleCancelForm}
          entityActions={entityActions}
        />
      </div>
    </ModuleLayout>
  );
}
