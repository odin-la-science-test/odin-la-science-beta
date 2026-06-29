import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';

import { UserAvatar } from '@/components/common/user-avatar';
import { Badge } from '@/components/modules/shared/badge';
import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';

import type { Conversation } from '../types';

interface ChannelMemberPanelProps {
  conversation: Conversation;
  open: boolean;
  onClose: () => void;
  blockedUserIds?: Set<number>;
}

export function ChannelMemberPanel({
  conversation,
  open,
  onClose,
  blockedUserIds,
}: Readonly<ChannelMemberPanelProps>) {
  const { t } = useTranslation();

  if (!open) return null;

  const sortedMembers = [...conversation.members].sort((a, b) => {
    const roleOrder = { OWNER: 0, ADMIN: 1, MEMBER: 2 };
    return (roleOrder[a.role] ?? 2) - (roleOrder[b.role] ?? 2);
  });

  return (
    <div className="flex h-full w-60 shrink-0 flex-col border-l border-border/30">
      <div className="flex items-center justify-between border-b border-border/30 px-3 py-3">
        <h4 className="text-xs font-semibold text-muted-foreground uppercase">
          {t('chat.membersPanel')} — {conversation.members.length}
        </h4>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={onClose}
          aria-label={t('common.close')}
        >
          <X className="h-3 w-3" />
        </Button>
      </div>
      <div className="flex-1 space-y-1 overflow-y-auto p-2">
        {sortedMembers.map((member) => {
          const isBlocked = blockedUserIds?.has(member.userId) ?? false;
          return (
            <div
              key={member.userId}
              className="flex items-center gap-2 rounded px-2 py-1.5 hover:bg-muted/50"
            >
              <UserAvatar
                userId={member.userId}
                avatarId={isBlocked ? undefined : member.avatarId}
                name={isBlocked ? '?' : member.fullName}
                size="sm"
                showPresence={!isBlocked}
                className="h-7 w-7 shrink-0"
              />
              <span className={cn('flex-1 truncate text-sm', isBlocked && 'blur-sm select-none')}>
                {isBlocked ? '******' : member.fullName}
              </span>
              {member.role === 'OWNER' && (
                <Badge variant="outline" size="sm" className="text-[9px]">
                  {t('chat.owner')}
                </Badge>
              )}
              {member.role === 'ADMIN' && (
                <Badge variant="outline" size="sm" className="text-[9px]">
                  {t('chat.admin')}
                </Badge>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
