import { useTranslation } from 'react-i18next';

import { UserAvatar } from '@/components/common/user-avatar';
import { Badge } from '@/components/modules/shared/badge';
import { Avatar, AvatarFallback } from '@/components/ui';
import { cn } from '@/lib/utils';

import type { Conversation } from '../types';
import { getDisplayName, getInitials } from '../utils';

interface ConversationListItemProps {
  readonly conversation: Conversation;
  readonly currentUserId: string | undefined;
  readonly activeConversationId: number | null;
  readonly blockedUserIds?: Set<number>;
  readonly onSelect: (conversation: Conversation) => void;
  readonly onContextMenu: (e: React.MouseEvent, conversation: Conversation) => void;
}

type TranslateFn = (key: string, options?: { count?: number }) => string;

function formatRelativeTime(dateStr: string, t: TranslateFn): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60_000);

  if (diffMins < 1) return '';
  if (diffMins < 60) return t('chat.relativeTime.minutes', { count: diffMins });
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return t('chat.relativeTime.hours', { count: diffHours });
  const diffDays = Math.floor(diffHours / 24);
  return t('chat.relativeTime.days', { count: diffDays });
}

function getAvatarFallback(isBlockedDM: boolean, convType: string, displayName: string): string {
  if (isBlockedDM) return '?';
  if (convType === 'CHANNEL') return '#';
  return getInitials(displayName);
}

function getLastMessageText(
  lastMessage: { senderId: number; content: string } | null | undefined,
  currentId: number | null,
  youLabel: string,
  noMessagesLabel: string,
): string {
  if (!lastMessage) return noMessagesLabel;
  const prefix = lastMessage.senderId === currentId ? `${youLabel}: ` : '';
  return `${prefix}${lastMessage.content}`;
}

export function ConversationListItem({
  conversation: conv,
  currentUserId,
  activeConversationId,
  blockedUserIds,
  onSelect,
  onContextMenu,
}: ConversationListItemProps) {
  const { t } = useTranslation();

  const currentId = currentUserId ? Number(currentUserId) : null;
  const otherMember =
    conv.type === 'DIRECT' ? conv.members.find((m) => m.userId !== currentId) : null;
  const isBlockedDM = otherMember ? (blockedUserIds?.has(otherMember.userId) ?? false) : false;
  const channelName =
    conv.type === 'CHANNEL' ? `# ${conv.name ?? ''}` : getDisplayName(conv, currentUserId);
  const displayName = isBlockedDM ? t('chat.blockedUser') : channelName;
  const isActive = conv.id === activeConversationId;
  const hasUnread = conv.unreadCount > 0;
  const hasMentions = (conv.mentionCount ?? 0) > 0;

  const avatarFallback = getAvatarFallback(isBlockedDM, conv.type, displayName);
  const avatarStyle = conv.color ? { backgroundColor: conv.color, color: '#fff' } : undefined;
  const nameClass = hasUnread ? 'font-semibold text-foreground' : 'font-medium text-foreground';
  const previewClass = hasUnread ? 'font-medium text-foreground/70' : 'text-muted-foreground';

  const lastMessageText = getLastMessageText(
    conv.lastMessage,
    currentId,
    t('chat.you'),
    t('chat.noMessages'),
  );

  return (
    <button
      key={conv.id}
      data-conversation-item
      onClick={() => onSelect(conv)}
      onContextMenu={(e) => onContextMenu(e, conv)}
      className={cn(
        'flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors duration-200',
        'hover:bg-muted/50',
        isActive && 'bg-muted',
        isBlockedDM && 'opacity-50',
      )}
    >
      <div className="relative shrink-0">
        {otherMember && !isBlockedDM ? (
          <UserAvatar
            userId={otherMember.userId}
            avatarId={otherMember.avatarId}
            name={displayName}
            size="md"
            showPresence={false}
            className="h-9 w-9"
          />
        ) : (
          <Avatar className="h-9 w-9">
            <AvatarFallback className="text-xs" style={avatarStyle}>
              {avatarFallback}
            </AvatarFallback>
          </Avatar>
        )}
        {hasUnread && !isActive && (
          <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-background" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className={cn('truncate text-sm', nameClass)}>{displayName}</span>
          {conv.lastMessage && (
            <span className="shrink-0 text-[10px] text-muted-foreground/60">
              {formatRelativeTime(conv.updatedAt, t)}
            </span>
          )}
        </div>
        <div className="flex items-center justify-between gap-2">
          <p className={cn('truncate text-xs', previewClass)}>{lastMessageText}</p>
          <div className="flex shrink-0 items-center gap-1">
            {hasMentions && (
              <Badge variant="success" size="sm" className="min-w-[20px] justify-center font-bold">
                @
              </Badge>
            )}
            {hasUnread && (
              <Badge variant="success" size="sm" className="min-w-[20px] justify-center">
                {conv.unreadCount}
              </Badge>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}
