import { z } from 'zod';

import type { ThemePresetId } from '@/lib/theme-presets';
import type { ShortcutConfig, WidgetConfig, WidgetSettings } from '@/stores/dashboard-store';
import type { KeybindingActionId, KeyCombo } from '@/stores/keybindings-store';
import type { WorkspaceProfile } from '@/stores/profiles-store';
import type { Density } from '@/stores/theme-store';

import api from '../http';

export interface SyncablePreferences {
  theme: {
    theme: string;
    themePreset: ThemePresetId;
    density: Density;
    fontSize: number;
  };
  language: {
    language: string;
  };
  keybindings: {
    bindings: { id: KeybindingActionId; userCombo: KeyCombo | null }[];
  };
  dashboard: {
    widgets: WidgetConfig[];
    customShortcuts: ShortcutConfig[];
    widgetSettings: WidgetSettings;
  };
  profiles: {
    profiles: WorkspaceProfile[];
    activeProfileId: string | null;
  };
  tour: {
    completedTours: string[];
    dismissedTips: string[];
  };
}

// Default values used as fallback when parsing server-side preferences.
// Needed to ensure robustness against data migrated from older formats
// (e.g. theme stored as a string instead of an object) — closes #302.
const THEME_DEFAULTS = {
  theme: 'system',
  themePreset: 'default',
  density: 'comfortable',
  fontSize: 16,
};
const LANGUAGE_DEFAULTS = { language: 'fr' };
const KEYBINDINGS_DEFAULTS: {
  bindings: {
    id: string;
    userCombo: { key: string; ctrlKey?: boolean; shiftKey?: boolean; altKey?: boolean } | null;
  }[];
} = {
  bindings: [],
};
const DASHBOARD_DEFAULTS: {
  widgets: Record<string, unknown>[];
  customShortcuts: Record<string, unknown>[];
  widgetSettings: Record<string, unknown>;
} = {
  widgets: [],
  customShortcuts: [],
  widgetSettings: {},
};
const PROFILES_DEFAULTS: {
  profiles: Record<string, unknown>[];
  activeProfileId: string | null;
} = {
  profiles: [],
  activeProfileId: null,
};

// Zod schema for runtime validation of server-provided preferences JSON.
// Each sub-object uses .catch() to fall back to default values when the
// server format is invalid (migration from an older format). This prevents a
// corrupted entry from blocking synchronisation entirely.
export const syncablePreferencesSchema = z.object({
  theme: z
    .object({
      theme: z.string(),
      themePreset: z.string(),
      density: z.string(),
      fontSize: z.number(),
    })
    .catch(THEME_DEFAULTS),
  language: z
    .object({
      language: z.string(),
    })
    .catch(LANGUAGE_DEFAULTS),
  keybindings: z
    .object({
      bindings: z.array(
        z.object({
          id: z.string(),
          userCombo: z
            .object({
              key: z.string(),
              ctrlKey: z.boolean().optional(),
              shiftKey: z.boolean().optional(),
              altKey: z.boolean().optional(),
            })
            .nullable(),
        }),
      ),
    })
    .catch(KEYBINDINGS_DEFAULTS),
  dashboard: z
    .object({
      widgets: z.array(z.record(z.string(), z.unknown())),
      customShortcuts: z.array(z.record(z.string(), z.unknown())),
      widgetSettings: z.record(z.string(), z.unknown()),
    })
    .catch(DASHBOARD_DEFAULTS),
  profiles: z
    .object({
      profiles: z.array(z.record(z.string(), z.unknown())),
      activeProfileId: z.string().nullable(),
    })
    .catch(PROFILES_DEFAULTS),
  tour: z
    .object({
      completedTours: z.array(z.string()),
      dismissedTips: z.array(z.string()),
    })
    .optional(),
});

export interface PreferencesPayload {
  preferencesJson: string;
  lastModified: string;
  version: number;
}

export const preferencesApi = {
  get: () => api.get<PreferencesPayload>('/users/me/preferences', { skipAuthRedirect: true }),
  update: (payload: PreferencesPayload) =>
    api.put<PreferencesPayload>('/users/me/preferences', payload, { skipAuthRedirect: true }),
};
