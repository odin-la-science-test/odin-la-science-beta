import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Check, Loader2 } from 'lucide-react';

import { UserAvatar } from '@/components/common/user-avatar';
import { Avatar, AvatarFallback, Button } from '@/components/ui';
import { clipboard } from '@/lib/clipboard';
import { cn } from '@/lib/utils';

import type { Message } from '../types';
import { getInitials } from '../utils';
import { MessageActionBar } from './message-action-bar';
import { MessageAttachments } from './message-attachments';
import { formatTime, type GroupedReaction, groupReactions } from './message-bubble-utils';
import { MessageContextMenu } from './message-context-menu';
import { MessageDeleteDialog } from './message-delete-dialog';
import { MessageEditForm } from './message-edit-form';
import { MessageEditHistory } from './message-edit-history';
import { MessageMarkdownContent } from './message-markdown-content';
import { MessageReactionsBar } from './message-reactions-bar';

// ═══════════════════════════════════════════════════════════════════════════
// MESSAGE BUBBLE — Discord-style message display with edit/delete support
// ═══════════════════════════════════════════════════════════════════════════

function DeletedMessage({
  isDMOwn,
  senderInitials,
  message,
  groupedReactions,
  onToggleReaction,
  onAddReaction,
}: Readonly<{
  isDMOwn: boolean;
  senderInitials: string;
  message: Message;
  groupedReactions: GroupedReaction[];
  onToggleReaction: (emoji: string) => void;
  onAddReaction: (emoji: string) => void;
}>) {
  const { t } = useTranslation();
  // AgDR-0205 §Soft-delete UX: render "[Message deleted]" with the original
  // createdAt retained, but keep reactions + reply citation visible to preserve
  // thread coherence (Slack behaviour).
  return (
    <div
      className={cn(
        'flex w-full items-start gap-3 rounded-md px-2 py-1',
        isDMOwn && 'flex-row-reverse',
      )}
    >
      {!isDMOwn && (
        <Avatar className="mt-0.5 h-8 w-8 shrink-0">
          <AvatarFallback className="text-[10px]">{senderInitials}</AvatarFallback>
        </Avatar>
      )}
      <div className={cn('min-w-0', isDMOwn ? 'flex flex-col items-end' : 'flex-1')}>
        {!isDMOwn && (
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-semibold">{message.senderName}</span>
            <span className="text-xs text-muted-foreground">{formatTime(message.createdAt)}</span>
          </div>
        )}
        {isDMOwn && (
          <span className="mb-0.5 text-xs text-muted-foreground">
            {formatTime(message.createdAt)}
          </span>
        )}
        {message.replyTo && (
          <div className="mb-1 border-l-2 border-[var(--module-accent)] pl-2 text-xs text-muted-foreground">
            <span className="font-semibold">{message.replyTo.senderName}</span>
            <p className="truncate">{message.replyTo.contentPreview}</p>
          </div>
        )}
        <p className="mt-0.5 text-sm text-muted-foreground/50 italic">{t('chat.messageDeleted')}</p>
        <MessageReactionsBar
          groupedReactions={groupedReactions}
          onToggleReaction={onToggleReaction}
          onAddReaction={onAddReaction}
        />
      </div>
    </div>
  );
}

function getStatusIcon(status: Message['status']) {
  if (status === 'SENT') return <Check className="h-3 w-3 text-muted-foreground/60" />;
  if (status === 'SENDING')
    return <Loader2 className="h-3 w-3 animate-spin text-muted-foreground/60" />;
  if (status === 'ERROR') return <AlertCircle className="h-3 w-3 text-destructive" />;
  return null;
}

