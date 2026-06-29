import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, RefreshCw, ShieldOff, Smartphone } from 'lucide-react';

import { mfaApi } from '@/api/endpoints/mfa';
import { getApiErrorDetail, isApiError } from '@/api/errors';
import { FormSection } from '@/components/modules/shared';
import { Button, Input, Label } from '@/components/ui';
import { toast } from '@/hooks';
import { clipboard } from '@/lib/clipboard';
import { useAuthStore } from '@/stores/auth-store';

import {
  isValidTotpCode,
  MfaCodesView,
  MfaIdleView,
  MfaSetupView,
  normalizeTotpCode,
} from './mfa-section-views';

// ─── MFA Section (TOTP setup, enable, disable, recovery codes) ───

type MfaView = 'idle' | 'setup' | 'codes' | 'regenerate' | 'disable';

export function MfaSection() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);
  const mfaEnabled = user?.mfaEnabled ?? false;

  const [view, setView] = useState<MfaView>('idle');
  const [isLoading, setIsLoading] = useState(false);

  // Setup state
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [totpCode, setTotpCode] = useState('');

  // Recovery codes display
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [codesRevealed, setCodesRevealed] = useState(false);
  const [remainingCodes, setRemainingCodes] = useState<number | null>(null);

  // Regenerate / disable
  const [confirmCode, setConfirmCode] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const resetState = () => {
    setView('idle');
    setQrCodeUrl('');
    setTotpCode('');
    setRecoveryCodes([]);
    setCodesRevealed(false);
    setConfirmCode('');
    setCurrentPassword('');
  };

  const handleSetup = async () => {
    setIsLoading(true);
    try {
      const { data } = await mfaApi.setup();
      setQrCodeUrl(data.qrCodeUrl);
      setView('setup');
    } catch (err) {
      toast({
        title: getApiErrorDetail(err) ?? t('profile.mfa.setupError'),
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEnable = async () => {
    const code = normalizeTotpCode(totpCode);
    if (code.length !== 6) return;
    setIsLoading(true);
    try {
      const { data } = await mfaApi.enable(code);
      setRecoveryCodes(data.recoveryCodes);
      setCodesRevealed(true);
      updateUser({ mfaEnabled: true });
      // #230 — Clear the TOTP secret and QR code from state as soon as activation is confirmed
      setQrCodeUrl('');
      setTotpCode('');
      setView('codes');
    } catch (err) {
      if (isApiError(err) && err.status === 400) {
        toast({ title: t('profile.mfa.invalidCode'), variant: 'destructive' });
      } else {
        toast({
          title: getApiErrorDetail(err) ?? t('profile.mfa.enableError'),
          variant: 'destructive',
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleLoadRemainingCodes = async () => {
    try {
      const { data } = await mfaApi.getRecoveryCodes();
      setRemainingCodes(data.remaining);
    } catch {
      // Non-bloquant
    }
  };

  const handleRegenerate = async () => {
    const code = normalizeTotpCode(confirmCode);
    if (code.length !== 6) return;
    setIsLoading(true);
    try {
      const { data } = await mfaApi.regenerateCodes(code);
      setRecoveryCodes(data.recoveryCodes);
      setCodesRevealed(true);
      setConfirmCode('');
      setView('codes');
      toast({ title: t('profile.mfa.codesRegenerated') });
    } catch (err) {
      if (isApiError(err) && err.status === 400) {
        toast({ title: t('profile.mfa.invalidCode'), variant: 'destructive' });
      } else {
        toast({
          title: getApiErrorDetail(err) ?? t('profile.mfa.regenerateError'),
          variant: 'destructive',
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleDisable = async () => {
    const code = normalizeTotpCode(confirmCode);
    if (code.length !== 6 || !currentPassword) return;
    setIsLoading(true);
    try {
      await mfaApi.disable(currentPassword, code);
      updateUser({ mfaEnabled: false });
      toast({ title: t('profile.mfa.disabledSuccess') });
      resetState();
    } catch (err) {
      if (isApiError(err) && err.status === 401) {
        toast({ title: t('profile.mfa.invalidPasswordOrCode'), variant: 'destructive' });
      } else {
        toast({
          title: getApiErrorDetail(err) ?? t('profile.mfa.disableError'),
          variant: 'destructive',
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const copyAllCodes = () => {
    void clipboard.copy(recoveryCodes.join('\n'));
    toast({ title: t('profile.mfa.codesCopied') });
  };

  // ─── Regenerate view ──────────────────────────────────────────────────────

  const renderRegenerate = () => (
    <div className="space-y-4">
      {remainingCodes !== null && (
        <p className="text-sm text-muted-foreground">
          {t('profile.mfa.remainingCodes', { count: remainingCodes })}
        </p>
      )}
      <p className="text-sm text-muted-foreground">{t('profile.mfa.regenerateDesc')}</p>

      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          {t('profile.mfa.enterCode')}
        </Label>
        <Input
          value={confirmCode}
          onChange={(e) => setConfirmCode(e.target.value)}
          placeholder="000 000"
          className="h-9 font-mono tracking-widest"
          maxLength={7}
          autoFocus
        />
      </div>

      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={resetState}>
          {t('common.cancel')}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => void handleRegenerate()}
          loading={isLoading}
          disabled={!isValidTotpCode(confirmCode)}
          className="gap-1.5"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {t('profile.mfa.regenerateCodes')}
        </Button>
      </div>
    </div>
  );

  // ─── Disable view ─────────────────────────────────────────────────────────

  const renderDisable = () => (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{t('profile.mfa.disableDesc')}</p>

      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          {t('profile.currentPassword')}
        </Label>
        <div className="relative">
          <Input
            type={showPassword ? 'text' : 'password'}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="h-9 pr-9"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
          >
            {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          {t('profile.mfa.enterCode')}
        </Label>
        <Input
          value={confirmCode}
          onChange={(e) => setConfirmCode(e.target.value)}
          placeholder="000 000"
          className="h-9 font-mono tracking-widest"
          maxLength={7}
        />
      </div>

      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={resetState}>
          {t('common.cancel')}
        </Button>
        <Button
          size="sm"
          variant="destructive"
          onClick={() => void handleDisable()}
          loading={isLoading}
          disabled={!isValidTotpCode(confirmCode) || !currentPassword}
          className="gap-1.5"
        >
          <ShieldOff className="h-3.5 w-3.5" />
          {t('profile.mfa.disable')}
        </Button>
      </div>
    </div>
  );

  return (
    <FormSection
      id="mfa"
      title={t('profile.mfa.title')}
      description={t('profile.mfa.sectionDesc')}
      icon={Smartphone}
      delay={3}
    >
      {view === 'idle' && (
        <MfaIdleView
          mfaEnabled={mfaEnabled}
          isLoading={isLoading}
          onSetup={() => void handleSetup()}
          onStartRegenerate={() => {
            setView('regenerate');
            void handleLoadRemainingCodes();
          }}
          onStartDisable={() => setView('disable')}
        />
      )}
      {view === 'setup' && (
        <MfaSetupView
          qrCodeUrl={qrCodeUrl}
          totpCode={totpCode}
          isLoading={isLoading}
          onTotpChange={setTotpCode}
          onEnable={() => void handleEnable()}
          onCancel={resetState}
        />
      )}
      {view === 'codes' && (
        <MfaCodesView
          recoveryCodes={recoveryCodes}
          codesRevealed={codesRevealed}
          onToggleReveal={() => setCodesRevealed((v) => !v)}
          onCopyAll={copyAllCodes}
          onDone={resetState}
        />
      )}
      {view === 'regenerate' && renderRegenerate()}
      {view === 'disable' && renderDisable()}
    </FormSection>
  );
}
