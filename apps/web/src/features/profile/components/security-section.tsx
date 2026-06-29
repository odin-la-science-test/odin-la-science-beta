import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, KeyRound } from 'lucide-react';

import { usersApi } from '@/api/endpoints/users';
import { getApiErrorDetail, isApiError } from '@/api/errors';
import { FormSection } from '@/components/modules/shared';
import { Button, Input, Label } from '@/components/ui';
import { toast } from '@/hooks';

// ─── Security Section (password change) ───

export function SecuritySection() {
  const { t } = useTranslation();
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast({ title: t('profile.passwordRequired'), variant: 'destructive' });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: t('profile.passwordMismatch'), variant: 'destructive' });
      return;
    }
    if (newPassword.length < 8) {
      toast({ title: t('auth.passwordMin'), variant: 'destructive' });
      return;
    }
    if (!/[A-Z]/.test(newPassword)) {
      toast({ title: t('auth.passwordUppercase'), variant: 'destructive' });
      return;
    }
    if (!/\d/.test(newPassword)) {
      toast({ title: t('auth.passwordNumber'), variant: 'destructive' });
      return;
    }
    if (!/[^A-Za-z0-9]/.test(newPassword)) {
      toast({ title: t('auth.passwordSpecial'), variant: 'destructive' });
      return;
    }
    setIsChangingPassword(true);
    try {
      await usersApi.changePassword(currentPassword, newPassword);
      toast({ title: t('profile.passwordChanged') });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswordSection(false);
    } catch (err: unknown) {
      if (isApiError(err) && err.type === 'UNAUTHORIZED') {
        toast({ title: t('profile.passwordIncorrect'), variant: 'destructive' });
      } else {
        toast({ title: getApiErrorDetail(err) ?? t('profile.saveError'), variant: 'destructive' });
      }
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <FormSection
      id="security"
      title={t('profile.security')}
      description={t('profile.securityDesc')}
      icon={KeyRound}
      delay={2}
      headerAction={
        !showPasswordSection ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowPasswordSection(true)}
            className="text-xs"
          >
            {t('profile.changePassword')}
          </Button>
        ) : undefined
      }
    >
      {showPasswordSection ? (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">
              {t('profile.currentPassword')}
            </Label>
            <div className="relative">
              <Input
                type={showCurrentPw ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="h-9 pr-9"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPw(!showCurrentPw)}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
              >
                {showCurrentPw ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                {t('profile.newPassword')}
              </Label>
              <div className="relative">
                <Input
                  type={showNewPw ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="h-9 pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw(!showNewPw)}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                >
                  {showNewPw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                {t('profile.confirmPassword')}
              </Label>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="h-9"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setShowPasswordSection(false);
                setCurrentPassword('');
                setNewPassword('');
                setConfirmPassword('');
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button
              size="sm"
              onClick={() => void handleChangePassword()}
              disabled={!currentPassword || !newPassword || !confirmPassword || isChangingPassword}
              loading={isChangingPassword}
              className="gap-1.5"
            >
              <KeyRound className="h-3.5 w-3.5" />
              {t('profile.changePassword')}
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{t('profile.passwordHint')}</p>
      )}
    </FormSection>
  );
}
