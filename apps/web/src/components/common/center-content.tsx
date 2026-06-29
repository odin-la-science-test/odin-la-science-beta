import { Outlet } from 'react-router';

import { TabBar } from '@/components/common';
import { EditorGroupProvider } from '@/components/common/editor-group-context';
import { ModuleActionBand } from '@/components/common/module-action-band';
import { ModuleToolbar, ToolbarSearch } from '@/components/common/module-toolbar';
import { SplitEditorPane } from '@/components/common/split-editor-pane';
import { TabDndProvider } from '@/components/common/tab-dnd-context';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import type { SplitDirection } from '@/stores/editor-groups-store';
import { useModuleToolbarStore } from '@/stores/module-toolbar-store';

// ═══════════════════════════════════════════════════════════════════════════
// Center Content — main editor area with optional split panes
//
// Breadcrumbs are now in the TitleBar (NavigationBar). This component only
// renders the Module Action Band (search, actions, filters) when the module needs it.
// ═══════════════════════════════════════════════════════════════════════════

export interface CenterContentProps {
  showChrome: boolean;
  tabBarVisible: boolean;
  hasModuleToolbar: boolean;
  hasModuleFilters: boolean;
  splitActive: boolean;
  splitDirection: SplitDirection;
}

export function CenterContent({
  showChrome,
  tabBarVisible,
  hasModuleToolbar,
  hasModuleFilters,
  splitActive,
  splitDirection,
}: Readonly<CenterContentProps>) {
  const hasToolbarSearch = useModuleToolbarStore((s) => !!s.toolbarSearch);
  const showModuleActionBand = hasModuleToolbar || hasModuleFilters || hasToolbarSearch;

  if (splitActive) {
    return (
      <TabDndProvider>
        <ResizablePanelGroup
          orientation={splitDirection}
          id="ols-split-editor"
          style={{ height: '100%' }}
        >
          <ResizablePanel id="editor-main" defaultSize="50" minSize="15">
            <EditorGroupProvider groupId="main">
              <div
                style={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                }}
              >
                {showChrome && tabBarVisible && <TabBar editorGroupId="main" externalDnd />}
                {showChrome && showModuleActionBand && (
                  <ModuleActionBand>
                    <ToolbarSearch />
                    <ModuleToolbar className="ml-auto" />
                  </ModuleActionBand>
                )}
                <div
                  className="bg-background"
                  style={{ position: 'relative', flex: 1, overflow: 'auto' }}
                >
                  <Outlet />
                </div>
              </div>
            </EditorGroupProvider>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel id="editor-split" defaultSize="50" minSize="15">
            <SplitEditorPane externalDnd />
          </ResizablePanel>
        </ResizablePanelGroup>
      </TabDndProvider>
    );
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {showChrome && tabBarVisible && <TabBar />}
      {showChrome && showModuleActionBand && (
        <ModuleActionBand>
          <ToolbarSearch />
          <ModuleToolbar className="ml-auto" />
        </ModuleActionBand>
      )}
      <div className="bg-background" style={{ position: 'relative', flex: 1, overflow: 'auto' }}>
        <Outlet />
      </div>
    </div>
  );
}