/** "(edited)" / "(hide edits)" toggle shown next to an edited message's header. */
function EditedToggle({
  expanded,
  onToggle,
}: Readonly<{ expanded: boolean; onToggle: () => void }>) {
  const { t } = useTranslation();
  return (
    <button
      onClick={onToggle}
      className="cursor-pointer text-xs text-muted-foreground transition-colors hover:text-foreground"
    >
      ({expanded ? t('chat.hideEdits') : t('chat.edited')})
    </button>
  );
}

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  conversationId: number;
  conversationType?: 'DIRECT' | 'GROUP' | 'CHANNEL';
  /** Whether the current user is OWNER of the group (can delete others' messages) */
  isGroupOwner?: boolean;
  /** ID of the message whose context menu is currently open (managed by parent) */
  activeContextMenuId?: number | null;
  /** Callback to set which message's context menu is open */
  onContextMenuChange?: (messageId: number | null) => void;
  /** ID of the message currently being edited (managed by parent) */
  editingMessageId?: number | null;
  /** Callback to set which message is being edited */
  onEditingChange?: (messageId: number | null) => void;
  onRetry?: (message: Message) => void;
  onDeleteUnsent?: (message: Message) => void;
  onEdit?: (messageId: number, content: string) => void;
  onDelete?: (messageId: number) => void;
  onToggleReaction?: (messageId: number, emoji: string) => void;
  currentUserId?: number;
  onReply?: (message: Message) => void;
}

