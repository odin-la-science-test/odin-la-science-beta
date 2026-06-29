import { useTranslation } from 'react-i18next';
import { Pencil, Reply, Smile, Trash2 } from 'lucide-react';

import { cn } from '@/lib/utils';

import { EmojiPicker } from './emoji-picker';

// ═══════════════════════════════════════════════════════════════════════════
// MESSAGE ACTION BAR — Hover action buttons shown on message hover
// ═══════════════════════════════════════════════════════════════════════════

interface MessageActionBarProps {
  canEdit: boolean;
  canDelete: boolean;
  onAddReaction: (emoji: string) => void;
  onReply: () => void;
  onEdit: () => void;
  onDelete: () => void;
  alignLeft?: boolean;
  className?: string;
}

export function MessageActionBar({
  canEdit,
  canDelete,
  onAddReaction,
  onReply,
  onEdit,
  onDelete,
  alignLeft = false,
  className,
}: Readonly<MessageActionBarProps>) {
  const { t } = useTranslation();
  return (
    <div
      className={cn(
        'absolute -top-3 z-10 flex items-center gap-0.5 rounded-md border glass-popover px-0.5 py-0.5 shadow-sm',
        alignLeft ? 'left-2' : 'right-2',
        className,
      )}
    >
      <EmojiPicker
        onSelect={onAddReaction}
        trigger={
          <button
            aria-label={t('chat.addReaction')}
            className="rounded p-1 transition-colors hover:bg-muted"
          >
            <Smile className="h-3 w-3 text-muted-foreground" />
          </button>
        }
      />
      <button
        onClick={onReply}
        aria-label={t('chat.reply')}
        className="rounded p-1 transition-colors hover:bg-muted"
      >
        <Reply className="h-3 w-3 text-muted-foreground" />
      </button>
      {canEdit && (
        <button
          onClick={onEdit}
          aria-label={t('common.edit')}
          className="rounded p-1 transition-colors hover:bg-muted"
        >
          <Pencil className="h-3 w-3 text-muted-foreground" />
        </button>
      )}
      {canDelete && (
        <button
          onClick={onDelete}
          aria-label={t('common.delete')}
          className="rounded p-1 transition-colors hover:bg-destructive/10"
        >
          <Trash2 className="h-3 w-3 text-destructive/70" />
        </button>
      )}
    </div>
  );
}
