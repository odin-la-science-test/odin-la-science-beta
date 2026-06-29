import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ExternalLink, MessageCircle } from 'lucide-react';

import { useDensity } from '@/hooks';
import { cn } from '@/lib/utils';

import { useConversations, useUnreadCount } from '../hooks';

// ─── Chat Activity Panel (compact, activity bar sidebar) ─────────────────────

export default function ChatActivityPanel() {
  const { t } = useTranslation();
  const d = useDensity();
  const density = d.density;
  const { data: conversations = [] } = useConversations();
  const { data: unreadData } = useUnreadCount();

  const unreadCount = unreadData?.count ?? 0;
  const recentConversations = conversations.slice(0, 8);

  return (
    <>
      <div className="flex-1 overflow-y-auto">
        {recentConversations.length === 0 ? (
          <div className="px-3 py-8 text-center">
            <MessageCircle className="mx-auto mb-2 h-8 w-8 text-muted-foreground/30" />
            <p className="text-xs text-muted-foreground">{t('chat.noConversations')}</p>
          </div>
        ) : (
          <div className="divide-y divide-border/20">
            {recentConversations.map((conv) => {
              const hasUnread = conv.unreadCount > 0;
              return (
                <Link
                  key={conv.id}
                  to="/lab/chat"
                  className={cn(
                    'flex w-full items-center gap-2.5 text-left transition-colors hover:bg-muted/50',
                    density === 'compact' ? 'px-3 py-1.5' : 'px-3 py-2.5',
                    hasUnread && 'bg-muted/20',
                  )}
                >
                  <MessageCircle
                    className={cn(
                      'h-4 w-4 shrink-0',
                      hasUnread ? 'text-primary' : 'text-muted-foreground/60',
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        'truncate text-xs leading-tight',
                        hasUnread ? 'font-medium text-foreground' : 'text-muted-foreground',
                      )}
                    >
                      {conv.name ?? t('chat.directMessage')}
                    </p>
                    {conv.lastMessage && (
                      <p className="mt-0.5 truncate text-[11px] text-muted-foreground/60">
                        {conv.lastMessage.content}
                      </p>
                    )}
                  </div>
                  {hasUnread && (
                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-medium text-primary-foreground">
                      {conv.unreadCount > 99 ? '99+' : conv.unreadCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <div className="border-t border-border/30 p-2">
        <Link
          to="/lab/chat"
          className={cn(
            'flex w-full items-center justify-center gap-2 rounded-lg',
            density === 'compact' ? 'px-2 py-1' : 'px-2 py-1.5',
            'text-xs text-muted-foreground hover:bg-muted/50 hover:text-foreground',
            'transition-colors',
          )}
        >
          <ExternalLink className="h-3 w-3" />
          {t('chat.openChat')}
          {unreadCount > 0 && (
            <span className="ml-1 text-[10px] text-primary">({unreadCount})</span>
          )}
        </Link>
      </div>
    </>
  );
}