export function MessageBubble({
  message,
  isOwn,
  conversationId,
  conversationType,
  isGroupOwner = false,
  activeContextMenuId,
  onContextMenuChange,
  editingMessageId,
  onEditingChange,
  onRetry,
  onDeleteUnsent,
  onEdit,
  onDelete,
  onToggleReaction,
  currentUserId,
  onReply,
}: Readonly<MessageBubbleProps>) {
  const { t } = useTranslation();
  const isEditing = editingMessageId === message.id;
  const setIsEditing = useCallback(
    (editing: boolean) => {
      onEditingChange?.(editing ? message.id : null);
    },
    [message.id, onEditingChange],
  );
  const [editContent, setEditContent] = useState('');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const deleteActionRef = useRef<() => void>(() => undefined);
  const [showEditHistory, setShowEditHistory] = useState(false);
  const [contextMenuPos, setContextMenuPos] = useState({ x: 0, y: 0 });
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const contextMenuRef = useRef<HTMLDivElement>(null);

  const contextMenuOpen = activeContextMenuId === message.id;
  const setContextMenuOpen = useCallback(
    (open: boolean) => {
      onContextMenuChange?.(open ? message.id : null);
    },
    [message.id, onContextMenuChange],
  );

  const isDeleted = message.status === 'DELETED';
  const isDMOwn = conversationType === 'DIRECT' && isOwn;
  const canEdit = isOwn && !isDeleted && message.status !== 'SENDING' && message.status !== 'ERROR';
  const canDelete =
    (isOwn || isGroupOwner) &&
    !isDeleted &&
    message.status !== 'SENDING' &&
    message.status !== 'ERROR';

  // Auto-focus and auto-resize textarea when entering edit mode
  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [isEditing]);

  // Close context menu on click outside or scroll
  useEffect(() => {
    if (!contextMenuOpen) return;
    const handleClose = () => setContextMenuOpen(false);
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target instanceof Node ? e.target : null;
      if (contextMenuRef.current && !contextMenuRef.current.contains(target))
        setContextMenuOpen(false);
    };
    document.addEventListener('click', handleClickOutside);
    document.addEventListener('scroll', handleClose, true);
    return () => {
      document.removeEventListener('click', handleClickOutside);
      document.removeEventListener('scroll', handleClose, true);
    };
  }, [contextMenuOpen, setContextMenuOpen]);

  const handleStartEdit = useCallback(() => {
    setEditContent(message.content);
    setIsEditing(true);
    setContextMenuOpen(false);
  }, [message.content, setIsEditing, setContextMenuOpen]);

  const handleCancelEdit = useCallback(() => {
    setIsEditing(false);
    setEditContent('');
  }, [setIsEditing]);

  const handleSaveEdit = useCallback(() => {
    // Strip trailing whitespace/newlines but preserve leading and internal
    const cleaned = editContent.trimEnd();
    if (!cleaned.trim()) {
      // Entirely empty => propose deletion
      if (onDelete) {
        deleteActionRef.current = () => onDelete(message.id);
        setShowDeleteDialog(true);
      }
      setIsEditing(false);
      return;
    }
    if (cleaned === message.content) {
      setIsEditing(false);
      return;
    }
    onEdit?.(message.id, cleaned);
    setIsEditing(false);
  }, [editContent, message.id, message.content, onEdit, onDelete, setIsEditing]);

  const handleDelete = useCallback(() => {
    deleteActionRef.current = () => onDelete?.(message.id);
    setShowDeleteDialog(true);
    setContextMenuOpen(false);
  }, [message.id, onDelete, setContextMenuOpen]);

  const handleCopyText = useCallback(() => {
    void clipboard.copy(message.content);
    setContextMenuOpen(false);
  }, [message.content, setContextMenuOpen]);

  const handleReply = useCallback(() => {
    onReply?.(message);
    setContextMenuOpen(false);
  }, [message, onReply, setContextMenuOpen]);

  const handleReactionFromPicker = useCallback(
    (emoji: string) => {
      onToggleReaction?.(message.id, emoji);
      setContextMenuOpen(false);
    },
    [message.id, onToggleReaction, setContextMenuOpen],
  );

  const handleEditKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
        e.preventDefault();
        handleSaveEdit();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleCancelEdit();
      }
      // Ctrl+Enter or Shift+Enter = new line
    },
    [handleSaveEdit, handleCancelEdit],
  );

  const handleTextareaInput = useCallback(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, []);

  const isBlockedContent = message.content === '******';
  const senderInitials = getInitials(message.senderName || '?');
  const groupedReactions = message.reactions?.length
    ? groupReactions(message.reactions, currentUserId)
    : [];

  // ── Deleted message placeholder ──
  if (isDeleted) {
    return (
      <DeletedMessage
        isDMOwn={isDMOwn}
        senderInitials={senderInitials}
        message={message}
        groupedReactions={groupedReactions}
        onToggleReaction={(emoji) => onToggleReaction?.(message.id, emoji)}
        onAddReaction={handleReactionFromPicker}
      />
    );
  }

  // Action bar is offered for any non-transient, non-edited message (isDeleted
  // already returned above). Kept as one flag so the render guard stays flat.
  const canShowActions = !isEditing && message.status !== 'SENDING' && message.status !== 'ERROR';
  // Visibility is CSS-driven (group-hover / group-focus-within covers mouse +
  // keyboard, #263); only the right-click menu needs to force it open in JS.
  const actionBarClassName = cn(
    'opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100',
    contextMenuOpen && 'opacity-100',
  );

  let messageBody;
  if (isEditing) {
    messageBody = (
      <MessageEditForm
        editContent={editContent}
        onEditContentChange={setEditContent}
        onInput={handleTextareaInput}
        onKeyDown={handleEditKeyDown}
        onCancel={handleCancelEdit}
        onSave={handleSaveEdit}
        textareaRef={textareaRef}
        cancelLabel={t('chat.cancel')}
        saveLabel={t('chat.save')}
      />
    );
  } else if (isDMOwn) {
    messageBody = (
      <div className="rounded-2xl rounded-tr-sm bg-primary/15 px-3 py-2">
        <MessageMarkdownContent content={message.content} isBlockedContent={isBlockedContent} />
      </div>
    );
  } else {
    messageBody = (
      <MessageMarkdownContent content={message.content} isBlockedContent={isBlockedContent} />
    );
  }

  return (
    <>
      {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- onContextMenu is a supplementary right-click message menu, keyboard-reachable via the Menu / Shift+F10 key; the message actions are also reachable via the focusable action bar (#263) */}
      <div
        className={cn(
          'group relative flex w-full items-start gap-3 rounded-md px-2 py-1 transition-colors',
          isDMOwn && 'flex-row-reverse',
          // Tint on hover OR keyboard focus-within (CSS) so the highlight tracks
          // the same reveal as the action bar; the right-click menu forces it on.
          !isDMOwn && 'focus-within:bg-muted/30 hover:bg-muted/30',
          contextMenuOpen && !isDMOwn && 'bg-muted/30',
        )}
        onContextMenu={(e) => {
          e.preventDefault();
          setContextMenuPos({ x: e.clientX, y: e.clientY });
          setContextMenuOpen(true);
        }}
      >
        {!isDMOwn && (
          <UserAvatar
            userId={message.senderId}
            avatarId={message.senderAvatarId}
            name={message.senderName}
            size="sm"
            showPresence={false}
            className="mt-0.5 h-8 w-8 shrink-0"
          />
        )}

        <div className={cn('min-w-0', isDMOwn ? 'flex max-w-[70%] flex-col items-end' : 'flex-1')}>
          {/* Name + Timestamp — Discord style for GROUP/CHANNEL and incoming DMs */}
          {!isDMOwn && (
            <div className="flex items-baseline gap-2">
              <span className={cn('text-sm font-semibold', isBlockedContent && 'opacity-50')}>
                {message.senderName}
              </span>
              <span className="text-xs text-muted-foreground">{formatTime(message.createdAt)}</span>
              {message.editedAt && !isEditing && (
                <EditedToggle
                  expanded={showEditHistory}
                  onToggle={() => setShowEditHistory((prev) => !prev)}
                />
              )}
              {isOwn && getStatusIcon(message.status)}
            </div>
          )}

          {/* Timestamp for DM own messages (above the bubble) */}
          {isDMOwn && !isEditing && (
            <div className="mb-0.5 flex items-center gap-1.5">
              {message.editedAt && (
                <EditedToggle
                  expanded={showEditHistory}
                  onToggle={() => setShowEditHistory((prev) => !prev)}
                />
              )}
              {getStatusIcon(message.status)}
              <span className="text-xs text-muted-foreground">{formatTime(message.createdAt)}</span>
            </div>
          )}

          {/* Reply-to citation */}
          {message.replyTo && (
            <div className="mb-1 border-l-2 border-[var(--module-accent)] pl-2 text-xs text-muted-foreground">
              <span className="font-semibold">{message.replyTo.senderName}</span>
              <p className="truncate">{message.replyTo.contentPreview}</p>
            </div>
          )}

          {/* Message body — bubble style for DM own, plain for others */}
          {messageBody}

          {/* Attachments — inline image thumbnails + download chips */}
          {!isEditing && message.attachments && message.attachments.length > 0 && (
            <MessageAttachments attachments={message.attachments} alignEnd={isDMOwn} />
          )}

          {/* Reactions bar */}
          <MessageReactionsBar
            groupedReactions={groupedReactions}
            onToggleReaction={(emoji) => onToggleReaction?.(message.id, emoji)}
            onAddReaction={handleReactionFromPicker}
          />

          {/* Error actions */}
          {isOwn && message.status === 'ERROR' && (
            <div className="mt-1 flex items-center gap-1.5">
              <span className="text-[10px] text-destructive">{t('chat.sendFailed')}</span>
              {onRetry && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-5 px-1.5 text-[10px] text-destructive hover:text-destructive"
                  onClick={() => onRetry(message)}
                >
                  {t('chat.retry')}
                </Button>
              )}
              {onDeleteUnsent && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-5 px-1.5 text-[10px] text-muted-foreground"
                  onClick={() => onDeleteUnsent(message)}
                >
                  {t('chat.deleteUnsent')}
                </Button>
              )}
            </div>
          )}

          {/* Edit history (expandable) */}
          {showEditHistory && message.editedAt && (
            <MessageEditHistory conversationId={conversationId} messageId={message.id} />
          )}
        </div>

        {/* Action buttons (top-right). Always rendered so the buttons stay in
            the tab order and are reachable by keyboard (#263); visually hidden
            until the bubble is hovered or contains focus. */}
        {canShowActions && (
          <MessageActionBar
            canEdit={canEdit}
            canDelete={canDelete}
            onAddReaction={handleReactionFromPicker}
            onReply={handleReply}
            onEdit={handleStartEdit}
            onDelete={handleDelete}
            alignLeft={isDMOwn}
            className={actionBarClassName}
          />
        )}
      </div>

      {/* Context menu (right-click) */}
      {contextMenuOpen && (
        <MessageContextMenu
          contextMenuPos={contextMenuPos}
          contextMenuRef={contextMenuRef}
          canEdit={canEdit}
          canDelete={canDelete}
          onAddReaction={handleReactionFromPicker}
          onEdit={handleStartEdit}
          onCopyText={handleCopyText}
          onReply={handleReply}
          onDelete={handleDelete}
        />
      )}

      {/* Delete confirmation dialog */}
      <MessageDeleteDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        onConfirm={() => {
          deleteActionRef.current();
          setShowDeleteDialog(false);
        }}
      />
    </>
  );
}
