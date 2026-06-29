import {
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useCallback,
  useMemo,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router';
import { Clock, Layers, Pin, PinOff, Search, X } from 'lucide-react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { ModuleIcon } from '@/components/ui/module-icon';
import { useDensity } from '@/hooks';
import { getAccentForPath } from '@/lib/accent-colors';
import { registry } from '@/lib/module-registry';
import { cn } from '@/lib/utils';
import { type Tab, useCommandPaletteStore, useTabsStore, useWorkspaceStore } from '@/stores';

import { CollapsibleSection } from './collapsible-section';

// ─── Explorer link row (shared shell for pinned + recent) ──────────────
// Same knowledge: the pinned and recent rows render an identical link body
// (active dot + module icon + title) with the same container chrome; only the
// trailing hover actions differ, so those are passed in via `children` (DRY,
// AgDR-0154). The open-tabs row is intentionally NOT folded in here — it uses a
// button body + tab-click handler, a genuinely different interaction.
interface ExplorerLinkRowProps {
  path: string;
  title: string;
  icon: string;
  svgIcon?: string;
  isActive: boolean;
  accentColor: string | null;
  compactPy: string;
  children: ReactNode;
}

function ExplorerLinkRow({
  path,
  title,
  icon,
  svgIcon,
  isActive,
  accentColor,
  compactPy,
  children,
}: Readonly<ExplorerLinkRowProps>) {
  return (
    <div
      className={cn(
        'group flex w-full items-center gap-2 rounded-lg',
        'text-xs transition-all duration-150',
        'px-2',
        compactPy,
        isActive
          ? 'font-medium text-foreground'
          : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
      )}
    >
      <Link to={path} className="flex min-w-0 flex-1 items-center gap-2">
        <div
          className={cn(
            'h-1.5 w-1.5 shrink-0 rounded-full',
            !isActive && 'opacity-0',
            isActive && !accentColor && 'system-dot',
          )}
          style={isActive && accentColor ? { backgroundColor: accentColor } : undefined}
        />
        <ModuleIcon icon={icon} svgIcon={svgIcon} className="h-4 w-4 shrink-0" noScale />
        <span className="flex-1 truncate">{title}</span>
      </Link>
      {children}
    </div>
  );
}

// ─── Explorer Panel (pinned + recents + open tabs) ─────────────────────

export function ExplorerPanel() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const d = useDensity();
  const density = d.density;
  const { recentModules, pinnedModules, togglePin, removeRecent, isPinned } = useWorkspaceStore();
  const { tabs, activeTabId, setActiveTab, removeTab, togglePinTab } = useTabsStore();
  const { open: openCommandPalette } = useCommandPaletteStore();

  // Collapsible section state
  const [openTabsOpen, setOpenTabsOpen] = useState(true);
  const [pinnedOpen, setPinnedOpen] = useState(true);
  const [recentOpen, setRecentOpen] = useState(true);

  const getModuleInfo = useCallback(
    (path: string): { title?: string; icon?: string; svgIcon?: string } | undefined => {
      const mod = registry.getByRoute(path);
      if (!mod) return undefined;
      return { title: t(mod.translationKey), icon: mod.icon, svgIcon: mod.svgIcon };
    },
    [t],
  );

  const pinnedItems = useMemo(() => {
    return pinnedModules.map((path) => {
      const moduleInfo = getModuleInfo(path);
      const recentInfo = recentModules.find((r) => r.path === path);
      return {
        path,
        title: moduleInfo?.title ?? recentInfo?.title ?? path,
        icon: moduleInfo?.icon ?? recentInfo?.icon ?? 'file',
        svgIcon: moduleInfo?.svgIcon ?? recentInfo?.svgIcon,
      };
    });
  }, [pinnedModules, getModuleInfo, recentModules]);

  const recentItems = useMemo(() => {
    return recentModules.filter((r) => !pinnedModules.includes(r.path) && r.type !== 'action');
  }, [recentModules, pinnedModules]);

  const handleTabClick = useCallback(
    (tab: Tab) => {
      setActiveTab(tab.id);
      if (location.pathname !== tab.path) {
        void navigate(tab.path);
      }
    },
    [setActiveTab, navigate, location.pathname],
  );

  const handleCloseTab = useCallback(
    (e: ReactMouseEvent<HTMLElement>, tabId: string) => {
      e.preventDefault();
      e.stopPropagation();
      const wasActive = activeTabId === tabId;
      removeTab(tabId);
      if (wasActive) {
        const newActive = useTabsStore.getState().activeTabId;
        const newTab = useTabsStore.getState().tabs.find((t) => t.id === newActive);
        if (newTab) {
          void navigate(newTab.path);
        }
      }
    },
    [activeTabId, removeTab, navigate],
  );

  // Compact row shared by all 3 sections
  const compactPy = density === 'compact' ? 'py-0.5' : 'py-1';

  return (
    <>
      <div className="flex-1 space-y-1 overflow-y-auto px-2 pt-2 pb-4">
        {/* Open Tabs Section */}
        {tabs.length > 0 && (
          <CollapsibleSection
            icon={<Layers className="h-3 w-3" />}
            label={t('workspace.openTabs')}
            count={tabs.length}
            isOpen={openTabsOpen}
            onToggle={() => setOpenTabsOpen(!openTabsOpen)}
          >
            {tabs.map((tab) => {
              const isActive = tab.id === activeTabId;
              const isPinnedTab = tab.pinned ?? false;
              const accentColor = getAccentForPath(tab.path);
              return (
                <div
                  key={tab.id}
                  className={cn(
                    'group flex w-full items-center gap-2 rounded-lg',
                    'text-xs transition-all duration-150',
                    'px-2',
                    compactPy,
                    isActive
                      ? 'font-medium text-foreground'
                      : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => handleTabClick(tab)}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <div
                      className={cn(
                        'h-1.5 w-1.5 shrink-0 rounded-full',
                        !isActive && 'opacity-0',
                        isActive && !accentColor && 'system-dot',
                      )}
                      style={isActive && accentColor ? { backgroundColor: accentColor } : undefined}
                    />
                    <ModuleIcon
                      icon={tab.icon}
                      svgIcon={tab.svgIcon}
                      className="h-4 w-4 shrink-0"
                      noScale
                    />
                    <span className="flex-1 truncate">{tab.title}</span>
                  </button>
                  {/* Pin indicator for pinned tabs (always visible) */}
                  {isPinnedTab && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            togglePinTab(tab.id);
                          }}
                          className="rounded p-0.5 text-primary transition-all hover:bg-muted/80"
                        >
                          <Pin className="h-3 w-3" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="right">{t('tabs.unpin')}</TooltipContent>
                    </Tooltip>
                  )}
                  {/* Pin / Close on hover */}
                  <span className="flex items-center gap-0.5 opacity-0 transition-all group-focus-within:opacity-100 group-hover:opacity-100">
                    {!isPinnedTab && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              togglePinTab(tab.id);
                            }}
                            className="rounded p-0.5 hover:bg-muted/80"
                          >
                            <Pin className="h-3 w-3" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent side="right">{t('tabs.pin')}</TooltipContent>
                      </Tooltip>
                    )}
                    {!isPinnedTab && (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            onClick={(e) => handleCloseTab(e, tab.id)}
                            className="rounded p-0.5 hover:bg-muted/80"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent side="right">{t('tabs.closeTab')}</TooltipContent>
                      </Tooltip>
                    )}
                  </span>
                </div>
              );
            })}
          </CollapsibleSection>
        )}

        {/* Pinned Section */}
        {pinnedItems.length > 0 && (
          <CollapsibleSection
            icon={<Pin className="h-3 w-3" />}
            label={t('workspace.pinned')}
            count={pinnedItems.length}
            isOpen={pinnedOpen}
            onToggle={() => setPinnedOpen(!pinnedOpen)}
          >
            {pinnedItems.map((item) => {
              const isActive = location.pathname === item.path;
              const accentColor = getAccentForPath(item.path);
              return (
                <ExplorerLinkRow
                  key={item.path}
                  path={item.path}
                  title={item.title}
                  icon={item.icon}
                  svgIcon={item.svgIcon}
                  isActive={isActive}
                  accentColor={accentColor}
                  compactPy={compactPy}
                >
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          togglePin(item.path);
                        }}
                        aria-label={t('workspace.unpin')}
                        className="rounded p-0.5 text-primary opacity-0 transition-all group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-muted/80"
                      >
                        <PinOff className="h-3 w-3" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="right">{t('workspace.unpin')}</TooltipContent>
                  </Tooltip>
                </ExplorerLinkRow>
              );
            })}
          </CollapsibleSection>
        )}

        {/* Recent Section */}
        {recentItems.length > 0 && (
          <CollapsibleSection
            icon={<Clock className="h-3 w-3" />}
            label={t('workspace.recent')}
            count={recentItems.length}
            isOpen={recentOpen}
            onToggle={() => setRecentOpen(!recentOpen)}
          >
            {recentItems.map((item) => {
              const isActive = location.pathname === item.path;
              const pinned = isPinned(item.path);
              const accentColor = getAccentForPath(item.path);
              return (
                <ExplorerLinkRow
                  key={item.path}
                  path={item.path}
                  title={item.title}
                  icon={item.icon}
                  svgIcon={item.svgIcon}
                  isActive={isActive}
                  accentColor={accentColor}
                  compactPy={compactPy}
                >
                  {/* Pin / Remove on hover */}
                  <span className="flex items-center gap-0.5 opacity-0 transition-all group-focus-within:opacity-100 group-hover:opacity-100">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            togglePin(item.path);
                          }}
                          aria-label={pinned ? t('workspace.unpin') : t('workspace.pin')}
                          className={cn(
                            'rounded p-0.5 hover:bg-muted/80',
                            pinned && 'text-primary',
                          )}
                        >
                          {pinned ? <PinOff className="h-3 w-3" /> : <Pin className="h-3 w-3" />}
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="right">
                        {pinned ? t('workspace.unpin') : t('workspace.pin')}
                      </TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            removeRecent(item.path);
                          }}
                          aria-label={t('common.remove')}
                          className="rounded p-0.5 hover:bg-muted/80"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="right">{t('common.remove')}</TooltipContent>
                    </Tooltip>
                  </span>
                </ExplorerLinkRow>
              );
            })}
          </CollapsibleSection>
        )}

        {/* Empty state */}
        {tabs.length === 0 && pinnedItems.length === 0 && recentItems.length === 0 && (
          <div className="px-3 py-8 text-center text-xs text-muted-foreground">
            {t('activityBar.explorerEmpty')}
          </div>
        )}
      </div>

      {/* Bottom action */}
      <div className="border-t border-border/30 p-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => openCommandPalette()}
              className={cn(
                'flex w-full items-center gap-2 rounded-lg',
                density === 'compact' ? 'px-2 py-1' : 'px-2 py-1.5',
                'text-sm text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                'transition-colors',
              )}
            >
              <Search className="h-4 w-4" />
              <span className="flex-1 text-left">{t('commandPalette.search')}</span>
              <kbd className="rounded bg-muted/50 px-1.5 py-0.5 text-[10px]">
                {t('shortcuts.keys.commandPalette')}
              </kbd>
            </button>
          </TooltipTrigger>
          <TooltipContent side="top">{t('commandPalette.title')}</TooltipContent>
        </Tooltip>
      </div>
    </>
  );
}
