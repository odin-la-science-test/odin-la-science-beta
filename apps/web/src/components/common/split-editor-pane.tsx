import { type ComponentType, lazy, type LazyExoticComponent, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { Columns2 } from 'lucide-react';

import { ModuleToolbar, ToolbarSearch } from '@/components/common/module-toolbar';
import { TabBar } from '@/components/common/tab-bar';
import { registry } from '@/lib/module-registry';
import { useTabsStore } from '@/stores';
import { useEditorGroupsStore } from '@/stores/editor-groups-store';
import { useModuleToolbarStore } from '@/stores/module-toolbar-store';
import { usePanelRegistryStore } from '@/stores/panel-registry-store';

import { EditorGroupProvider } from './editor-group-context';

// ═══════════════════════════════════════════════════════════════════════════
// SPLIT EDITOR PANE — Secondary editor panel for VS Code-style split view
//
// Renders the active tab of the 'split' editor group as a lazy-loaded page.
// Has its own mini tab bar, and shows an empty state when no tabs are assigned.
//
// Architecture:
//   - Module components are resolved from the registry (no hardcoded list)
//   - Non-module pages (settings, profile) have their own lazy entries
//   - Each tab in the split group can be activated / closed / moved back
// ═══════════════════════════════════════════════════════════════════════════

// Non-module pages that can appear in split view
const SettingsPage = lazy(() =>
  import('@/features/settings').then((m) => ({ default: m.SettingsPage })),
);
const ProfilePage = lazy(() =>
  import('@/features/profile').then((m) => ({ default: m.ProfilePage })),
);

const SYSTEM_ROUTE_COMPONENTS: Record<string, LazyExoticComponent<ComponentType>> = {
  '/settings': SettingsPage,
  '/profile': ProfilePage,
};

/**
 * Resolve a route path to its lazy component.
 * Checks the module registry first, then system routes.
 */
function resolveRouteComponent(path: string): LazyExoticComponent<ComponentType> | undefined {
  const moduleDef = registry.getByRoute(path);
  if (moduleDef) return moduleDef.route.element;
  return SYSTEM_ROUTE_COMPONENTS[path];
}

// ─── Split Pane Content (renders the module for a given path) ───────────

/** Cache: path → resolved component (stable reference across renders) */
const resolvedComponentCache = new Map<string, LazyExoticComponent<ComponentType> | undefined>();

function getOrResolveComponent(path: string) {
  if (!resolvedComponentCache.has(path)) {
    resolvedComponentCache.set(path, resolveRouteComponent(path));
  }
  return resolvedComponentCache.get(path);
}

function SplitPaneContent({ path }: Readonly<{ path: string }>) {
  const { t } = useTranslation();
  const Component = getOrResolveComponent(path);

  if (!Component) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
        <Columns2 className="mr-2 h-5 w-5 opacity-50" />
        {t('editorGroups.moduleNotAvailable')}
      </div>
    );
  }

  return <LazyModuleRenderer Component={Component} />;
}

/** Renders a lazy module component — separated to satisfy react-compiler static-components rule */
function LazyModuleRenderer({
  Component,
}: Readonly<{ Component: LazyExoticComponent<ComponentType> }>) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      }
    >
      <Component />
    </Suspense>
  );
}

// ─── Empty Split State ──────────────────────────────────────────────────

function EmptySplitState() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-1 items-center justify-center p-4 text-center text-sm text-muted-foreground">
      <div>
        <Columns2 className="mx-auto mb-2 h-8 w-8 opacity-40" />
        <p className="text-xs">{t('editorGroups.splitEmpty')}</p>
      </div>
    </div>
  );
}

// ─── Main Export ────────────────────────────────────────────────────────

export function SplitEditorPane({ externalDnd }: Readonly<{ externalDnd?: boolean }>) {
  const splitActive = useEditorGroupsStore((s) => s.splitActive);
  const splitGroup = useEditorGroupsStore((s) => s.groups.find((g) => g.id === 'split'));
  const allTabs = useTabsStore((s) => s.tabs);
  const hasModuleToolbar = useModuleToolbarStore((s) => !!s.registration);
  const hasModuleFilters = usePanelRegistryStore((s) => s.hasFiltersRegistered());
  const hasToolbarSearch = useModuleToolbarStore((s) => !!s.toolbarSearch);

  if (!splitActive || !splitGroup) return null;

  // Resolve the active tab's path
  const activeTab = allTabs.find((tab) => tab.id === splitGroup.activeTabId);
  const activePath = activeTab?.path ?? null;
  const showModuleActionBand = hasModuleToolbar || hasModuleFilters || hasToolbarSearch;

  return (
    <EditorGroupProvider groupId="split">
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <TabBar editorGroupId="split" externalDnd={externalDnd} />

        {/* Module Action Band — contextual module tools for split pane
            (inline copy; could consolidate onto <ModuleActionBand/>, AgDR-LOCAL-0024) */}
        {showModuleActionBand && (
          <div className="relative z-30 flex min-h-8 shrink-0 items-center gap-2 border-b border-border/40 surface-high px-4 py-1.5">
            <ToolbarSearch />
            <ModuleToolbar className="ml-auto" />
          </div>
        )}

        {activePath ? (
          <div style={{ position: 'relative', flex: 1, overflow: 'hidden' }}>
            <SplitPaneContent path={activePath} />
          </div>
        ) : (
          <EmptySplitState />
        )}
      </div>
    </EditorGroupProvider>
  );
}
