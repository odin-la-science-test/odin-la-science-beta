import { useTranslation } from 'react-i18next';
import { Loader2, LogOut } from 'lucide-react';

import type { SessionDTO } from '@/api/endpoints/auth';
import { DeviceIcon } from '@/components/common/device-icon';
import { Badge, FormSection } from '@/components/modules/shared';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
} from '@/components/ui';
import { useRevokeAllOtherSessions, useRevokeSession, useSessions } from '@/hooks/use-sessions';
import { formatRelativeTime } from '@/lib/format-time';

function SessionCard({
  session,
  onRevoke,
  isRevoking,
}: Readonly<{
  session: SessionDTO;
  onRevoke: (id: string) => void;
  isRevoking: boolean;
}>) {
  const { t } = useTranslation();

  return (
    <div className="flex items-center gap-3 rounded-lg border border-border/40 bg-card p-3">
      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-muted/50">
        <DeviceIcon deviceInfo={session.deviceInfo} className="h-4.5 w-4.5" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium">{session.deviceInfo}</span>
          {session.current && (
            <Badge variant="success" size="sm">
              {t('profile.currentSession')}
            </Badge>
          )}
        </div>
        <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
          <span>{session.ipAddress}</span>
          <span className="text-border">·</span>
          <span>
            {t('profile.lastActive')} {formatRelativeTime(session.lastActiveAt, t)}
          </span>
        </div>
      </div>

      {!session.current && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              disabled={isRevoking}
              className="flex-shrink-0 text-xs text-muted-foreground hover:text-destructive"
            >
              {isRevoking ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} />
              )}
              <span className="ml-1">{t('profile.revokeSession')}</span>
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t('profile.revokeSessionConfirmTitle')}</AlertDialogTitle>
              <AlertDialogDescription>
                {t('profile.revokeSessionConfirmDesc', { device: session.deviceInfo })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
              <AlertDialogAction onClick={() => onRevoke(session.id)}>
                {t('profile.revokeSessionConfirm')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}

export function SessionsSection() {
  const { t } = useTranslation();
  const { data: sessions, isLoading } = useSessions();
  const revokeSession = useRevokeSession();
  const revokeAll = useRevokeAllOtherSessions();

  const otherSessionsCount = sessions?.filter((s) => !s.current).length ?? 0;

  const sessionsContent =
    sessions && sessions.length > 0 ? (
      <div className="space-y-2">
        {sessions.map((session) => (
          <SessionCard
            key={session.id}
            session={session}
            onRevoke={(id) => revokeSession.mutate(id)}
            isRevoking={revokeSession.isPending}
          />
        ))}
      </div>
    ) : (
      <p className="py-4 text-center text-sm text-muted-foreground">{t('profile.noSessions')}</p>
    );

  return (
    <FormSection
      id="sessions"
      title={t('profile.sessions')}
      description={t('profile.sessionsDesc')}
      delay={3}
      headerAction={
        otherSessionsCount > 0 ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => revokeAll.mutate()}
            disabled={revokeAll.isPending}
            className="text-xs"
          >
            {revokeAll.isPending && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
            {t('profile.revokeAllOther')}
          </Button>
        ) : undefined
      }
    >
      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        sessionsContent
      )}
    </FormSection>
  );
}
