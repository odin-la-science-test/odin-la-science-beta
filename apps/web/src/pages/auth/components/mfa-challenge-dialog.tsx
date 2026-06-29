import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyRound, ShieldCheck } from 'lucide-react';

import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from '@/components/ui';

interface MfaChallengeDialogProps {
  isPending: boolean;
  onSubmitCode: (mfaCode: string) => void;
  onSubmitRecoveryCode: (recoveryCode: string) => void;
  onCancel: () => void;
  error?: string | null;
}

export function MfaChallengeDialog({
  isPending,
  onSubmitCode,
  onSubmitRecoveryCode,
  onCancel,
  error,
}: Readonly<MfaChallengeDialogProps>) {
  const { t } = useTranslation();
  const [mode, setMode] = useState<'totp' | 'recovery'>('totp');
  const [code, setCode] = useState('');
  const titleId = useId();
  const codeInputId = useId();

  // a11y: Escape closes the challenge (mirrors the Cancel control).
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [onCancel]);

  const handleSubmit = () => {
    if (mode === 'totp') {
      onSubmitCode(code.replace(/\s/g, ''));
    } else {
      onSubmitRecoveryCode(code.replace(/\s/g, ''));
    }
  };

  // Recovery code = 8-byte hex = 16 chars (AgDR-0185); TOTP = 6 digits.
  const isValid =
    mode === 'totp' ? code.replace(/\s/g, '').length === 6 : code.replace(/\s/g, '').length === 16;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-center justify-center scrim-heavy"
    >
      <Card className="w-full max-w-sm shadow-xl">
        <CardHeader className="pb-3 text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <ShieldCheck className="h-6 w-6 text-primary" strokeWidth={1.5} />
          </div>
          <CardTitle id={titleId} className="text-lg">
            {t('auth.mfa.title')}
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            {mode === 'totp' ? t('auth.mfa.totpDesc') : t('auth.mfa.recoveryDesc')}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-center text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="space-y-1.5">
            <Label htmlFor={codeInputId} className="text-xs font-medium text-muted-foreground">
              {mode === 'totp' ? t('auth.mfa.codeLabel') : t('auth.mfa.recoveryCodeLabel')}
            </Label>
            <Input
              id={codeInputId}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={mode === 'totp' ? '000 000' : t('auth.mfa.recoveryCodePlaceholder')}
              className="h-10 text-center font-mono text-lg tracking-widest"
              maxLength={mode === 'totp' ? 7 : 16}
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && isValid && !isPending && handleSubmit()}
            />
          </div>

          <Button
            className="w-full"
            onClick={() => void handleSubmit()}
            disabled={!isValid || isPending}
            loading={isPending}
          >
            <KeyRound className="mr-1.5 h-4 w-4" />
            {t('auth.mfa.verify')}
          </Button>

          <div className="flex items-center justify-between">
            <button
              type="button"
              className="text-xs text-muted-foreground transition-colors hover:text-foreground"
              onClick={() => {
                setCode('');
                setMode(mode === 'totp' ? 'recovery' : 'totp');
              }}
            >
              {mode === 'totp' ? t('auth.mfa.useRecovery') : t('auth.mfa.useTotp')}
            </button>
            <button
              type="button"
              className="text-xs text-muted-foreground transition-colors hover:text-foreground"
              onClick={onCancel}
            >
              {t('common.cancel')}
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
