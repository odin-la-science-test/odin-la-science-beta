import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

import { useGuestGuard } from '@/hooks';
import { useTour } from '@/hooks/use-tour';
import { registry } from '@/lib/module-registry';
import { classicTour } from '@/lib/tour/classic-tour';
import { COLLECTION_TOUR_ID, collectionTour } from '@/lib/tour/collection-tour';
import { globalTour } from '@/lib/tour/global-tour';
import { homeTour } from '@/lib/tour/home-tour';
import { atlasTour, labTour } from '@/lib/tour/hub-tour';
import { profileTour } from '@/lib/tour/profile-tour';
import { settingsTour } from '@/lib/tour/settings-tour';
import type { TourDefinition } from '@/lib/tour/types';
import { workspaceTour } from '@/lib/tour/workspace-tour';
import { useWorkspaceStore } from '@/stores';
import { useAuthStore } from '@/stores/auth-store';
import { useTourStore } from '@/stores/tour-store';
import { useWhatsNewStore } from '@/stores/whats-new-store';

// ═══════════════════════════════════════════════════════════════════════════
// TOUR LAUNCHER — Centralized tour trigger logic
//
// Mounted in AppShell. Handles:
// - Home tour on first visit to dashboard (/)
// - Atlas/Lab hub tours on first visit to hubs
// - Global shell tour on first visit to any module (where chrome is visible)
// - Module tours on first navigation to a module
// - System page tours (profile, settings, workspace)
// - Manual replay via activeTourId
//
// Modal sequencing (#740): on first login the What's New changelog
// (WhatsNewModal) and a page/module tour both auto-fire from mount. Two blocking
// dialogs stacked — the tour renders over the changelog and occludes it. Per
// NN/g ("one modal at a time") and AgDR-0226, never start a tour while the
// changelog is open: every auto-fire path below is gated on `!whatsNewOpen`.
// When the changelog is dismissed `isOpen` flips to false, the gated effects
// re-run, and the tour fires after its normal delay — one dialog, then the next.
// Manual replay (activeTourId) is user-initiated and intentionally not gated.
// ═══════════════════════════════════════════════════════════════════════════

const HOME_TOUR_DELAY = 1500;
const PAGE_TOUR_DELAY = 800;

/** All static tour definitions mapped by id */
const STATIC_TOURS: Record<string, typeof globalTour> = {
  'global-shell': globalTour,
  'classic-shell': classicTour,
  home: homeTour,
  [COLLECTION_TOUR_ID]: collectionTour,
  'hub-atlas': atlasTour,
  'hub-lab': labTour,
  workspace: workspaceTour,
  'system-profile': profileTour,
  'system-settings': settingsTour,
};

/** System pages with a one-shot tour, in priority order. `ideOnly` skips classic mode. */
const SYSTEM_PAGE_TOURS: {
  path: string;
  tourId: string;
  tour: TourDefinition;
  ideOnly?: boolean;
}[] = [
  { path: '/profile', tourId: 'system-profile', tour: profileTour },
  { path: '/settings', tourId: 'system-settings', tour: settingsTour },
  { path: '/workspace', tourId: 'workspace', tour: workspaceTour, ideOnly: true },
];

/**
 * Resolve which page tour (if any) should auto-fire for the current location.
 * Returns a thunk to run after PAGE_TOUR_DELAY, or null. First match wins, mirroring
 * the original sequential guards; the global-shell ref is flipped here (synchronously,
 * at resolution time) exactly as before so the shell tour is not re-triggered.
 */
function resolvePageTour(deps: {
  pathname: string;
  isClassic: boolean;
  isTourCompleted: (id: string) => boolean;
  runTour: (def: TourDefinition) => void;
  triggerModuleTourIfNew: (moduleId: string) => void;
  shellTriggered: { current: boolean };
}): (() => void) | null {
  const { pathname, isClassic, isTourCompleted, runTour, triggerModuleTourIfNew, shellTriggered } =
    deps;

  // System page tours (first match wins; workspace tour is IDE-only)
  const sysTour = SYSTEM_PAGE_TOURS.find(
    (s) => s.path === pathname && (!s.ideOnly || !isClassic) && !isTourCompleted(s.tourId),
  );
  if (sysTour) return () => runTour(sysTour.tour);

  // Module pages — shell tour takes priority on first module visit
  const mod = registry.getByRoute(pathname);
  if (!mod) return null;

  if (!shellTriggered.current) {
    const shell = isClassic
      ? { id: 'classic-shell', tour: classicTour }
      : { id: 'global-shell', tour: globalTour };
    if (!isTourCompleted(shell.id)) {
      shellTriggered.current = true;
      return () => runTour(shell.tour);
    }
  }

  // Collection modules (AgDR-LOCAL-0021) share ONE walkthrough, fired once across
  // ALL collections: opening a second collection module does not replay it (#746).
  if (mod.collection) {
    if (isTourCompleted(COLLECTION_TOUR_ID)) return null;
    return () => runTour(collectionTour);
  }

  // Bespoke module tour (non-collection surfaces: chat, calculators, …)
  if (mod.tour && mod.tour.length > 0) {
    return () => triggerModuleTourIfNew(mod.id);
  }
  return null;
}

