import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, RotateCcw, Upload, UserCircle } from 'lucide-react';

import { useProfileSwitch } from '@/components/common/command/use-profile-switch';
import { FormSection } from '@/components/modules/shared';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Textarea,
} from '@/components/ui';
import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { toast } from '@/hooks';
import { clipboard } from '@/lib/clipboard';
import { cn } from '@/lib/utils';
import {
  captureSnapshot,
  PROFILE_ICONS,
  type ProfileIconId,
  useProfilesStore,
  useWorkspaceStore,
} from '@/stores';

import { ProfileCard } from './profile-card';

// ─── Profiles Section ───

export function ProfilesSection() {
  const { t } = useTranslation();
  const {
    profiles,
    activeProfileId,
    createProfile,
    deleteProfile,
    exportProfile,
    importProfile,
    resetToDefaults: resetProfiles,
  } = useProfilesStore();
  const layoutMode = useWorkspaceStore((s) => s.layoutMode);

  // AgDR-LOCAL-0005 (#351): activating a profile that changes the shell mode must
  // confirm first (shared flow with the command palette + the manage menu).
  const { requestSwitch, confirmDialog } = useProfileSwitch(layoutMode);

  // ─── Profile UI state ───
  const [showCreateProfile, setShowCreateProfile] = useState(false);
  const [showImportProfile, setShowImportProfile] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [newProfileDesc, setNewProfileDesc] = useState('');
  const [newProfileIcon, setNewProfileIcon] = useState<ProfileIconId>('microscope');
  const [importJson, setImportJson] = useState('');

  /** Handle creating a new profile */
  const handleCreateProfile = useCallback(() => {
    if (!newProfileName.trim()) return;
    const snapshot = captureSnapshot();
    createProfile(newProfileName.trim(), newProfileIcon, newProfileDesc.trim(), snapshot);
    toast({ title: t('profiles.created') });
    setShowCreateProfile(false);
    setNewProfileName('');
    setNewProfileDesc('');
    setNewProfileIcon('microscope');
  }, [newProfileName, newProfileIcon, newProfileDesc, createProfile, t]);

  /** Handle export */
  const handleExportProfile = useCallback(
    async (id: string) => {
      const json = exportProfile(id);
      if (json) {
        const ok = await clipboard.copy(json);
        toast({ title: ok ? t('profiles.exported') : t('profiles.exportError') });
      }
    },
    [exportProfile, t],
  );

  /** Handle import */
  const handleImportProfile = useCallback(() => {
    if (!importJson.trim()) return;
    const id = importProfile(importJson.trim());
    if (id) {
      toast({ title: t('profiles.imported') });
      setShowImportProfile(false);
      setImportJson('');
    } else {
      toast({ title: t('profiles.importError') });
    }
  }, [importJson, importProfile, t]);

  return (
    <>
      <FormSection
        id="profiles"
        title={t('settingsPage.profiles')}
        description={t('settingsPage.profilesDesc')}
        icon={UserCircle}
        delay={8}
      >
        <div className="space-y-4">
          {/* Active profile indicator + action buttons */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">
                {t('settingsPage.profilesCount', {
                  count: profiles.filter((p) => !p.isDefault).length,
                })}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => {
                  setShowCreateProfile(false);
                  setShowImportProfile(true);
                }}
                className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
              >
                <Upload className="h-3 w-3" />
                {t('profiles.import')}
              </button>
              <button
                onClick={() => {
                  setShowImportProfile(false);
                  setShowCreateProfile(true);
                }}
                className="flex items-center gap-1.5 rounded-md bg-foreground/10 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-foreground/15"
              >
                <Plus className="h-3 w-3" />
                {t('profiles.create')}
              </button>
            </div>
          </div>

          {/* Create profile form — governed Modal (AgDR-0229/LOCAL-0035: focused transient task → Modal/Sheet) */}
          <Dialog open={showCreateProfile} onOpenChange={setShowCreateProfile}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{t('profiles.createTitle')}</DialogTitle>
                <DialogDescription>{t('profiles.createDesc')}</DialogDescription>
              </DialogHeader>

              {/* Name input */}
              <Input
                type="text"
                value={newProfileName}
                onChange={(e) => setNewProfileName(e.target.value)}
                placeholder={t('profiles.namePlaceholder')}
                autoFocus
              />

              {/* Description input */}
              <Input
                type="text"
                value={newProfileDesc}
                onChange={(e) => setNewProfileDesc(e.target.value)}
                placeholder={t('profiles.descriptionPlaceholder')}
              />

              {/* Icon picker */}
              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground">{t('profiles.chooseIcon')}</label>
                <div className="flex flex-wrap gap-1.5">
                  {PROFILE_ICONS.map((iconId) => (
                    <button
                      key={iconId}
                      type="button"
                      onClick={() => setNewProfileIcon(iconId)}
                      aria-label={t('profiles.selectIcon', { icon: iconId })}
                      aria-pressed={newProfileIcon === iconId}
                      className={cn(
                        'rounded-lg border p-2 transition-all',
                        newProfileIcon === iconId
                          ? 'system-border system-bg-subtle ring-1 system-ring'
                          : 'border-border/30 hover:border-border/50 hover:bg-muted/30',
                      )}
                    >
                      <DynamicIcon name={iconId} className="h-4 w-4" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <DialogFooter>
                <button
                  onClick={() => setShowCreateProfile(false)}
                  className="rounded-md px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
                >
                  {t('profiles.cancel')}
                </button>
                <button
                  onClick={handleCreateProfile}
                  disabled={!newProfileName.trim()}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                    newProfileName.trim()
                      ? 'bg-foreground/10 text-foreground hover:bg-foreground/15'
                      : 'cursor-not-allowed bg-muted text-muted-foreground opacity-40',
                  )}
                >
                  {t('profiles.create')}
                </button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Import profile form — governed Modal (AgDR-0229/LOCAL-0035: focused transient task → Modal/Sheet) */}
          <Dialog
            open={showImportProfile}
            onOpenChange={(open) => {
              setShowImportProfile(open);
              if (!open) setImportJson('');
            }}
          >
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{t('profiles.importTitle')}</DialogTitle>
                <DialogDescription>{t('profiles.importDesc')}</DialogDescription>
              </DialogHeader>
              <Textarea
                value={importJson}
                onChange={(e) => setImportJson(e.target.value)}
                placeholder={t('profiles.importPlaceholder')}
                rows={5}
                spellCheck={false}
                className="resize-none font-mono text-xs"
              />
              <DialogFooter>
                <button
                  onClick={() => {
                    setShowImportProfile(false);
                    setImportJson('');
                  }}
                  className="rounded-md px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
                >
                  {t('profiles.cancel')}
                </button>
                <button
                  onClick={handleImportProfile}
                  disabled={!importJson.trim()}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                    importJson.trim()
                      ? 'bg-foreground/10 text-foreground hover:bg-foreground/15'
                      : 'cursor-not-allowed bg-muted text-muted-foreground opacity-40',
                  )}
                >
                  {t('profiles.import')}
                </button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Profiles list */}
          <div className="space-y-2">
            {profiles.map((profile) => (
              <ProfileCard
                key={profile.id}
                profile={profile}
                isActive={activeProfileId === profile.id}
                onActivate={() => requestSwitch(profile.id)}
                onExport={() => void handleExportProfile(profile.id)}
                onDelete={() => {
                  deleteProfile(profile.id);
                  toast({ title: t('profiles.deleted') });
                }}
              />
            ))}
          </div>

          {/* Reset all profiles */}
          {profiles.filter((p) => !p.isDefault).length > 0 && (
            <div className="flex justify-end pt-2">
              <button
                onClick={() => {
                  resetProfiles();
                  toast({ title: t('profiles.resetDone') });
                }}
                className="flex items-center gap-1.5 rounded-md border border-border/40 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
              >
                <RotateCcw className="h-3 w-3" />
                {t('profiles.resetAll')}
              </button>
            </div>
          )}
        </div>
      </FormSection>
      {confirmDialog}
    </>
  );
}
