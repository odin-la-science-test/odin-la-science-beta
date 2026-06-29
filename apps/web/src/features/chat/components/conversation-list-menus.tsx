import { useTranslation } from 'react-i18next';
import { Bell, BellOff, LogOut, MessageSquarePlus, Trash2, Users } from 'lucide-react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui';

import type { Conversation } from '../types';

interface ConversationContextMenuProps {
  readonly contextMenu: { x: number; y: number; conversation: Conversation } | null;
  readonly contextMenuRef: React.RefObject<HTMLDivElement | null>;
  readonly isMutedFor: (conv: Conversation) => boolean;
  readonly isOwnerOf: (conv: Conversation) => boolean;
  readonly onToggleMute: (conv: Conversation) => void;
  readonly onDeleteClick: (conv: Conversation) => void;
  readonly onLeaveClick: (conv: Conversation) => void;
}

export function ConversationContextMenu({
  contextMenu,
  contextMenuRef,
  isMutedFor,
  isOwnerOf,
  onToggleMute,
  onDeleteClick,
  onLeaveClick,
}: ConversationContextMenuProps) {
  const { t } = useTranslation();

  if (!contextMenu) return null;

  return (
    <div
      ref={contextMenuRef}
      className="fixed z-50 min-w-[200px] animate-in rounded-md border glass-popover py-1 shadow-md fade-in-0 zoom-in-95"
      style={{ top: contextMenu.y, left: contextMenu.x }}
    >
      <button
        onClick={() => onToggleMute(contextMenu.conversation)}
        className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm transition-colors hover:bg-muted"
      >
        {isMutedFor(contextMenu.conversation) ? (
          <>
            <Bell className="h-4 w-4" />
            {t('chat.unmuteConversation')}
          </>
        ) : (
          <>
            <BellOff className="h-4 w-4" />
            {t('chat.muteConversation')}
          </>
        )}
      </button>

      <button
        onClick={() => onDeleteClick(contextMenu.conversation)}
        className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-destructive transition-colors hover:bg-muted"
      >
        <Trash2 className="h-4 w-4" />
        {t('chat.deleteConversation')}
      </button>

      {contextMenu.conversation.type === 'GROUP' && !isOwnerOf(contextMenu.conversation) && (
        <button
          onClick={() => onLeaveClick(contextMenu.conversation)}
          className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm transition-colors hover:bg-muted"
        >
          <LogOut className="h-4 w-4" />
          {t('chat.leaveGroup')}
        </button>
      )}
    </div>
  );
}

interface EmptyAreaContextMenuProps {
  readonly emptyContextMenu: { x: number; y: number } | null;
  readonly emptyContextMenuRef: React.RefObject<HTMLDivElement | null>;
  readonly onNewDM: () => void;
  readonly onNewGroup: () => void;
}

export function EmptyAreaContextMenu({
  emptyContextMenu,
  emptyContextMenuRef,
  onNewDM,
  onNewGroup,
}: EmptyAreaContextMenuProps) {
  const { t } = useTranslation();

  if (!emptyContextMenu) return null;

  return (
    <div
      ref={emptyContextMenuRef}
      className="fixed z-50 min-w-[200px] animate-in rounded-md border glass-popover py-1 shadow-md fade-in-0 zoom-in-95"
      style={{ top: emptyContextMenu.y, left: emptyContextMenu.x }}
    >
      <button
        onClick={onNewDM}
        className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm transition-colors hover:bg-muted"
      >
        <MessageSquarePlus className="h-4 w-4" />
        {t('chat.newDirectMessage')}
      </button>
      <button
        onClick={onNewGroup}
        className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm transition-colors hover:bg-muted"
      >
        <Users className="h-4 w-4" />
        {t('chat.createGroup')}
      </button>
    </div>
  );
}

interface ConversationConfirmDialogsProps {
  readonly deleteDialog: Conversation | null;
  readonly leaveDialog: Conversation | null;
  readonly onDeleteOpenChange: (open: boolean) => void;
  readonly onLeaveOpenChange: (open: boolean) => void;
  readonly onConfirmDelete: () => void;
  readonly onConfirmLeave: () => void;
}

export function ConversationConfirmDialogs({
  deleteDialog,
  leaveDialog,
  onDeleteOpenChange,
  onLeaveOpenChange,
  onConfirmDelete,
  onConfirmLeave,
}: ConversationConfirmDialogsProps) {
  const { t } = useTranslation();

  return (
    <>
      <AlertDialog open={!!deleteDialog} onOpenChange={(open) => onDeleteOpenChange(open)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('chat.deleteConversationTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('chat.deleteConversationDesc')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('chat.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={onConfirmDelete} variant="destructive">
              {t('chat.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!leaveDialog} onOpenChange={(open) => onLeaveOpenChange(open)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('chat.leaveTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('chat.leaveDesc')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('chat.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={onConfirmLeave}>{t('chat.leave')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
