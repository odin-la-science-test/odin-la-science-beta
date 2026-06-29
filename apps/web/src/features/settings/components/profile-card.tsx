import { useTranslation } from 'react-i18next';
import { Check, Copy, Palette, Trash2 } from 'lucide-react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { cn } from '@/lib/utils';
import { getProfileDisplayName, type WorkspaceProfile } from '@/stores/profiles-store';

// ─── Profile Card ───

export interface ProfileCardProps {
  profile: WorkspaceProfile;
  isActive: boolean;
  onActivate: () => void;
  onExport: () => void;
  onDelete: () => void;
}

export function ProfileCard({
  profile,
  isActive,
  onActivate,
  onExport,
  onDelete,
}: Readonly<ProfileCardProps>) {
  const { t } = useTranslation();

  const displayName = getProfileDisplayName(profile, t);
  const displayDesc = profile.isDefault ? t(profile.description) : profile.description;

  // Summary of what the profile includes
  const presetLabel = profile.snapshot.themePreset;

  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-lg border p-3 transition-all',
        isActive
          ? 'border-primary/25 bg-primary/5'
          : 'border-border/40 bg-card hover:border-border/60',
      )}
    >
      {/* Icon */}
      <div className={cn('shrink-0 rounded-lg p-2', isActive ? 'bg-primary/10' : 'bg-muted/30')}>
        <DynamicIcon name={profile.icon} className="h-4 w-4" />
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium">{displayName}</span>
          {isActive && (
            <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-primary">
              {t('profiles.active')}
            </span>
          )}
        </div>
        {displayDesc && (
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{displayDesc}</p>
        )}

        {/* Snapshot info */}
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 text-[10px] text-muted-foreground/60">
            <Palette className="h-2.5 w-2.5" />
            {presetLabel}
          </span>
          <span className="text-[10px] text-muted-foreground/40">•</span>
          <span className="text-[10px] text-muted-foreground/60">{profile.snapshot.density}</span>
          <span className="text-[10px] text-muted-foreground/40">•</span>
          <span className="text-[10px] text-muted-foreground/60">
            {profile.snapshot.fontSize}
            {'px'}
          </span>
          {(profile.snapshot.openTabs?.length ?? 0) > 0 && (
            <>
              <span className="text-[10px] text-muted-foreground/40">•</span>
              <span className="text-[10px] text-muted-foreground/60">
                {t('tabs.titleCount', { count: profile.snapshot.openTabs.length })}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex shrink-0 items-center gap-1">
        {!isActive && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onActivate}
                aria-label={t('profiles.activate')}
                className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent>{t('profiles.activate')}</TooltipContent>
          </Tooltip>
        )}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={onExport}
              aria-label={t('profiles.export')}
              className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent>{t('profiles.export')}</TooltipContent>
        </Tooltip>
        {!profile.isDefault && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onDelete}
                aria-label={t('profiles.delete')}
                className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent>{t('profiles.delete')}</TooltipContent>
          </Tooltip>
        )}
      </div>
    </div>
  );
}
