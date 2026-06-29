import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { MoreHorizontal, Search, SlidersHorizontal, X } from 'lucide-react';

import { useEditorGroupId } from '@/components/common/editor-group-context';
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui';
import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { distributeActions } from '@/lib/module-action-surface';
import { registry } from '@/lib/module-registry';
import type { ModuleAction } from '@/lib/module-registry/types';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores';
import { useModuleToolbarStore } from '@/stores/module-toolbar-store';
import { usePanelRegistryStore } from '@/stores/panel-registry-store';

import { ModuleMenuContent } from './menu/module-menu-content';

// ═══════════════════════════════════════════════════════════════════════════
// MODULE TOOLBAR - Shell-level contextual actions for the active module
//
// Rendered in the breadcrumbs row (right-aligned) by AppShell.
// Reads module-toolbar-store to display module-registered actions.
// Only visible on desktop (lg:) when a module is registered.
//
// Rendered here:
//   1. Filter toggle (shell action — always present when filters are registered)
//   2. Module actions, distributed by `distributeActions` (AgDR-LOCAL-0025) from
//      each action's descriptor (category/priority/context/target) — NOT a
//      hand-picked placement flag. The Module Action Band shows the primary +
//      representation slots as buttons; secondary/rare actions fold into the
//      overflow dropdown (⋯ button).
// On mobile, actions are distributed by ModuleHeader's overflow menu instead.
// ═══════════════════════════════════════════════════════════════════════════

interface ModuleToolbarProps {
  className?: string;
}

export function ModuleToolbar({ className }: Readonly<ModuleToolbarProps>) {
  const { t } = useTranslation();
  const editorGroupId = useEditorGroupId();
  const toolbar = useModuleToolbarStore((s) => s.registration);
  const moduleFilters = usePanelRegistryStore((s) => s.getFiltersRegistration('main'));
  const hiddenGroups = usePanelRegistryStore((s) => s.hiddenFilterGroups);
  const unhideGroup = usePanelRegistryStore((s) => s.unhideFilterGroup);
  const showOnlyGroup = usePanelRegistryStore((s) => s.showOnlyFilterGroup);
  const closeZone = usePanelRegistryStore((s) => s.closeZone);
  const setZoneStack = usePanelRegistryStore((s) => s.setZoneStack);

  // Resolve the actual zone tools lives in (user may have moved it via DnD)
  const toolsZone = usePanelRegistryStore((s) => s.getZoneForPanel('tools', 'primary'));
  const toolsZoneState = usePanelRegistryStore(
    (s) =>
      s.zones[toolsZone] ?? {
        stack: [],
        activeTab: null,
        viewMode: 'tabs' as const,
        isOpen: false,
      },
  );
  const activeToolsPanel = toolsZoneState.isOpen ? toolsZoneState.activeTab : null;

  const location = useLocation();
  const isAdmin = useAuthStore((s) => s.user?.role === 'SITE_ADMIN');
  const hasAdminView = isAdmin && !!registry.getByRoute(location.pathname)?.adminView;

  // AgDR-LOCAL-0025: derive each action's surface from its descriptor instead of
  // a hand-picked `placement`. The Module Action Band shows the primary zone
  // (capped at 3) + the representation slot as buttons; secondary/rare actions
  // fold into the overflow ⋯. Desktop-only toolbar (isMobile: false). The ⋯ body
  // (ModuleMenuContent) also carries the admin toggle + classic bottom-tabs.
  const buckets = distributeActions(toolbar?.actions ?? [], { isMobile: false });
  const bandActions = [...buckets['band-primary'], ...buckets['band-representation']];
  const overflowActions = buckets['band-overflow'];
  const showOverflow = overflowActions.length > 0 || hasAdminView;

  // Dynamic tools button label based on sidebar sections
  const sections = moduleFilters?.sidebarSections ?? [];
  const showToolsButton = sections.length > 0;
  const toolsButtonLabel =
    sections.length === 1 ? t(sections[0]!.labelKey) : t('activityBar.modulePanel');

  // Only render when a module is active
  if (!toolbar && !moduleFilters) return null;

  // Panel is "active" for this group when open AND this group's zone is not hidden
  const panelOpen = activeToolsPanel === 'tools';
  const groupHidden = hiddenGroups.has(editorGroupId);
  // Show as "active" when panel is open and THIS group's filters are visible
  const isFilterActive = panelOpen && !groupHidden;

  const handleFilterToggle = () => {
    if (panelOpen && !groupHidden) {
      closeZone(toolsZone);
    } else if (panelOpen && groupHidden) {
      unhideGroup(editorGroupId);
    } else {
      showOnlyGroup(editorGroupId);
      setZoneStack(toolsZone, ['tools']);
    }
  };

  return (
    <div className={cn('flex shrink-0 items-center gap-0.5', className)}>
      {/* Module Action Band — primary zone + representation slot (derived) */}
      {bandActions.map((action) => {
        const isActive = action.isActive?.() ?? false;
        const isDisabled = action.isDisabled?.() ?? false;

        return (
          <Button
            key={action.id}
            variant="ghost"
            size="sm"
            onClick={action.action}
            disabled={isDisabled}
            className={cn(
              'h-6 gap-1.5 px-2 text-[11px] font-normal text-muted-foreground hover:bg-muted/50 hover:text-foreground',
              isActive && 'bg-muted/40 text-foreground',
            )}
          >
            <DynamicIcon name={action.icon} className="h-3.5 w-3.5 shrink-0" />
            {t(action.labelKey)}
          </Button>
        );
      })}

      {/* Tools toggle (present when sidebar has sections) */}
      {showToolsButton && (
        <Button
          variant="ghost"
          size="sm"
          onClick={handleFilterToggle}
          className={cn(
            'h-6 gap-1.5 px-2 text-[11px] font-normal text-muted-foreground hover:bg-muted/50 hover:text-foreground',
            isFilterActive && 'bg-muted/40 text-foreground',
          )}
        >
          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
          {toolsButtonLabel}
        </Button>
      )}

      {/* Overflow ⋯ — secondary/rare actions + admin toggle (AgDR-LOCAL-0025) */}
      {showOverflow && <ModuleOverflowMenu actions={overflowActions} />}
    </div>
  );
}

