import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Clock, MessageSquare, Send, ShieldCheck, User } from 'lucide-react';

import { getApiErrorDetail } from '@/api/errors';
import { Button, Textarea } from '@/components/ui';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

import type { SendMessageRequest, SupportTicket } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// TICKET DETAIL SHARED — markup shared by AdminTicketDetail and UserTicketDetail.
// Both detail panels render the SAME ticket: identical date formatting, the same
// description card, the same created/updated grid, and a byte-for-byte identical
// conversation thread. That is one piece of knowledge with a single authoritative
// representation (DRY / AgDR-0154 same-knowledge test) — it MUST change in both
// views together, so it is extracted here. The admin-only owner card, status /
// priority pickers and the user-only delete button stay in their own files
// because they encode independent decisions.
// ═══════════════════════════════════════════════════════════════════════════

/** Shared absolute date/time formatting for ticket detail panels. */
export function formatTicketDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Scroll-to-bottom ref + effect shared by both detail panels' conversations. */
function useScrollToLatestMessage(ticket: SupportTicket) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [ticket.messages?.length]);
  return messagesEndRef;
}

const SECTION_LABEL_CLASS =
  'flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase';

/** Description card. The header content differs per view; the card body is shared. */
export function TicketDescriptionBlock({
  description,
  header,
}: Readonly<{ description: string | null; header: ReactNode }>) {
  return (
    <div className="space-y-1.5">
      {header}
      <div className="rounded-lg border border-border/40 bg-card p-3">
        <p className="text-sm whitespace-pre-wrap">{description}</p>
      </div>
    </div>
  );
}

/** Created-at / updated-at two-column grid, identical across both panels. */
export function TicketTimestamps({ ticket }: Readonly<{ ticket: SupportTicket }>) {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="rounded-lg border border-border/40 bg-card p-3">
        <div className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" />
          {t('support.createdAt')}
        </div>
        <p className="text-sm font-medium">{formatTicketDate(ticket.createdAt)}</p>
      </div>
      <div className="rounded-lg border border-border/40 bg-card p-3">
        <div className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" />
          {t('support.updatedAt')}
        </div>
        <p className="text-sm font-medium">{formatTicketDate(ticket.updatedAt)}</p>
      </div>
    </div>
  );
}

/** Conversation thread (messages list + empty state), identical across both panels. */
export function TicketConversation({ ticket }: Readonly<{ ticket: SupportTicket }>) {
  const { t } = useTranslation();
  const messagesEndRef = useScrollToLatestMessage(ticket);

  return (
    <div className="space-y-1.5">
      <p className={SECTION_LABEL_CLASS}>
        <MessageSquare className="h-3 w-3" aria-hidden="true" />
        {t('support.conversation')}
      </p>

      {ticket.messages && ticket.messages.length > 0 ? (
        <div className="space-y-2">
          {ticket.messages.map((msg) => (
            <div
              key={msg.id}
              className={cn(
                'space-y-1 rounded-lg border p-3',
                msg.admin
                  ? 'border-[var(--module-accent)]/20 bg-[var(--module-accent)]/5'
                  : 'border-border/40 bg-card',
              )}
            >
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                {msg.admin ? (
                  <ShieldCheck className="h-3 w-3 text-[var(--module-accent)]" />
                ) : (
                  <User className="h-3 w-3" />
                )}
                <span className={cn('font-medium', msg.admin && 'text-[var(--module-accent)]')}>
                  {msg.authorName}
                </span>
                <span>•</span>
                <span>{formatTicketDate(msg.createdAt)}</span>
              </div>
              <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-lg border border-border/40 bg-muted/20 p-3">
          <AlertCircle className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
          <p className="text-xs text-muted-foreground">{t('support.noMessages')}</p>
        </div>
      )}
    </div>
  );
}

interface TicketMessageInputProps {
  ticketId: number;
  /** Mutation that posts a new message on the ticket (admin or user variant). */
  sendMessage: {
    mutateAsync: (vars: { id: number; data: SendMessageRequest }) => Promise<unknown>;
    isPending: boolean;
  };
  placeholderKey: string;
  sentKey: string;
  errorKey: string;
  ariaLabel?: string;
  sendAriaLabel?: string;
}

/** State + send/keydown handlers for the ticket message composer. */
function useTicketMessageComposer(
  props: Pick<TicketMessageInputProps, 'ticketId' | 'sendMessage' | 'sentKey' | 'errorKey'>,
) {
  const { ticketId, sendMessage, sentKey, errorKey } = props;
  const { t } = useTranslation();
  const [newMessage, setNewMessage] = useState('');

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;
    try {
      await sendMessage.mutateAsync({ id: ticketId, data: { content: newMessage.trim() } });
      setNewMessage('');
      toast({ title: t(sentKey) });
    } catch (err) {
      toast({ title: getApiErrorDetail(err) ?? t(errorKey), variant: 'destructive' });
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSendMessage();
    }
  };

  return { newMessage, setNewMessage, handleSendMessage, handleKeyDown };
}

/**
 * Message composer rendered in the detail panel's actions slot. Identical layout
 * and Enter-to-send behaviour in both panels — only the mutation hook and the
 * i18n keys differ, so those are passed in as props.
 */
export function TicketMessageInput(props: Readonly<TicketMessageInputProps>) {
  const { sendMessage, placeholderKey, ariaLabel, sendAriaLabel } = props;
  const { t } = useTranslation();
  const { newMessage, setNewMessage, handleSendMessage, handleKeyDown } =
    useTicketMessageComposer(props);

  return (
    <div className="flex items-end gap-2">
      <Textarea
        value={newMessage}
        onChange={(e) => setNewMessage(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={t(placeholderKey)}
        rows={2}
        className="flex-1 resize-none"
        aria-label={ariaLabel ? t(ariaLabel) : undefined}
      />
      <Button
        size="sm"
        onClick={() => void handleSendMessage()}
        disabled={!newMessage.trim() || sendMessage.isPending}
        aria-label={sendAriaLabel ? t(sendAriaLabel) : undefined}
        variant="accent"
        className="shrink-0 gap-1.5"
      >
        <Send className="h-3.5 w-3.5" aria-hidden="true" />
      </Button>
    </div>
  );
}
