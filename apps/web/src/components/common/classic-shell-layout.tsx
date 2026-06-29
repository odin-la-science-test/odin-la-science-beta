import { Outlet } from 'react-router';

import { ModuleActionBand } from '@/components/common/module-action-band';
import { ModuleToolbar, ToolbarSearch } from '@/components/common/module-toolbar';
import { NavigationBar } from '@/components/common/navigation-bar';
import { UtilityCluster } from '@/components/common/utility-cluster';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { useModuleToolbarStore } from '@/stores/module-toolbar-store';
import { usePanelRegistryStore } from '@/stores/panel-registry-store';

import { BottomPanelOverlay } from './bottom-panel-overlay';
import { ClassicCategoryPanel } from './classic-category-panel';
import { ClassicPanelSidebar } from './classic-panel-sidebar';
import { ClassicSidebar } from './classic-sidebar';
import { MobileLayout } from './mobile-layout';

// ═══════════════════════════════════════════════════════════════════════════
// CLASSIC SHELL LAYOUT — Arc-style layout for classic mode
//
// ClassicSidebar (nav, left) | NavigationBar (gap) + Card (content)
// NavigationBar lives in the Arc gap above the card (address bar).
// Module Action Band (search, actions) lives inside the card (contextual).
// No tabs, no split view, no overlay sidebars.
// Bottom panel tabs are surfaced in toolbar overflow → BottomPanelOverlay.
// ═══════════════════════════════════════════════════════════════════════════

interface ClassicShellLayoutProps {
  hasModuleToolbar: boolean;
  isMinimalShell: boolean;
}

export function ClassicShellLayout({
  hasModuleToolbar,
  isMinimalShell,
}: Readonly<ClassicShellLayoutProps>) {
  const hasToolbarSearch = useModuleToolbarStore((s) => !!s.toolbarSearch);
  const hasModuleFilters = usePanelRegistryStore((s) => s.hasFiltersRegistered());
  const showModuleActionBand =
    !isMinimalShell && (hasModuleToolbar || hasModuleFilters || hasToolbarSearch);

  // Mount the panel column only when a zone resolves to a RENDERABLE (registered)
  // panel — not merely an open zone. A zone can be left open on a stale/
  // unregistered id after persist or a workspace-snapshot restore, which used to
  // draw the panel column with no content (the empty classic panel). Same
  // predicate the panel content uses, so they cannot disagree (AgDR-LOCAL-0026).
  const hasRenderablePanel = usePanelRegistryStore(
    (s) =>
      s.getRenderableActivePanel('secondary') !== null ||
      s.getRenderableActivePanel('primary') !== null,
  );
  const showPanelSidebar = !isMinimalShell && hasRenderablePanel;

  return (
    <>
      {/* Desktop layout */}
      <div className="hidden min-h-0 flex-1 lg:flex">
        <ClassicSidebar />
        <ClassicCategoryPanel />

        {/* Arc-style: surface-low wraps sidebar + navbar as one shell surface */}
        <div className="flex min-w-0 flex-1 flex-col surface-low p-1.5">
          {/* NavigationBar — inherits surface-low from parent */}
          <NavigationBar className="shrink-0 px-2 py-1" rightSlot={<UtilityCluster />} />

          {/* Content area — bg-background distinct from chrome (surface-low), dots/grid on top */}
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl bg-background">
            {/* Module Action Band — contextual module tools (only if module has search/actions/filters) */}
            {showModuleActionBand && (
              <ModuleActionBand>
                <ToolbarSearch />
                <ModuleToolbar className="ml-auto" />
              </ModuleActionBand>
            )}

            <main id="main-content" className="flex min-h-0 flex-1">
              <ResizablePanelGroup orientation="horizontal" id="ols-classic-content">
                <ResizablePanel id="classic-center" defaultSize="75" minSize="40">
                  <div className="h-full overflow-auto">
                    <Outlet />
                  </div>
                </ResizablePanel>

                {showPanelSidebar && (
                  <>
                    <ResizableHandle />
                    <ResizablePanel
                      id="classic-panel"
                      defaultSize="25"
                      minSize="15"
                      maxSize="45"
                      collapsible
                      collapsedSize="0"
                    >
                      <ClassicPanelSidebar />
                    </ResizablePanel>
                  </>
                )}
              </ResizablePanelGroup>
            </main>
          </div>
        </div>
      </div>

      {/* Bottom panel overlay (classic mode — no integrated bottom panel) */}
      <BottomPanelOverlay />

      {/* Mobile layout (same as IDE mode) */}
      <MobileLayout isMinimalShell={isMinimalShell} />
    </>
  );
}
