import { type ReactNode, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { ModuleHeader } from '@/components/modules/layout/module-header';
import { ModuleLayout } from '@/components/modules/layout/module-layout';
import { cn } from '@/lib/utils';
import { useModuleToolbarStore } from '@/stores/module-toolbar-store';

// ═══════════════════════════════════════════════════════════════════════════
// CREATE MASTER-DETAIL PAGE — Factory for the master-detail / real-time-comm
// layout paradigm (AgDR-LOCAL-0034). The 3rd shell-blessed layout factory,
// alongside createCollectionPage (CollectionLayout) and SectionsLayout.
//
// Declare-once → shell-derives (registry contract, AgDR-LOCAL-0004): a module
// declares its master list + detail renderers + a create-action descriptor, and
// the shell handles the chrome (ModuleLayout accent/background + ModuleHeader),
// the create surface (LOCAL-0025 derivation: desktop action band + mobile FAB),
// and the mobile master↔detail toggle. The module no longer hand-rolls its split.
//
// Used by chat / mail / video-call. NOT a wrapper around a hand-rolled page — the
// module's list/detail components are rewritten to the props below (CONVENTIONS:
// never wrap a factory; conform the code to the contract).
// ═══════════════════════════════════════════════════════════════════════════

export type MasterDetailId = string | number;

/** Active-item selection — store-based (chat) or URL-param (mail), provided by the module. */
export interface MasterDetailSelection {
  selectedId: MasterDetailId | null;
  select: (id: MasterDetailId | null) => void;
}

export interface MasterDetailPageConfig {
  moduleKey: string;
  /** Lucide icon name (mobile header). */
  iconName: string;
  /** i18n key for the module title (mobile header). */
  titleKey: string;
  /** Mobile back-navigation target (e.g. '/lab'). */
  backTo?: string;

  /**
   * The master list data hook (the streamed twin of `useData`). Called once at
   * render so the module can kick off its query/stream; the items themselves are
   * rendered by `renderList`. Returns at least the loading state.
   */
  useItems?: () => { isLoading?: boolean };
  /** Active-item selection — the module wires this to its store (chat) or URL (mail). */
  useSelection: () => MasterDetailSelection;

  /** Render the master list (left pane). The module reads/sets the active id via these props. */
  renderList: (props: {
    selectedId: MasterDetailId | null;
    onSelect: (id: MasterDetailId | null) => void;
  }) => ReactNode;
  /** Render the detail/thread (right pane) for the selected item. `onBack` deselects (mobile). */
  renderDetail: (props: { selectedId: MasterDetailId; onBack: () => void }) => ReactNode;
  /** Render the empty state shown in the right pane when nothing is selected (desktop). */
  renderEmpty: () => ReactNode;

  /** Optional channel/folder rail (mail's 3rd pane / chat channel rail). Desktop-only. */
  renderRail?: () => ReactNode;

  /**
   * Optional trailing inspector for the selected item — the master-detail
   * realisation of the Secondary Side Bar (AgDR-0229/LOCAL-0035: support-following-
   * selection → trailing region). Desktop-only (mirrors `renderRail`): on compact it
   * is hidden rather than squeezing the detail pane. The module owns the inspector's
   * open/close state (return `null` when closed) and its content for `selectedId`.
   */
  renderInspector?: (props: { selectedId: MasterDetailId }) => ReactNode;

  /**
   * The create action — declared once; the shell derives its surface via
   * AgDR-LOCAL-0025 (desktop action band + mobile create-FAB / ⋮). The module
   * never hand-places a create button.
   */
  createAction?: {
    labelKey: string;
    /** Lucide icon name. */
    icon: string;
    onTrigger: () => void;
  };

  /**
   * Module-owned overlays (dialogs) mounted once by the shell — e.g. chat's
   * NewConversationDialog / ChannelBrowser, mail's ComposeDialog. The module owns
   * their rendering; the factory just hosts them at the page root.
   */
  renderOverlays?: () => ReactNode;

  /** Master pane width override (default `lg:w-80`). */
  listClassName?: string;
}

export function createMasterDetailPage(config: MasterDetailPageConfig) {
  return function MasterDetailPage() {
    const { t } = useTranslation();
    const { selectedId, select } = config.useSelection();
    config.useItems?.();

    const register = useModuleToolbarStore((s) => s.register);
    const unregister = useModuleToolbarStore((s) => s.unregister);

    // Declare the create action once; the shell derives the surface (LOCAL-0025).
    const createAction = config.createAction;
    useEffect(() => {
      if (!createAction) return;
      register({
        moduleKey: config.moduleKey,
        actions: [
          {
            id: `${config.moduleKey}-create`,
            labelKey: createAction.labelKey,
            icon: createAction.icon,
            category: 'create',
            priority: 'primary',
            context: 'always',
            target: { kind: 'action' },
            mobile: true,
            action: createAction.onTrigger,
          },
        ],
      });
      return () => unregister(config.moduleKey);
    }, [register, unregister, createAction]);

    const hasSelection = selectedId !== null;

    return (
      <ModuleLayout>
        <ModuleHeader
          title={t(config.titleKey)}
          iconName={config.iconName}
          backTo={config.backTo}
          showFilters={false}
        />

        <div className="flex min-h-0 flex-1 overflow-hidden bg-background">
          {/* Optional rail (folders / channels) — desktop-only */}
          {config.renderRail && (
            <div className="hidden w-56 shrink-0 flex-col border-r border-border/30 lg:flex">
              {config.renderRail()}
            </div>
          )}

          {/* Master list — full-width on mobile, hidden there once an item is selected */}
          <div
            className={cn(
              'flex w-full flex-col border-r border-border/30 lg:w-80 lg:shrink-0',
              hasSelection && 'hidden lg:flex',
              config.listClassName,
            )}
          >
            {config.renderList({ selectedId, onSelect: select })}
          </div>

          {/* Detail — hidden on mobile until an item is selected */}
          <div className={cn('min-w-0 flex-1', !hasSelection && 'hidden lg:flex')}>
            {hasSelection
              ? config.renderDetail({ selectedId, onBack: () => select(null) })
              : config.renderEmpty()}
          </div>

          {/* Trailing inspector (Secondary region) — desktop-only; the module returns
              null when its inspector is closed (AgDR-0229/LOCAL-0035). */}
          {hasSelection && config.renderInspector && (
            <div className="hidden lg:flex">{config.renderInspector({ selectedId })}</div>
          )}
        </div>

        {config.renderOverlays?.()}
      </ModuleLayout>
    );
  };
}
