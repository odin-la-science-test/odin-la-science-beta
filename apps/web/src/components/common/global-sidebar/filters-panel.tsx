import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';

import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { cn } from '@/lib/utils';
import { useWorkspaceStore } from '@/stores';
import { useActivityBarStore } from '@/stores/activity-bar-store';
import { usePanelRegistryStore } from '@/stores/panel-registry-store';

import { FiltersZoneConnected } from './filters-zone-connected';

// ─── Filters Panel (contextual, driven by module-filters-store) ─────────

const DEFAULT_GROUP_ID = 'main';
const SPLIT_GROUP_ID = 'split';

export function FiltersPanel() {
  const { t } = useTranslation();
  const registrations = usePanelRegistryStore((s) => s.filtersRegistrations);
  const hiddenGroups = usePanelRegistryStore((s) => s.hiddenFilterGroups);
  const hideGroup = usePanelRegistryStore((s) => s.hideFilterGroup);
  const hasAny = usePanelRegistryStore((s) => s.hasFiltersRegistered());
  const { setActivePanel } = useActivityBarStore();
  const sidebarFilterLayout = useWorkspaceStore((s) => s.sidebarFilterLayout);

  const mainReg = registrations[DEFAULT_GROUP_ID];
  const splitReg = registrations[SPLIT_GROUP_ID];
  const mainVisible = !!mainReg && !hiddenGroups.has(DEFAULT_GROUP_ID);
  const splitVisible = !!splitReg && !hiddenGroups.has(SPLIT_GROUP_ID);
  const bothVisible = mainVisible && splitVisible;
  const noneVisible = hasAny && !mainVisible && !splitVisible;

  // Active tab derived from visibility
  const [userTab, setUserTab] = useState<typeof DEFAULT_GROUP_ID | typeof SPLIT_GROUP_ID>(
    DEFAULT_GROUP_ID,
  );
  let activeTab: typeof DEFAULT_GROUP_ID | typeof SPLIT_GROUP_ID;
  if (!mainVisible && splitVisible) {
    activeTab = SPLIT_GROUP_ID;
  } else if (mainVisible && !splitVisible) {
    activeTab = DEFAULT_GROUP_ID;
  } else {
    activeTab = userTab;
  }
  const setActiveTab = setUserTab;

  // When all zones are manually hidden, collapse the sidebar
  if (noneVisible) setActivePanel(null);

  if (!hasAny || noneVisible) return null;

  // Only one group visible — simple render
  if (!bothVisible) {
    return mainVisible ? (
      <FiltersZoneConnected groupId={DEFAULT_GROUP_ID} />
    ) : (
      <FiltersZoneConnected groupId={SPLIT_GROUP_ID} />
    );
  }

  // Both visible — tabs or stacked
  if (sidebarFilterLayout === 'tabs') {
    const tabDefs = [
      { id: DEFAULT_GROUP_ID, reg: mainReg },
      { id: SPLIT_GROUP_ID, reg: splitReg },
    ] as const;

    return (
      <div className="flex h-full flex-col overflow-hidden">
        {/* Module-header style tab bar — two headers side by side */}
        <div className="flex shrink-0 border-b border-border/30">
          {tabDefs.map(({ id, reg }) => {
            const isActive = activeTab === id;
            return (
              // Container is a plain div: the activation control and the close
              // control are SIBLING buttons, never nested (a <button> inside a
              // <button> is invalid HTML + confuses AT/keyboard focus — #314).
              <div
                key={id}
                className={cn(
                  'flex min-w-0 flex-1 items-center gap-1.5 px-2.5 py-1.5 transition-colors',
                  'border-r border-border/30 last:border-r-0',
                  isActive ? 'bg-muted/30' : 'bg-muted/10 hover:bg-muted/20',
                )}
                style={
                  isActive
                    ? {
                        borderBottom: `2px solid ${reg?.accentColor || 'hsl(var(--foreground) / 0.4)'}`,
                      }
                    : { borderBottom: '2px solid transparent' }
                }
              >
                <button
                  type="button"
                  onClick={() => setActiveTab(id)}
                  aria-pressed={isActive}
                  className="flex min-w-0 flex-1 cursor-pointer items-center"
                >
                  <span
                    className={cn(
                      'min-w-0 flex-1 truncate text-left text-[10px] font-medium tracking-wider uppercase',
                      isActive ? 'text-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {reg?.moduleTitle ?? id}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => hideGroup(id)}
                  aria-label={t('common.close')}
                  className="shrink-0 rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
        {/* Active group content — no header, no extra X (tab already has the X) */}
        <div className="flex-1 overflow-hidden">
          <FiltersZoneConnected groupId={activeTab} hideModuleHeader tabsMode />
        </div>
      </div>
    );
  }

  // Stacked (default)
  return (
    <ResizablePanelGroup orientation="vertical" id="filters-split">
      <ResizablePanel id="filters-main" defaultSize="50" minSize="20">
        <FiltersZoneConnected groupId={DEFAULT_GROUP_ID} />
      </ResizablePanel>
      <ResizableHandle />
      <ResizablePanel id="filters-split-panel" defaultSize="50" minSize="20">
        <FiltersZoneConnected groupId={SPLIT_GROUP_ID} />
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
