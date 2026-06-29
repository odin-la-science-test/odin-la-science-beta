import { useCallback, useMemo, useState } from 'react';
import type { Layout, ResponsiveLayouts } from 'react-grid-layout';
import { ResponsiveGridLayout, useContainerWidth } from 'react-grid-layout';
import { useTranslation } from 'react-i18next';
import { Eye, GripVertical, Pencil, RotateCcw, Settings, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { AppTopBar, FeatureCard } from '@/components/common';
import { WidgetSettingsPanel } from '@/components/common/widgets/widget-settings-panel';
import { Button } from '@/components/ui';
import { HUGIN_PRIMARY, MUNIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleWidget } from '@/lib/module-registry/types';
import { getAllDashboardWidgets } from '@/lib/platform-widgets';
import { cn } from '@/lib/utils';
import {
  generateDefaultLayouts,
  GRID_BREAKPOINTS,
  GRID_COLS,
  GRID_ROW_HEIGHT,
  useDashboardStore,
} from '@/stores/dashboard-store';

// ═══════════════════════════════════════════════════════════════════════
// HOME PAGE - Customizable Dashboard with react-grid-layout v2
// Widgets are drag-and-drop + freely resizable in edit mode
//
// Widgets are collected dynamically from:
// - Platform widgets (src/lib/platform-widgets.ts)
// - Module-declared widgets (each module's definition.ts → widgets field)
// ═══════════════════════════════════════════════════════════════════════

// ─── Widget Edit Overlay (drag handle + settings + hide) ────────────────

function WidgetEditOverlay({
  id,
  titleKey,
  hasSettings,
  settingsOpen,
  onToggleSettings,
}: Readonly<{
  id: string;
  titleKey: string;
  hasSettings: boolean;
  settingsOpen: boolean;
  onToggleSettings: () => void;
}>) {
  const { t } = useTranslation();
  const { setWidgetVisible } = useDashboardStore();

  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-3 py-1.5">
      <div className="widget-drag-handle pointer-events-auto flex cursor-grab items-center gap-1.5 rounded-md glass-muted px-1.5 py-0.5 text-muted-foreground/70 transition-colors hover:text-foreground active:cursor-grabbing">
        <GripVertical className="h-3 w-3" />
        <span className="text-[10px] font-medium">{t(titleKey)}</span>
      </div>
      <div className="pointer-events-auto flex items-center gap-0.5">
        {hasSettings && (
          <button
            onClick={onToggleSettings}
            aria-label={t('dashboard.widgetSettings')}
            aria-pressed={settingsOpen}
            className={cn(
              'flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md transition-colors',
              settingsOpen
                ? 'bg-primary/15 text-primary'
                : 'bg-muted/40 text-muted-foreground/70 hover:text-foreground',
            )}
          >
            <Settings className="h-3 w-3" />
          </button>
        )}
        <button
          onClick={() => setWidgetVisible(id, false)}
          aria-label={t('dashboard.hideWidget')}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md glass-muted text-muted-foreground/70 transition-colors hover:bg-destructive/10 hover:text-destructive"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

// ─── Hidden Widgets Panel (edit mode) ───────────────────────────────────

function HiddenWidgetsPanel({ widgetMap }: Readonly<{ widgetMap: Map<string, ModuleWidget> }>) {
  const { t } = useTranslation();
  const { widgets, setWidgetVisible } = useDashboardStore();
  const hiddenWidgets = widgets.filter((w) => !w.visible);

  if (hiddenWidgets.length === 0) return null;

  return (
    <div className="mt-4 space-y-2">
      <p className="text-xs font-medium text-muted-foreground/60">{t('dashboard.hiddenWidgets')}</p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {hiddenWidgets.map((widget) => {
          const def = widgetMap.get(widget.id);
          if (!def) return null;
          return (
            <div
              key={widget.id}
              className="relative flex items-center justify-between gap-3 rounded-xl border-2 border-dashed border-border/50 glass-muted p-4"
            >
              <span className="text-xs text-muted-foreground">{t(def.titleKey)}</span>
              <button
                onClick={() => setWidgetVisible(widget.id, true)}
                className="flex items-center gap-1.5 rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/20"
              >
                <Eye className="h-3.5 w-3.5" />
                {t('dashboard.showWidget')}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Home Page ──────────────────────────────────────────────────────────

export function HomePage() {
  const { t } = useTranslation();
  const { widgets, layouts, editMode, toggleEditMode, resetToDefaults, updateLayouts } =
    useDashboardStore();
  const { width, containerRef, mounted } = useContainerWidth({ initialWidth: 1024 });
  const [openSettingsId, setOpenSettingsId] = useState<string | null>(null);

  // Collect all widgets from platform + registry
  const allWidgets = useMemo(() => getAllDashboardWidgets(), []);
  const widgetMap = useMemo(() => new Map(allWidgets.map((w) => [w.id, w])), [allWidgets]);

  // Merge definitions with stored preferences: stored prefs win, else defaultVisible
  const prefsMap = useMemo(() => new Map(widgets.map((w) => [w.id, w.visible])), [widgets]);
  const visibleWidgets = useMemo(
    () =>
      allWidgets
        .filter((def) => (prefsMap.has(def.id) ? prefsMap.get(def.id) : def.defaultVisible))
        .map((def) => ({ id: def.id, visible: true })),
    [allWidgets, prefsMap],
  );

  // Compute effective layouts: use stored layouts if available, otherwise generate defaults
  const effectiveLayouts = useMemo(() => {
    const visibleDefs = visibleWidgets
      .map((w) => widgetMap.get(w.id))
      .filter((def): def is ModuleWidget => def !== undefined);

    const defaults = generateDefaultLayouts(visibleDefs);

    if (!layouts || Object.keys(layouts).length === 0) {
      return defaults;
    }

    // Filter stored layouts to only include visible widget ids
    const visibleIds = new Set(visibleWidgets.map((w) => w.id));
    const filtered: ResponsiveLayouts = {};

    for (const [bp, layoutItems] of Object.entries(layouts)) {
      if (layoutItems) {
        filtered[bp] = [...layoutItems].filter((item) => visibleIds.has(item.i));
      }
    }

    // Add any new visible widgets that aren't in the stored layouts
    for (const [bp, defaultItems] of Object.entries(defaults)) {
      if (!defaultItems) continue;
      const existingIds = new Set((filtered[bp] ?? []).map((item) => item.i));
      const missing = [...defaultItems].filter((item) => !existingIds.has(item.i));
      filtered[bp] = [...(filtered[bp] ?? []), ...missing];
    }

    return filtered;
  }, [layouts, visibleWidgets, widgetMap]);

  const isDraggable = editMode;
  const isResizable = editMode;

  const handleLayoutChange = useCallback(
    (_layout: Layout, allLayouts: ResponsiveLayouts) => {
      if (editMode) updateLayouts(allLayouts);
    },
    [updateLayouts, editMode],
  );

  // Close settings panel when leaving edit mode
  const handleToggleEdit = useCallback(() => {
    setOpenSettingsId(null);
    toggleEditMode();
  }, [toggleEditMode]);

  return (
    <div className="relative flex h-full flex-col overflow-hidden">
      <AppTopBar />

      <div className="relative z-10 flex-1 scrollbar-thin overflow-y-auto pb-20 lg:pb-6">
        <div className="w-full px-4 py-6 sm:px-6 lg:px-10">
          {/* Platform Cards */}
          <motion.div
            data-tour="platform-cards"
            className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.4 }}
          >
            <FeatureCard
              to="/atlas"
              icon={<img src="/logos/munin.svg" alt="" aria-hidden className="h-5 w-5" />}
              title={t('atlas.title')}
              description={t('home.atlasDescription')}
              accentColor={MUNIN_PRIMARY}
              delay={0.1}
              compact
              hoverColoredBg
            />
            <FeatureCard
              to="/lab"
              icon={<img src="/logos/hugin.svg" alt="" aria-hidden className="h-5 w-5" />}
              title={t('home.huginLab')}
              description={t('home.labDescription')}
              accentColor={HUGIN_PRIMARY}
              delay={0.2}
              compact
              hoverColoredBg
            />
          </motion.div>

          {/* Widget Grid */}
          <div
            ref={containerRef}
            data-tour="dashboard-grid"
            className={cn(editMode && 'dashboard-edit-mode')}
          >
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.4 }}
            >
              {visibleWidgets.length > 0 && mounted ? (
                <ResponsiveGridLayout
                  width={width}
                  layouts={effectiveLayouts}
                  breakpoints={GRID_BREAKPOINTS}
                  cols={GRID_COLS}
                  rowHeight={GRID_ROW_HEIGHT}
                  dragConfig={{ enabled: isDraggable, handle: '.widget-drag-handle' }}
                  resizeConfig={{ enabled: isResizable }}
                  onLayoutChange={handleLayoutChange}
                  containerPadding={[0, 0]}
                  margin={[16, 16]}
                >
                  {visibleWidgets.map((widget) => {
                    const def = widgetMap.get(widget.id);
                    if (!def) return null;
                    const WidgetComponent = def.component;
                    const hasSettings = (def.settings?.length ?? 0) > 0;
                    const settingsOpen = openSettingsId === widget.id;
                    return (
                      <div key={widget.id} className={cn('relative h-full', editMode && 'pt-7')}>
                        {editMode && (
                          <>
                            <WidgetEditOverlay
                              id={widget.id}
                              titleKey={def.titleKey}
                              hasSettings={hasSettings}
                              settingsOpen={settingsOpen}
                              onToggleSettings={() =>
                                setOpenSettingsId(settingsOpen ? null : widget.id)
                              }
                            />
                            {settingsOpen && def.settings && (
                              <div className="absolute inset-x-3 top-8 z-20">
                                <WidgetSettingsPanel widgetId={widget.id} settings={def.settings} />
                              </div>
                            )}
                          </>
                        )}
                        <div className="h-full">
                          <WidgetComponent />
                        </div>
                      </div>
                    );
                  })}
                </ResponsiveGridLayout>
              ) : (
                !editMode &&
                visibleWidgets.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-16 text-muted-foreground/50">
                    <p className="text-sm">{t('dashboard.noWidgets')}</p>
                    <button
                      onClick={handleToggleEdit}
                      className="mt-2 text-xs text-primary transition-colors hover:text-primary/80"
                    >
                      {t('dashboard.customize')}
                    </button>
                  </div>
                )
              )}

              {/* Hidden widgets panel (edit mode only) */}
              <AnimatePresence>
                {editMode && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                  >
                    <HiddenWidgetsPanel widgetMap={widgetMap} />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>

          {/* Toolbar */}
          <motion.div
            data-tour="dashboard-toolbar"
            className="mt-6 flex items-center justify-center gap-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.3 }}
          >
            <Button variant={editMode ? 'outline' : 'ghost'} size="sm" onClick={handleToggleEdit}>
              {editMode ? (
                <>
                  <X className="h-3.5 w-3.5" />
                  {t('dashboard.doneEditing')}
                </>
              ) : (
                <>
                  <Pencil className="h-3.5 w-3.5" />
                  {t('dashboard.customize')}
                </>
              )}
            </Button>
            {editMode && (
              <Button
                variant="ghost"
                size="sm"
                onClick={resetToDefaults}
                className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t('dashboard.reset')}
              </Button>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
