import { useTranslation } from 'react-i18next';
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
} from 'lucide-react';

import { Badge } from '@/components/modules/shared';
import { Button, Input, Label } from '@/components/ui';

// ─── TOTP code rules (single source of truth — a TOTP code is 6 digits once
//     whitespace is stripped; the input shows them grouped as "000 000") ───

/** Strip whitespace from a typed TOTP code (the input allows a "000 000" group). */
export function normalizeTotpCode(code: string): string {
  return code.replace(/\s/g, '');
}

/** A TOTP code is valid once it has exactly 6 digits (ignoring whitespace). */
export function isValidTotpCode(code: string): boolean {
  return normalizeTotpCode(code).length === 6;
}

// ─── MFA sub-views (extracted for file-size compliance — CONVENTIONS max-lines 400) ───

// ── Idle view ──────────────────────────────────────────────────────────────────

interface MfaIdleViewProps {
  readonly mfaEnabled: boolean;
  readonly isLoading: boolean;
  readonly onSetup: () => void;
  readonly onStartRegenerate: () => void;
  readonly onStartDisable: () => void;
}

export function MfaIdleView({
  mfaEnabled,
  isLoading,
  onSetup,
  onStartRegenerate,
  onStartDisable,
}: MfaIdleViewProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {mfaEnabled ? (
            <Badge variant="success" size="sm">
              <CheckCircle2 className="mr-1 h-3 w-3" />
              {t('profile.mfa.enabled')}
            </Badge>
          ) : (
            <Badge variant="secondary" size="sm">
              <ShieldOff className="mr-1 h-3 w-3" />
              {t('profile.mfa.disabled')}
            </Badge>
          )}
        </div>
      </div>

      {mfaEnabled ? (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">{t('profile.mfa.enabledDesc')}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onStartRegenerate}
              className="gap-1.5 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t('profile.mfa.regenerateCodes')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onStartDisable}
              className="gap-1.5 text-xs text-destructive hover:text-destructive"
            >
              <ShieldOff className="h-3.5 w-3.5" />
              {t('profile.mfa.disable')}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">{t('profile.mfa.disabledDesc')}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={onSetup}
            loading={isLoading}
            className="gap-1.5 text-xs"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            {t('profile.mfa.enable')}
          </Button>
        </div>
      )}
    </div>
  );
}

// ── Setup view ─────────────────────────────────────────────────────────────────

interface MfaSetupViewProps {
  readonly qrCodeUrl: string;
  readonly totpCode: string;
  readonly isLoading: boolean;
  readonly onTotpChange: (value: string) => void;
  readonly onEnable: () => void;
  readonly onCancel: () => void;
}

export function MfaSetupView({
  qrCodeUrl,
  totpCode,
  isLoading,
  onTotpChange,
  onEnable,
  onCancel,
}: MfaSetupViewProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{t('profile.mfa.setupDesc')}</p>

      {qrCodeUrl && (
        <div className="flex justify-center">
          <div className="rounded-lg border border-border/40 bg-white p-3">
            <img src={qrCodeUrl} alt="QR Code MFA" className="h-44 w-44" />
          </div>
        </div>
      )}

      <div className="space-y-1.5">
        <Label className="text-xs font-medium text-muted-foreground">
          {t('profile.mfa.enterCode')}
        </Label>
        <Input
          value={totpCode}
          onChange={(e) => onTotpChange(e.target.value)}
          placeholder="000 000"
          className="h-9 font-mono tracking-widest"
          maxLength={7}
          autoFocus
          onKeyDown={(e) => e.key === 'Enter' && !isLoading && onEnable()}
        />
      </div>

      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={onCancel}>
          {t('common.cancel')}
        </Button>
        <Button
          size="sm"
          onClick={onEnable}
          loading={isLoading}
          disabled={!isValidTotpCode(totpCode)}
          className="gap-1.5"
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          {t('profile.mfa.activate')}
        </Button>
      </div>
    </div>
  );
}

// ── Recovery codes view ────────────────────────────────────────────────────────

interface MfaCodesViewProps {
  readonly recoveryCodes: string[];
  readonly codesRevealed: boolean;
  readonly onToggleReveal: () => void;
  readonly onCopyAll: () => void;
  readonly onDone: () => void;
}

export function MfaCodesView({
  recoveryCodes,
  codesRevealed,
  onToggleReveal,
  onCopyAll,
  onDone,
}: MfaCodesViewProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-4">
      <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3">
        <div className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
          <p className="text-xs text-amber-700 dark:text-amber-400">
            {t('profile.mfa.codesWarning')}
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label className="text-xs font-medium text-muted-foreground">
            {t('profile.mfa.recoveryCodes')}
          </Label>
          <div className="flex items-center gap-1">
            <button
              type="button"
              className="p-1 text-muted-foreground transition-colors hover:text-foreground"
              onClick={onToggleReveal}
            >
              {codesRevealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              className="p-1 text-muted-foreground transition-colors hover:text-foreground"
              onClick={onCopyAll}
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5 rounded-md border border-border/40 bg-muted/30 p-3">
          {recoveryCodes.map((code) => (
            <code key={code} className="font-mono text-xs tracking-wider text-foreground/80">
              {codesRevealed ? code : '••••••••••••••••••••'}
            </code>
          ))}
        </div>
      </div>

      <Button size="sm" className="w-full" onClick={onDone}>
        {t('profile.mfa.codesSaved')}
      </Button>
    </div>
  );
}
