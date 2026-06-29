import { MemoryRouter } from 'react-router';
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// ─── Spies on the tour-firing surface ─────────────────────────────────────
const runTour = vi.fn();
const triggerModuleTourIfNew = vi.fn();

vi.mock('@/hooks/use-tour', () => ({
  useTour: () => ({ runTour, triggerModuleTourIfNew }),
}));

vi.mock('@/hooks', () => ({
  useGuestGuard: () => ({ isGuest: false }),
}));

// Authenticated, IDE layout — the first-login state where the changelog shows.
vi.mock('@/stores', () => ({
  useWorkspaceStore: (selector: (s: { layoutMode: string }) => unknown) =>
    selector({ layoutMode: 'ide' }),
}));

vi.mock('@/stores/auth-store', () => ({
  useAuthStore: (selector: (s: { isAuthenticated: boolean }) => unknown) =>
    selector({ isAuthenticated: true }),
}));

// `/lab/projects` resolves to a module that owns the "Vos projets" tour (#740).
const projectsModule = {
  id: 'projects',
  translationKey: 'projects.title',
  // Collection module (#746): fires the shared `collection` tour, not a per-module one.
  collection: { views: ['table'] },
};
vi.mock('@/lib/module-registry', () => ({
  registry: {
    getByRoute: (path: string) => (path === '/lab/projects' ? projectsModule : undefined),
    getById: (id: string) => (id === 'projects' ? projectsModule : undefined),
  },
}));

// Real stores — the gating logic under test is exercised end-to-end.
import { useTourStore } from '@/stores/tour-store';
import { useWhatsNewStore } from '@/stores/whats-new-store';

import { TourLauncher } from './tour-launcher';

const PROJECTS_PATH = '/lab/projects';

function renderLauncher(path = PROJECTS_PATH) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <TourLauncher />
    </MemoryRouter>,
  );
}

describe('TourLauncher — modal sequencing (#740)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    runTour.mockClear();
    triggerModuleTourIfNew.mockClear();
    // First-login state for the module tour: the global-shell tour already ran
    // (otherwise resolvePageTour returns the shell tour first, not the module one).
    useTourStore.setState({
      completedTours: ['global-shell'],
      dismissedTips: [],
      activeTourId: null,
    });
    useWhatsNewStore.setState({ isOpen: false, lastSeenVersion: null });
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  it("does NOT start a tour while the changelog (What's New) is open", () => {
    useWhatsNewStore.setState({ isOpen: true });

    renderLauncher();
    // Advance well past every tour delay (HOME 1500ms / PAGE 800ms).
    act(() => {
      vi.advanceTimersByTime(5000);
    });

    expect(runTour).not.toHaveBeenCalled();
    expect(triggerModuleTourIfNew).not.toHaveBeenCalled();
  });

  it('starts the tour after the changelog is dismissed', () => {
    useWhatsNewStore.setState({ isOpen: true });

    renderLauncher();
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(triggerModuleTourIfNew).not.toHaveBeenCalled();

    // User dismisses the changelog — the gated effect re-runs and the tour fires.
    act(() => {
      useWhatsNewStore.getState().close();
    });
    act(() => {
      vi.advanceTimersByTime(1000); // past PAGE_TOUR_DELAY (800ms)
    });

    expect(runTour).toHaveBeenCalledWith(expect.objectContaining({ id: 'collection' }));
  });

  it('starts the tour normally when no changelog is pending', () => {
    // lastSeenVersion already current → shouldShow() false, modal stays closed.
    useWhatsNewStore.setState({ isOpen: false });

    renderLauncher();
    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(runTour).toHaveBeenCalledWith(expect.objectContaining({ id: 'collection' }));
  });
});
