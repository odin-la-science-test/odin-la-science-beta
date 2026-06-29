import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { CheckSquare, Filter, Search as SearchIcon, X } from 'lucide-react';

import { FilterPanel, SearchInput } from '@/components/modules/shared';
import type { ActiveFilter, FilterConfig } from '@/components/modules/types';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
} from '@/components/ui';
import { DynamicIcon } from '@/components/ui/dynamic-icon';
import type { ModuleShellReturn } from '@/hooks/use-module-shell';
import type { UseSelectionReturn } from '@/hooks/use-selection';
import type { ModuleAction } from '@/lib/module-registry/types';

import { ModuleSidebar, SidebarSection } from './module-sidebar';

// ═══════════════════════════════════════════════════════════════════════════
// COLLECTION HEADER — Sidebar, filters, search, and identification tools
// ═══════════════════════════════════════════════════════════════════════════

interface IdentificationBannerProps {
  identificationResults: unknown[] | null;
  onClear: () => void;
}

export function IdentificationBanner({
  identificationResults,
  onClear,
}: Readonly<IdentificationBannerProps>) {
  const { t } = useTranslation();

  if (identificationResults === null) return null;

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 transition-all ${
        identificationResults.length === 0
          ? 'border-muted-foreground/20 bg-muted text-muted-foreground'
          : 'border-primary/30 bg-muted text-foreground'
      }`}
    >
      <span className="text-sm font-medium">
        {identificationResults.length === 0
          ? t('modules.noMatchFound')
          : t('modules.identificationResults', { count: identificationResults.length })}
      </span>
      <Button
        size="sm"
        variant="ghost"
        onClick={onClear}
        className="h-7 px-2 text-xs hover:bg-background/50"
      >
        <X className="mr-1 h-3 w-3" />
        {t('modules.showAll')}
      </Button>
    </div>
  );
}

interface ActiveFiltersBannerProps {
  activeFilters: ActiveFilter[];
  onClear: () => void;
}

export function ActiveFiltersBanner({
  activeFilters,
  onClear,
}: Readonly<ActiveFiltersBannerProps>) {
  const { t } = useTranslation();

  if (activeFilters.length === 0) return null;

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/30 bg-muted px-4 py-3 text-foreground transition-all">
      <span className="text-sm font-medium">
        {t('modules.filtersActive', { count: activeFilters.length })}
      </span>
      <Button
        size="sm"
        variant="ghost"
        onClick={onClear}
        className="h-7 px-2 text-xs hover:bg-background/50"
      >
        <X className="mr-1 h-3 w-3" />
        {t('modules.clearFilters')}
      </Button>
    </div>
  );
}

interface SelectionModeBarProps {
  selection: Pick<
    UseSelectionReturn<{ id: string | number }>,
    'isSelectionMode' | 'selectionCount' | 'clearSelection' | 'selectedIds'
  >;
  /**
   * Context:selection actions (AgDR-LOCAL-0025) — compare, batch-delete, and any
   * future module-declared bulk action, rendered generically. The selected count
   * lives in the bar label (boring-standard: PatternFly / NN/g bulk actions), so
   * action labels stay plain ("Comparer", "Supprimer").
   */
  actions: ModuleAction[];
}

export function SelectionModeBar({ selection, actions }: Readonly<SelectionModeBarProps>) {
  const { t } = useTranslation();

  if (!selection.isSelectionMode) return null;
  const { selectionCount: count } = selection;

  return (
    <div className="@container sticky top-0 z-20 rounded-lg border border-primary/30 glass-popover px-4 py-3 transition-all">
      {/* flex-wrap (not a viewport breakpoint): the bar's CONTAINER narrows when
          the inspector docks, so wrapping must key off the bar's own width, not
          the viewport — else the count label collides with the actions. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex shrink-0 items-center gap-2">
          <CheckSquare className="h-4 w-4 shrink-0 text-primary" />
          <span className="text-sm font-medium whitespace-nowrap text-foreground">
            {count === 0
              ? t('modules.selection.selectItems')
              : t('modules.selection.selected', { count })}
          </span>
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          {count > 0 && (
            <Button
              size="sm"
              variant="ghost"
              onClick={selection.clearSelection}
              className="h-8 px-2 text-xs @[28rem]:px-3"
            >
              <X className="h-3 w-3 @[28rem]:mr-1" />
              <span className="hidden whitespace-nowrap @[28rem]:inline">
                {t('modules.selection.deselectAll')}
              </span>
            </Button>
          )}
          {actions.map((action) => (
            <SelectionActionButton key={action.id} action={action} count={count} />
          ))}
        </div>
      </div>
    </div>
  );
}

// A single context:selection action — a plain button, or a confirm dialog when
// the action declares `confirm` (destructive). AgDR-LOCAL-0025 + boring-standard.
function SelectionActionButton({
  action,
  count,
}: Readonly<{ action: ModuleAction; count: number }>) {
  const { t } = useTranslation();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const disabled = action.isDisabled?.() ?? false;

  const button = (
    <Button
      size="sm"
      variant={action.variant ?? 'default'}
      disabled={disabled}
      onClick={action.confirm ? undefined : action.action}
      className="h-8 flex-1 px-4 @[28rem]:flex-none"
    >
      <DynamicIcon name={action.icon} className="mr-2 h-4 w-4" />
      {t(action.labelKey)}
    </Button>
  );

  if (!action.confirm) return button;

  return (
    <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
      <AlertDialogTrigger asChild>{button}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t(action.confirm.titleKey)}</AlertDialogTitle>
          <AlertDialogDescription>
            {t(action.confirm.descriptionKey, { count })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
          <AlertDialogAction onClick={action.action}>
            {t(action.confirm.confirmKey)}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

interface FilterSidebarContentProps {
  showSearch: boolean;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  searchPlaceholder: string;
  hasFilters: boolean;
  filters: FilterConfig[];
  activeFilters: ActiveFilter[];
  onFiltersChange: (filters: ActiveFilter[]) => void;
  onCloseSidebarIfMobile: () => void;
  IdentificationToolsComponent?: React.ComponentType<{
    onResults?: (results: unknown[]) => void;
    onAction?: () => void;
  }>;
  onIdentificationResults: (results: unknown[]) => void;
}

function FilterSidebarContent({
  showSearch,
  searchQuery,
  onSearchChange,
  searchPlaceholder,
  hasFilters,
  filters,
  activeFilters,
  onFiltersChange,
  onCloseSidebarIfMobile,
  IdentificationToolsComponent,
  onIdentificationResults,
}: Readonly<FilterSidebarContentProps>) {
  const { t } = useTranslation();

  return (
    <>
      {showSearch && (
        <div className="px-3 pb-2">
          <SearchInput
            value={searchQuery}
            onChange={onSearchChange}
            placeholder={searchPlaceholder}
          />
        </div>
      )}
      {hasFilters && (
        <SidebarSection title={t('common.filters')} icon={Filter} defaultOpen={true}>
          <FilterPanel filters={filters} activeFilters={activeFilters} onChange={onFiltersChange} />
          <div className="pt-3 lg:hidden">
            <Button
              size="sm"
              className="w-full"
              disabled={activeFilters.length === 0}
              onClick={onCloseSidebarIfMobile}
            >
              <SearchIcon className="mr-2 h-4 w-4" />
              {t('common.search')}
            </Button>
          </div>
        </SidebarSection>
      )}
      {IdentificationToolsComponent && (
        <IdentificationToolsComponent
          onResults={onIdentificationResults}
          onAction={onCloseSidebarIfMobile}
        />
      )}
    </>
  );
}

export interface CollectionSidebarProps {
  hasSidebarSections: boolean;
  hasSearch: boolean;
  searchInSidebar: boolean;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  searchPlaceholder: string;
  hasFilters: boolean;
  filters: FilterConfig[];
  activeFilters: ActiveFilter[];
  onFiltersChange: (filters: ActiveFilter[]) => void;
  shell: ModuleShellReturn;
  IdentificationToolsComponent?: React.ComponentType<{
    onResults?: (results: unknown[]) => void;
    onAction?: () => void;
  }>;
  onIdentificationResults: (results: unknown[]) => void;
}

export function CollectionSidebar({
  hasSidebarSections,
  hasSearch,
  searchInSidebar,
  searchQuery,
  onSearchChange,
  searchPlaceholder,
  hasFilters,
  filters,
  activeFilters,
  onFiltersChange,
  shell,
  IdentificationToolsComponent,
  onIdentificationResults,
}: Readonly<CollectionSidebarProps>) {
  const filterContentProps: FilterSidebarContentProps = {
    showSearch: false,
    searchQuery,
    onSearchChange,
    searchPlaceholder,
    hasFilters,
    filters,
    activeFilters,
    onFiltersChange,
    onCloseSidebarIfMobile: shell.closeSidebarIfMobile,
    IdentificationToolsComponent,
    onIdentificationResults,
  };

  return (
    <>
      {/* Mobile Sidebar (mobile always needs sidebar for search since toolbar is desktop-only) */}
      {(hasSidebarSections || hasSearch) && (
        <div className="lg:hidden">
          <ModuleSidebar>
            <FilterSidebarContent {...filterContentProps} showSearch={hasSearch} />
          </ModuleSidebar>
        </div>
      )}

      {/* Desktop: portal filter content into GlobalSidebar (only when sidebar has sections) */}
      {shell.isDesktop &&
        shell.filterPortalTarget &&
        hasSidebarSections &&
        createPortal(
          <FilterSidebarContent {...filterContentProps} showSearch={searchInSidebar} />,
          shell.filterPortalTarget,
        )}
    </>
  );
}
