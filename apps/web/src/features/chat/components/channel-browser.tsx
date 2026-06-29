import { useTranslation } from 'react-i18next';
import { Hash, Users } from 'lucide-react';

import { SlidePanel } from '@/components/modules/shared';
import {
  Avatar,
  AvatarFallback,
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui';
import { useWorkspaceStore } from '@/stores/workspace-store';

import { useJoinChannel, usePublicChannels } from '../hooks';
import { useChatStore } from '../stores/chat-store';
import type { Conversation } from '../types';

interface ChannelBrowserProps {
  open: boolean;
  onClose: () => void;
}

export function ChannelBrowser({ open, onClose }: Readonly<ChannelBrowserProps>) {
  const { t } = useTranslation();
  const layoutMode = useWorkspaceStore((s) => s.layoutMode);
  const { data: channels, isLoading } = usePublicChannels();
  const joinChannel = useJoinChannel();
  const setActiveConversation = useChatStore((s) => s.setActiveConversation);

  const handleJoin = (channel: Conversation) => {
    joinChannel.mutate(channel.id, {
      onSuccess: () => {
        setActiveConversation(channel.id);
        onClose();
      },
    });
  };

  const content = (
    <div className="p-2">
      {isLoading && (
        <div className="space-y-3 p-4">
          {Array.from({ length: 3 }, (_, i) => `skeleton-${i}`).map((key) => (
            <div key={key} className="h-16 animate-pulse rounded-lg bg-muted/30" />
          ))}
        </div>
      )}

      {!isLoading && (!channels || channels.length === 0) && (
        <div className="flex h-32 items-center justify-center">
          <p className="text-sm text-muted-foreground">{t('chat.noPublicChannels')}</p>
        </div>
      )}

      {channels?.map((channel) => (
        <div
          key={channel.id}
          className="flex items-center gap-3 rounded-lg p-3 transition-colors hover:bg-muted/50"
        >
          <Avatar
            className="h-10 w-10 shrink-0"
            style={channel.color ? { backgroundColor: channel.color } : undefined}
          >
            <AvatarFallback className="text-sm text-white">
              <Hash className="h-5 w-5" />
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium"># {channel.name}</p>
            {channel.description && (
              <p className="truncate text-xs text-muted-foreground">{channel.description}</p>
            )}
            <div className="mt-0.5 flex items-center gap-1">
              <Users className="h-3 w-3 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">{channel.members.length}</span>
            </div>
          </div>
          <Button size="sm" onClick={() => handleJoin(channel)} disabled={joinChannel.isPending}>
            {t('chat.join')}
          </Button>
        </div>
      ))}
    </div>
  );

  if (layoutMode === 'classic') {
    return (
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-w-md overflow-hidden p-0">
          <DialogHeader className="px-4 pt-4 pb-0">
            <DialogTitle>{t('chat.browseChannels')}</DialogTitle>
          </DialogHeader>
          <div className="max-h-[70vh] overflow-y-auto">{content}</div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <SlidePanel isOpen={open} onClose={onClose} title={t('chat.browseChannels')} showOverlay>
      {content}
    </SlidePanel>
  );
}
