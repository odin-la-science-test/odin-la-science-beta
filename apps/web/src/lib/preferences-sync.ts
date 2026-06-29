import type { PreferencesPayload, SyncablePreferences } from '@/api';
import { preferencesApi, syncablePreferencesSchema } from '@/api';
import { ApiError } from '@/api/errors';
import { isGuestUser } from '@/lib/guest-access';
import { logger } from '@/lib/logger';
import { isRecord } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth-store';
import { useDashboardStore } from '@/stores/dashboard-store';
import { useKeybindingsStore } from '@/stores/keybindings-store';
import { useLanguageStore } from '@/stores/language-store';
import { useProfilesStore } from '@/stores/profiles-store';
import { useThemeStore } from '@/stores/theme-store';
import { useTourStore } from '@/stores/tour-store';

const log = logger.tagged('preferences-sync');

const SYNC_VERSION = 1;
const DEBOUNCE_MS = 3000;

let _saveTimer: ReturnType<typeof setTimeout> | null = null;
let _unsubscribers: (() => void)[] = [];
// Tracks the last known server-side optimistic-concurrency version.
// Must be passed on every PUT to avoid 409 ConflictException.
let _serverVersion = SYNC_VERSION;
let _applyingFromServer = false;

// ─── Collect ───

export function collectPreferences(): SyncablePreferences {
  const theme = useThemeStore.getState();
  const language = useLanguageStore.getState();
  const keybindings = useKeybindingsStore.getState();
  const dashboard = useDashboardStore.getState();
  const profiles = useProfilesStore.getState();

  return {
    theme: {
      theme: theme.theme,
      themePreset: theme.themePreset,
      density: theme.density,
      fontSize: theme.fontSize,
    },
    language: {
      language: language.language,
    },
    keybindings: {
      bindings: keybindings.bindings
        .filter((b) => b.userCombo !== null)
        .map((b) => ({ id: b.id, userCombo: b.userCombo })),
    },
    dashboard: {
      widgets: dashboard.widgets,
      customShortcuts: dashboard.customShortcuts,
      widgetSettings: dashboard.widgetSettings,
    },
    profiles: {
      profiles: profiles.profiles,
      activeProfileId: profiles.activeProfileId,
    },
    tour: {
      completedTours: useTourStore.getState().completedTours,
      dismissedTips: useTourStore.getState().dismissedTips,
    },
  };
}

// ─── Apply ───

export function applyPreferences(prefs: SyncablePreferences): void {
  _applyingFromServer = true;
  try {
    // Theme
    const ts = useThemeStore.getState();
    ts.setThemePreset(prefs.theme.themePreset);
    ts.setDensity(prefs.theme.density);
    ts.setFontSize(prefs.theme.fontSize);

    // Language
    useLanguageStore.getState().changeLanguage(prefs.language.language);

    // Keybindings — merge user overrides into current bindings
    const kb = useKeybindingsStore.getState();
    for (const override of prefs.keybindings.bindings) {
      if (override.userCombo) {
        kb.setKeybinding(override.id, override.userCombo);
      }
    }

    // Dashboard
    useDashboardStore.setState({
      widgets: prefs.dashboard.widgets,
      customShortcuts: prefs.dashboard.customShortcuts,
      widgetSettings: prefs.dashboard.widgetSettings,
    });

    // Profiles
    useProfilesStore.setState({
      profiles: prefs.profiles.profiles,
      activeProfileId: prefs.profiles.activeProfileId,
    });

    // Tour
    if (prefs.tour) {
      useTourStore.setState({
        completedTours: prefs.tour.completedTours,
        dismissedTips: prefs.tour.dismissedTips,
      });
    }
  } finally {
    setTimeout(() => {
      _applyingFromServer = false;
    }, 50);
  }
}

// ─── Timestamp helpers ───

function getLocalLastModified(): number {
  return Math.max(
    useThemeStore.getState()._lastModified,
    useLanguageStore.getState()._lastModified,
    useKeybindingsStore.getState()._lastModified,
    useDashboardStore.getState()._lastModified,
    useProfilesStore.getState()._lastModified,
    useTourStore.getState()._lastModified,
  );
}

function buildPayload(version = _serverVersion): PreferencesPayload {
  return {
    preferencesJson: JSON.stringify(collectPreferences()),
    lastModified: new Date(getLocalLastModified() || Date.now()).toISOString(),
    version,
  };
}

// ─── Sync on login ───

