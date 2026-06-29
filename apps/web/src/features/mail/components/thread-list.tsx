import { useTranslation } from 'react-i18next';
import { formatDistanceToNow } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';

import { cn } from '@/lib/utils';

import type { MailThreadSummary } from '../types';
import { participantFullName } from '../types';

interface Props {
  readonly threads: MailThreadSummary[];
  readonly selectedId: number | null;
  readonly onSelect: (id: number) => void;
  readonly loading: boolean;
}

export function ThreadList({ threads, selectedId, onSelect, loading }: Props) {
  const { t, i18n } = useTranslation();
  const dateLocale = i18n.language.startsWith('fr') ? fr : enUS;

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
      </div>
    );
  }

  if (threads.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-muted-foreground">{t('mail.empty')}</p>
      </div>
    );
  }

  return (
    <div className="divide-y overflow-y-auto">
      {threads.map((thread) => {
        const hasUnread = thread.unreadCount > 0;
        const isSelected = thread.id === selectedId;
        const participantNames = thread.participants.map(participantFullName).join(', ');

        return (
          <button
            key={thread.id}
            onClick={() => onSelect(thread.id)}
            className={cn(
              'w-full px-4 py-3 text-left transition-colors hover:bg-accent/50',
              isSelected && 'bg-accent',
              hasUnread && 'bg-muted/40',
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <span className={cn('truncate text-sm', hasUnread ? 'font-semibold' : 'font-normal')}>
                {participantNames || t('mail.noParticipants')}
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(thread.updatedAt), {
                  addSuffix: true,
                  locale: dateLocale,
                })}
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-2">
              <span
                className={cn(
                  'truncate text-sm',
                  hasUnread ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                {thread.subject}
              </span>
              {hasUnread && (
                <span className="ml-auto shrink-0 rounded-full bg-primary px-1.5 py-0.5 text-xs font-medium text-primary-foreground">
                  {thread.unreadCount}
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {thread.lastMessage.body.slice(0, 80)}
            </p>
          </button>
        );
      })}
    </div>
  );
}
