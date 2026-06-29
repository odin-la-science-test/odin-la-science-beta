import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';

import { cn } from '@/lib/utils';

import { EmojiPicker } from './emoji-picker';
import type { GroupedReaction } from './message-bubble-utils';

// ═══════════════════════════════════════════════════════════════════════════
// MESSAGE REACTIONS BAR — Emoji reactions row beneath a message
// ═══════════════════════════════════════════════════════════════════════════

interface MessageReactionsBarProps {
  groupedReactions: GroupedReaction[];
  onToggleReaction: (emoji: string) => void;
  onAddReaction: (emoji: string) => void;
}

export function MessageReactionsBar({
  groupedReactions,
  onToggleReaction,
  onAddReaction,
}: Readonly<MessageReactionsBarProps>) {
  const { t } = useTranslation();
  if (groupedReactions.length === 0) return null;

  return (
    <div className="mt-1 flex flex-wrap items-center gap-1">
      {groupedReactions.map((r) => (
        <button
          key={r.emoji}
          onClick={() => onToggleReaction(r.emoji)}
          className={cn(
            'inline-flex cursor-pointer items-center gap-1 rounded-full px-1.5 py-0.5 text-xs transition-colors',
            r.hasOwn
              ? 'border border-[var(--module-accent)]/30 bg-[var(--module-accent)]/10'
              : 'border border-transparent bg-muted/50 hover:border-border',
          )}
        >
          <span>{r.emoji}</span>
          <span className="text-[10px]">{r.count}</span>
        </button>
      ))}
      <EmojiPicker
        onSelect={onAddReaction}
        trigger={
          <button
            aria-label={t('chat.addReaction')}
            className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border border-transparent bg-muted/50 transition-colors hover:border-border"
          >
            <Plus className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
          </button>
        }
      />
    </div>
  );
}
