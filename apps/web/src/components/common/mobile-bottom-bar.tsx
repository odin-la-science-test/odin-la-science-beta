import { type MouseEvent, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router';
import { Bell, Home, Layers, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { UserMenu } from '@/components/common/user-menu';
import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { getAccentForPath } from '@/lib/accent-colors';
import { registry } from '@/lib/module-registry';
import { cn } from '@/lib/utils';
import { type Tab, useCommandPaletteStore, useTabsStore, useWorkspaceStore } from '@/stores';

// ═══════════════════════════════════════════════════════════════════════════
// MOBILE BOTTOM BAR - Fixed mobile navigation at the bottom
// Visible on mobile only (< lg / 1024px)
// ═══════════════════════════════════════════════════════════════════════════

// ─── Tab Sheet (slide-up panel of open tabs) ───
interface TabSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

function TabSheet({ isOpen, onClose }: Readonly<TabSheetProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { tabs, activeTabId, setActiveTab, removeTab } = useTabsStore();

  // a11y: dialog semantics — labelled title, Escape-to-close, focus-on-open
  // (mirrors BottomPanelOverlay; WAI-ARIA dialog pattern, WCAG 2.4.3 / 4.1.2).
  const titleId = useId();
  const sheetRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEscape);
    sheetRef.current?.focus();
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  const handleTabClick = (tab: Tab) => {
    setActiveTab(tab.id);
    void navigate(tab.path);
    onClose();
  };

  const handleCloseTab = (e: MouseEvent, tabId: string) => {
    e.stopPropagation();
    const wasActive = activeTabId === tabId;
    removeTab(tabId);
    if (wasActive) {
      const newActive = useTabsStore.getState().activeTabId;
      const newTab = useTabsStore.getState().tabs.find((t) => t.id === newActive);
      if (newTab) {
        void navigate(newTab.path);
      } else {
        void navigate('/workspace');
      }
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-[90] scrim"
            onClick={onClose}
          />
          {/* Sheet */}
          <motion.div
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed right-0 bottom-0 left-0 z-[95] flex max-h-[60vh] flex-col rounded-t-2xl border-t border-border bg-card focus:outline-none"
          >
            {/* Handle + Header */}
            <div className="flex flex-col items-center border-b border-border/50 px-4 pt-3 pb-2">
              <div className="mb-3 h-1 w-10 rounded-full bg-muted-foreground/30" />
              <div className="flex w-full items-center justify-between">
                <h3 id={titleId} className="text-sm font-semibold text-foreground">
                  {t('tabs.openTabs')}
                </h3>
                <span className="text-xs text-muted-foreground">{tabs.length}</span>
              </div>
            </div>

            {/* Tab list */}
            <div className="flex-1 space-y-1 overflow-y-auto p-2">
              {tabs.length === 0 ? (
                <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
                  {t('tabs.noTabs')}
                </div>
              ) : (
                tabs.map((tab) => {
                  const isActive = tab.id === activeTabId;
                  const accentColor = getAccentForPath(tab.path);

                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => handleTabClick(tab)}
                      className={cn(
                        'flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-all',
                        isActive
                          ? 'border border-primary/20 bg-primary/10'
                          : 'border border-transparent hover:bg-muted/50',
                      )}
                    >
                      {/* Icon */}
                      <div
                        className={cn(
                          'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                          !accentColor && 'bg-muted text-foreground',
                        )}
                        style={
                          accentColor
                            ? {
                                backgroundColor: `color-mix(in srgb, ${accentColor} 15%, transparent)`,
                                color: accentColor,
                              }
                            : undefined
                        }
                      >
                        <DynamicIcon name={tab.icon} className="h-4 w-4" />
                      </div>

                      {/* Title */}
                      <span
                        className={cn(
                          'flex-1 truncate text-sm',
                          isActive ? 'font-semibold text-foreground' : 'text-muted-foreground',
                        )}
                      >
                        {tab.title}
                      </span>

                      {/* Active indicator */}
                      {isActive && (
                        <div
                          className={cn(
                            'h-2 w-2 shrink-0 rounded-full',
                            !accentColor && 'system-dot',
                          )}
                          style={accentColor ? { backgroundColor: accentColor } : undefined}
                        />
                      )}

                      {/* Close button */}
                      <button
                        onClick={(e) => handleCloseTab(e, tab.id)}
                        className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

// ─── Bottom Bar Button ───
interface BottomBarButtonProps {
  icon: ReactNode;
  label: string;
  isActive?: boolean;
  badge?: number;
  onClick: () => void;
}

function BottomBarButton({
  icon,
  label,
  isActive,
  badge,
  onClick,
}: Readonly<BottomBarButtonProps>) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5 transition-colors',
        isActive ? 'text-foreground' : 'text-muted-foreground',
      )}
    >
      <div className="relative">
        {icon}
        {badge != null && badge > 0 && (
          <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[9px] leading-none font-bold text-primary-foreground">
            {badge > 99 ? '99+' : badge}
          </span>
        )}
      </div>
      <span className="text-[10px] leading-tight font-medium">{label}</span>
    </button>
  );
}

// ─── Main Component ───
export function MobileBottomBar() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { tabs } = useTabsStore();
  const isClassic = useWorkspaceStore((s) => s.layoutMode === 'classic');
  const openCommandPalette = useCommandPaletteStore((s) => s.open);
  const notifProvider = registry.getNotificationProvider();
  const { data: unreadData } = notifProvider?.useUnreadCount() ?? { data: undefined };

  const [tabSheetOpen, setTabSheetOpen] = useState(false);

  const unreadCount = unreadData?.count ?? 0;

  // Determine which button is active based on current path
  const isHome =
    location.pathname === '/' || location.pathname === '/lab' || location.pathname === '/atlas';
  // Resolved by ROLE — no hardcoded '/notifications' literal (AgDR-LOCAL-0031 §6).
  const notificationsPath = registry.getNotificationRoutePath();
  const isNotifications =
    notificationsPath !== undefined && location.pathname === notificationsPath;

  return (
    <>
      {/* Tab sheet overlay */}
      <TabSheet isOpen={tabSheetOpen} onClose={() => setTabSheetOpen(false)} />

      {/* Bottom bar - mobile only, fixed at bottom */}
      <div className="fixed right-0 bottom-0 left-0 z-50 flex items-center border-t border-border surface-high px-2 pb-[env(safe-area-inset-bottom)] lg:hidden">
        <BottomBarButton
          icon={<Home className="h-5 w-5" />}
          label={t('common.home')}
          isActive={isHome}
          onClick={() => void navigate('/')}
        />

        <BottomBarButton
          icon={<Bell className="h-5 w-5" />}
          label={t('notifications.title')}
          isActive={isNotifications}
          badge={unreadCount}
          onClick={() => {
            if (notificationsPath) void navigate(notificationsPath);
          }}
        />

        <BottomBarButton
          icon={<Search className="h-5 w-5" />}
          label={t('common.search')}
          onClick={() => openCommandPalette()}
        />

        {!isClassic && (
          <BottomBarButton
            icon={<Layers className="h-5 w-5" />}
            label={t('tabs.title')}
            isActive={tabSheetOpen}
            badge={tabs.length > 0 ? tabs.length : undefined}
            onClick={() => setTabSheetOpen(!tabSheetOpen)}
          />
        )}

        <UserMenu variant="bottomBar" />
      </div>
    </>
  );
}
