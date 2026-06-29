import { Suspense, useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { Button } from '@/components/ui';
import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { cn } from '@/lib/utils';
import { useBottomPanelStore } from '@/stores/bottom-panel-store';

import { ActivityLogPanel } from './bottom-panel/activity-log-panel';
import { BUILTIN_TABS } from './bottom-panel/constants';

// ═══════════════════════════════════════════════════════════════════════════
// BOTTOM PANEL OVERLAY — Slide-up overlay for classic & mobile modes
//
// In IDE mode, bottom panel tabs render in the resizable bottom panel.
// In classic/mobile, they render in this overlay (triggered from toolbar "…").
// The module doesn't know — it registers a DynamicBottomTab, the shell adapts.
// ═══════════════════════════════════════════════════════════════════════════

export function BottomPanelOverlay() {
  const { t } = useTranslation();
  const visible = useBottomPanelStore((s) => s.visible);
  const activeTab = useBottomPanelStore((s) => s.activeTab);
  const dynamicTabs = useBottomPanelStore((s) => s.dynamicTabs);
  const setVisible = useBottomPanelStore((s) => s.setVisible);
  const setActiveTab = useBottomPanelStore((s) => s.setActiveTab);

  const handleClose = () => setVisible(false);

  // a11y: dialog semantics — labelled title id, Escape-to-close, focus-on-open.
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!visible) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setVisible(false);
    };
    window.addEventListener('keydown', handleEscape);
    panelRef.current?.focus();
    return () => window.removeEventListener('keydown', handleEscape);
  }, [visible, setVisible]);

  // Resolve active tab content
  const activeTabDef = dynamicTabs.find((tab) => tab.id === activeTab);
  const isBuiltin = BUILTIN_TABS.some((b) => b.id === activeTab);

  return (
    <>
      {/* Backdrop */}
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 scrim"
            onClick={handleClose}
          />
        )}
      </AnimatePresence>

      {/* Panel */}
      <AnimatePresence>
        {visible && (
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 bottom-0 left-0 z-50 flex max-h-[60vh] flex-col overflow-hidden rounded-t-xl border-t border-border/50 glass-overlay shadow-2xl focus:outline-none"
          >
            <h2 id={titleId} className="sr-only">
              {t('bottomPanel.title')}
            </h2>
            {/* Header with tabs */}
            <div className="flex shrink-0 items-center justify-between border-b border-border/30 px-3 py-2">
              <div className="flex items-center gap-1 overflow-x-auto">
                {dynamicTabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        'flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs whitespace-nowrap transition-colors',
                        isActive
                          ? 'bg-muted/50 font-medium text-foreground'
                          : 'text-muted-foreground hover:bg-muted/30 hover:text-foreground',
                      )}
                    >
                      <DynamicIcon name={tab.icon} className="h-3 w-3 shrink-0" />
                      {t(tab.labelKey)}
                    </button>
                  );
                })}
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={handleClose}
                className="shrink-0"
                aria-label={t('bottomPanel.close')}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>

            {/* Content */}
            <div className="min-h-[200px] flex-1 overflow-auto">
              {isBuiltin && activeTab === 'activity' && <ActivityLogPanel />}
              {activeTabDef?.component && (
                <Suspense
                  fallback={
                    <div className="p-4 text-xs text-muted-foreground">{t('common.loading')}</div>
                  }
                >
                  <activeTabDef.component />
                </Suspense>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
