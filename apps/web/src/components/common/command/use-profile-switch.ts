import { createElement, type ReactElement, useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';

// Direct module paths, not the @/hooks or @/stores barrels: this hook is pulled
// into command-palette, and those barrels re-export modules that import it back,
// closing an import cycle (no-circular, AgDR-0023).
import { toast } from '@/hooks/use-toast';
import { getProfileDisplayName, type WorkspaceProfile } from '@/stores/profiles-store';
import { useProfilesStore } from '@/stores/profiles-store';
import { applySnapshot } from '@/stores/profiles-utils';
import type { LayoutMode } from '@/stores/workspace-store';

import { ProfileSwitchConfirmDialog } from './profile-switch-confirm-dialog';

// ═══════════════════════════════════════════════════════════════════════════
// AgDR-LOCAL-0005 — owns the whole profile-switch flow for EVERY entry point
// (command palette, the top-bar manage menu, the settings profiles section).
// Switching a profile must NOT silently swap the shell mode (layoutMode, e.g.
// classic↔ide): when a profile's snapshot would change the shell mode we surface
// a confirmation first; same-mode switches apply directly (unchanged UX). The
// optional `onAfterActivate` lets each caller close its own surface (palette /
// menu) once the switch lands. Issues #305 / #351.
// ═══════════════════════════════════════════════════════════════════════════

export interface UseProfileSwitchResult {
  /** Request a switch by profile id — confirms if the mode differs, else applies directly. */
  requestSwitch: (profileId: string) => void;
  /** The rendered confirmation dialog (or null when nothing is pending). */
  confirmDialog: ReactElement | null;
}

export function useProfileSwitch(
  currentMode: LayoutMode,
  onAfterActivate?: () => void,
): UseProfileSwitchResult {
  const { t } = useTranslation();
  const { profiles, setActiveProfileId } = useProfilesStore();
  const [pendingProfile, setPendingProfile] = useState<WorkspaceProfile | null>(null);

  // Actually apply a profile: snapshot → active id → toast → optional after-hook
  // (the caller closes the palette / menu the switch was triggered from).
  const activateProfile = useCallback(
    (profile: WorkspaceProfile) => {
      applySnapshot(profile.snapshot);
      setActiveProfileId(profile.id);
      const name = getProfileDisplayName(profile, t);
      toast({ title: t('profiles.activated', { name }) });
      onAfterActivate?.();
    },
    [setActiveProfileId, onAfterActivate, t],
  );

  // Handle profile switch — gate on a shell-mode change.
  const requestSwitch = useCallback(
    (profileId: string) => {
      const profile = profiles.find((p) => p.id === profileId);
      if (!profile) return;
      // Shell mode would change → confirm before applying.
      if (profile.snapshot.layoutMode && profile.snapshot.layoutMode !== currentMode) {
        setPendingProfile(profile);
        return;
      }
      activateProfile(profile);
    },
    [profiles, currentMode, activateProfile],
  );

  const handleConfirm = useCallback(() => {
    if (pendingProfile) activateProfile(pendingProfile);
    setPendingProfile(null);
  }, [pendingProfile, activateProfile]);

  const handleCancel = useCallback(() => setPendingProfile(null), []);

  const confirmDialog = createElement(ProfileSwitchConfirmDialog, {
    pending: pendingProfile,
    currentMode,
    onConfirm: handleConfirm,
    onCancel: handleCancel,
  });

  return { requestSwitch, confirmDialog };
}
