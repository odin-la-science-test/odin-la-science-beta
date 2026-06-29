import { useTranslation } from 'react-i18next';

import { useMessageEdits } from '../hooks';
import type { MessageEdit } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// MESSAGE EDIT HISTORY — Expandable list of previous message versions
// ═══════════════════════════════════════════════════════════════════════════

interface MessageEditHistoryProps {
  conversationId: number;
  messageId: number;
}

function formatEditTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function MessageEditHistory({
  conversationId,
  messageId,
}: Readonly<MessageEditHistoryProps>) {
  const { t } = useTranslation();
  const { data: edits, isLoading } = useMessageEdits(conversationId, messageId);

  if (isLoading) {
    return <div className="px-2 py-1 text-[10px] text-muted-foreground/50">...</div>;
  }

  if (!edits || edits.length === 0) {
    return null;
  }

  return (
    <div className="mt-1 flex flex-col gap-1">
      {edits.map((edit: MessageEdit) => (
        <div
          key={edit.id}
          className="rounded-xl bg-muted/50 px-3 py-1.5 text-xs leading-relaxed text-muted-foreground opacity-50"
        >
          <div className="mb-0.5 text-[10px] text-muted-foreground/60">
            {t('chat.previousVersion')} ({formatEditTime(edit.editedAt)})
          </div>
          <div className="break-words whitespace-pre-wrap">{edit.previousContent}</div>
        </div>
      ))}
    </div>
  );
}
