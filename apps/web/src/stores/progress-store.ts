import { create } from 'zustand';

import { progressApi } from '@/api/endpoints/progress';
import { isGuestUser } from '@/lib/guest-access';
import { logger } from '@/lib/logger';

// ═══════════════════════════════════════════════════════════════════════════
// PROGRESS STORE — Learning progress metrics synced with backend
//
// Tracks module visits, entity creations, identifications, streaks & badges.
// State is optimistically updated locally, then debounced-synced to the API.
// ═══════════════════════════════════════════════════════════════════════════

const log = logger.tagged('progress-store');
const SYNC_DEBOUNCE_MS = 5000;

interface BadgeDefinition {
  id: string;
  labelKey: string;
  icon: string;
  condition: (s: ProgressState) => boolean;
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first-visit',
    labelKey: 'progress.badges.firstVisit',
    icon: 'compass',
    condition: (s) => s.modulesVisited.size >= 1,
  },
  {
    id: 'explorer',
    labelKey: 'progress.badges.explorer',
    icon: 'map',
    condition: (s) => s.modulesVisited.size >= 5,
  },
  {
    id: 'completionist',
    labelKey: 'progress.badges.completionist',
    icon: 'trophy',
    condition: (s) => s.modulesVisited.size >= 15,
  },
  {
    id: 'first-creation',
    labelKey: 'progress.badges.firstCreation',
    icon: 'plus-circle',
    condition: (s) => s.entitiesCreated >= 1,
  },
  {
    id: 'creator-10',
    labelKey: 'progress.badges.creator10',
    icon: 'layers',
    condition: (s) => s.entitiesCreated >= 10,
  },
  {
    id: 'creator-100',
    labelKey: 'progress.badges.creator100',
    icon: 'database',
    condition: (s) => s.entitiesCreated >= 100,
  },
  {
    id: 'first-id',
    labelKey: 'progress.badges.firstId',
    icon: 'search',
    condition: (s) => s.identificationsRun >= 1,
  },
  {
    id: 'scientist',
    labelKey: 'progress.badges.scientist',
    icon: 'flask-conical',
    condition: (s) => s.identificationsRun >= 10,
  },
  {
    id: 'streak-3',
    labelKey: 'progress.badges.streak3',
    icon: 'flame',
    condition: (s) => s.streak >= 3,
  },
  {
    id: 'streak-7',
    labelKey: 'progress.badges.streak7',
    icon: 'zap',
    condition: (s) => s.streak >= 7,
  },
  {
    id: 'streak-30',
    labelKey: 'progress.badges.streak30',
    icon: 'star',
    condition: (s) => s.streak >= 30,
  },
];

interface ProgressState {
  modulesVisited: Set<string>;
  entitiesCreated: number;
  identificationsRun: number;
  streak: number;
  lastVisitDate: string | null;
  entitiesByModule: Record<string, number>;
  unlockedBadges: string[];

  trackModuleVisit: (moduleId: string) => void;
  trackEntityCreated: (moduleId?: string) => void;
  trackIdentification: () => void;
  checkBadges: () => void;
  hydrate: () => Promise<void>;
}

/** Formats a Date as YYYY-MM-DD in the local timezone (streak date-key format) */
function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Returns today's date as YYYY-MM-DD in local timezone */
function getTodayDate(): string {
  return toLocalDateKey(new Date());
}

/** Returns true if dateStr is exactly yesterday relative to today */
function isYesterday(dateStr: string): boolean {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return dateStr === toLocalDateKey(yesterday);
}

/** Compute updated streak based on lastVisitDate */
function computeStreak(lastVisitDate: string | null, currentStreak: number): number {
  const today = getTodayDate();
  if (!lastVisitDate) return 1;
  if (lastVisitDate === today) return currentStreak;
  if (isYesterday(lastVisitDate)) return currentStreak + 1;
  return 1;
}