// ─── Module overflow menu — wraps ModuleMenuContent in a ⋯ dropdown ──────

function ModuleOverflowMenu({ actions }: Readonly<{ actions: ModuleAction[] }>) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 w-6 px-0 text-muted-foreground hover:bg-muted/50 hover:text-foreground"
          aria-label={t('common.more')}
        >
          <MoreHorizontal className="h-3.5 w-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[180px] glass-popover py-1">
        <ModuleMenuContent actions={actions} onClose={() => setOpen(false)} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// ─── Toolbar Search (compact inline search for modules without sidebar) ──

export function ToolbarSearch({ className }: Readonly<{ className?: string }>) {
  const toolbarSearch = useModuleToolbarStore((s) => s.toolbarSearch);
  const query = toolbarSearch?.query ?? '';
  const setQuery = toolbarSearch?.setQuery;
  const [local, setLocal] = useState('');
  const initialized = useRef(false);

  // Sync from store → local (on mount or external reset)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync store→local on external reset
    setLocal(query);
  }, [query]);

  // Debounce local → store
  useEffect(() => {
    if (!setQuery || !initialized.current) {
      initialized.current = true;
      return;
    }
    const timer = setTimeout(() => {
      if (local !== query) setQuery(local);
    }, 300);
    return () => clearTimeout(timer);
  }, [local, query, setQuery]);

  if (!toolbarSearch) return null;

  const handleClear = () => {
    setLocal('');
    toolbarSearch.setQuery('');
  };

  return (
    <div className={cn('relative flex items-center', className)}>
      <Search className="pointer-events-none absolute left-2 h-3 w-3 text-muted-foreground" />
      <input
        type="text"
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        placeholder={toolbarSearch.placeholder}
        // Solid compact fill — NOT glass-frosted: backdrop-blur over the lab grid
        // canvas smears the grid lines into a visible blob behind the field.
        className="h-6 w-52 rounded-md border border-border/50 bg-muted/50 pr-6 pl-7 text-[11px] text-foreground transition-colors placeholder:text-muted-foreground/60 focus:border-primary/50 focus:bg-field focus:outline-none"
      />
      {local && (
        <button
          onClick={handleClear}
          className="absolute right-1.5 flex h-3.5 w-3.5 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}
