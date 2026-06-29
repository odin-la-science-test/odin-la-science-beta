import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Check, Globe, Moon, Settings, Sun, UserCircle } from 'lucide-react';

import { useProfileSwitch } from '@/components/common/command/use-profile-switch';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui';
import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useGuestGuard } from '@/hooks';
import { cn } from '@/lib/utils';
import {
  getLanguageLabel,
  getProfileDisplayName,
  LANGUAGES,
  useLanguageStore,
  useProfilesStore,
  useThemeStore,
  useWorkspaceStore,
} from '@/stores';

// ═══════════════════════════════════════════════════════════════════════════
// MANAGE MENU (AgDR-LOCAL-0031) — the app-config affordance of the utility
// cluster, the VS Code "Manage" gear: Settings · Workspace Profiles · Theme ·
// Language. Kept SEPARATE from the identity avatar menu (Account) — settings has
// exactly one home here, never duplicated in the avatar (the de-overload).
// ═══════════════════════════════════════════════════════════════════════════

export function ManageMenu() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useThemeStore();
  const { language, changeLanguage } = useLanguageStore();
  const { canWrite } = useGuestGuard();
  const { profiles, activeProfileId } = useProfilesStore();
  const layoutMode = useWorkspaceStore((s) => s.layoutMode);

  const activeProfile = profiles.find((p) => p.id === activeProfileId);
  const activeProfileName = activeProfile ? getProfileDisplayName(activeProfile, t) : null;

  // AgDR-LOCAL-0005 (#351): a profile whose snapshot changes the shell mode must
  // confirm first, never swap silently. Shared with the command palette + the
  // settings profiles section via useProfileSwitch.
  const { requestSwitch, confirmDialog } = useProfileSwitch(layoutMode);

  const btnClass = cn(
    'inline-flex h-6 w-6 items-center justify-center rounded-sm transition-colors',
    'text-foreground/70 hover:bg-muted/40 hover:text-foreground',
  );

  return (
    <>
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <button className={btnClass} aria-label={t('settings.title')}>
                <Settings className="h-3.5 w-3.5" />
              </button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs">
            {t('settings.title')}
          </TooltipContent>
        </Tooltip>

        <DropdownMenuContent align="end" className="w-60">
          {/* Settings */}
          <DropdownMenuItem onClick={() => void navigate('/settings')} className="cursor-pointer">
            <Settings className="mr-2 h-4 w-4 text-muted-foreground" />
            {t('settings.title')}
          </DropdownMenuItem>

          {/* Workspace Profiles (hidden for guests) */}
          {canWrite && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuLabel className="flex items-center justify-between py-1.5 text-xs font-normal text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <UserCircle className="h-3 w-3" />
                  {t('profiles.title')}
                </span>
                {activeProfileName && (
                  <span className="max-w-[80px] truncate text-[10px] font-medium text-primary">
                    {activeProfileName}
                  </span>
                )}
              </DropdownMenuLabel>
              {profiles.map((profile) => {
                const isActive = activeProfileId === profile.id;
                const displayName = getProfileDisplayName(profile, t);
                return (
                  <DropdownMenuItem
                    key={profile.id}
                    onClick={() => requestSwitch(profile.id)}
                    className="cursor-pointer gap-2"
                  >
                    <span className="shrink-0 text-muted-foreground">
                      <DynamicIcon name={profile.icon} className="h-3.5 w-3.5" />
                    </span>
                    <span className="flex-1 truncate">{displayName}</span>
                    {isActive && <Check className="h-3.5 w-3.5 shrink-0 text-primary" />}
                  </DropdownMenuItem>
                );
              })}
            </>
          )}

          {/* Theme */}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={toggleTheme} className="cursor-pointer">
            {theme === 'light' ? (
              <Moon className="mr-2 h-4 w-4 text-muted-foreground" />
            ) : (
              <Sun className="mr-2 h-4 w-4 text-muted-foreground" />
            )}
            {theme === 'light' ? t('settings.darkMode') : t('settings.lightMode')}
          </DropdownMenuItem>

          {/* Language */}
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="flex items-center text-xs font-normal text-muted-foreground">
            <Globe className="mr-2 h-3 w-3" />
            {t('settings.language')}
          </DropdownMenuLabel>
          {LANGUAGES.map((lang) => (
            <DropdownMenuItem
              key={lang.code}
              onClick={() => changeLanguage(lang.code)}
              className="cursor-pointer"
            >
              <span className="mr-2">{lang.flag}</span>
              {getLanguageLabel(lang.code, t)}
              {language === lang.code && <Check className="ml-auto h-4 w-4 text-primary" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {confirmDialog}
    </>
  );
}
