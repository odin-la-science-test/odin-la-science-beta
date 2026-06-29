import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { randomBase36 } from '@/lib/random-id';
import type { ThemePresetId } from '@/lib/theme-presets';

import { LOCAL_STORAGE_KEYS } from './_localStorage-keys';
import type { ActivityBarItem, ActivityBarPosition } from './activity-bar-store';
import type { ShortcutConfig, WidgetConfig } from './dashboard-store';
import { validatedMerge } from './persist-utils';
import type { SidebarMode } from './sidebar-mode-store';
import type { Tab } from './tabs-store';
import type { Density } from './theme-store';
import type { LayoutMode } from './workspace-store';

// captureSnapshot() / applySnapshot() live in profiles-utils.ts and are exposed
// via the @/stores barrel (it re-exports them from there). This store no longer
// imports profiles-utils — that edge formed a cycle (no-circular, AgDR-0023).

// ═══════════════════════════════════════════════════════════════════════════
// PROFILES STORE - VS Code-style Workspace Profiles
// Saves and restores complete workspace configurations
// Persisted in localStorage
//
// captureSnapshot() / applySnapshot() live in profiles-utils.ts.
// Auto-save subscriptions are also initialised there.
// ═══════════════════════════════════════════════════════════════════════════

// ─── Profile Snapshot ───
// Captures the full workspace configuration at a point in time

export interface ProfileSnapshot {
  // Theme
  themePreset: ThemePresetId;
  density: Density;
  fontSize: number;
  // Workspace
  layoutMode: LayoutMode;
  globalSidebarOpen: boolean;
  tabBarVisible: boolean;
  // Optional: older persisted snapshots may predate these fields; applySnapshot guards each
  // with `!== undefined` before applying (sonarjs/different-types-comparison).
  showBreadcrumbs?: boolean;
  statusBarVisible?: boolean;
  menuBarVisible?: boolean;
  // Activity Bar
  activityBarVisible: boolean;
  activityBarItems: ActivityBarItem[];
  activityBarPosition?: ActivityBarPosition;
  // Dashboard
  dashboardWidgets: WidgetConfig[];
  dashboardShortcuts: ShortcutConfig[];
  // Sidebar Modes
  primarySidebarMode?: SidebarMode;
  secondarySidebarMode?: SidebarMode;
  // Bottom Panel
  bottomPanelVisible?: boolean;
  bottomPanelAlignment?: 'center' | 'left' | 'right' | 'justify';
  // Open tabs
  openTabs: Tab[];
  activeTabId: string | null;
}

export interface WorkspaceProfile {
  id: string;
  name: string;
  icon: string; // lucide icon name
  description: string;
  snapshot: ProfileSnapshot;
  createdAt: number;
  updatedAt: number;
  isDefault: boolean; // default profile cannot be deleted
}

/**
 * Resolve a profile's display name. Default profiles store an i18n key in `name`
 * (translated here); custom profiles store the raw user-entered name verbatim.
 *
 * Single source of truth — UI surfaces must NOT re-inline
 * `profile.isDefault ? t(profile.name) : profile.name`.
 */
export function getProfileDisplayName(
  profile: Pick<WorkspaceProfile, 'isDefault' | 'name'>,
  t: (key: string) => string,
): string {
  return profile.isDefault ? t(profile.name) : profile.name;
}

export type ProfileIconId =
  | 'microscope'
  | 'bar-chart-3'
  | 'shield'
  | 'zap'
  | 'presentation'
  | 'flask-conical'
  | 'book-open'
  | 'monitor'
  | 'coffee'
  | 'sparkles';

export const PROFILE_ICONS: ProfileIconId[] = [
  'microscope',
  'bar-chart-3',
  'shield',
  'zap',
  'presentation',
  'flask-conical',
  'book-open',
  'monitor',
  'coffee',
  'sparkles',
];

interface ProfilesState {
  /** All saved profiles */
  profiles: WorkspaceProfile[];
  /** ID of the currently active profile (null = no profile active) */
  activeProfileId: string | null;
  _lastModified: number;

  // Actions
  /** Create a new profile from the current workspace state */
  createProfile: (
    name: string,
    icon: string,
    description: string,
    snapshot: ProfileSnapshot,
  ) => string;
  /** Update an existing profile's snapshot */
  updateProfileSnapshot: (id: string, snapshot: ProfileSnapshot) => void;
  /** Rename a profile */
  renameProfile: (id: string, name: string) => void;
  /** Update profile metadata (icon, description) */
  updateProfileMeta: (id: string, updates: { icon?: string; description?: string }) => void;
  /** Delete a profile (cannot delete default) */
  deleteProfile: (id: string) => void;
  /** Set the active profile ID */
  setActiveProfileId: (id: string | null) => void;
  /** Export a profile as JSON string */
  exportProfile: (id: string) => string | null;
  /** Import a profile from a JSON string, returns the new profile ID or null on error */
  importProfile: (json: string) => string | null;
  /** Reset to defaults (keeps only default profile) */
  resetToDefaults: () => void;
}

const generateProfileId = () => `profile-${Date.now()}-${randomBase36(7)}`;

const DEFAULT_PROFILE_ID = 'default';

