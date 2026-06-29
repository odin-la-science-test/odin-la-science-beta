import { useTranslation } from 'react-i18next';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui';
import { getProfileDisplayName, type WorkspaceProfile } from '@/stores/profiles-store';
import type { LayoutMode } from '@/stores/workspace-store';

// ═══════════════════════════════════════════════════════════════════════════
// AgDR-LOCAL-0005 — confirm before swapping the shell mode (classic↔ide).
// Switching a profile must NOT silently swap the shell mode (layoutMode); when a
// profile's snapshot would change the mode we surface this confirmation first.
// Issues #305 / #351.
// ═══════════════════════════════════════════════════════════════════════════

export interface ProfileSwitchConfirmDialogProps {
  pending: WorkspaceProfile | null;
  currentMode: LayoutMode;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ProfileSwitchConfirmDialog({
  pending,
  currentMode,
  onConfirm,
  onCancel,
}: Readonly<ProfileSwitchConfirmDialogProps>) {
  const { t } = useTranslation();

  const modeLabel = (mode: LayoutMode) =>
    mode === 'ide' ? t('profiles.modeIde') : t('profiles.modeClassic');

  function profileName(profile: WorkspaceProfile | null): string {
    return profile ? getProfileDisplayName(profile, t) : '';
  }

  return (
    <AlertDialog
      open={!!pending}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('profiles.switchModeTitle')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('profiles.switchModeDesc', {
              name: profileName(pending),
              from: modeLabel(currentMode),
              to: modeLabel(pending?.snapshot.layoutMode ?? currentMode),
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('profiles.cancel')}</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>
            {t('profiles.switchModeConfirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
