import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ExternalLink, Loader2, Send } from 'lucide-react';

import { Textarea, Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { formatRelativeTime } from '@/lib/format-time';
import { cn } from '@/lib/utils';

import { useSendMessage, useTicketDetail } from '../hooks';

// ─── Ticket Inline Detail (expanded in support panel) ────────────────

interface TicketInlineDetailProps {
  ticketId: number;
  status: string;
  onOpen: () => void;
}

export function TicketInlineDetail({
  ticketId,
  status,
  onOpen,
}: Readonly<TicketInlineDetailProps>) {
  const { t } = useTranslation();
  const { data: ticket, isLoading } = useTicketDetail(ticketId);
  const sendMessage = useSendMessage();
  const [replyContent, setReplyContent] = useState('');
  const isClosed = status === 'CLOSED';

  const handleSendReply = useCallback(() => {
    const content = replyContent.trim();
    if (!content) return;
    sendMessage.mutate(
      { id: ticketId, data: { content } },
      { onSuccess: () => setReplyContent('') },
    );
  }, [replyContent, ticketId, sendMessage]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-4">
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground/40" />
      </div>
    );
  }

  if (!ticket) return null;

  return (
    <div className="space-y-2 px-2 pb-2">
      {/* Description */}
      <p className="text-xs leading-relaxed whitespace-pre-wrap text-muted-foreground">
        {ticket.description}
      </p>

      {/* Messages thread */}
      {ticket.messages.length > 0 && (
        <div className="max-h-[200px] space-y-1.5 overflow-y-auto border-t border-border/20 pt-2">
          {ticket.messages.map((msg) => (
            <div
              key={msg.id}
              className={cn(
                'rounded-md px-2 py-1.5 text-[11px] leading-relaxed',
                msg.admin ? 'border border-primary/20 bg-primary/10' : 'bg-muted/30',
              )}
            >
              <div className="mb-0.5 flex items-center gap-1">
                <span className="font-medium text-foreground/80">{msg.authorName}</span>
                <span className="text-muted-foreground/40">&middot;</span>
                <span className="text-muted-foreground/50">
                  {formatRelativeTime(msg.createdAt, t)}
                </span>
              </div>
              <p className="whitespace-pre-wrap text-muted-foreground">{msg.content}</p>
            </div>
          ))}
        </div>
      )}

      {ticket.messages.length === 0 && (
        <p className="text-[11px] text-muted-foreground/50 italic">{t('support.noMessages')}</p>
      )}

      {/* Reply input */}
      {!isClosed && (
        <div className="flex items-end gap-1.5">
          <Textarea
            value={replyContent}
            onChange={(e) => setReplyContent(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                handleSendReply();
              }
            }}
            placeholder={t('support.messagePlaceholder')}
            variant="subtle"
            className="max-h-[80px] min-h-[40px] resize-none px-2.5 text-xs"
            rows={2}
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={handleSendReply}
                disabled={!replyContent.trim() || sendMessage.isPending}
                aria-label={t('support.submit')}
                className={cn(
                  'mb-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md',
                  'transition-colors',
                  replyContent.trim()
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'cursor-not-allowed bg-muted/50 text-muted-foreground',
                )}
              >
                {sendMessage.isPending ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Send className="h-3 w-3" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">{t('support.submit')}</TooltipContent>
          </Tooltip>
        </div>
      )}

      {/* Open full page */}
      <div className="flex justify-end">
        <button
          onClick={onOpen}
          className="flex items-center gap-1 rounded px-2 py-0.5 text-[10px] text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground"
        >
          <ExternalLink className="h-2.5 w-2.5" />
          {t('support.conversation')}
        </button>
      </div>
    </div>
  );
}
