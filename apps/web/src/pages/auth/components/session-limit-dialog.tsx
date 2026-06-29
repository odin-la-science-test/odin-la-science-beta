import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Loader2, LogOut, ShieldAlert, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { authApi, type SessionDTO, type SessionLimitResponse } from '@/api/endpoints/auth';
import { DeviceIcon } from '@/components/common/device-icon';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';

interface SessionLimitDialogProps {
  data: SessionLimitResponse;
  credentials: { email: string; password: string };
  onRevoked: () => void;
  onClose: () => void;
}

export function SessionLimitDialog({
  data,
  credentials,
  onRevoked,
  onClose,
}: Readonly<SessionLimitDialogProps>) {
  const { t } = useTranslation();
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [revokeError, setRevokeError] = useState<string | null>(null);
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  // a11y: Escape closes (mirrors the X control) + focus the dialog on open.
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEscape);
    dialogRef.current?.focus();
    return () => window.removeEventListener('keydown', handleEscape);
  }, [onClose]);

  const handleRevoke = async (sessionId: string) => {
    setRevokingId(sessionId);
    setRevokeError(null);
    try {
      await authApi.revokeSessionPublic({
        email: credentials.email,
        password: credentials.password,
        sessionId,
      });
      onRevoked();
    } catch {
      setRevokingId(null);
      setRevokeError(t('auth.revokeSessionError'));
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center scrim-heavy p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-md focus:outline-none"
        >
          <Card variant="glass">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10">
                    <AlertTriangle className="h-4 w-4 text-amber-500" strokeWidth={1.5} />
                  </div>
                  <CardTitle id={titleId} className="text-base">
                    {t('auth.sessionLimitTitle')}
                  </CardTitle>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  className="h-7 w-7 p-0"
                  aria-label={t('common.close')}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {t('auth.sessionLimitMessage', { max: data.maxSessions })}
              </p>
            </CardHeader>
            <CardContent className="space-y-2">
              {revokeError && (
                <div
                  role="alert"
                  aria-live="assertive"
                  className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-2.5 text-xs text-destructive"
                >
                  <ShieldAlert
                    className="h-4 w-4 flex-shrink-0"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  {revokeError}
                </div>
              )}
              {data.activeSessions.map((session: SessionDTO) => (
                <div
                  key={session.id}
                  className="flex items-center gap-3 rounded-lg border border-border/40 bg-card p-2.5"
                >
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-md bg-muted/50">
                    <DeviceIcon deviceInfo={session.deviceInfo} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{session.deviceInfo}</p>
                    <p className="text-xs text-muted-foreground">{session.ipAddress}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleRevoke(session.id)}
                    disabled={revokingId !== null}
                    className="flex-shrink-0 text-xs text-muted-foreground hover:text-destructive"
                  >
                    {revokingId === session.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
                    )}
                    <span className="ml-1">{t('profile.revokeSession')}</span>
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