export async function syncOnLogin(): Promise<void> {
  // Guests (incl. the seeded guest account that logs in via the normal form)
  // have no server-side preferences — GET /preferences is a guaranteed 403.
  // Skip so we don't surface an expected-authz failure as a console error.
  if (isGuestUser()) return;
  try {
    const response = await preferencesApi.get();

    // 204 No Content = no server prefs yet → push local (version 0 = create)
    if (response.status === 204 || !response.data?.preferencesJson) {
      log.info('Aucune preference serveur, push local');
      const saved = await preferencesApi.update(buildPayload(0));
      if (saved.data?.version) _serverVersion = saved.data.version;
      return;
    }

    const serverPayload = response.data;
    _serverVersion = serverPayload.version ?? SYNC_VERSION;
    const serverTime = new Date(serverPayload.lastModified).getTime();
    const localTime = getLocalLastModified();

    if (serverTime > localTime) {
      log.info('Preferences serveur plus recentes, application');
      const raw: unknown = JSON.parse(serverPayload.preferencesJson);
      const parsed = syncablePreferencesSchema.safeParse(raw);
      if (!parsed.success) {
        log.error('Preferences serveur invalides (schema)', parsed.error);
        return;
      }
      // Trust boundary: zod schema is intentionally looser (z.string()/z.record)
      // than SyncablePreferences for resilience to legacy formats. See DEFERRED.
      const prefs = parsed.data as unknown as SyncablePreferences;
      applyPreferences(prefs);
    } else if (localTime > serverTime) {
      log.info('Preferences locales plus recentes, push vers serveur');
      const saved = await preferencesApi.update(buildPayload(_serverVersion));
      if (saved.data?.version) _serverVersion = saved.data.version;
    } else {
      log.debug('Preferences synchronisees');
    }
  } catch (err) {
    log.error('Erreur lors de la synchronisation des preferences', err);
  }
}

// ─── Debounced save ───

function handleConflict409(body: unknown): void {
  const current = isRecord(body) && isRecord(body.current) ? body.current : undefined;
  if (typeof current?.version === 'number') _serverVersion = current.version;
  if (typeof current?.preferencesJson !== 'string') return;

  log.info('Conflit detecte, application des preferences serveur');
  const raw: unknown = JSON.parse(current.preferencesJson);
  const parsed = syncablePreferencesSchema.safeParse(raw);
  if (!parsed.success) {
    log.error('Preferences serveur invalides (schema)', parsed.error);
    return;
  }
  // Trust boundary: zod schema is intentionally looser than SyncablePreferences. See DEFERRED.
  applyPreferences(parsed.data as unknown as SyncablePreferences);
}

async function saveToServer(): Promise<void> {
  if (_applyingFromServer) return;

  const { isAuthenticated } = useAuthStore.getState();
  if (!isAuthenticated || isGuestUser()) return;

  try {
    const saved = await preferencesApi.update(buildPayload());
    if (saved.data?.version) _serverVersion = saved.data.version;
    log.debug('Preferences saved');
  } catch (err) {
    // The fetch client transforms errors into ApiError; the 409 body is in `.problem`.
    if (err instanceof ApiError && err.status === 409) {
      handleConflict409(err.problem);
    } else {
      log.error('Error saving preferences', err);
    }
  }
}

function scheduleSave(): void {
  if (_applyingFromServer) return;
  if (_saveTimer) clearTimeout(_saveTimer);
  _saveTimer = setTimeout(() => {
    void saveToServer();
  }, DEBOUNCE_MS);
}

// ─── Subscribe / Unsubscribe ───

export function initPreferencesSync(): void {
  stopPreferencesSync();

  const { isAuthenticated } = useAuthStore.getState();
  if (!isAuthenticated || isGuestUser()) return;

  // Skip first emission from each store (hydration)
  const stores = [
    useThemeStore,
    useLanguageStore,
    useKeybindingsStore,
    useDashboardStore,
    useProfilesStore,
    useTourStore,
  ];
  for (const store of stores) {
    let hydrated = false;
    const unsub = store.subscribe(() => {
      if (!hydrated) {
        hydrated = true;
        return;
      }
      scheduleSave();
    });
    _unsubscribers.push(unsub);
  }

  log.debug('Sync des preferences activee');
}

export function stopPreferencesSync(): void {
  if (_saveTimer) {
    clearTimeout(_saveTimer);
    _saveTimer = null;
  }
  for (const unsub of _unsubscribers) unsub();
  _unsubscribers = [];
  _serverVersion = SYNC_VERSION;
  log.debug('Sync des preferences desactivee');
}
