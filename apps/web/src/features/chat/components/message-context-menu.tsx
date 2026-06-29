import { useTranslation } from 'react-i18next';
import { Copy, Pencil, Reply, Smile, Trash2 } from 'lucide-react';

import { EmojiPicker } from './emoji-picker';

// ═══════════════════════════════════════════════════════════════════════════
// MESSAGE CONTEXT MENU — Right-click context menu for a message
// ═══════════════════════════════════════════════════════════════════════════

interface MessageContextMenuProps {
  contextMenuPos: { x: number; y: number };
  contextMenuRef: React.RefObject<HTMLDivElement | null>;
  canEdit: boolean;
  canDelete: boolean;
  onAddReaction: (emoji: string) => void;
  onEdit: () => void;
  onCopyText: () => void;
  onReply: () => void;
  onDelete: () => void;
}

export function MessageContextMenu({
  contextMenuPos,
  contextMenuRef,
  canEdit,
  canDelete,
  onAddReaction,
  onEdit,
  onCopyText,
  onReply,
  onDelete,
}: Readonly<MessageContextMenuProps>) {
  const { t } = useTranslation();

  return (
    <div
      ref={contextMenuRef}
      className="fixed z-50 min-w-[180px] animate-in rounded-md border glass-popover py-1 shadow-md fade-in-0 zoom-in-95"
      style={{ top: contextMenuPos.y, left: contextMenuPos.x }}
    >
      <EmojiPicker
        onSelect={onAddReaction}
        trigger={
          <button className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm transition-colors hover:bg-muted">
            <Smile className="h-4 w-4" />
            {t('chat.addReaction')}
          </button>
        }
      />
      {canEdit && (
        <button
          onClick={onEdit}
          className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm transition-colors hover:bg-muted"
        >
          <Pencil className="h-4 w-4" />
          {t('chat.editMessage')}
        </button>
      )}
      <button
        onClick={onCopyText}
        className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm transition-colors hover:bg-muted"
      >
        <Copy className="h-4 w-4" />
        {t('chat.copyText')}
      </button>
      <button
        onClick={onReply}
        className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm transition-colors hover:bg-muted"
      >
        <Reply className="h-4 w-4" />
        {t('chat.reply')}
      </button>
      {canDelete && (
        <>
          <div className="my-1 h-px bg-border" />
          <button
            onClick={onDelete}
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-destructive transition-colors hover:bg-muted"
          >
            <Trash2 className="h-4 w-4" />
            {t('chat.deleteMessage')}
          </button>
        </>
      )}
    </div>
  );
}