export function TourLauncher() {
  const location = useLocation();
  const { isTourCompleted, activeTourId, setActiveTour } = useTourStore();
  const { runTour, triggerModuleTourIfNew } = useTour();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { isGuest } = useGuestGuard();
  const isClassic = useWorkspaceStore((s) => s.layoutMode === 'classic');
  // #740: the changelog and a tour both auto-fire on first login — never stack
  // them. Gate every auto-fire effect on this; it flips false on dismissal,
  // re-running the effects so the tour fires after the changelog closes.
  const whatsNewOpen = useWhatsNewStore((s) => s.isOpen);
  const hasTriggeredGlobalShell = useRef(false);

  // ─── Reset refs when tours are cleared (e.g. "replay all" in settings) ───
  const completedTours = useTourStore((s) => s.completedTours);
  useEffect(() => {
    if (completedTours.length === 0) {
      hasTriggeredGlobalShell.current = false;
    }
  }, [completedTours]);

  // ─── Home tour: first visit to dashboard ───
  useEffect(() => {
    if (!isAuthenticated || isGuest) return;
    if (whatsNewOpen) return; // #740: don't stack the tour on the changelog
    if (location.pathname !== '/') return;
    if (isTourCompleted('home')) return;

    const timer = setTimeout(() => runTour(homeTour), HOME_TOUR_DELAY);
    return () => clearTimeout(timer);
  }, [location.pathname, isAuthenticated, isGuest, whatsNewOpen, isTourCompleted, runTour]);

  // ─── Hub tours: first visit to Atlas/Lab ───
  useEffect(() => {
    if (!isAuthenticated || isGuest) return;
    if (whatsNewOpen) return; // #740: don't stack the tour on the changelog

    if (location.pathname === '/atlas' && !isTourCompleted('hub-atlas')) {
      const timer = setTimeout(() => runTour(atlasTour), PAGE_TOUR_DELAY);
      return () => clearTimeout(timer);
    }
    if (location.pathname === '/lab' && !isTourCompleted('hub-lab')) {
      const timer = setTimeout(() => runTour(labTour), PAGE_TOUR_DELAY);
      return () => clearTimeout(timer);
    }
  }, [location.pathname, isAuthenticated, isGuest, whatsNewOpen, isTourCompleted, runTour]);

  // ─── Global shell tour + module tours: first visit to a module page ───
  useEffect(() => {
    if (!isAuthenticated || isGuest) return;
    if (whatsNewOpen) return; // #740: don't stack the tour on the changelog

    const run = resolvePageTour({
      pathname: location.pathname,
      isClassic,
      isTourCompleted,
      runTour,
      triggerModuleTourIfNew,
      shellTriggered: hasTriggeredGlobalShell,
    });
    if (!run) return;

    const timer = setTimeout(run, PAGE_TOUR_DELAY);
    return () => clearTimeout(timer);
  }, [
    location.pathname,
    isAuthenticated,
    isClassic,
    isGuest,
    whatsNewOpen,
    isTourCompleted,
    runTour,
    triggerModuleTourIfNew,
  ]);

  // ─── Manual replay via activeTourId ───
  useEffect(() => {
    if (!activeTourId) return;

    const staticTour = STATIC_TOURS[activeTourId];
    if (staticTour) {
      runTour(staticTour);
    } else {
      // Module tour
      const moduleId = activeTourId.replace(/^tour-/, '');
      const mod = registry.getById(moduleId);
      if (mod?.tour && mod.tour.length > 0) {
        runTour({ id: activeTourId, nameKey: mod.translationKey, steps: mod.tour });
      }
    }

    setActiveTour(null);
  }, [activeTourId, runTour, setActiveTour]);

  return null;
}
