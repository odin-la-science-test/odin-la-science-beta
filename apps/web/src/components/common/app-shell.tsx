import { Suspense, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';

import {
  ActivityBar,
  BetaBanner,
  ClassicStatusStrip,
  CommandPalette,
  MobileBottomBar,
  StatusBar,
  TabManager,
  TitleBar,
  WhatsNewModal,
} from '@/components/common';
import { AiAnswerTabBridge } from '@/components/common/ai-answer/ai-answer-tab-bridge';
import { useRegisterAppPanels } from '@/components/common/app-panel-bridge';
import { FocusModeIndicator } from '@/components/common/focus-mode-indicator';
import { GuestBanner } from '@/components/common/guest-banner';
import { ShellDndProvider } from '@/components/common/shell-dnd-context';
import { TourLauncher } from '@/components/common/tour-launcher';
import { useKeyboardShortcuts, useSmartTips } from '@/hooks';
import { ActivityBarBadgeSync } from '@/hooks/use-activity-bar-badge-sync';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { eventBus } from '@/lib/event-bus';
import { registry } from '@/lib/module-registry';
import {
  useActivityBarStore,
  useAuthStore,
  useModuleAccessStore,
  useProgressStore,
  useWorkspaceStore,
} from '@/stores';
import { useEditorGroupsStore } from '@/stores/editor-groups-store';
import { useModuleToolbarStore } from '@/stores/module-toolbar-store';
import { usePanelRegistryStore } from '@/stores/panel-registry-store';
import { useRouteHistoryStore } from '@/stores/route-history-store';

import { ClassicShellLayout } from './classic-shell-layout';
import { DesktopResizableLayout } from './desktop-resizable-layout';
import { MobileLayout } from './mobile-layout';

// ═══════════════════════════════════════════════════════════════════════════
// APP SHELL — Dual-mode workspace: Classic (default) or IDE (advanced)
//
// Classic mode: ClassicSidebar + NavigationBar (Arc gap) + card content
// IDE mode: TitleBar (menus + nav) + tabs + split view + panels
// ═══════════════════════════════════════════════════════════════════════════

const MINIMAL_SHELL_PATHS = ['/', '/atlas', '/lab'];

// ─── Global Stream Providers ─────────────────────────────────────────────
// Each module declaring notificationProvider.useStream gets a dedicated
// component so hooks are called unconditionally (rules of hooks compliant).

function ModuleStream({ useStream }: { useStream: () => void }) {
  useStream();
  return null;
}

function GlobalStreamOrchestrator() {
  const streamModules = registry.getAll().filter((m) => !!m.notificationProvider?.useStream);
  const overlayModules = registry.getAll().filter((m) => !!m.globalOverlay);
  return (
    <>
      {streamModules.map((m) => (
        <ModuleStream key={m.id} useStream={m.notificationProvider!.useStream} />
      ))}
      {overlayModules.map((m) => {
        const Overlay = m.globalOverlay!;
        return (
          <Suspense key={m.id} fallback={null}>
            <Overlay />
          </Suspense>
        );
      })}
    </>
  );
}

function getAccentContext(pathname: string): string | null {
  if (pathname === '/lab' || pathname.startsWith('/lab/')) return 'lab';
  return null;
}

// ─── App Shell ──────────────────────────────────────────────────────────

export function AppShell() {
  const { t } = useTranslation();
  const location = useLocation();
  useDocumentTitle(); // per-route document.title (WCAG 2.4.2, #341)
  const { layoutMode, tabBarVisible, focusMode, statusBarVisible, menuBarVisible } =
    useWorkspaceStore();
  const { activityBarVisible, position: activityBarPosition } = useActivityBarStore();
  const hasModuleToolbar = useModuleToolbarStore((s) => !!s.registration);
  const hasModuleFilters = usePanelRegistryStore((s) => s.hasFiltersRegistered());
  const splitActive = useEditorGroupsStore((s) => s.splitActive);
  const splitDirection = useEditorGroupsStore((s) => s.splitDirection);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const fetchAccess = useModuleAccessStore((s) => s.fetchAccess);

  useKeyboardShortcuts();
  useRegisterAppPanels();
  useSmartTips();

  // Fetch module access on mount (only if authenticated)
  useEffect(() => {
    if (isAuthenticated) {
      void fetchAccess();
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- mount-only: access check runs once on startup, isAuthenticated handled by auth interceptors

  // Track entity creation events for progress metrics
  useEffect(() => {
    // Module-agnostic: every module's createCrudHooks emits 'entity:created'
    // (not just contacts/notes), so the progress metric counts all creations and
    // the core names no module (#303, AgDR-0224 guardrail / LOCAL-0030).
    const unsub = eventBus.on('entity:created', () =>
      useProgressStore.getState().trackEntityCreated(),
    );
    return () => unsub();
  }, []);

  // Track route changes for back/forward navigation
  useEffect(() => {
    useRouteHistoryStore.getState().push(location.pathname);
  }, [location.pathname]);

  useEffect(() => {
    const accent = getAccentContext(location.pathname);
    if (accent) document.documentElement.setAttribute('data-accent', accent);
    else document.documentElement.removeAttribute('data-accent');
  }, [location.pathname]);

  const isMinimalShell = MINIMAL_SHELL_PATHS.includes(location.pathname);
  const isClassic = layoutMode === 'classic';
  const showChrome = !isMinimalShell && !focusMode;

  return (
    <ShellDndProvider>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[100] focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:ring-2 focus:ring-ring"
      >
        {t('common.skipToContent')}
      </a>
      <GlobalStreamOrchestrator />
      <TabManager />
      <CommandPalette />
      <AiAnswerTabBridge />
      <ActivityBarBadgeSync />
      <TourLauncher />

      <div
        style={{
          height: '100vh',
          width: '100vw',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <BetaBanner />
        <GuestBanner />

        {isClassic ? (
          // ─── Classic Mode ─────────────────────────────────────────
          <>
            <ClassicShellLayout
              hasModuleToolbar={hasModuleToolbar}
              isMinimalShell={isMinimalShell}
            />
            {/* Minimal conditional status strip: the essential offline/sync
                indicator only (AgDR-LOCAL-0024 §101). Self-hides when online. */}
            <ClassicStatusStrip />
          </>
        ) : (
          // ─── IDE Mode ─────────────────────────────────────────────
          <>
            {showChrome && menuBarVisible && <TitleBar />}

            <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
              {showChrome && activityBarVisible && activityBarPosition === 'left' && (
                <ActivityBar />
              )}

              <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                {showChrome && activityBarVisible && activityBarPosition === 'top' && (
                  <ActivityBar />
                )}

                <main id="main-content" style={{ display: 'flex', flex: 1, minHeight: 0 }}>
                  <DesktopResizableLayout
                    showChrome={showChrome}
                    tabBarVisible={tabBarVisible}
                    hasModuleToolbar={hasModuleToolbar}
                    hasModuleFilters={hasModuleFilters}
                    splitActive={splitActive}
                    splitDirection={splitDirection}
                  />
                  <MobileLayout isMinimalShell={isMinimalShell} />
                </main>

                {showChrome && activityBarVisible && activityBarPosition === 'bottom' && (
                  <ActivityBar />
                )}
              </div>

              {showChrome && activityBarVisible && activityBarPosition === 'right' && (
                <ActivityBar />
              )}
            </div>

            {showChrome && statusBarVisible && <StatusBar />}
          </>
        )}
      </div>

      {!focusMode && <MobileBottomBar />}
      {!isClassic && focusMode && <FocusModeIndicator />}
      <WhatsNewModal />
    </ShellDndProvider>
  );
}
