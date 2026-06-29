import { useCallback, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { Bell, CloudOff, FlaskConical, Wifi, WifiOff } from 'lucide-react';

import { useOfflineStatus } from '@/hooks/use-offline-status';
import { getAccentForPath } from '@/lib/accent-colors';
import { APP_VERSION, IS_BETA } from '@/lib/app-version';
import { registry } from '@/lib/module-registry';
import { isRouteActive } from '@/lib/route-active';
import { cn } from '@/lib/utils';
import { useTabsStore, useWorkspaceStore } from '@/stores';
import { useEditorGroupsStore } from '@/stores/editor-groups-store';
import { type StatusBarItem, useStatusBarStore } from '@/stores/status-bar-store';

import {
  BarContextMenu,
  MenuItem,
  MenuSeparator,
  useBarContextMenuState,
} from '../bar-context-menu';
import { ModuleGroup } from './module-group';
import { StatusBarSegment } from './status-bar-segment';

// ═══════════════════════════════════════════════════════════════════════════
// STATUS BAR - Contextual information bar at the bottom
// VS Code-inspired: left = module info, right = global status
// ═══════════════════════════════════════════════════════════════════════════

// ─── Non-module route labels (platforms, system pages) ───
const SYSTEM_ROUTE_LABELS: Record<string, string> = {
  '/settings': 'settingsPage.title',
  '/profile': 'profile.title',
  '/atlas': 'atlas.title',
  '/lab': 'home.huginLab',
};

export function StatusBar() {
  const { t } = useTranslation();
  const location = useLocation();
  const { items, isOnline, setOnline, hiddenSegments, toggleSegment } = useStatusBarStore();
  const statusBarVisible = useWorkspaceStore((s) => s.statusBarVisible);
  const notifProvider = registry.getNotificationProvider();
  const { data: unreadData } = notifProvider?.useUnreadCount() ?? { data: undefined };
  const unreadCount = unreadData?.count ?? 0;
  const { isOnline: queueOnline, pendingCount } = useOfflineStatus();
  const { menuPosition, handleContextMenu, closeMenu } = useBarContextMenuState();

  // ─── Network status listener ───
  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [setOnline]);

  // ─── Split state ───
  const splitActive = useEditorGroupsStore((s) => s.splitActive);
  const splitGroup = useEditorGroupsStore((s) => s.groups.find((g) => g.id === 'split'));
  const allTabs = useTabsStore((s) => s.tabs);

  // eslint-disable-next-line react-hooks/preserve-manual-memoization -- optional chaining in deps prevents React Compiler from inferring splitGroup
  const splitTabPath = useMemo(() => {
    if (!splitActive || !splitGroup?.activeTabId) return null;
    const tab = allTabs.find((t) => t.id === splitGroup.activeTabId);
    return tab?.path ?? null;
  }, [splitActive, splitGroup?.activeTabId, allTabs]);

  // ─── Sort items by position ───
  const allItems = useMemo(() => Object.values(items), [items]);

  const sortByPriority = (a: StatusBarItem, b: StatusBarItem) =>
    (a.priority ?? 50) - (b.priority ?? 50);

  const mainLeftItems = useMemo(
    () =>
      allItems
        .filter((i) => i.position === 'left' && (i.groupId ?? 'main') === 'main')
        .sort(sortByPriority),
    [allItems],
  );
  const mainRightItems = useMemo(
    () =>
      allItems
        .filter((i) => i.position === 'right' && (i.groupId ?? 'main') === 'main')
        .sort(sortByPriority),
    [allItems],
  );
  const splitLeftItems = useMemo(
    () =>
      allItems.filter((i) => i.position === 'left' && i.groupId === 'split').sort(sortByPriority),
    [allItems],
  );
  const splitRightItems = useMemo(
    () =>
      allItems.filter((i) => i.position === 'right' && i.groupId === 'split').sort(sortByPriority),
    [allItems],
  );
  const leftItems = useMemo(
    () => allItems.filter((i) => i.position === 'left').sort(sortByPriority),
    [allItems],
  );
  const rightItems = useMemo(
    () => allItems.filter((i) => i.position === 'right').sort(sortByPriority),
    [allItems],
  );

  // ─── Module labels ───
  const resolveLabel = useCallback(
    (pathname: string | null) => {
      if (!pathname) return null;
      const moduleDef = registry.getByRoute(pathname);
      if (moduleDef) return t(moduleDef.translationKey);
      const systemMatch = Object.entries(SYSTEM_ROUTE_LABELS).find(([route]) =>
        isRouteActive(pathname, route),
      );
      return systemMatch ? t(systemMatch[1]) : null;
    },
    [t],
  );

  const moduleLabel = useMemo(
    () => resolveLabel(location.pathname),
    [location.pathname, resolveLabel],
  );
  const splitModuleLabel = useMemo(() => resolveLabel(splitTabPath), [splitTabPath, resolveLabel]);

  // ─── Accent colors ───
  const accentColor = getAccentForPath(location.pathname);
  const splitAccentColor = splitTabPath ? getAccentForPath(splitTabPath) : accentColor;

  if (!statusBarVisible) return null;

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- onContextMenu is a supplementary right-click affordance, keyboard-reachable via the Menu / Shift+F10 key (which fire `contextmenu`); the section stays a landmark
    <section
      aria-label={t('statusBar.landmark')}
      data-tour="status-bar"
      className="hidden h-6 shrink-0 items-center border-t border-border/30 surface-low text-[10px] select-none lg:flex"
      onContextMenu={handleContextMenu}
    >
      {/* ─── Left accent stripe ─── */}
      <div
        className={cn('h-full w-[2px] shrink-0', !accentColor && 'system-indicator')}
        style={accentColor ? { backgroundColor: accentColor } : undefined}
      />

      {/* ─── Offline indicator ─── */}
      {!queueOnline && (
        <StatusBarSegment
          text={
            pendingCount > 0
              ? `${t('statusBar.offlineLabel')} (${t('statusBar.pending', { count: pendingCount })})`
              : t('statusBar.offlineLabel')
          }
          icon={undefined}
          tooltip={t('statusBar.offlineTooltip')}
          className="shrink-0 text-warning"
          customIcon={<CloudOff className="h-2.5 w-2.5" />}
        />
      )}

      {/* ─── Left zone: module info ─── */}
      {!hiddenSegments.has('moduleLabel') && (
        <div className="flex min-w-0 flex-1 items-center gap-0.5 px-2">
          {splitActive ? (
            <>
              <ModuleGroup
                label={moduleLabel}
                leftItems={mainLeftItems}
                rightItems={mainRightItems}
                accentColor={accentColor}
                splitMode
              />
              {(Boolean(moduleLabel) || mainLeftItems.length > 0 || mainRightItems.length > 0) &&
                (Boolean(splitModuleLabel) ||
                  splitLeftItems.length > 0 ||
                  splitRightItems.length > 0) && (
                  <span className="mx-1 text-muted-foreground/20 select-none">{'│'}</span>
                )}
              <ModuleGroup
                label={splitModuleLabel}
                leftItems={splitLeftItems}
                rightItems={splitRightItems}
                accentColor={splitAccentColor}
                splitMode
              />
            </>
          ) : (
            <ModuleGroup
              label={moduleLabel}
              leftItems={leftItems}
              rightItems={rightItems}
              accentColor={accentColor}
            />
          )}
        </div>
      )}
      {hiddenSegments.has('moduleLabel') && <div className="flex-1" />}

      {/* ─── Right zone: global status ─── */}
      <div className="flex shrink-0 items-center gap-0.5 px-2">
        {!hiddenSegments.has('notifications') && unreadCount > 0 && (
          <StatusBarSegment
            text={t('statusBar.newNotifications', { count: unreadCount })}
            icon={undefined}
            tooltip={t('statusBar.newNotificationsTooltip', { count: unreadCount })}
            className="font-medium text-foreground"
            customIcon={
              <span className="relative">
                <Bell className="h-2.5 w-2.5" />
                <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 animate-pulse rounded-full bg-destructive" />
              </span>
            }
          />
        )}
        {!hiddenSegments.has('version') && (
          <StatusBarSegment
            text={t('statusBar.version', { version: APP_VERSION })}
            icon={undefined}
            tooltip={t('statusBar.versionTooltip', { version: APP_VERSION })}
            className={IS_BETA ? 'text-foreground/60' : 'text-foreground/40'}
            customIcon={IS_BETA ? <FlaskConical className="h-2.5 w-2.5" /> : undefined}
          />
        )}
        {!hiddenSegments.has('network') && (
          <StatusBarSegment
            text={isOnline ? t('statusBar.online') : t('statusBar.offline')}
            icon={undefined}
            tooltip={isOnline ? t('statusBar.onlineTooltip') : t('statusBar.offlineTooltip')}
            className={isOnline ? 'text-muted-foreground/60' : 'text-destructive'}
            customIcon={
              isOnline ? <Wifi className="h-2.5 w-2.5" /> : <WifiOff className="h-2.5 w-2.5" />
            }
          />
        )}
      </div>

      {/* Context menu */}
      {menuPosition && (
        <BarContextMenu position={menuPosition} onClose={closeMenu} estimatedHeight={160}>
          <MenuItem
            label={t('contextMenu.moduleLabel')}
            onClick={() => {
              toggleSegment('moduleLabel');
              closeMenu();
            }}
            checked={!hiddenSegments.has('moduleLabel')}
          />
          <MenuItem
            label={t('contextMenu.notifications')}
            onClick={() => {
              toggleSegment('notifications');
              closeMenu();
            }}
            checked={!hiddenSegments.has('notifications')}
          />
          <MenuItem
            label={t('contextMenu.network')}
            onClick={() => {
              toggleSegment('network');
              closeMenu();
            }}
            checked={!hiddenSegments.has('network')}
          />
          <MenuItem
            label={t('settingsPage.version')}
            onClick={() => {
              toggleSegment('version');
              closeMenu();
            }}
            checked={!hiddenSegments.has('version')}
          />
          <MenuSeparator />
          <MenuItem
            label={t('statusBar.hide')}
            onClick={() => {
              useWorkspaceStore.getState().toggleStatusBar();
              closeMenu();
            }}
          />
        </BarContextMenu>
      )}
    </section>
  );
}
