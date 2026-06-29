import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ListSkeleton } from '@/components/modules/shared/list-skeleton';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores';

import {
  useConversations,
  useDeleteConversation,
  useLeaveConversation,
  useMarkAsRead,
  useUpdateNotificationPreferences,
} from '../hooks';
import { useChatStore } from '../stores/chat-store';
import type { Conversation } from '../types';
import { ChannelBrowser } from './channel-browser';
import { ConversationListItem } from './conversation-list-item';
import {
  ConversationConfirmDialogs,
  ConversationContextMenu,
  EmptyAreaContextMenu,
} from './conversation-list-menus';

// ═══════════════════════════════════════════════════════════════════════════
// CONVERSATION LIST — Sidebar with all conversations + context menu
// ═══════════════════════════════════════════════════════════════════════════

interface ConversationListProps {
  className?: string;
  blockedUserIds?: Set<number>;
  /** Active conversation id — master-detail selection, owned by the shell factory. */
  selectedId: number | null;
  /** Select / deselect the active conversation. */
  onSelect: (id: number | null) => void;
}

export function ConversationList({
  className,
  blockedUserIds,
  selectedId,
  onSelect,
}: Readonly<ConversationListProps>) {
  const { t } = useTranslation();
  const { data: conversations, isLoading } = useConversations();
  const markAsRead = useMarkAsRead();
  const updateNotificationPreferences = useUpdateNotificationPreferences();
  const deleteConversation = useDeleteConversation();
  const leaveConversation = useLeaveConversation();
  const setDialogOpen = useChatStore((s) => s.setNewConversationOpen);
  const currentUser = useAuthStore((s) => s.user);
  const [channelBrowserOpen, setChannelBrowserOpen] = useState(false);
  // dialogDefaultTab is kept in state for future use when NewConversationDialog supports it
  const [, setDialogDefaultTab] = useState<'dm' | 'group'>('dm');

  // Context menu state
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    conversation: Conversation;
  } | null>(null);
  const [emptyContextMenu, setEmptyContextMenu] = useState<{ x: number; y: number } | null>(null);
  const contextMenuRef = useRef<HTMLDivElement>(null);
  const emptyContextMenuRef = useRef<HTMLDivElement>(null);

  // Confirmation dialogs
  const [deleteDialog, setDeleteDialog] = useState<Conversation | null>(null);
  const [leaveDialog, setLeaveDialog] = useState<Conversation | null>(null);

  const handleSelect = (conversation: Conversation) => {
    onSelect(conversation.id);
    if (conversation.unreadCount > 0) {
      markAsRead.mutate(conversation.id);
    }
  };

  // Close context menus on outside click or scroll
  useEffect(() => {
    if (!contextMenu && !emptyContextMenu) return;

    const handleClose = () => {
      setContextMenu(null);
      setEmptyContextMenu(null);
    };
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target instanceof Node ? e.target : null;
      if (
        contextMenuRef.current &&
        !contextMenuRef.current.contains(target) &&
        emptyContextMenuRef.current &&
        !emptyContextMenuRef.current.contains(target)
      ) {
        handleClose();
      }
      if (contextMenu && contextMenuRef.current && !contextMenuRef.current.contains(target)) {
        setContextMenu(null);
      }
      if (
        emptyContextMenu &&
        emptyContextMenuRef.current &&
        !emptyContextMenuRef.current.contains(target)
      ) {
        setEmptyContextMenu(null);
      }
    };

    document.addEventListener('click', handleClickOutside);
    document.addEventListener('scroll', handleClose, true);
    return () => {
      document.removeEventListener('click', handleClickOutside);
      document.removeEventListener('scroll', handleClose, true);
    };
  }, [contextMenu, emptyContextMenu]);

  const handleConversationContextMenu = useCallback((e: React.MouseEvent, conv: Conversation) => {
    e.preventDefault();
    setEmptyContextMenu(null);
    setContextMenu({ x: e.clientX, y: e.clientY, conversation: conv });
  }, []);

  const handleEmptyAreaContextMenu = useCallback((e: React.MouseEvent) => {
    // Only trigger if clicking on the empty area, not on a conversation item
    if (e.target instanceof HTMLElement && e.target.closest('[data-conversation-item]')) return;
    e.preventDefault();
    setContextMenu(null);
    setEmptyContextMenu({ x: e.clientX, y: e.clientY });
  }, []);

  const handleToggleMute = useCallback(
    (conv: Conversation) => {
      const currentId = currentUser?.id ? Number(currentUser.id) : null;
      const member = conv.members.find((m) => m.userId === currentId);
      const currentlyMutedMessages = member?.mutedMessages ?? false;
      updateNotificationPreferences.mutate({
        conversationId: conv.id,
        preferences: {
          mutedMessages: !currentlyMutedMessages,
          mutedMentions: member?.mutedMentions ?? false,
        },
      });
      setContextMenu(null);
    },
    [updateNotificationPreferences, currentUser],
  );

  const handleDeleteClick = useCallback((conv: Conversation) => {
    setContextMenu(null);
    setDeleteDialog(conv);
  }, []);

  const handleLeaveClick = useCallback((conv: Conversation) => {
    setContextMenu(null);
    setLeaveDialog(conv);
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (deleteDialog) {
      deleteConversation.mutate(deleteDialog.id, {
        onSuccess: () => {
          if (selectedId === deleteDialog.id) {
            onSelect(null);
          }
          setDeleteDialog(null);
        },
      });
    }
  }, [deleteDialog, deleteConversation, selectedId, onSelect]);

  const handleConfirmLeave = useCallback(() => {
    if (leaveDialog) {
      leaveConversation.mutate(leaveDialog.id, {
        onSuccess: () => {
          if (selectedId === leaveDialog.id) {
            onSelect(null);
          }
          setLeaveDialog(null);
        },
      });
    }
  }, [leaveDialog, leaveConversation, selectedId, onSelect]);

  const handleNewDM = useCallback(() => {
    setEmptyContextMenu(null);
    setDialogDefaultTab('dm');
    setDialogOpen(true);
  }, [setDialogOpen]);

  const handleNewGroup = useCallback(() => {
    setEmptyContextMenu(null);
    setDialogDefaultTab('group');
    setDialogOpen(true);
  }, [setDialogOpen]);

  const isOwnerOf = (conv: Conversation) => {
    const currentId = currentUser?.id ? Number(currentUser.id) : null;
    return conv.members.some((m) => m.userId === currentId && m.role === 'OWNER');
  };

  const isMutedFor = (conv: Conversation) => {
    const currentId = currentUser?.id ? Number(currentUser.id) : null;
    const member = conv.members.find((m) => m.userId === currentId);
    return member?.mutedMessages ?? false;
  };

  const dms = conversations?.filter((c) => c.type === 'DIRECT') ?? [];
  const groups = conversations?.filter((c) => c.type === 'GROUP') ?? [];
  const channels = conversations?.filter((c) => c.type === 'CHANNEL') ?? [];

  const renderSection = (labelKey: string, sectionConversations: typeof dms) => {
    if (sectionConversations.length === 0) return null;
    return (
      <>
        <p className="px-4 pt-3 pb-1 text-[10px] font-semibold tracking-wider text-muted-foreground/60 uppercase">
          {t(labelKey)}
        </p>
        {sectionConversations.map((conv) => (
          <ConversationListItem
            key={conv.id}
            conversation={conv}
            currentUserId={currentUser?.id}
            activeConversationId={selectedId}
            blockedUserIds={blockedUserIds}
            onSelect={handleSelect}
            onContextMenu={handleConversationContextMenu}
          />
        ))}
      </>
    );
  };

  return (
    <div className={cn('flex h-full flex-col', className)} data-tour="conversation-list">
      {/* List */}
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- onContextMenu is a supplementary right-click affordance on the scroll area, keyboard-reachable via the Menu / Shift+F10 key (which fire `contextmenu`) */}
      <div className="flex-1 overflow-y-auto" onContextMenu={handleEmptyAreaContextMenu}>
        {isLoading && <ListSkeleton layout="list" count={5} itemHeight="h-14" className="p-4" />}

        {!isLoading && (!conversations || conversations.length === 0) && (
          <div className="flex h-full flex-col items-center justify-center p-4 text-center">
            <p className="text-sm text-muted-foreground">{t('chat.noConversations')}</p>
          </div>
        )}

        {renderSection('chat.directMessages', dms)}
        {renderSection('chat.groups', groups)}
        {renderSection('chat.channels', channels)}
        <button
          onClick={() => setChannelBrowserOpen(true)}
          className="w-full px-4 py-2 text-left text-xs text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
        >
          {t('chat.browseChannels')}
        </button>
      </div>

      <ConversationContextMenu
        contextMenu={contextMenu}
        contextMenuRef={contextMenuRef}
        isMutedFor={isMutedFor}
        isOwnerOf={isOwnerOf}
        onToggleMute={handleToggleMute}
        onDeleteClick={handleDeleteClick}
        onLeaveClick={handleLeaveClick}
      />

      <EmptyAreaContextMenu
        emptyContextMenu={emptyContextMenu}
        emptyContextMenuRef={emptyContextMenuRef}
        onNewDM={handleNewDM}
        onNewGroup={handleNewGroup}
      />

      <ConversationConfirmDialogs
        deleteDialog={deleteDialog}
        leaveDialog={leaveDialog}
        onDeleteOpenChange={(open) => {
          if (!open) setDeleteDialog(null);
        }}
        onLeaveOpenChange={(open) => {
          if (!open) setLeaveDialog(null);
        }}
        onConfirmDelete={handleConfirmDelete}
        onConfirmLeave={handleConfirmLeave}
      />

      <ChannelBrowser open={channelBrowserOpen} onClose={() => setChannelBrowserOpen(false)} />
    </div>
  );
}