/** Check badge conditions and return updated list */
function resolveUnlockedBadges(state: ProgressState): string[] {
  const current = new Set(state.unlockedBadges);
  for (const badge of BADGE_DEFINITIONS) {
    if (!current.has(badge.id) && badge.condition(state)) {
      current.add(badge.id);
    }
  }
  return Array.from(current);
}

// ─── Debounced sync ────────────────────────────────────────────────────

let _syncTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleSyncToBackend(): void {
  if (_syncTimer) clearTimeout(_syncTimer);
  _syncTimer = setTimeout(() => {
    syncToBackend();
  }, SYNC_DEBOUNCE_MS);
}

function syncToBackend(): void {
  // Guests have no server-side profile — the progress endpoint returns 403 for
  // them by design. Skip the write so we don't surface an expected-authz failure
  // as a console error on every guest module visit.
  if (isGuestUser()) return;
  const state = useProgressStore.getState();
  const payload = {
    streak: state.streak,
    lastVisitDate: state.lastVisitDate,
    entitiesCreated: state.entitiesCreated,
    identificationsRun: state.identificationsRun,
    entitiesByModule: state.entitiesByModule,
    modulesVisited: Array.from(state.modulesVisited),
    unlockedBadges: state.unlockedBadges,
  };

  progressApi.update(payload).catch((err) => {
    log.error('Failed to synchronize progress', err);
  });
}

// ─── Store ─────────────────────────────────────────────────────────────

export const useProgressStore = create<ProgressState>()((set) => ({
  modulesVisited: new Set<string>(),
  entitiesCreated: 0,
  identificationsRun: 0,
  streak: 0,
  lastVisitDate: null,
  entitiesByModule: {},
  unlockedBadges: [],

  trackModuleVisit: (moduleId: string) =>
    set((state) => {
      const today = getTodayDate();
      const nextVisited = new Set(state.modulesVisited);
      nextVisited.add(moduleId);
      const nextStreak = computeStreak(state.lastVisitDate, state.streak);
      const next: Partial<ProgressState> = {
        modulesVisited: nextVisited,
        streak: nextStreak,
        lastVisitDate: today,
      };
      const merged = { ...state, ...next };
      const result = { ...next, unlockedBadges: resolveUnlockedBadges(merged) };
      scheduleSyncToBackend();
      return result;
    }),

  trackEntityCreated: (moduleId?: string) =>
    set((state) => {
      const nextCount = state.entitiesCreated + 1;
      const nextByModule = { ...state.entitiesByModule };
      if (moduleId) {
        nextByModule[moduleId] = (nextByModule[moduleId] ?? 0) + 1;
      }
      const next: Partial<ProgressState> = {
        entitiesCreated: nextCount,
        entitiesByModule: nextByModule,
      };
      const merged = { ...state, ...next };
      const result = { ...next, unlockedBadges: resolveUnlockedBadges(merged) };
      scheduleSyncToBackend();
      return result;
    }),

  trackIdentification: () =>
    set((state) => {
      const next = { identificationsRun: state.identificationsRun + 1 };
      const merged = { ...state, ...next };
      const result = { ...next, unlockedBadges: resolveUnlockedBadges(merged) };
      scheduleSyncToBackend();
      return result;
    }),

  checkBadges: () => set((state) => ({ unlockedBadges: resolveUnlockedBadges(state) })),

  hydrate: async () => {
    // Guests have no server-side profile (GET /progress is a guaranteed 403).
    if (isGuestUser()) return;
    try {
      const response = await progressApi.get();
      const data = response.data;
      set({
        streak: data.streak ?? 0,
        lastVisitDate: data.lastVisitDate ?? null,
        entitiesCreated: data.entitiesCreated ?? 0,
        identificationsRun: data.identificationsRun ?? 0,
        entitiesByModule: data.entitiesByModule ?? {},
        modulesVisited: new Set(data.modulesVisited ?? []),
        unlockedBadges: data.unlockedBadges ?? [],
      });
      log.debug('Progress hydrated from server');
    } catch (err) {
      log.error('Failed to hydrate progress', err);
    }
  },
}));