/** The built-in default profile — values match the app defaults */
function createDefaultProfile(): WorkspaceProfile {
  return {
    id: DEFAULT_PROFILE_ID,
    name: 'profiles.defaultName',
    icon: 'monitor',
    description: 'profiles.defaultDesc',
    snapshot: {
      themePreset: 'odin-dim',
      density: 'normal',
      fontSize: 14,
      layoutMode: 'classic',
      globalSidebarOpen: true,
      tabBarVisible: true,
      showBreadcrumbs: true,
      statusBarVisible: true,
      menuBarVisible: true,
      activityBarVisible: true,
      activityBarItems: [],
      activityBarPosition: 'left',
      dashboardWidgets: [
        { id: 'quick-shortcuts', visible: true },
        { id: 'recent-activity', visible: true },
        { id: 'latest-notes', visible: true },
        { id: 'notifications', visible: true },
      ],
      dashboardShortcuts: [],
      bottomPanelVisible: false,
      bottomPanelAlignment: 'center',
      openTabs: [],
      activeTabId: null,
    },
    createdAt: Date.now(),
    updatedAt: Date.now(),
    isDefault: true,
  };
}

export const useProfilesStore = create<ProfilesState>()(
  persist(
    (set, get) => ({
      profiles: [createDefaultProfile()],
      activeProfileId: DEFAULT_PROFILE_ID,
      _lastModified: 0,

      createProfile: (name, icon, description, snapshot) => {
        const id = generateProfileId();
        const now = Date.now();
        const profile: WorkspaceProfile = {
          id,
          name,
          icon,
          description,
          snapshot,
          createdAt: now,
          updatedAt: now,
          isDefault: false,
        };
        // Also update the currently active profile's snapshot before switching away
        const currentId = get().activeProfileId;
        set((state) => ({
          profiles: state.profiles
            .map((p) => (p.id === currentId ? { ...p, snapshot, updatedAt: now } : p))
            .concat(profile),
          activeProfileId: id,
          _lastModified: Date.now(),
        }));
        return id;
      },

      updateProfileSnapshot: (id, snapshot) => {
        set((state) => ({
          profiles: state.profiles.map((p) =>
            p.id === id ? { ...p, snapshot, updatedAt: Date.now() } : p,
          ),
        }));
      },

      renameProfile: (id, name) => {
        set((state) => ({
          profiles: state.profiles.map((p) =>
            p.id === id ? { ...p, name, updatedAt: Date.now() } : p,
          ),
          _lastModified: Date.now(),
        }));
      },

      updateProfileMeta: (id, updates) => {
        set((state) => ({
          profiles: state.profiles.map((p) =>
            p.id === id ? { ...p, ...updates, updatedAt: Date.now() } : p,
          ),
          _lastModified: Date.now(),
        }));
      },

      deleteProfile: (id) => {
        const profile = get().profiles.find((p) => p.id === id);
        if (!profile || profile.isDefault) return;
        set((state) => ({
          profiles: state.profiles.filter((p) => p.id !== id),
          activeProfileId:
            state.activeProfileId === id ? DEFAULT_PROFILE_ID : state.activeProfileId,
          _lastModified: Date.now(),
        }));
      },

      setActiveProfileId: (id) => {
        set({ activeProfileId: id });
      },

      exportProfile: (id) => {
        const profile = get().profiles.find((p) => p.id === id);
        if (!profile) return null;
        // Strip internal fields for export
        const exportData = {
          name: profile.name,
          icon: profile.icon,
          description: profile.description,
          snapshot: profile.snapshot,
          exportedAt: Date.now(),
          version: 1,
        };
        return JSON.stringify(exportData, null, 2);
      },

      importProfile: (json) => {
        try {
          const data = JSON.parse(json) as Partial<WorkspaceProfile>;
          // Validate minimum required fields (untrusted JSON — checks are intentional)
          if (!data.name || !data.snapshot) return null;
          if (typeof data.snapshot.themePreset !== 'string') return null;

          const id = generateProfileId();
          const now = Date.now();
          const profile: WorkspaceProfile = {
            id,
            name: data.name,
            icon: data.icon ?? 'sparkles',
            description: data.description ?? '',
            snapshot: data.snapshot,
            createdAt: now,
            updatedAt: now,
            isDefault: false,
          };
          set((state) => ({
            profiles: [...state.profiles, profile],
            _lastModified: Date.now(),
          }));
          return id;
        } catch {
          return null;
        }
      },

      resetToDefaults: () => {
        set({
          profiles: [createDefaultProfile()],
          activeProfileId: DEFAULT_PROFILE_ID,
          _lastModified: Date.now(),
        });
      },
    }),
    {
      name: LOCAL_STORAGE_KEYS.profiles,
      version: 3,
      // Build-phase, zero real users (AGENTS.local rewrite-over): no incremental
      // migration ladder — any persisted state below v3 is discarded and rehydrated
      // from defaults. Start a real, additive migrate() here once real users land.
      migrate: () => ({}),
      // AgDR-0050 Tier-1: validate the rehydrated blob on every load (catches
      // current-version corruption that migrate misses) and reset on mismatch.
      merge: validatedMerge<ProfilesState>(),
    },
  ),
);
