import { useTranslation } from 'react-i18next';
import { ArrowLeft, Users, Video } from 'lucide-react';

import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui';

import type { Conversation } from '../types';
import { ConversationSettingsMenu } from './conversation-settings-menu';

interface MessageThreadHeaderProps {
  readonly conversation: Conversation | undefined;
  readonly displayName: string;
  readonly memberCount: number;
  readonly callStatus: string;
  readonly onStartCall: () => void;
  readonly onBack: () => void;
  readonly onToggleMemberPanel: () => void;
}

export function MessageThreadHeader({
  conversation,
  displayName,
  memberCount,
  callStatus,
  onStartCall,
  onBack,
  onToggleMemberPanel,
}: MessageThreadHeaderProps) {
  const { t } = useTranslation();

  return (
    <div className="flex shrink-0 items-center gap-3 border-b border-border/30 px-4 py-3">
      <Button
        variant="ghost"
        size="icon"
        // lg:hidden, not sm:hidden (#266): the master conversation list only
        // returns at >=1024px (create-master-detail-page's lg toggle), so the
        // in-thread back button must stay visible across the whole compact band
        // (<1024px) — sm:hidden hid it from 640px and trapped 640-1024px users.
        className="h-8 w-8 shrink-0 lg:hidden"
        onClick={onBack}
        aria-label={t('common.back')}
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      </Button>
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-sm font-semibold">{displayName}</h3>
        {conversation?.type === 'DIRECT' && (
          <p className="text-xs text-muted-foreground">{t('chat.directMessage')}</p>
        )}
        {(conversation?.type === 'GROUP' || conversation?.type === 'CHANNEL') && (
          <p className="text-xs text-muted-foreground">
            {conversation?.type === 'CHANNEL' && conversation.description
              ? conversation.description
              : `${memberCount} ${t('chat.members')}`}
          </p>
        )}
      </div>
      {conversation && (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0"
                disabled={callStatus === 'active' || callStatus === 'outgoing'}
                onClick={onStartCall}
                aria-label={t('videoCall.startCall')}
              >
                <Video className="h-4 w-4" aria-hidden="true" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t('videoCall.startCall')}</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
      {conversation?.type === 'CHANNEL' && (
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 shrink-0"
          onClick={onToggleMemberPanel}
          aria-label={t('chat.membersPanel')}
        >
          <Users className="h-4 w-4" aria-hidden="true" />
        </Button>
      )}
      {conversation && (
        <div data-tour="conversation-settings">
          <ConversationSettingsMenu conversation={conversation} />
        </div>
      )}
    </div>
  );
}
