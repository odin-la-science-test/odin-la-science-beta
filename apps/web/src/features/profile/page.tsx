import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { Calendar, Camera, KeyRound, Mail, Shield, Smartphone, User } from 'lucide-react';

import { usersApi } from '@/api/endpoints/users';
import { getApiErrorDetail } from '@/api/errors';
import { type SectionItem, SectionsLayout } from '@/components/modules/layout';
import { Badge, FormSection } from '@/components/modules/shared';
import { SaveIndicator } from '@/components/modules/shared/inline-fields/save-indicator';
import { Avatar, AvatarFallback, AvatarImage, Input, Label } from '@/components/ui';
import { toast, useGuestGuard } from '@/hooks';
import type { SaveStatus } from '@/hooks/use-inline-auto-save';
import { cn } from '@/lib/utils';
import { getAvatarUrl, useAuthStore } from '@/stores/auth-store';

import { AvatarPicker } from './components/avatar-picker';
import { MfaSection } from './components/mfa-section';
import { SecuritySection } from './components/security-section';
import { SessionsSection } from './components/sessions-section';

// ═══════════════════════════════════════════════════════════════════════════
// PROFILE PAGE - User profile management
// ═══════════════════════════════════════════════════════════════════════════

export function ProfilePage() {
  const { t } = useTranslation();
  const { isGuest } = useGuestGuard();
  const user = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);

  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [email] = useState(user?.email ?? '');
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [isSavingAvatar, setIsSavingAvatar] = useState(false);
  const [nameStatus, setNameStatus] = useState<SaveStatus>('idle');

  if (isGuest) return <Navigate to="/" replace />;

  const getInitials = () => {
    if (!user) return 'U';
    return `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || 'U';
  };

  const getRoleLabel = () => {
    if (!user) return '';
    // AgDR-LOCAL-0001: canonical UserRole is GUEST / USER / SITE_ADMIN.
    const roleLabelMap: Record<string, string> = {
      GUEST: t('settings.roles.guest'),
      USER: t('settings.roles.user'),
      SITE_ADMIN: t('settings.roles.admin'),
    };
    return roleLabelMap[user.role] ?? user.role;
  };

  const handleAvatarSelect = async (avatarId: string | null) => {
    setIsSavingAvatar(true);
    try {
      await usersApi.updateAvatar(avatarId);
      updateUser({ avatarId });
      setShowAvatarPicker(false);
      toast({ title: t('profile.avatarChanged') });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t('profile.saveError'), variant: 'destructive' });
    } finally {
      setIsSavingAvatar(false);
    }
  };

  // Apply-direct (AgDR-0202): name fields save on blur, no Save button. Both
  // fields go in one PATCH so first+last stay consistent; revert on failure.
  const saveProfileName = async (next: { firstName: string; lastName: string }) => {
    if (next.firstName === (user?.firstName ?? '') && next.lastName === (user?.lastName ?? '')) {
      return;
    }
    setNameStatus('saving');
    try {
      const { data } = await usersApi.updateProfile(next);
      updateUser({ firstName: data.firstName, lastName: data.lastName });
      setNameStatus('saved');
      setTimeout(() => setNameStatus('idle'), 1500);
    } catch (err) {
      setNameStatus('error');
      setFirstName(user?.firstName ?? '');
      setLastName(user?.lastName ?? '');
      toast({ title: getApiErrorDetail(err) ?? t('profile.saveError'), variant: 'destructive' });
      setTimeout(() => setNameStatus('idle'), 1500);
    }
  };

  return (
    <SectionsLayout
      title={t('profile.title')}
      iconName="user"
      sections={
        [
          {
            id: 'identity',
            icon: User,
            labelKey: 'profile.identity',
            keywords: ['avatar', 'photo', 'nom', 'name'],
          },
          {
            id: 'personal-info',
            icon: Mail,
            labelKey: 'profile.personalInfo',
            keywords: ['email', 'prenom', 'nom', 'role'],
          },
          {
            id: 'security',
            icon: KeyRound,
            labelKey: 'profile.security',
            keywords: ['password', 'mot de passe', 'securite'],
          },
          {
            id: 'mfa',
            icon: Smartphone,
            labelKey: 'profile.mfa.title',
            keywords: ['mfa', '2fa', 'totp', 'authentification', 'deux facteurs', 'verification'],
          },
          {
            id: 'sessions',
            icon: Smartphone,
            labelKey: 'profile.sessions',
            keywords: ['session', 'device', 'appareil', 'connexion'],
          },
        ] satisfies SectionItem[]
      }
    >
      {(filteredSectionIds) => (
        <>
          {/* ─── Avatar & Identity ─── */}
          {filteredSectionIds.includes('identity') && (
            <FormSection id="identity" delay={0}>
              <div className="space-y-4">
                <div className="flex flex-col items-center gap-6 sm:flex-row">
                  <div className="group relative">
                    <Avatar className="h-24 w-24 text-2xl ring-2 ring-border ring-offset-2 ring-offset-background">
                      <AvatarImage src={getAvatarUrl(user?.avatarId)} />
                      <AvatarFallback className="text-xl font-semibold text-foreground">
                        {getInitials()}
                      </AvatarFallback>
                    </Avatar>
                    <button
                      className={cn(
                        'absolute inset-0 flex items-center justify-center rounded-full',
                        'cursor-pointer bg-black/50 opacity-0 transition-opacity group-hover:opacity-100',
                      )}
                      onClick={() => setShowAvatarPicker(!showAvatarPicker)}
                    >
                      <Camera className="h-5 w-5 text-white" strokeWidth={1.5} />
                    </button>
                  </div>
                  <div className="flex-1 text-center sm:text-left">
                    <h2 className="text-xl font-bold">
                      {user?.firstName} {user?.lastName}
                    </h2>
                    <p className="mt-0.5 text-sm text-muted-foreground">{user?.email}</p>
                    <div className="mt-2 flex items-center justify-center gap-2 sm:justify-start">
                      <Badge variant="outline" size="default">
                        <Shield className="mr-1.5 h-3 w-3" strokeWidth={1.5} />
                        {getRoleLabel()}
                      </Badge>
                    </div>
                  </div>
                </div>
                {showAvatarPicker && (
                  <AvatarPicker
                    currentAvatarId={user?.avatarId}
                    onSelect={(id) => void handleAvatarSelect(id)}
                    onClose={() => setShowAvatarPicker(false)}
                    isLoading={isSavingAvatar}
                  />
                )}
              </div>
            </FormSection>
          )}

          {/* ─── Personal Info ─── */}
          {filteredSectionIds.includes('personal-info') && (
            <FormSection
              id="personal-info"
              title={t('profile.personalInfo')}
              description={t('profile.personalInfoDesc')}
              delay={1}
            >
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      {t('profile.firstName')}
                      <SaveIndicator status={nameStatus} />
                    </Label>
                    <Input
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      onBlur={() => void saveProfileName({ firstName, lastName })}
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">
                      {t('profile.lastName')}
                    </Label>
                    <Input
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      onBlur={() => void saveProfileName({ firstName, lastName })}
                      className="h-9"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Mail className="h-3 w-3" />
                    {t('profile.email')}
                  </Label>
                  <Input value={email} disabled className="h-9" />
                  <p className="text-[10px] text-muted-foreground/60">{t('profile.emailHint')}</p>
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Calendar className="h-3 w-3" />
                    {t('profile.role')}
                  </Label>
                  <Input value={getRoleLabel()} disabled className="h-9" />
                </div>
              </div>
            </FormSection>
          )}

          {/* ─── Security ─── */}
          {filteredSectionIds.includes('security') && <SecuritySection />}

          {/* ─── MFA ─── */}
          {filteredSectionIds.includes('mfa') && <MfaSection />}

          {/* ─── Sessions ─── */}
          {filteredSectionIds.includes('sessions') && <SessionsSection />}
        </>
      )}
    </SectionsLayout>
  );
}
